/* =========================================================
   viz-web.js — แอนิเมชันพื้นฐานสำหรับวิชาการพัฒนาเว็บแอปพลิเคชัน
   playground | steps | clientserver | phptrace | boxmodel
   ========================================================= */
(function () {
  'use strict';
  const { Player, ui, uid, h, register, esc } = DSA;

  const card = (root, badge, title) => {
    root.classList.add('viz');
    const head = h('div', { class: 'viz-head' }, h('span', { class: 'viz-badge' }, badge), h('span', { class: 'viz-title' }, title));
    root.prepend(head);
    return head;
  };

  /* ---------------------------------------------------------
     1) Playground — แก้โค้ด HTML/CSS/JS แล้วเห็นผลทันที
     <div data-viz="playground" data-title="..."><textarea class="pg-src">...</textarea></div>
     --------------------------------------------------------- */
  const FORM_JS = `<script>document.addEventListener('submit',function(e){if(e.defaultPrevented)return;e.preventDefault();var f=e.target,fd=new FormData(f),m=(f.getAttribute('method')||'get').toUpperCase(),rows='';fd.forEach(function(v,k){rows+='<tr><td style="padding:3px 8px"><b>'+k+'</b></td><td style="padding:3px 8px">'+(typeof v==='object'&&v&&'name' in v?('ไฟล์: '+v.name+' ('+v.size+' ไบต์)'):String(v).replace(/</g,'&lt;'))+'</td></tr>'});var q=[];fd.forEach(function(v,k){q.push(encodeURIComponent(k)+'='+encodeURIComponent(typeof v==='string'?v:v.name))});var d=document.createElement('div');d.style.cssText='position:fixed;left:10px;right:10px;bottom:10px;background:#fff;color:#111;border:2px solid #2a62d6;border-radius:10px;padding:10px 14px;font:14px sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.25);z-index:99999';d.innerHTML='<b>📨 จำลองการส่งฟอร์มไปที่ '+(f.getAttribute('action')||'(หน้าเดิม)')+' ด้วยวิธี '+m+'</b><table border=1 style="margin:6px 0;border-collapse:collapse">'+(rows||'<tr><td>(ไม่มีข้อมูล — ช่องกรอกต้องมี name)</td></tr>')+'</table><div style="color:#555">'+(m==='GET'?'ข้อมูลจะต่อท้าย URL: <code>?'+q.join('&amp;')+'</code>':'ข้อมูลอยู่ในเนื้อหาของคำขอ (ไม่แสดงใน URL) — PHP อ่านได้จาก $_POST')+'</div><button style="margin-top:6px" onclick="this.parentNode.remove()">ปิด</button>';document.body.appendChild(d)});<\/script>`;

  register('playground', root => {
    const srcEl = root.querySelector('.pg-src');
    const initial = (srcEl ? srcEl.value : '').replace(/^\n/, '').replace(/\s+$/, '') + '\n';
    root.innerHTML = '';
    card(root, 'ลองแก้โค้ด', root.dataset.title || 'ห้องทดลองโค้ด');
    const ta = h('textarea', { class: 'pg-editor', spellcheck: 'false', 'aria-label': 'แก้ไขโค้ด' });
    ta.value = initial;
    const frame = h('iframe', { class: 'pg-frame', sandbox: 'allow-scripts allow-forms allow-modals', title: 'ผลลัพธ์' });
    const frameWrap = h('div', { class: 'pg-frame-wrap' }, frame);
    const run = () => { frame.srcdoc = ta.value.replace(/<\/body>/i, FORM_JS + '</body>') + (/<\/body>/i.test(ta.value) ? '' : FORM_JS); };
    let tmr = 0;
    ta.addEventListener('input', () => { clearTimeout(tmr); tmr = setTimeout(run, 500); });
    ta.addEventListener('keydown', e => {
      if (e.key === 'Tab') { e.preventDefault(); const s = ta.selectionStart; ta.setRangeText('  ', s, ta.selectionEnd, 'end'); }
    });
    const devBtns = [['📱 มือถือ', '375px'], ['📲 แท็บเล็ต', '768px'], ['💻 คอมพิวเตอร์', '100%']].map(([l, w]) => {
      const b = ui.btn(l, () => { frameWrap.style.width = w; devBtns.forEach(x => x.classList.remove('primary')); b.classList.add('primary'); });
      return b;
    });
    devBtns[2].classList.add('primary');
    const controls = h('div', { class: 'viz-controls' },
      ui.btn('▶ รันโค้ด', run, 'primary'), ui.btn('↺ คืนค่าเริ่มต้น', () => { ta.value = initial; run(); }), ui.sep(), ...devBtns);
    const h0 = root.dataset.height || 320;
    ta.style.minHeight = h0 + 'px'; frame.style.height = h0 + 'px';
    root.append(controls, h('div', { class: 'pg-body' },
      h('div', { class: 'pg-pane' }, h('div', { class: 'pg-label' }, '✏️ โค้ด (แก้ไขได้)'), ta),
      h('div', { class: 'pg-pane pg-out' }, h('div', { class: 'pg-label' }, '👀 ผลลัพธ์บนเบราว์เซอร์'), h('div', { class: 'pg-stage' }, frameWrap))));
    run();
  });

  /* ---------------------------------------------------------
     2) Steps — สไลด์ทีละขั้น จาก <div class="step" data-title="..."> ภายใน
     --------------------------------------------------------- */
  register('steps', root => {
    const steps = [...root.querySelectorAll(':scope > .step')];
    root.classList.add('steps-viz');
    card(root, root.dataset.badge || 'ทีละขั้น', root.dataset.title || '');
    const body = h('div', { class: 'steps-body' });
    steps.forEach((s, i) => { s.prepend(h('div', { class: 'step-title' }, `ขั้นที่ ${i + 1}: ${s.dataset.title || ''}`)); body.append(s); });
    const dots = h('div', { class: 'step-dots' });
    let cur = 0;
    const prev = ui.btn('◀ ก่อนหน้า', () => go(cur - 1)), next = ui.btn('ถัดไป ▶', () => go(cur + 1), 'primary');
    const count = h('span', { class: 'count' });
    steps.forEach((s, i) => dots.append(h('button', { class: 'dot', type: 'button', 'aria-label': `ขั้นที่ ${i + 1}`, onclick: () => go(i) })));
    function go(i) {
      cur = Math.max(0, Math.min(steps.length - 1, i));
      steps.forEach((s, k) => s.classList.toggle('on', k === cur));
      [...dots.children].forEach((d, k) => d.classList.toggle('on', k === cur));
      prev.disabled = cur === 0; next.disabled = cur === steps.length - 1;
      count.textContent = `${cur + 1} / ${steps.length}`;
    }
    root.append(body, h('div', { class: 'viz-play' }, prev, dots, count, next));
    go(0);
  });

  /* ---------------------------------------------------------
     3) Client–Server — เว็บแบบ Static กับ Dynamic ทำงานอย่างไร
     --------------------------------------------------------- */
  register('clientserver', root => {
    const P = new Player(root, { w: 900, h: 330, title: 'การทำงานของเว็บแอปพลิเคชันแบบไคลเอนต์–เซิร์ฟเวอร์', stacked: true, side: true, sideTitle: 'ข้อความ HTTP', noVars: true, codeLang: 'php', legend: [['act', 'ส่วนที่กำลังทำงาน'], ['new', 'ข้อมูลที่ส่ง']] });
    const B = [120, 175], S = [470, 175], D = [790, 175];
    function scene(o) {
      const n = [
        { id: 'br', x: B[0], y: B[1], w: 210, h: 250, shape: 'area', text: '🌐 เบราว์เซอร์ (Client)', cls: o.act === 'br' ? 'act' : '' },
        { id: 'url', x: B[0], y: 92, w: 186, h: 30, text: o.url || '', cls: 'sm th' },
        { id: 'screen', x: B[0], y: 200, w: 186, h: 130, text: o.screen || '', cls: 'th ' + (o.screenCls || 'slot') },
        { id: 'sv', x: S[0], y: S[1], w: 290, h: 250, shape: 'area', text: '🖥️ เว็บเซิร์ฟเวอร์ (Apache)', cls: o.act === 'sv' ? 'act' : '' },
        { id: 'file', x: S[0], y: 110, w: 240, h: 40, text: o.file || '📄 ไฟล์ในโฟลเดอร์ htdocs', cls: 'th sm ' + (o.fileCls || '') },
        { id: 'php', x: S[0], y: 200, w: 240, h: 54, text: '⚙️ PHP Engine (ประมวลผลโค้ด)', cls: 'th sm ' + (o.phpCls || (o.mode === 'static' ? 'slot' : '')) },
        { id: 'db', x: D[0], y: D[1], w: 170, h: 120, shape: 'area', text: '🗄️ ฐานข้อมูล MySQL', cls: o.act === 'db' ? 'act' : (o.mode === 'static' ? 'dim' : '') },
        { id: 'tbl', x: D[0], y: 195, w: 130, h: 40, text: 'ตาราง products', cls: 'th sm ' + (o.dbCls || '') }
      ];
      if (o.pkt) n.push({ id: 'pkt', x: o.pkt[0], y: o.pkt[1], w: 150, h: 36, text: o.pktText, cls: 'new th sm', enter: o.pktFrom ? { x: o.pktFrom[0], y: o.pktFrom[1] } : undefined });
      const e = [{ id: 'net', from: 'br', to: 'sv', dir: false, cls: 'thin dash', label: 'อินเทอร์เน็ต' }, { id: 'link', from: 'php', to: 'db', dir: false, cls: 'thin dash' + (o.mode === 'static' ? ' dim' : '') }];
      return { nodes: n, edges: e };
    }
    const REQ = (path) => `<div class="cap">คำขอ (Request)</div><div class="term">GET ${path} HTTP/1.1\nHost: shop.local\nUser-Agent: Chrome</div>`;
    const RES = (body) => `<div class="cap">คำขอ (Request)</div><div class="term">GET … HTTP/1.1</div><div class="cap" style="margin-top:8px">คำตอบ (Response)</div><div class="term">HTTP/1.1 200 OK\nContent-Type: text/html; charset=UTF-8\n\n${esc(body)}</div>`;
    const PHPCODE = ['<?php', 'require "db.php";', '$rows = $conn->query("SELECT name, price FROM products")->fetch_all(MYSQLI_ASSOC);', '?>', '<h1>สินค้าวันนี้</h1>', '<?php foreach ($rows as $r): ?>', '  <p><?= $r["name"] ?> <?= $r["price"] ?> บาท</p>', '<?php endforeach; ?>'];
    const HTMLCODE = ['<!DOCTYPE html>', '<html>', '<body>', '  <h1>เกี่ยวกับร้านเรา</h1>', '  <p>เปิดทุกวัน 8.00 – 17.00 น.</p>', '</body>', '</html>'];
    function run(mode) {
      const F = [];
      const st = mode === 'static';
      const url = st ? 'shop.local/about.html' : 'shop.local/products.php';
      P.setCode(st ? HTMLCODE : PHPCODE, st ? 'ไฟล์ about.html (เขียนไว้ล่วงหน้า)' : 'ไฟล์ products.php');
      P.codeLang = st ? 'html' : 'php'; P.renderCode();
      const rec = (o, msg, side, line, tone) => F.push(Object.assign(scene(Object.assign({ mode, url }, o)), { msg, side, line, tone }));
      rec({ act: 'br' }, `ผู้ใช้พิมพ์ URL <b>${url}</b> แล้วกด Enter`, '');
      rec({ act: 'br', pkt: [B[0], 290], pktText: '📨 HTTP Request' }, 'เบราว์เซอร์สร้าง <b>คำขอ (Request)</b> ระบุว่าต้องการไฟล์ใด', REQ(st ? '/about.html' : '/products.php'));
      rec({ pkt: [S[0], 290], pktFrom: [B[0], 290], pktText: '📨 HTTP Request' }, 'คำขอเดินทางผ่านอินเทอร์เน็ตไปถึงเว็บเซิร์ฟเวอร์', REQ(st ? '/about.html' : '/products.php'));
      if (st) {
        rec({ act: 'sv', file: '📄 about.html', fileCls: 'act' }, 'เซิร์ฟเวอร์พบไฟล์ <b>.html</b> ซึ่งเป็นไฟล์สำเร็จรูป จึง <b>ส่งกลับไปตามที่เขียนไว้ทันที</b> ไม่ต้องประมวลผล', REQ('/about.html'), [1, 2, 3, 4, 5, 6, 7]);
        rec({ pkt: [B[0], 290], pktFrom: [S[0], 290], pktText: '📦 HTML (เหมือนเดิมทุกครั้ง)' }, 'ส่ง <b>คำตอบ (Response)</b> กลับไปที่เบราว์เซอร์', RES(HTMLCODE.join('\n')));
        rec({ act: 'br', screen: 'เกี่ยวกับร้านเรา', screenCls: 'done' }, '<b>เว็บไซต์แบบสถิต (Static)</b>: ทุกคนที่เปิดจะเห็นเนื้อหาเหมือนกันเสมอ ถ้าจะเปลี่ยนเนื้อหาต้องแก้ไฟล์เอง', RES(HTMLCODE.join('\n')), null, 'ok');
      } else {
        rec({ act: 'sv', file: '📄 products.php', fileCls: 'act' }, 'เซิร์ฟเวอร์พบไฟล์ <b>.php</b> จึงส่งให้ <b>PHP Engine</b> ประมวลผลก่อน', REQ('/products.php'), 1);
        rec({ act: 'sv', file: '📄 products.php', phpCls: 'act' }, 'PHP ทำงานทีละบรรทัด — เชื่อมต่อฐานข้อมูล', REQ('/products.php'), 2);
        rec({ act: 'db', phpCls: 'act', dbCls: 'hl', pkt: [D[0], 290], pktFrom: [S[0], 200], pktText: '🔎 SQL: SELECT ...' }, 'PHP ส่งคำสั่ง <b>SQL</b> ไปขอข้อมูลสินค้าจากฐานข้อมูล', REQ('/products.php'), 3);
        rec({ act: 'db', phpCls: 'act', dbCls: 'done', pkt: [S[0], 290], pktFrom: [D[0], 290], pktText: '📋 ข้อมูล 3 แถว' }, 'ฐานข้อมูลส่งข้อมูลสินค้ากลับมาให้ PHP', REQ('/products.php'), 3);
        rec({ act: 'sv', phpCls: 'act' }, 'PHP นำข้อมูลมา <b>สร้างเป็นโค้ด HTML</b> (วนซ้ำสร้างย่อหน้าละ 1 สินค้า)', REQ('/products.php'), [5, 6, 7, 8]);
        const body = '<h1>สินค้าวันนี้</h1>\n<p>ข้าวมันไก่ 45 บาท</p>\n<p>ชาเย็น 25 บาท</p>\n<p>ขนมปัง 15 บาท</p>';
        rec({ pkt: [B[0], 290], pktFrom: [S[0], 290], pktText: '📦 HTML ที่สร้างใหม่' }, 'ส่ง <b>เฉพาะ HTML ผลลัพธ์</b> กลับไป — ผู้ใช้จะไม่เห็นโค้ด PHP เลย', RES(body));
        rec({ act: 'br', screen: 'สินค้าวันนี้ (3 รายการ)', screenCls: 'done' }, '<b>เว็บแอปพลิเคชันแบบพลวัต (Dynamic)</b>: เนื้อหาสร้างใหม่ทุกครั้งจากฐานข้อมูล เพิ่มสินค้าในฐานข้อมูลแล้วหน้าเว็บเปลี่ยนตามทันที', RES(body), null, 'ok');
      }
      P.load(F);
    }
    P.controls.append(ui.btn('▶ เปิดหน้าเว็บแบบ Static (.html)', () => run('static')), ui.btn('▶ เปิดเว็บแอปแบบ Dynamic (.php)', () => run('dynamic'), 'primary'));
    P.setCode(PHPCODE, 'ไฟล์ products.php');
    P.still(Object.assign(scene({ mode: 'dynamic', url: '' }), { msg: 'เลือกปุ่มด้านบนเพื่อเปรียบเทียบเส้นทางของข้อมูลระหว่างเว็บแบบ Static และ Dynamic', side: '' }));
  });

  /* ---------------------------------------------------------
     4) phptrace — PHP ทำงานทีละบรรทัด (กล่องตัวแปร + HTML ที่สร้าง)
     --------------------------------------------------------- */
  const showV = v => (v === null || v === undefined ? 'null' : v === true ? 'true' : v === false ? 'false' : typeof v === 'string' ? `"${v}"` : String(Math.round(v * 100) / 100));
  const typeV = v => (v === null ? 'null' : typeof v === 'string' ? 'string' : typeof v === 'boolean' ? 'bool' : typeof v === 'number' ? (Number.isInteger(v) ? 'int' : 'float') : v && v.arr ? 'array' : 'อ้างอิง');
  function phpScene(st, marks) {
    const nodes = [], edges = [];
    const AW = 560, ROW = 64;
    let y = 10;
    st.frames.forEach((fr, fi) => {
      const n = fr.vars.length, hh = 46 + Math.max(1, n) * ROW;
      nodes.push({ id: 'fr' + fi + fr.name, x: 14 + AW / 2, y: y + hh / 2, w: AW, h: hh, shape: 'area', text: fr.name, cls: fi ? 'act' : '', enter: fi ? { x: 14 + AW / 2 + 40 } : undefined });
      fr.vars.forEach(([name, v], k) => {
        const vy = y + 62 + k * ROW, key = fi + ':' + name;
        nodes.push({ id: 'n' + key, x: 72, y: vy, shape: 'label', text: name, cls: 'big', sub: typeV(v) });
        if (v && v.arr) {
          v.arr.forEach((e, j) => {
            const t = showV(e.v), w = Math.max(56, t.length * 10 + 18);
            const x = 150 + (v.arr.slice(0, j).reduce((s, q) => s + Math.max(56, showV(q.v).length * 10 + 18) + 6, 0)) + w / 2;
            nodes.push({ id: e.id, x, y: vy, w, h: 38, text: t, sub: v.assoc ? `"${e.k}"` : `[${j}]`, cls: (marks.get(e.id) || '') + (typeof e.v === 'string' ? ' th' : '') });
          });
          if (!v.arr.length) nodes.push({ id: 'v' + key, x: 180, y: vy, w: 60, h: 38, text: '[ ]', cls: marks.get(key) || '' });
        } else if (v && v.alias) {
          nodes.push({ id: 'v' + key, x: 170, y: vy, w: 40, h: 36, text: '●', cls: marks.get(key) || '' });
          edges.push({ id: 'al' + key, from: 'v' + key, to: 'v' + v.alias, cls: 'ptr', curve: 50 });
        } else {
          const t = showV(v), w = Math.max(84, t.length * 10 + 26);
          nodes.push({ id: 'v' + key, x: 140 + w / 2, y: vy, w, h: 38, text: t, cls: (marks.get(key) || '') + (typeof v === 'string' ? ' th' : '') });
        }
      });
      if (!n) nodes.push({ id: 'empty' + fi, x: 14 + AW / 2, y: y + 70, shape: 'label', text: '(ยังไม่มีตัวแปร)', cls: 'th' });
      y += hh + 12;
    });
    return { nodes, edges, H: y };
  }
  function phpTracer() {
    const st = { frames: [{ name: 'ตัวแปรในสคริปต์หลัก', vars: [] }], out: '' };
    const F = []; let marks = new Map();
    const top = () => st.frames[st.frames.length - 1];
    const api = {
      st,
      set(name, v, cls = 'hl', fi) {
        fi = fi ?? st.frames.length - 1;
        const fr = st.frames[fi], f = fr.vars.find(x => x[0] === name);
        if (f) f[1] = v; else fr.vars.push([name, v]);
        marks.set(fi + ':' + name, cls);
      },
      get(name, fi) { const fr = st.frames[fi ?? st.frames.length - 1]; const f = fr.vars.find(x => x[0] === name); return f && f[1]; },
      arr(vals, assoc) { return { arr: assoc ? Object.entries(vals).map(([k, v]) => ({ id: uid('e'), k, v })) : vals.map(v => ({ id: uid('e'), v })), assoc: !!assoc }; },
      mark(id, cls) { marks.set(id, cls); },
      echo(html) { st.out += html; },
      call(name) { st.frames.push({ name, vars: [] }); },
      ret() { st.frames.pop(); },
      step(line, msg, tone) {
        const s = phpScene(st, marks);
        const side = `<div class="cap">HTML ที่ PHP สร้าง (ส่งให้เบราว์เซอร์)</div><div class="term">${esc(st.out) || '&nbsp;'}</div><div class="cap" style="margin-top:8px">เบราว์เซอร์แสดงผล</div><div class="php-render">${st.out || '<span style="color:var(--muted)">(ยังไม่มีผลลัพธ์)</span>'}</div>`;
        F.push(Object.assign(s, { line, msg, tone, side }));
        marks = new Map();
      },
      frames: F
    };
    return api;
  }
  const PHPEX = {
    echo: {
      title: 'ตัวแปรและคำสั่ง echo',
      code: () => ['<?php', '$name = "สมชาย";', '$age = 17;', '$age = $age + 1;', 'echo "<h3>สวัสดี $name</h3>";', 'echo "<p>ปีหน้าอายุ " . $age . " ปี</p>";', '?>'],
      run(T) {
        T.step(1, '<code>&lt;?php</code> บอกเซิร์ฟเวอร์ว่า <b>เริ่มโค้ด PHP</b> — โค้ดนี้ทำงานที่เซิร์ฟเวอร์ ผู้ใช้จะไม่เห็น');
        T.set('$name', 'สมชาย'); T.step(2, 'ตัวแปร PHP <b>ขึ้นต้นด้วย $ เสมอ</b> และทุกคำสั่งต้องจบด้วย <b>;</b> (ต่างจาก Python)');
        T.set('$age', 17); T.step(3, 'เก็บจำนวนเต็ม 17 ไว้ใน $age — PHP รู้ชนิดข้อมูลเองอัตโนมัติ');
        T.set('$age', 18); T.step(4, 'คำนวณด้านขวาก่อน 17 + 1 = 18 แล้วเก็บทับลงใน $age');
        T.echo('<h3>สวัสดี สมชาย</h3>'); T.step(5, '<code>echo</code> คือการ <b>เขียน HTML ส่งออกไป</b> — ในเครื่องหมาย " " ตัวแปรจะถูกแทนด้วยค่าจริง ($name → สมชาย)');
        T.echo('<p>ปีหน้าอายุ 18 ปี</p>'); T.step(6, 'เครื่องหมายจุด <code>.</code> ใช้ <b>ต่อข้อความ</b> (Python ใช้ +)');
        T.step(7, 'จบโค้ด PHP — เซิร์ฟเวอร์ส่งเฉพาะ HTML ด้านขวาไปให้เบราว์เซอร์', 'ok');
      }
    },
    ifelse: {
      title: 'การตัดสินใจด้วย if / elseif / else',
      param: { label: 'คะแนน', def: 74 },
      code: p => ['<?php', `$score = ${p};`, 'if ($score >= 80) {', '    $grade = "A";', '} elseif ($score >= 70) {', '    $grade = "B";', '} elseif ($score >= 50) {', '    $grade = "C";', '} else {', '    $grade = "F";', '}', 'echo "<p>คะแนน $score ได้เกรด <b>$grade</b></p>";'],
      run(T, p) {
        T.set('$score', p); T.step(2, `เก็บคะแนน ${p}`);
        const C = [[80, 'A', 3, 4], [70, 'B', 5, 6], [50, 'C', 7, 8]];
        let g = null;
        for (const [c, gr, l, b] of C) {
          const ok = p >= c;
          T.step(l, `ตรวจ ${p} >= ${c} ? → <b>${ok ? 'จริง' : 'เท็จ'}</b> — PHP ใช้ <b>วงเล็บ ( )</b> ครอบเงื่อนไข และ <b>{ }</b> ครอบคำสั่งข้างใน`);
          if (ok) { g = gr; T.set('$grade', gr); T.step(b, `$grade = "${gr}" แล้วข้ามเงื่อนไขที่เหลือ`); break; }
        }
        if (!g) { T.step(9, 'ทุกเงื่อนไขเป็นเท็จ ไปที่ else'); g = 'F'; T.set('$grade', 'F'); T.step(10, '$grade = "F"'); }
        T.echo(`<p>คะแนน ${p} ได้เกรด <b>${g}</b></p>`); T.step(12, 'สร้าง HTML แสดงผลเกรด — ลองเปลี่ยนคะแนนแล้วรันใหม่', 'ok');
      }
    },
    loop: {
      title: 'ใช้ลูป for สร้างตาราง HTML',
      param: { label: 'แม่', def: 3, min: 2, max: 12 },
      code: p => ['<?php', `$n = ${p};`, 'echo "<table border=\'1\'>";', 'for ($i = 1; $i <= 4; $i++) {', '    $result = $n * $i;', '    echo "<tr><td>$n x $i</td><td>$result</td></tr>";', '}', 'echo "</table>";'],
      run(T, p) {
        T.set('$n', p); T.step(2, `สูตรคูณแม่ ${p}`);
        T.echo("<table border='1'>"); T.step(3, 'เริ่มเขียนแท็กเปิดตาราง');
        for (let i = 1; i <= 4; i++) {
          T.set('$i', i); T.step(4, i === 1 ? '<code>for ($i = 1; $i &lt;= 4; $i++)</code> — เริ่ม $i = 1, ทำซ้ำขณะ $i ≤ 4, จบแต่ละรอบเพิ่ม $i ทีละ 1' : `รอบที่ ${i}: $i = ${i} (ยัง ≤ 4 ทำต่อ)`);
          T.set('$result', p * i); T.step(5, `$result = ${p} × ${i} = ${p * i}`);
          T.echo(`<tr><td>${p} x ${i}</td><td>${p * i}</td></tr>`); T.step(6, 'สร้างแถวของตารางเพิ่ม 1 แถว');
        }
        T.set('$i', 5); T.step(4, '$i = 5 ไม่ ≤ 4 แล้ว ออกจากลูป');
        T.echo('</table>'); T.step(8, 'ปิดตาราง — เขียนโค้ดแค่ 1 บรรทัด แต่ได้ HTML หลายแถว นี่คือพลังของภาษาฝั่งเซิร์ฟเวอร์', 'ok');
      }
    },
    array: {
      title: 'อาร์เรย์และ foreach',
      code: () => ['<?php', '$fruits = ["ส้ม", "มะม่วง"];', '$fruits[] = "กล้วย";', '$student = ["id" => "66001", "name" => "สมชาย"];', 'echo "<p>นักเรียน: " . $student["name"] . "</p>";', 'echo "<ul>";', 'foreach ($fruits as $f) {', '    echo "<li>$f</li>";', '}', 'echo "</ul>";'],
      run(T) {
        const A = T.arr(['ส้ม', 'มะม่วง']);
        T.set('$fruits', A); T.step(2, '<b>อาร์เรย์แบบมีลำดับ (Indexed)</b> — index เริ่มที่ 0 เหมือนลิสต์ใน Python');
        const e = { id: uid('e'), v: 'กล้วย' }; A.arr.push(e); T.mark(e.id, 'new'); T.step(3, '<code>$fruits[] = ...</code> คือการเพิ่มข้อมูล <b>ต่อท้าย</b> อาร์เรย์');
        T.set('$student', T.arr({ id: '66001', name: 'สมชาย' }, true)); T.step(4, '<b>อาร์เรย์แบบกำหนดคีย์ (Associative)</b> — ใช้ <code>"คีย์" =&gt; ค่า</code> คล้าย dict ใน Python (ข้อมูลจากฟอร์มและฐานข้อมูลจะอยู่ในรูปแบบนี้)');
        T.mark(T.get('$student').arr[1].id, 'act'); T.echo('<p>นักเรียน: สมชาย</p>'); T.step(5, 'เข้าถึงข้อมูลด้วยคีย์ $student["name"]');
        T.echo('<ul>'); T.step(6, 'เริ่มรายการ');
        A.arr.forEach((x, k) => { T.set('$f', x.v); T.mark(x.id, 'act'); T.step(7, `foreach หยิบข้อมูลตัวที่ ${k + 1} ("${x.v}") มาไว้ใน $f`); T.echo(`<li>${x.v}</li>`); T.mark(x.id, 'act'); T.step(8, 'สร้างรายการ &lt;li&gt;'); });
        T.echo('</ul>'); T.step(10, 'foreach วนครบทุกตัวโดยไม่ต้องรู้จำนวนข้อมูล', 'ok');
      }
    },
    func: {
      title: 'การสร้างและเรียกใช้ฟังก์ชัน',
      code: () => ['<?php', 'function vat($price, $rate = 0.07) {', '    $tax = $price * $rate;', '    return $price + $tax;', '}', '$total = vat(100);', 'echo "<p>รวม $total บาท</p>";', '$total2 = vat(200, 0.1);', 'echo "<p>รวม $total2 บาท</p>";'],
      run(T) {
        T.step(2, 'สร้างฟังก์ชัน vat — <code>$rate = 0.07</code> คือ <b>ค่าเริ่มต้น</b> ถ้าไม่ส่งมาจะใช้ 0.07');
        [[100, 0.07, '$total', 6, 7, false], [200, 0.1, '$total2', 8, 9, true]].forEach(([p, r, name, line, eline, given]) => {
          T.step(line, `เรียก vat(${p}${given ? ', ' + r : ''}) — กระโดดเข้าไปทำงานในฟังก์ชัน`);
          T.call('ตัวแปรภายในฟังก์ชัน vat()'); T.set('$price', p, 'new'); T.set('$rate', r, given ? 'new' : 'hl');
          T.step(2, given ? `ส่ง ${p} → $price และ ${r} → $rate` : `ส่ง ${p} → $price ส่วน $rate ใช้ค่าเริ่มต้น 0.07`);
          T.set('$tax', p * r); T.step(3, `$tax = ${p} × ${r} = ${p * r}`);
          T.step(4, `return ${p} + ${p * r} = ${p + p * r} — ตัวแปรในฟังก์ชันจะหายไป (ขอบเขตตัวแปร: local)`);
          T.ret(); T.set(name, p + p * r); T.step(line, `เก็บผลลัพธ์ไว้ใน ${name}`);
          T.echo(`<p>รวม ${p + p * r} บาท</p>`); T.step(eline, 'แสดงผล');
        });
        T.step(9, 'เขียนสูตรคำนวณครั้งเดียว เรียกใช้ซ้ำได้ทั้งระบบ', 'ok');
      }
    },
    byref: {
      title: 'ส่งค่าพารามิเตอร์แบบค่า (by value) กับแบบอ้างอิง (by reference)',
      code: () => ['<?php', 'function bonusCopy($s) {', '    $s = $s + 10;', '}', 'function bonusRef(&$s) {', '    $s = $s + 10;', '}', '$score = 50;', 'bonusCopy($score);', 'echo "<p>หลัง bonusCopy: $score</p>";', 'bonusRef($score);', 'echo "<p>หลัง bonusRef: $score</p>";'],
      run(T) {
        T.step(2, 'สร้างฟังก์ชัน 2 แบบ ต่างกันเพียงเครื่องหมาย <b>&amp;</b> หน้าพารามิเตอร์');
        T.set('$score', 50); T.step(8, '$score = 50');
        T.step(9, 'เรียก bonusCopy($score) — ส่ง <b>สำเนาค่า</b> เข้าไป');
        T.call('bonusCopy() — ได้รับสำเนา'); T.set('$s', 50, 'new'); T.step(2, '$s เป็น <b>กล่องใหม่</b> ที่คัดลอกค่า 50 มา');
        T.set('$s', 60); T.step(3, 'แก้ $s เป็น 60 — กระทบแค่สำเนา');
        T.ret(); T.step(4, 'จบฟังก์ชัน สำเนาหายไป');
        T.echo('<p>หลัง bonusCopy: 50</p>'); T.step(10, '$score <b>ยังเป็น 50</b> เหมือนเดิม');
        T.step(11, 'เรียก bonusRef($score) — ส่ง <b>การอ้างอิง</b> (ลูกศรชี้ไปที่กล่องเดิม)');
        T.call('bonusRef() — ได้รับการอ้างอิง &'); T.set('$s', { alias: '0:$score' }, 'new'); T.step(5, '$s <b>ไม่ใช่กล่องใหม่</b> แต่เป็นลูกศรชี้ไปที่ $score ตัวจริง');
        T.set('$score', 60, 'hl', 0); T.step(6, 'แก้ผ่าน $s = แก้ $score ตัวจริงโดยตรง');
        T.ret(); T.step(7, 'จบฟังก์ชัน');
        T.echo('<p>หลัง bonusRef: 60</p>'); T.step(12, '$score <b>กลายเป็น 60</b> — ใช้ &amp; เมื่อต้องการให้ฟังก์ชันแก้ไขตัวแปรต้นฉบับ', 'ok');
      }
    }
  };

  register('phptrace', root => {
    const ex = PHPEX[root.dataset.ex] || PHPEX.echo;
    const P = new Player(root, { w: 590, h: 260, title: root.dataset.title || ex.title, side: true, sideTitle: 'ผลลัพธ์', noVars: true, codeLang: 'php', badge: 'ดูโปรแกรมทำงาน', codeTitle: 'โค้ด PHP' });
    let inp = null;
    const param = () => {
      if (!ex.param) return undefined;
      let v = ui.num(inp); if (Number.isNaN(v)) v = ex.param.def;
      if (ex.param.min != null) v = Math.max(ex.param.min, Math.min(ex.param.max, v));
      inp.value = v; return v;
    };
    function build(auto) {
      const p = param();
      P.setCode(ex.code(p));
      const T = phpTracer(); ex.run(T, p);
      P.stage.setSize(590, Math.max(190, ...T.frames.map(f => f.H)) + 8);
      P.load(T.frames, auto);
      if (!auto) { P.pause(); P.show(0); }
    }
    if (ex.param) { inp = ui.input(ex.param.label, 64, ex.param.def); ui.onEnter(inp, () => build(true)); P.controls.append(ui.group(ui.label(ex.param.label), inp)); }
    P.controls.append(ui.btn('▶ รันทีละบรรทัด', () => build(true), 'primary'));
    build(false);
  });

  /* ---------------------------------------------------------
     5) CSS Box Model
     --------------------------------------------------------- */
  register('boxmodel', root => {
    card(root, 'โต้ตอบได้', 'CSS Box Model — กล่องทุกกล่องบนหน้าเว็บ');
    const S = { width: 160, padding: 20, border: 6, margin: 24, sizing: 'content-box' };
    const out = h('div', { class: 'bm-out' });
    const code = h('pre', { class: 'code', 'data-lang': 'css' });
    const info = h('div', { class: 'bm-info' });
    const sliders = h('div', { class: 'bm-sliders' });
    const add = (k, label, max, color) => {
      const val = h('b', null, S[k] + 'px');
      const r = h('input', { type: 'range', min: k === 'width' ? 60 : 0, max, value: S[k], 'aria-label': label });
      r.addEventListener('input', () => { S[k] = +r.value; val.textContent = S[k] + 'px'; draw(); });
      sliders.append(h('label', { class: 'bm-s' }, h('span', null, h('i', { style: `background:${color}` }), ` ${label} `, val), r));
    };
    add('width', 'width (เนื้อหา)', 260, '#8cb6f0'); add('padding', 'padding (ระยะห่างภายใน)', 50, '#9fd8a6'); add('border', 'border (เส้นขอบ)', 24, '#f3d27a'); add('margin', 'margin (ระยะห่างภายนอก)', 50, '#f6b38b');
    const sz = ui.select([['content-box', 'box-sizing: content-box (ค่าเริ่มต้น)'], ['border-box', 'box-sizing: border-box']], v => { S.sizing = v; draw(); }, S.sizing);
    sliders.append(h('label', { class: 'bm-s' }, h('span', null, 'วิธีนับความกว้าง'), sz));
    function draw() {
      const cw = S.sizing === 'border-box' ? Math.max(0, S.width - 2 * S.padding - 2 * S.border) : S.width;
      const total = S.sizing === 'border-box' ? S.width : S.width + 2 * S.padding + 2 * S.border;
      out.innerHTML = `<div class="bm-m" style="padding:${S.margin}px"><span class="bm-tag">margin</span>
        <div class="bm-b" style="padding:${S.border}px"><span class="bm-tag">border</span>
          <div class="bm-p" style="padding:${S.padding}px"><span class="bm-tag">padding</span>
            <div class="bm-c" style="width:${cw}px">เนื้อหา<br>${cw}px</div></div></div></div>`;
      info.innerHTML = S.sizing === 'border-box'
        ? `ความกว้างที่เห็นจริง = <b>${total}px</b> (เท่ากับ width ที่ตั้งไว้พอดี เพราะ border-box นับ padding และ border รวมไว้แล้ว) + margin ซ้ายขวา ${S.margin * 2}px`
        : `ความกว้างที่เห็นจริง = width ${S.width} + padding ${S.padding}×2 + border ${S.border}×2 = <b>${total}px</b> (ยังไม่รวม margin ซ้ายขวาอีก ${S.margin * 2}px)`;
      const css = `.box {\n  width: ${S.width}px;\n  padding: ${S.padding}px;\n  border: ${S.border}px solid #e0a800;\n  margin: ${S.margin}px;\n  box-sizing: ${S.sizing};\n}`;
      code.innerHTML = DSA.hlCode(css, 'css');
    }
    root.append(h('div', { class: 'bm-body' }, h('div', null, sliders, code), h('div', null, out, info)));
    draw();
  });
})();
