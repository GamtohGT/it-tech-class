/* =========================================================
   engine.js — เครื่องมือสร้างแอนิเมชันแบบทีละขั้น (Step Player)
   - Stage  : วาดฉากด้วย SVG และเคลื่อนไหววัตถุอย่างนุ่มนวล
   - Player : ปุ่มเล่น/หยุด/ถอยหลัง, โค้ดที่ไฮไลต์, ตัวแปร, คำอธิบาย
   แต่ละแอนิเมชันสร้าง "เฟรม" (frame) เป็นลำดับ แล้วส่งให้ Player เล่น
   ========================================================= */
(function (global) {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  let stageCount = 0;
  let uidCount = 0;

  function svg(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  function h(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k === 'html') e.innerHTML = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat()) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(String(c)));
    return e;
  }

  const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const lerp = (a, b, t) => a + (b - a) * t;
  const uid = (p = 'u') => p + (++uidCount);
  const rand = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- ไฮไลต์โค้ด Python แบบง่าย ---------- */
  const PY_RE = /(#.*$)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|\b(\d+(?:\.\d+)?)\b|\b(def|class|return|if|elif|else|for|while|in|not|and|or|is|None|True|False|import|from|as|global|pass|break|continue|lambda|try|except|with|del|yield)\b|\b(print|range|len|input|int|str|float|list|dict|set|min|max|sum|sorted|reversed|deque|enumerate|round)\b(?=\s*\()|\b([A-Za-z_]\w*)(?=\s*\()/gm;
  function highlightPy(src) {
    return esc(src).replace(PY_RE, (m, c, s, n, k, b, f) => {
      if (c) return `<span class="tk-c">${c}</span>`;
      if (s) return `<span class="tk-s">${s}</span>`;
      if (n) return `<span class="tk-n">${n}</span>`;
      if (k) return `<span class="tk-k">${k}</span>`;
      if (b) return `<span class="tk-b">${b}</span>`;
      if (f) return `<span class="tk-f">${f}</span>`;
      return m;
    });
  }

  /* ---------- แปลโค้ด Python เป็นภาษาไทย (รหัสเทียม) ----------
     ใช้กฎจับรูปแบบคำสั่งที่พบบ่อย เพื่อช่วยนักเรียนที่ยังไม่คล่อง Python */
  function splitTop(s, sep) {
    const out = []; let d = 0, q = null, cur = '';
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (q) { cur += c; if (c === q && s[i - 1] !== '\\') q = null; continue; }
      if (c === '"' || c === "'") { q = c; cur += c; continue; }
      if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) d--;
      if (d === 0 && s.startsWith(sep, i)) { out.push(cur); cur = ''; i += sep.length - 1; continue; }
      cur += c;
    }
    out.push(cur);
    return out.map(x => x.trim());
  }
  function stripComment(s) {
    let q = null;
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (q) { if (c === q && s[i - 1] !== '\\') q = null; continue; }
      if (c === '"' || c === "'") q = c;
      else if (c === '#') return [s.slice(0, i).trimEnd(), s.slice(i + 1).trim()];
    }
    return [s, ''];
  }
  function trExpr(e) {
    const strs = [];
    e = String(e).replace(/("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/g, m => { strs.push(m); return `\u0001${strs.length - 1}\u0001`; });
    e = e.replace(/\blen\(([^()]*)\)/g, 'ความยาวของ $1')
      .replace(/\breversed\(([^()]*)\)/g, '$1 (ไล่จากท้ายมาหน้า)')
      .replace(/\bis not None\b/g, 'ไม่ใช่ None').replace(/\bis None\b/g, 'เป็น None')
      .replace(/\bnot in\b/g, 'ไม่อยู่ใน').replace(/ in /g, ' อยู่ใน ')
      .replace(/\band\b/g, 'และ').replace(/\bor\b/g, 'หรือ').replace(/\bnot /g, 'ไม่ ')
      .replace(/==/g, ' เท่ากับ ').replace(/!=/g, ' ไม่เท่ากับ ').replace(/<=/g, ' ≤ ').replace(/>=/g, ' ≥ ')
      .replace(/ \/\/ /g, ' หารปัดเศษทิ้ง ').replace(/ % /g, ' หารเอาเศษ ')
      .replace(/\bTrue\b/g, 'จริง').replace(/\bFalse\b/g, 'เท็จ')
      .replace(/\s+/g, ' ');
    return e.replace(/\u0001(\d+)\u0001/g, (m, i) => strs[+i]).trim();
  }
  function tStmt(code) {
    code = code.trim();
    if (!code) return '';
    const semi = splitTop(code, ';').filter(Boolean);
    if (semi.length > 1) return semi.map(tStmt).join(' แล้ว ');
    let m;
    if ((m = code.match(/^def __init__\(self,?\s*(.*)\):$/))) return `กำหนดค่าเริ่มต้นตอนสร้างวัตถุ${m[1] ? ' รับค่า ' + m[1] : ''}`;
    if ((m = code.match(/^def (\w+)\((.*)\):$/))) { const a = m[2].replace(/^self,?\s*/, '').trim(); return `สร้างฟังก์ชัน ${m[1]}${a ? ' รับค่า ' + a : ' (ไม่รับค่า)'}`; }
    if ((m = code.match(/^class (\w+)/))) return `สร้างคลาส ${m[1]} (แม่แบบสำหรับสร้างวัตถุ)`;
    if ((m = code.match(/^(if|elif|while) (.+?):\s*(.*)$/))) {
      const c = trExpr(m[2]), tail = m[3] ? ' → ' + tStmt(m[3]) : '';
      return (m[1] === 'if' ? `ถ้า ${c} แล้ว` : m[1] === 'elif' ? `หรือถ้า ${c} แล้ว` : `ทำซ้ำขณะที่ ${c}`) + tail;
    }
    if ((m = code.match(/^else:\s*(.*)$/))) return 'มิฉะนั้น' + (m[1] ? ' → ' + tStmt(m[1]) : '');
    if ((m = code.match(/^for (.+?) in range\((.*)\):$/))) {
      const a = splitTop(m[2], ','), v = m[1];
      if (a.length === 1) return `ทำซ้ำ ${a[0]} รอบ โดยให้ ${v} = 0, 1, 2, ... (ไปจนถึงก่อน ${a[0]})`;
      if (a.length === 3 && a[2].startsWith('-')) return `ทำซ้ำโดยให้ ${v} ลดลงจาก ${a[0]} ทีละ ${a[2].slice(1)} (ไปจนถึงก่อน ${a[1]})`;
      if (a.length === 3) return `ทำซ้ำโดยให้ ${v} เริ่มที่ ${a[0]} เพิ่มทีละ ${a[2]} (ไปจนถึงก่อน ${a[1]})`;
      return `ทำซ้ำโดยให้ ${v} เริ่มที่ ${a[0]} เพิ่มทีละ 1 (ไปจนถึงก่อน ${a[1]})`;
    }
    if ((m = code.match(/^for (.+?) in (.+):$/))) return `ทำซ้ำกับข้อมูลทีละตัว (${m[1]}) ใน ${trExpr(m[2])}`;
    if ((m = code.match(/^return\s*(.*)$/))) return m[1] ? `ส่งค่า ${trExpr(m[1])} กลับไปให้ผู้เรียก` : 'จบการทำงานของฟังก์ชัน';
    if ((m = code.match(/^print\((.*)\)$/))) { const a = splitTop(m[1], ',').filter(x => !/^(end|sep)\s*=/.test(x)); return `แสดงผล ${a.map(trExpr).join(' , ')}`; }
    if ((m = code.match(/^global (.+)/))) return `ใช้ตัวแปร ${m[1]} ของโปรแกรมหลัก (ไม่สร้างใหม่)`;
    if (code === 'break') return 'ออกจากลูปทันที';
    if (code === 'continue') return 'ข้ามไปทำรอบถัดไป';
    if (code === 'pass' || code === '...') return '(ยังไม่ทำอะไร)';
    if ((m = code.match(/^del (.+)/))) return `ลบ ${m[1]} ทิ้ง (คืนหน่วยความจำ)`;
    if ((m = code.match(/^from (\S+) import (.+)/))) return `นำเครื่องมือ ${m[2]} มาจากโมดูล ${m[1]}`;
    if ((m = code.match(/^import (.+)/))) return `นำโมดูล ${m[1]} มาใช้`;
    if ((m = code.match(/^([^=\s]+?)\.(append|pop|popleft|insert|clear|add|remove|extend|sort)\((.*)\)$/))) {
      const [, o, f, a] = m, A = splitTop(a, ',');
      return { append: `เพิ่ม ${trExpr(a)} ต่อท้าย ${o}`, pop: a ? `นำข้อมูลตำแหน่ง ${a} ออกจาก ${o}` : `นำข้อมูลตัวท้ายสุดออกจาก ${o}`, popleft: `นำข้อมูลตัวหน้าสุดออกจาก ${o}`,
        insert: `แทรก ${trExpr(A[1] || '')} ที่ตำแหน่ง ${A[0]} ของ ${o}`, clear: `ล้าง ${o} ให้ว่าง`, add: `เพิ่ม ${trExpr(a)} ลงใน ${o}`,
        remove: `ลบ ${trExpr(a)} ออกจาก ${o}`, extend: `ต่อข้อมูลของ ${a} ท้าย ${o}`, sort: `เรียงข้อมูลใน ${o}` }[f];
    }
    if ((m = code.match(/^(.+?)\s*(\+=|-=|\*=|\/=)\s*(.+)$/))) {
      const [, l, op, r] = m;
      return { '+=': `เพิ่มค่า ${l} ขึ้น ${trExpr(r)}`, '-=': `ลดค่า ${l} ลง ${trExpr(r)}`, '*=': `คูณ ${l} ด้วย ${trExpr(r)}`, '/=': `หาร ${l} ด้วย ${trExpr(r)}` }[op];
    }
    if ((m = code.match(/^([^=!<>]+?)\s*=\s*(?!=)(.+)$/))) {
      const L = m[1].trim(), R = m[2].trim();
      const ls = splitTop(L, ','), rs = splitTop(R, ',');
      if (ls.length > 1) {
        if (ls.length === 2 && rs.length === 2 && ls[0] === rs[1] && ls[1] === rs[0]) return `สลับค่า ${ls[0]} กับ ${ls[1]}`;
        if (ls.length === rs.length) return ls.map((x, i) => `${x} ← ${trExpr(rs[i])}`).join(' , ');
        return `${L} ← ${trExpr(R)}`;
      }
      let k;
      const esc2 = L.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if ((k = R.match(new RegExp('^' + esc2 + ' \\+ (.+)$')))) return `เพิ่มค่า ${L} ขึ้น ${trExpr(k[1])}`;
      if ((k = R.match(new RegExp('^' + esc2 + ' - (.+)$')))) return `ลดค่า ${L} ลง ${trExpr(k[1])}`;
      if (/^\[\s*\]$/.test(R)) return `สร้างลิสต์ว่างชื่อ ${L}`;
      if (/^\[.* for .*\]$/.test(R)) return `สร้างลิสต์ ${L} ด้วยการวนซ้ำ`;
      if ((k = R.match(/^\[([^\[\]]+)\]\s*\*\s*(.+)$/))) return `สร้างลิสต์ ${L} ขนาด ${k[2]} ช่อง ทุกช่องเป็น ${k[1]}`;
      if (/^\[.*\]$/.test(R)) return `สร้างลิสต์ ${L} = ${R}`;
      if (/^\{\s*\}$/.test(R)) return `สร้างพจนานุกรม (dict) ว่างชื่อ ${L}`;
      if ((k = R.match(/^([A-Z]\w*)\((.*)\)$/))) return `สร้างวัตถุ ${k[1]} ใหม่${k[2] ? ' (' + k[2] + ')' : ''} แล้วให้ ${L} ชี้ไปที่วัตถุนั้น`;
      if ((k = R.match(/^(.+)\.pop\(\)$/))) return `นำข้อมูลตัวท้ายสุดออกจาก ${k[1]} แล้วเก็บไว้ใน ${L}`;
      if ((k = R.match(/^(.+)\.popleft\(\)$/))) return `นำข้อมูลตัวหน้าสุดออกจาก ${k[1]} แล้วเก็บไว้ใน ${L}`;
      if (/^int\(input\(/.test(R)) return `รับตัวเลขจากผู้ใช้ เก็บไว้ใน ${L}`;
      if (/^input\(/.test(R)) return `รับข้อความจากผู้ใช้ เก็บไว้ใน ${L}`;
      if (R === 'None') return `${L} ← None (ยังไม่มีค่า / ไม่ชี้ไปที่ใด)`;
      return `${L} ← ${trExpr(R)}`;
    }
    return trExpr(code);
  }
  function toThai(line) {
    const indent = (line.match(/^\s*/) || [''])[0];
    const [code, comment] = stripComment(line);
    if (!code.trim()) return comment ? indent + '— ' + comment : '';
    const t = tStmt(code);
    return indent + t + (comment ? `   (${comment})` : '');
  }

  /* ---------- ทะเบียนภาษาโปรแกรม (ไฮไลต์ + แปลไทย) ---------- */
  const LANGS = {
    python: { hl: highlightPy, thai: toThai, stmt: s => tStmt(stripComment(s)[0]) || stripComment(s)[1] }
  };
  function addLang(name, def) { LANGS[name] = def; }
  function hlCode(src, lang) { const L = LANGS[lang]; return L && L.hl ? L.hl(src) : esc(src); }

  /* =========================================================
     Stage — ฉาก SVG
     node  : {id, x, y, w, h, shape, text, sub, top, cls, enter:{x,y}}
     shape : rect | circle | node2 | node3 | bar | oval | diamond | para | label | area
     edge  : {id, from, to, cls, dir, curve, via:[[x,y]...], label, fs:'r'|'l'}
     ========================================================= */
  class Stage {
    constructor(host, w = 800, h = 300) {
      this.key = 's' + (++stageCount);
      this.svg = svg('svg', { class: 'stage-svg', preserveAspectRatio: 'xMidYMid meet', role: 'img' });
      host.appendChild(this.svg);
      const defs = svg('defs', null, this.svg);
      ['', 'hl', 'act', 'done', 'err', 'new', 'ptr'].forEach(k => {
        const m = svg('marker', { id: this.mid(k), viewBox: '0 0 10 10', refX: 8.5, refY: 5, markerWidth: 6.5, markerHeight: 6.5, orient: 'auto-start-reverse', markerUnits: 'strokeWidth' }, defs);
        svg('path', { d: 'M0,0 L10,5 L0,10 z', class: 'arrowhead ' + k }, m);
      });
      this.gE = svg('g', { class: 'edges' }, this.svg);
      this.gN = svg('g', { class: 'nodes' }, this.svg);
      this.items = new Map();
      this.raf = 0;
      this.setSize(w, h);
    }
    mid(k) { return `${this.key}-arr${k ? '-' + k : ''}`; }
    setSize(w, h) { this.w = w; this.h = h; this.svg.setAttribute('viewBox', `0 0 ${w} ${h}`); }
    clear() { cancelAnimationFrame(this.raf); this.items.forEach(it => it.g.remove()); this.items.clear(); }

    makeNode(n) {
      const g = svg('g', {}, this.gN);
      const shape = n.shape || 'rect';
      const it = { kind: 'node', g, shape, d: n, el: {} };
      const E = it.el;
      if (shape === 'circle') E.sh = svg('circle', { class: 'sh' }, g);
      else if (shape === 'diamond' || shape === 'para') E.sh = svg('polygon', { class: 'sh' }, g);
      else if (shape !== 'label') E.sh = svg('rect', { class: 'sh' }, g);
      if (shape === 'node2' || shape === 'node3') {
        E.dv1 = svg('line', { class: 'dv' }, g);
        E.dot1 = svg('circle', { class: 'dot', r: 4 }, g);
        if (shape === 'node3') { E.dv2 = svg('line', { class: 'dv' }, g); E.dot2 = svg('circle', { class: 'dot', r: 4 }, g); }
      }
      E.text = svg('text', { class: 'main' }, g);
      E.sub = svg('text', { class: 'sub' }, g);
      E.top = svg('text', { class: 'top' }, g);
      return it;
    }

    drawNode(it) {
      const c = it.cur, E = it.el, w = c.w, hh = c.h, s = it.shape;
      it.g.setAttribute('transform', `translate(${c.x.toFixed(2)},${c.y.toFixed(2)})`);
      it.g.setAttribute('opacity', Math.max(0, Math.min(1, c.o)).toFixed(3));
      if (s === 'circle') E.sh.setAttribute('r', w / 2);
      else if (s === 'diamond') E.sh.setAttribute('points', `0,${-hh / 2} ${w / 2},0 0,${hh / 2} ${-w / 2},0`);
      else if (s === 'para') E.sh.setAttribute('points', `${-w / 2 + 14},${-hh / 2} ${w / 2},${-hh / 2} ${w / 2 - 14},${hh / 2} ${-w / 2},${hh / 2}`);
      else if (E.sh) {
        E.sh.setAttribute('x', -w / 2); E.sh.setAttribute('y', -hh / 2);
        E.sh.setAttribute('width', Math.max(0, w)); E.sh.setAttribute('height', Math.max(0, hh));
        E.sh.setAttribute('rx', s === 'oval' ? hh / 2 : s === 'bar' ? 4 : s === 'area' ? 14 : 8);
      }
      let tx = 0, ty = 0;
      if (s === 'node2') {
        const px = w / 2 - 24;
        set(E.dv1, { x1: px, x2: px, y1: -hh / 2, y2: hh / 2 });
        set(E.dot1, { cx: w / 2 - 12, cy: 0 });
        tx = -12;
      } else if (s === 'node3') {
        set(E.dv1, { x1: -w / 2 + 22, x2: -w / 2 + 22, y1: -hh / 2, y2: hh / 2 });
        set(E.dv2, { x1: w / 2 - 22, x2: w / 2 - 22, y1: -hh / 2, y2: hh / 2 });
        set(E.dot1, { cx: w / 2 - 11, cy: -7 });
        set(E.dot2, { cx: -w / 2 + 11, cy: 7 });
      } else if (s === 'bar') ty = hh / 2 - 11;
      else if (s === 'area') ty = -hh / 2 + 20;
      set(E.text, { x: tx, y: ty });
      set(E.sub, { x: 0, y: (s === 'label' ? 10 : hh / 2) + 15 });
      set(E.top, { x: 0, y: -(s === 'label' ? 10 : hh / 2) - 11 });
    }

    applyData(it, n) {
      it.d = n;
      it.g.setAttribute('class', `nd ${it.shape} ${n.cls || ''}`);
      const E = it.el;
      const t = n.text == null ? '' : String(n.text);
      if (E.text.textContent !== t) E.text.textContent = t;
      const sub = n.sub == null ? '' : String(n.sub);
      if (E.sub.textContent !== sub) E.sub.textContent = sub;
      E.sub.setAttribute('class', 'sub' + (n.subBig ? ' big' : ''));
      const top = n.top == null ? '' : String(n.top);
      if (E.top.textContent !== top) E.top.textContent = top;
      E.top.setAttribute('class', 'top' + (n.topBig ? ' big' : ''));
    }

    makeEdge(e) {
      const g = svg('g', {}, this.gE);
      const p = svg('path', {}, g);
      const t = svg('text', {}, g);
      return { kind: 'edge', g, p, t, d: e };
    }

    // จุดบนขอบของโหนดที่หันไปทาง (tx, ty)
    anchor(it, tx, ty) {
      const c = it.cur, dx = tx - c.x, dy = ty - c.y;
      if (Math.abs(dx) < 1e-6 && Math.abs(dy) < 1e-6) return [c.x, c.y];
      if (it.shape === 'circle') {
        const L = Math.hypot(dx, dy), r = c.w / 2 + 1;
        return [c.x + dx / L * r, c.y + dy / L * r];
      }
      let hw = c.w / 2, hh = c.h / 2;
      if (it.shape === 'label') { hw = Math.max(hw, 14); hh = 11; }
      const s = Math.min(hw / Math.max(Math.abs(dx), 1e-6), hh / Math.max(Math.abs(dy), 1e-6));
      return [c.x + dx * s, c.y + dy * s];
    }

    drawEdge(it) {
      const e = it.d, A = this.items.get(e.from), B = this.items.get(e.to);
      if (!A || !B) { it.g.setAttribute('opacity', 0); return; }
      const a = A.cur, b = B.cur;
      const op = Math.min(it.cur.o, a.o, b.o);
      it.g.setAttribute('opacity', Math.max(0, op).toFixed(3));
      let d, lx, ly;
      let start = null;
      if (e.fs === 'r') start = [a.x + a.w / 2 - 12, a.y];
      else if (e.fs === 'l') start = [a.x - a.w / 2 + 11, a.y];
      if (e.dy != null) {
        // เส้นขนานแนวนอน (ใช้กับลิงก์ลิสต์สองทาง) — เลื่อนขึ้น/ลงจากแนวกลางโหนด
        const s = start ? [start[0], a.y + e.dy] : [a.x + (b.x >= a.x ? a.w / 2 : -a.w / 2), a.y + e.dy];
        const t = [b.x + (s[0] <= b.x ? -b.w / 2 : b.w / 2), b.y + e.dy];
        if (Math.abs(b.y - a.y) > 30) { const q = this.anchor(B, s[0], s[1]); t[0] = q[0]; t[1] = q[1]; }
        d = `M${s[0]},${s[1]} L${t[0]},${t[1]}`;
        lx = (s[0] + t[0]) / 2; ly = (s[1] + t[1]) / 2;
      } else if (e.via && e.via.length) {
        const v = e.via;
        const s = start || this.anchor(A, v[0][0], v[0][1]);
        const t = this.anchor(B, v[v.length - 1][0], v[v.length - 1][1]);
        d = `M${s[0]},${s[1]} ` + v.map(p => `L${p[0]},${p[1]}`).join(' ') + ` L${t[0]},${t[1]}`;
        const mid = v[Math.floor((v.length - 1) / 2)];
        lx = mid[0]; ly = mid[1];
      } else if (e.curve) {
        const sx = start ? start[0] : a.x, sy = start ? start[1] : a.y;
        const dx = b.x - sx, dy = b.y - sy, L = Math.hypot(dx, dy) || 1;
        const cx = (sx + b.x) / 2 + (-dy / L) * e.curve, cy = (sy + b.y) / 2 + (dx / L) * e.curve;
        const s = start || this.anchor(A, cx, cy);
        const t = this.anchor(B, cx, cy);
        d = `M${s[0]},${s[1]} Q${cx},${cy} ${t[0]},${t[1]}`;
        lx = 0.25 * s[0] + 0.5 * cx + 0.25 * t[0]; ly = 0.25 * s[1] + 0.5 * cy + 0.25 * t[1];
      } else {
        const s = start || this.anchor(A, b.x, b.y);
        const t = this.anchor(B, s[0], s[1]);
        d = `M${s[0]},${s[1]} L${t[0]},${t[1]}`;
        lx = (s[0] + t[0]) / 2; ly = (s[1] + t[1]) / 2;
      }
      it.p.setAttribute('d', d);
      if (e.label != null) { set(it.t, { x: lx + (e.lx || 0), y: ly + (e.ly || 0) }); it.t.textContent = e.label; }
      else it.t.textContent = '';
    }

    applyEdge(it, e) {
      it.d = e;
      const cls = e.cls || '';
      it.g.setAttribute('class', `edge ${cls}`);
      const mk = ['hl', 'act', 'done', 'err', 'new', 'ptr'].find(k => cls.split(' ').includes(k)) || '';
      if (e.dir === false) it.p.removeAttribute('marker-end');
      else it.p.setAttribute('marker-end', `url(#${this.mid(mk)})`);
    }

    render(frame, dur = 600) {
      if (reduceMotion) dur = Math.min(dur, 120);
      const seen = new Set();
      for (const n of frame.nodes || []) {
        seen.add(n.id);
        const shape = n.shape || 'rect';
        let it = this.items.get(n.id);
        const tgt = { x: n.x, y: n.y, w: n.w ?? (shape === 'circle' ? 46 : 54), h: n.h ?? 44, o: n.o ?? 1 };
        if (shape === 'label') { tgt.w = n.w ?? Math.max(28, String(n.text ?? '').length * 9); tgt.h = n.h ?? 22; }
        if (!it || it.kind !== 'node' || it.shape !== shape) {
          if (it) it.g.remove();
          it = this.makeNode(n);
          it.cur = Object.assign({}, tgt, n.enter || {}, { o: 0 });
          this.items.set(n.id, it);
        }
        it.dead = false;
        this.applyData(it, n);
        it.from = Object.assign({}, it.cur);
        it.to = tgt;
      }
      for (const e of frame.edges || []) {
        const id = 'e:' + (e.id || `${e.from}>${e.to}`);
        seen.add(id);
        let it = this.items.get(id);
        if (!it) { it = this.makeEdge(e); it.cur = { o: 0 }; this.items.set(id, it); }
        it.dead = false;
        this.applyEdge(it, e);
        it.from = { o: it.cur.o };
        it.to = { o: e.o ?? 1 };
      }
      for (const [id, it] of this.items) {
        if (!seen.has(id)) {
          it.dead = true;
          it.from = Object.assign({}, it.cur);
          it.to = Object.assign({}, it.cur, { o: 0 });
        }
      }
      cancelAnimationFrame(this.raf);
      const t0 = performance.now();
      const tick = now => {
        const t = dur > 0 ? Math.min(1, (now - t0) / dur) : 1;
        const k = ease(t);
        for (const it of this.items.values()) {
          for (const p in it.to) it.cur[p] = lerp(it.from[p] ?? it.to[p], it.to[p], k);
          if (it.kind === 'node') this.drawNode(it);
        }
        for (const it of this.items.values()) if (it.kind === 'edge') this.drawEdge(it);
        if (t < 1) this.raf = requestAnimationFrame(tick);
        else {
          for (const [id, it] of this.items) if (it.dead) { it.g.remove(); this.items.delete(id); }
        }
      };
      this.raf = requestAnimationFrame(tick);
    }
  }

  function set(el, attrs) { if (el) for (const k in attrs) el.setAttribute(k, attrs[k]); }

  /* =========================================================
     Player — ตัวควบคุมการเล่นแอนิเมชันทีละขั้น
     frame : {nodes, edges, msg, tone:'ok'|'err', line, vars, side, wait}
     ========================================================= */
  const SPEEDS = [['0.5', 'ช้า'], ['1', 'ปกติ'], ['1.6', 'เร็ว'], ['3', 'เร็วมาก']];

  class Player {
    constructor(root, opt = {}) {
      this.root = root;
      root.classList.add('viz');
      root.innerHTML = '';
      const title = opt.title || root.dataset.title || '';
      root.append(h('div', { class: 'viz-head' },
        h('span', { class: 'viz-badge' }, opt.badge || 'แอนิเมชัน'),
        h('span', { class: 'viz-title' }, title)));
      this.controls = h('div', { class: 'viz-controls' });
      root.append(this.controls);

      this.stageWrap = h('div', { class: 'viz-stage' });
      this.msg = h('div', { class: 'viz-msg', 'aria-live': 'polite' });
      this.main = h('div', { class: 'viz-main' }, this.stageWrap, this.msg);
      this.codeLang = opt.codeLang || 'python';
      this.codeTitleEl = h('span', null, opt.codeTitle || (this.codeLang === 'python' ? 'โค้ด (Python)' : `โค้ด ${this.codeLang.toUpperCase()}`));
      this.langBtn = h('button', { class: 'lang-toggle', type: 'button', title: 'สลับการแสดงโค้ดระหว่าง Python กับคำอธิบายภาษาไทย', onclick: () => Player.setThai(!Player.thai) });
      this.codeHead = h('h5', { class: 'code-head' }, this.codeTitleEl, LANGS[this.codeLang] && LANGS[this.codeLang].thai ? this.langBtn : null);
      this.codeBox = h('pre', { class: 'viz-code' });
      this.noteBox = h('div', { class: 'viz-note' });
      this.varsHead = h('h5', null, 'ตัวแปร');
      this.varsBox = h('div', { class: 'viz-vars' });
      this.sideHead = h('h5', null, opt.sideTitle || 'สถานะ');
      this.sideBox = h('div', { class: 'viz-side' });
      this.aside = h('div', { class: 'viz-aside' }, this.codeHead, this.codeBox, this.noteBox, this.varsHead, this.varsBox, this.sideHead, this.sideBox);
      this.body = h('div', { class: 'viz-body' }, this.main, this.aside);
      root.append(this.body);
      if (opt.noVars) { this.varsHead.remove(); this.varsBox.remove(); }
      if (!opt.side) { this.sideHead.remove(); this.sideBox.remove(); }
      if (opt.noAside) this.setAside(false);
      if (opt.stacked) this.body.classList.add('stacked');

      this.stage = new Stage(this.stageWrap, opt.w || 800, opt.h || 300);

      // แถบควบคุมการเล่น
      const B = (label, title, fn) => h('button', { class: 'btn', type: 'button', title, 'aria-label': title, onclick: fn }, label);
      this.bFirst = B('⏮', 'ไปขั้นแรก', () => { this.pause(); this.show(0); });
      this.bPrev = B('◀', 'ย้อนกลับหนึ่งขั้น', () => { this.pause(); this.show(this.i - 1); });
      this.bPlay = h('button', { class: 'btn primary', type: 'button', title: 'เล่น/หยุด', onclick: () => this.toggle() }, '▶ เล่น');
      this.bNext = B('▶', 'ถัดไปหนึ่งขั้น', () => { this.pause(); this.show(this.i + 1); });
      this.bLast = B('⏭', 'ไปขั้นสุดท้าย', () => { this.pause(); this.show(this.frames.length - 1); });
      this.range = h('input', { type: 'range', min: 0, max: 0, value: 0, 'aria-label': 'ตำแหน่งขั้นตอน' });
      this.range.addEventListener('input', () => { this.pause(); this.show(+this.range.value); });
      this.count = h('span', { class: 'count' }, '0 / 0');
      this.speedSel = h('select', { 'aria-label': 'ความเร็ว' }, SPEEDS.map(([v, l]) => h('option', { value: v, selected: v === '1' }, l)));
      this.speedSel.addEventListener('change', () => { this.speed = +this.speedSel.value; });
      this.playBar = h('div', { class: 'viz-play' }, this.bFirst, this.bPrev, this.bPlay, this.bNext, this.bLast, this.range, this.count, this.speedSel);
      root.append(this.playBar);
      if (opt.legend) {
        const L = { hl: 'กำลังเปรียบเทียบ/ตรวจสอบ', act: 'ตำแหน่งปัจจุบัน', done: 'เสร็จแล้ว/ถูกต้อง', err: 'สลับ/ผิดพลาด', new: 'ข้อมูลใหม่', piv: 'Pivot' };
        root.append(h('div', { class: 'legend' }, opt.legend.map(k => {
          const [cls, txt] = Array.isArray(k) ? k : [k, L[k]];
          return h('span', null, h('i', { class: cls }), txt);
        })));
      }

      this.frames = [];
      this.i = -1;
      this.speed = 1;
      this.timer = 0;
      this.playing = false;
      this.lines = [];
      this.src = [];
      Player.all.push(this);
    }

    setAside(on) { this.aside.style.display = on ? '' : 'none'; this.body.classList.toggle('no-aside', !on); }

    setCode(lines, title) {
      this.src = lines || [];
      if (title) this.codeTitleEl.textContent = title;
      this.renderCode();
    }
    renderCode() {
      const L = LANGS[this.codeLang] || {};
      const thai = Player.thai && !!L.thai;
      this.codeBox.innerHTML = '';
      this.codeBox.classList.toggle('thai', thai);
      this.lines = this.src.map((src, i) => {
        const ln = thai
          ? h('span', { class: 'ln', 'data-n': i + 1, title: src.trim() }, L.thai(src) || ' ')
          : h('span', { class: 'ln', 'data-n': i + 1, html: hlCode(src, this.codeLang) || ' ', title: L.stmt ? L.stmt(src) : null });
        this.codeBox.append(ln);
        return ln;
      });
      this.langBtn.textContent = thai ? '💻 ดูโค้ดจริง' : '🇹🇭 แปลเป็นภาษาไทย';
      const has = this.lines.length > 0;
      this.codeHead.style.display = has ? '' : 'none';
      this.codeBox.style.display = has ? '' : 'none';
      this.markLines();
    }
    markLines() {
      const on = this.onLines || new Set();
      this.lines.forEach((ln, k) => ln.classList.toggle('on', on.has(k + 1)));
      const first = [...on].sort((a, b) => a - b)[0];
      const src = first && this.src[first - 1];
      const L = LANGS[this.codeLang] || {};
      if (src && L.stmt && src.trim() && L.stmt(src)) {
        const thai = Player.thai && L.thai;
        this.noteBox.innerHTML = thai
          ? `<b>โค้ดบรรทัด ${first}:</b> <code>${esc(src.trim())}</code>`
          : `<b>📖 บรรทัด ${first} หมายถึง:</b> ${esc(L.stmt(src))}`;
        this.noteBox.style.display = '';
      } else this.noteBox.style.display = 'none';
    }

    load(frames, autoplay = true) {
      this.pause();
      this.frames = frames;
      this.range.max = Math.max(0, frames.length - 1);
      if (!frames.length) return;
      if (autoplay && frames.length > 1) { this.show(0); this.play(); }
      else this.show(frames.length - 1);
    }

    // แสดงเฟรมเดียวทันที (ใช้แสดงสถานะเริ่มต้นหรือข้อความแจ้งเตือน)
    still(frame) { this.load([frame], false); }

    show(i, dur) {
      if (!this.frames.length) return;
      i = Math.max(0, Math.min(this.frames.length - 1, i));
      const f = this.frames[i];
      this.i = i;
      const d = dur ?? Math.max(250, 650 / this.speed);
      this.stage.render(f, d);
      this.msg.innerHTML = '<span>' + (f.msg || '') + '</span>';
      this.msg.className = 'viz-msg' + (f.tone ? ' ' + f.tone : '');
      const on = new Set([].concat(f.line ?? []));
      this.onLines = on;
      this.markLines();
      const cur = this.lines.find((ln, k) => on.has(k + 1));
      if (cur && this.codeBox.scrollHeight > this.codeBox.clientHeight) cur.scrollIntoView({ block: 'nearest' });
      this.varsBox.innerHTML = '';
      if (f.vars) for (const k in f.vars) {
        this.varsBox.append(h('span', { class: 'var' }, h('b', null, k), ' = ', fmt(f.vars[k])));
      }
      if (f.side != null) {
        if (typeof f.side === 'string') this.sideBox.innerHTML = f.side;
        else { this.sideBox.innerHTML = ''; this.sideBox.append(f.side); }
      }
      this.range.value = i;
      this.count.textContent = `${i + 1} / ${this.frames.length}`;
      this.bPrev.disabled = i === 0;
      this.bFirst.disabled = i === 0;
      this.bNext.disabled = i === this.frames.length - 1;
      this.bLast.disabled = i === this.frames.length - 1;
    }

    play() {
      if (this.i >= this.frames.length - 1) this.show(0);
      this.playing = true;
      this.bPlay.textContent = '⏸ หยุด';
      this.schedule();
    }
    schedule() {
      clearTimeout(this.timer);
      const f = this.frames[this.i] || {};
      const wait = (f.wait || 1100) / this.speed;
      this.timer = setTimeout(() => {
        if (!this.playing) return;
        if (this.i < this.frames.length - 1) { this.show(this.i + 1); this.schedule(); }
        else this.pause();
      }, wait);
    }
    pause() {
      this.playing = false;
      clearTimeout(this.timer);
      this.bPlay.textContent = '▶ เล่น';
    }
    toggle() { this.playing ? this.pause() : this.play(); }
  }

  Player.all = [];
  Player.thai = false;
  try { Player.thai = localStorage.getItem('itc-thai') === '1'; } catch (e) { /* ไม่เป็นไร */ }
  Player.setThai = v => {
    Player.thai = v;
    try { localStorage.setItem('itc-thai', v ? '1' : '0'); } catch (e) { /* ไม่เป็นไร */ }
    Player.all.forEach(p => p.renderCode());
    document.dispatchEvent(new CustomEvent('itc-thai', { detail: v }));
  };

  function fmt(v) {
    if (v === null || v === undefined) return 'None';
    if (Array.isArray(v)) return '[' + v.map(x => (typeof x === 'string' ? `'${x}'` : fmt(x))).join(', ') + ']';
    if (typeof v === 'boolean') return v ? 'True' : 'False';
    return String(v);
  }

  /* ---------- ตัวช่วยสร้างปุ่ม/ช่องกรอก ---------- */
  const ui = {
    btn(label, onclick, cls = '') { return h('button', { class: 'btn ' + cls, type: 'button', onclick }, label); },
    input(ph, w = 80, val = '') {
      const i = h('input', { type: 'text', placeholder: ph, value: val, 'aria-label': ph });
      i.style.width = w + 'px';
      return i;
    },
    select(opts, onchange, val) {
      const s = h('select', null, opts.map(([v, l]) => h('option', { value: v, selected: String(v) === String(val) }, l)));
      if (onchange) s.addEventListener('change', () => onchange(s.value));
      return s;
    },
    label(t) { return h('label', { class: 'lbl' }, t); },
    group(...els) { return h('span', { class: 'ctl-group' }, els); },
    sep() { return h('span', { class: 'ctl-sep' }); },
    num(inp) { const v = parseInt(String(inp.value).trim(), 10); return Number.isFinite(v) ? v : NaN; },
    onEnter(inp, fn) { inp.addEventListener('keydown', e => { if (e.key === 'Enter') fn(); }); }
  };

  /* ---------- ระบบลงทะเบียนแอนิเมชัน ---------- */
  const registry = {};
  function register(name, fn) { registry[name] = fn; }
  function initAll(scope = document) {
    scope.querySelectorAll('[data-viz]').forEach(el => {
      if (el.dataset.ready) return;
      const fn = registry[el.dataset.viz];
      if (!fn) { el.textContent = 'ไม่พบแอนิเมชัน: ' + el.dataset.viz; return; }
      el.dataset.ready = '1';
      try { fn(el, el.dataset); } catch (err) { console.error(err); el.textContent = 'เกิดข้อผิดพลาดในการโหลดแอนิเมชัน'; }
    });
  }

  global.DSA = { svg, h, Stage, Player, ui, uid, rand, esc, fmt, highlightPy, toThai, tStmt, splitTop, stripComment, LANGS, addLang, hlCode, register, initAll, registry };
})(window);
