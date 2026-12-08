/* =========================================================
   viz-nonlinear.js — แอนิเมชันโครงสร้างข้อมูลไม่เชิงเส้น
   treeterms | bst | traversal | recursion | graphtypes | graphrep | graphsearch | bigo
   ========================================================= */
(function () {
  'use strict';
  const { Player, ui, uid, rand, h, svg, register, esc } = DSA;

  /* ---------- ตัวช่วย: BST ---------- */
  function bstInsert(root, key) {
    const node = { id: uid('t'), key, left: null, right: null };
    if (!root) return node;
    let c = root;
    for (;;) {
      if (key < c.key) { if (!c.left) { c.left = node; break; } c = c.left; }
      else if (key > c.key) { if (!c.right) { c.right = node; break; } c = c.right; }
      else return root;
    }
    return root;
  }
  function depthOf(root, key) { let d = 0, c = root; while (c) { if (key === c.key) return d; c = key < c.key ? c.left : c.right; d++; } return d; }
  function layoutTree(root, W, top = 44, gap = 66) {
    const pos = {}; const list = [];
    (function walk(n, d) { if (!n) return; walk(n.left, d + 1); list.push([n, d]); walk(n.right, d + 1); })(root, 0);
    const N = list.length;
    const sp = N > 1 ? Math.min(74, (W - 70) / (N - 1)) : 0;
    const x0 = (W - sp * (N - 1)) / 2;
    list.forEach(([n, d], i) => pos[n.id] = { x: x0 + i * sp, y: top + d * gap });
    return pos;
  }
  function inorderKeys(n, out = []) { if (n) { inorderKeys(n.left, out); out.push(n.key); inorderKeys(n.right, out); } return out; }
  function treeScene(root, W, o = {}) {
    const pos = layoutTree(root, W, o.top, o.gap);
    const nodes = [], edges = [];
    (function walk(n) {
      if (!n) return;
      const p = pos[n.id];
      nodes.push({ id: n.id, x: p.x, y: p.y, shape: 'circle', w: 44, text: n.key, cls: (o.cls && o.cls[n.id]) || '', top: o.top2 && o.top2[n.id], enter: o.enterFrom && o.enterFrom[n.id] && pos[o.enterFrom[n.id]] });
      [n.left, n.right].forEach(ch => { if (ch) { edges.push({ from: n.id, to: ch.id, dir: false, cls: (o.ecls && o.ecls[ch.id]) || '' }); walk(ch); } });
    })(root);
    return { nodes, edges, pos };
  }

  /* ---------------------------------------------------------
     1) ส่วนประกอบของต้นไม้ (Root, Leaf, Height ...)
     --------------------------------------------------------- */
  register('treeterms', root => {
    const P = new Player(root, { w: 760, h: 330, title: 'ส่วนประกอบของต้นไม้ (Tree Terminology)', noAside: true, badge: 'คลิกดู' });
    const T = { A: [400, 50, null], B: [250, 130, 'A'], C: [550, 130, 'A'], D: [170, 210, 'B'], E: [330, 210, 'B'], F: [480, 210, 'C'], G: [620, 210, 'C'], H: [330, 290, 'E'] };
    function scene(cls = {}, ecls = {}, levels = false, extra = []) {
      const nodes = Object.entries(T).map(([k, [x, y]]) => ({ id: k, x, y, shape: 'circle', w: 46, text: k, cls: cls[k] || '' }));
      const edges = Object.entries(T).filter(([, v]) => v[2]).map(([k, v]) => ({ from: v[2], to: k, dir: false, cls: ecls[k] || '' }));
      if (levels) [0, 1, 2, 3].forEach(l => nodes.push({ id: 'lv' + l, x: 50, y: 50 + l * 80, shape: 'label', text: `ระดับ ${l}`, cls: 'th' }));
      nodes.push(...extra);
      return { nodes, edges };
    }
    const show = (msg, cls, ecls, lv) => P.still(Object.assign(scene(cls, ecls, lv), { msg }));
    const items = [
      ['Root (ราก)', () => show('<b>Root</b> คือโหนดบนสุดของต้นไม้ มีได้เพียงโหนดเดียว และไม่มีโหนดแม่ — ในภาพคือ <b>A</b>', { A: 'act' })],
      ['Parent / Child', () => show('<b>B</b> เป็น <b>Parent (โหนดแม่)</b> ของ D และ E ส่วน D และ E เป็น <b>Child (โหนดลูก)</b> ของ B', { B: 'act', D: 'new', E: 'new' }, { D: 'act', E: 'act' })],
      ['Sibling (พี่น้อง)', () => show('<b>Sibling</b> คือโหนดที่มีแม่เดียวกัน เช่น <b>F</b> และ <b>G</b> (แม่คือ C)', { F: 'hl', G: 'hl', C: 'act' })],
      ['Leaf (ใบ)', () => show('<b>Leaf Node</b> คือโหนดที่ไม่มีลูกเลย ได้แก่ <b>D, H, F, G</b>', { D: 'done', H: 'done', F: 'done', G: 'done' })],
      ['Internal Node', () => show('<b>Internal Node</b> คือโหนดที่มีลูกอย่างน้อย 1 โหนด ได้แก่ <b>A, B, C, E</b>', { A: 'hl', B: 'hl', C: 'hl', E: 'hl' })],
      ['Subtree', () => show('<b>Subtree (ต้นไม้ย่อย)</b> ของ B ประกอบด้วย B, D, E, H — ทุกโหนดเป็นรากของต้นไม้ย่อยของตัวเองได้', { B: 'new', D: 'new', E: 'new', H: 'new' }, { D: 'new', E: 'new', H: 'new' })],
      ['Level / Height', () => show('<b>Level</b> นับจากรากเป็นระดับ 0 ส่วน <b>Height (ความสูง)</b> คือจำนวนเส้นเชื่อมจากรากถึงใบที่ลึกที่สุด: A→B→E→H = <b>3</b>', { A: 'act', B: 'act', E: 'act', H: 'act' }, { B: 'act', E: 'act', H: 'act' }, true)],
      ['Path / Edge', () => show('<b>Edge</b> คือเส้นเชื่อมระหว่างโหนด ต้นไม้ที่มี n โหนดจะมี n − 1 เส้นเสมอ (8 โหนด → 7 เส้น) ส่วน <b>Path</b> คือเส้นทาง เช่น A → C → G', { A: 'hl', C: 'hl', G: 'hl' }, { C: 'hl', G: 'hl' })]
    ];
    P.controls.append(...items.map(([l, fn]) => ui.btn(l, fn)));
    P.playBar.style.display = 'none';
    show('กดปุ่มด้านบนเพื่อดูความหมายของแต่ละคำศัพท์ ต้นไม้ในวิทยาการคอมพิวเตอร์ "กลับหัว" คือรากอยู่บนสุด');
  });

  /* ---------------------------------------------------------
     2) Binary Search Tree — เพิ่ม / ค้นหา / ลบ
     --------------------------------------------------------- */
  register('bst', root => {
    const W = 820, MAXD = 4;
    const P = new Player(root, { w: W, h: 330, side: true, sideTitle: 'ผลการท่องแบบ Inorder', title: root.dataset.title || 'Binary Search Tree (BST)', legend: [['hl', 'กำลังเปรียบเทียบ'], ['new', 'โหนดใหม่'], ['done', 'พบข้อมูล'], ['err', 'โหนดที่จะลบ'], ['piv', 'โหนดตัวแทน (successor)']] });
    let T = null;
    const preset = () => { T = null; [50, 30, 70, 20, 40, 60, 80].forEach(k => T = bstInsert(T, k)); };
    preset();
    const CODE = {
      insert: ['def insert(root, key):', '    if root is None:', '        return Node(key)        # เจอที่ว่าง สร้างโหนดใหม่', '    if key < root.key:', '        root.left = insert(root.left, key)', '    elif key > root.key:', '        root.right = insert(root.right, key)', '    return root'],
      search: ['def search(root, key):', '    cur = root', '    while cur is not None:', '        if key == cur.key:', '            return cur          # พบ', '        elif key < cur.key:', '            cur = cur.left      # ไปซ้าย', '        else:', '            cur = cur.right     # ไปขวา', '    return None                 # ไม่พบ'],
      del: ['def delete(root, key):', '    # 1) หาโหนดที่ต้องการลบ (เหมือน search)', '    # 2) กรณีไม่มีลูก (Leaf) → ลบทิ้งได้เลย', '    # 3) กรณีมีลูก 1 ตัว → ให้ลูกขึ้นมาแทนที่', '    # 4) กรณีมีลูก 2 ตัว →', '    #    หาค่าน้อยสุดของต้นไม้ย่อยขวา (successor)', '    #    คัดลอกค่ามาแทน แล้วลบ successor ทิ้ง']
    };
    const side = () => `<div class="pill-row">${inorderKeys(T).map(k => `<span class="pill">${k}</span>`).join('') || '—'}</div><div class="cap">Inorder ของ BST จะเรียงจากน้อยไปมากเสมอ</div>`;
    let F;
    const probe = (n, key, pos) => n && pos[n.id] ? [{ id: 'probe', x: pos[n.id].x + 40, y: pos[n.id].y - 30, shape: 'circle', w: 34, text: key, cls: 'new sm' }] : [];
    const rec = (msg, line, o = {}, extra = {}) => {
      const s = treeScene(T, W, o);
      if (o.probeAt !== undefined) s.nodes.push(...probe(o.probeAt, o.key, s.pos));
      F.push(Object.assign(s, { msg, line, side: side(), vars: o.vars || {} }, extra));
    };
    const inp = ui.input('ค่า', 64, '45');
    const err = (msg, code) => { P.setCode(CODE[code]); F = []; rec(msg, null, {}, { tone: 'err' }); P.load(F, false); };

    function insert() {
      const key = ui.num(inp); if (Number.isNaN(key)) return err('กรุณากรอกตัวเลข', 'insert');
      if (key < 0 || key > 999) return err('กรุณากรอกตัวเลข 0–999', 'insert');
      if (inorderKeys(T).includes(key)) return err(`มี ${key} อยู่ในต้นไม้แล้ว — BST ไม่เก็บค่าซ้ำ`, 'insert');
      if (T && depthOf(T, key) > MAXD) return err('ต้นไม้ลึกเกินพื้นที่แสดงผล ลองค่าอื่นหรือกด "สุ่มต้นไม้"', 'insert');
      F = []; P.setCode(CODE.insert);
      if (!T) { T = bstInsert(T, key); rec(`ต้นไม้ว่าง → ${key} เป็นราก (root)`, [2, 3], { cls: { [T.id]: 'new' } }, { tone: 'ok' }); return P.load(F); }
      let c = T, parent = null;
      while (c) {
        const cls = { [c.id]: 'hl' };
        if (key < c.key) { rec(`${key} < ${c.key} → ไปทางซ้าย`, [4, 5], { cls, probeAt: c, key, vars: { key, 'root.key': c.key } }); parent = c; c = c.left; }
        else { rec(`${key} > ${c.key} → ไปทางขวา`, [6, 7], { cls, probeAt: c, key, vars: { key, 'root.key': c.key } }); parent = c; c = c.right; }
      }
      bstInsert(T, key);
      const nn = key < parent.key ? parent.left : parent.right;
      rec(`เจอตำแหน่งว่าง (None) → สร้างโหนด ${key} เป็นลูก${key < parent.key ? 'ซ้าย' : 'ขวา'}ของ ${parent.key}`, [2, 3], { cls: { [nn.id]: 'new' }, enterFrom: { [nn.id]: parent.id }, vars: { key } });
      rec(`เพิ่ม ${key} สำเร็จ — ค่าที่น้อยกว่าอยู่ซ้าย มากกว่าอยู่ขวาเสมอ`, 8, { cls: { [nn.id]: 'done' } }, { tone: 'ok' });
      P.load(F);
    }
    function search() {
      const key = ui.num(inp); if (Number.isNaN(key)) return err('กรุณากรอกตัวเลข', 'search');
      F = []; P.setCode(CODE.search);
      let c = T, steps = 0;
      rec('เริ่มค้นหาที่ราก cur = root', 2, { cls: T ? { [T.id]: 'hl' } : {}, vars: { key } });
      while (c) {
        steps++;
        if (key === c.key) { rec(`${key} == ${c.key} พบแล้ว! (เปรียบเทียบ ${steps} ครั้ง)`, [4, 5], { cls: { [c.id]: 'done' }, vars: { key, 'cur.key': c.key } }, { tone: 'ok' }); return P.load(F); }
        if (key < c.key) { rec(`${key} < ${c.key} → ไปซ้าย (ตัดต้นไม้ฝั่งขวาทิ้งได้เลย)`, [6, 7], { cls: { [c.id]: 'hl' }, probeAt: c, key, vars: { key, 'cur.key': c.key } }); c = c.left; }
        else { rec(`${key} > ${c.key} → ไปขวา (ตัดต้นไม้ฝั่งซ้ายทิ้งได้เลย)`, [8, 9], { cls: { [c.id]: 'hl' }, probeAt: c, key, vars: { key, 'cur.key': c.key } }); c = c.right; }
      }
      rec(`cur เป็น None → ไม่พบ ${key} ในต้นไม้`, 10, {}, { tone: 'err' });
      P.load(F);
    }
    function del() {
      const key = ui.num(inp); if (Number.isNaN(key)) return err('กรุณากรอกตัวเลข', 'del');
      F = []; P.setCode(CODE.del);
      let c = T, parent = null;
      while (c && c.key !== key) { rec(`ค้นหา ${key}: ${key < c.key ? 'น้อยกว่า' : 'มากกว่า'} ${c.key} → ไป${key < c.key ? 'ซ้าย' : 'ขวา'}`, 2, { cls: { [c.id]: 'hl' } }); parent = c; c = key < c.key ? c.left : c.right; }
      if (!c) { rec(`ไม่พบ ${key} ในต้นไม้`, 2, {}, { tone: 'err' }); return P.load(F); }
      const relink = (child) => { if (!parent) T = child; else if (parent.left === c) parent.left = child; else parent.right = child; };
      if (!c.left && !c.right) {
        rec(`${key} เป็น Leaf (ไม่มีลูก) → ลบทิ้งได้ทันที`, 3, { cls: { [c.id]: 'err' } });
        relink(null);
        rec(`ลบ ${key} เรียบร้อย`, 3, {}, { tone: 'ok' });
      } else if (!c.left || !c.right) {
        const ch = c.left || c.right;
        rec(`${key} มีลูก 1 ตัว (${ch.key}) → ให้ลูกขึ้นมาแทนที่`, 4, { cls: { [c.id]: 'err', [ch.id]: 'piv' } });
        relink(ch);
        rec(`ลบ ${key} แล้ว ต้นไม้ย่อยของ ${ch.key} เลื่อนขึ้นมาแทน`, 4, { cls: { [ch.id]: 'done' } }, { tone: 'ok' });
      } else {
        rec(`${key} มีลูก 2 ตัว → ต้องหาตัวแทน (ค่าน้อยสุดในต้นไม้ย่อยขวา)`, 5, { cls: { [c.id]: 'err' } });
        let sp = c, s = c.right;
        rec(`ไปทางขวา 1 ครั้ง (${s.key})`, 6, { cls: { [c.id]: 'err', [s.id]: 'hl' } });
        while (s.left) { sp = s; s = s.left; rec(`แล้วไปทางซ้ายสุด (${s.key})`, 6, { cls: { [c.id]: 'err', [s.id]: 'hl' } }); }
        rec(`ตัวแทนคือ ${s.key} (successor)`, 6, { cls: { [c.id]: 'err', [s.id]: 'piv' } });
        const old = c.key;
        c.key = s.key;
        rec(`คัดลอก ${s.key} ไปแทนที่ ${old}`, 7, { cls: { [c.id]: 'piv', [s.id]: 'err' } });
        if (sp.left === s) sp.left = s.right; else sp.right = s.right;
        rec(`ลบโหนด successor เดิมทิ้ง — ต้นไม้ยังคงเป็น BST ที่ถูกต้อง`, 7, { cls: { [c.id]: 'done' } }, { tone: 'ok' });
      }
      P.load(F);
    }
    function randomTree() {
      T = null; const used = new Set();
      let tries = 0;
      while (used.size < 9 && tries++ < 200) {
        const k = rand(5, 99);
        if (used.has(k)) continue;
        if (T && depthOf(T, k) > 3) continue;
        used.add(k); T = bstInsert(T, k);
      }
      F = []; P.setCode(CODE.insert); rec('สุ่มต้นไม้ใหม่แล้ว', null); P.load(F, false);
    }
    ui.onEnter(inp, insert);
    P.controls.append(ui.group(ui.label('ค่า'), inp), ui.sep(), ui.btn('เพิ่ม (Insert)', insert, 'primary'), ui.btn('ค้นหา (Search)', search), ui.btn('ลบ (Delete)', del, 'danger'), ui.sep(),
      ui.btn('สุ่มต้นไม้', randomTree), ui.btn('ต้นไม้ตัวอย่าง', () => { preset(); F = []; rec('ต้นไม้ตัวอย่าง', null); P.load(F, false); }), ui.btn('ล้าง', () => { T = null; F = []; rec('ต้นไม้ว่าง ลองเพิ่มค่า 50, 30, 70 ...', null); P.load(F, false); }));
    P.setCode(CODE.insert);
    F = []; rec('กฎของ BST: ค่าในต้นไม้ย่อย<b>ซ้าย</b>น้อยกว่าโหนดแม่ ค่าในต้นไม้ย่อย<b>ขวา</b>มากกว่าโหนดแม่ ลองเพิ่มค่า 45 ดูนะ', null); P.load(F, false);
  });

  /* ---------------------------------------------------------
     3) การท่องต้นไม้ Preorder / Inorder / Postorder
     --------------------------------------------------------- */
  register('traversal', root => {
    const W = 760;
    const P = new Player(root, { w: W, h: 290, side: true, sideTitle: 'Call Stack และผลลัพธ์', title: 'การท่องต้นไม้ (Tree Traversal)', legend: [['act', 'โหนดที่กำลังทำงาน'], ['hl', 'รออยู่ใน Call Stack'], ['done', 'เยี่ยมแล้ว (พิมพ์แล้ว)']] });
    let T = null;
    const preset = () => { T = null; [50, 30, 70, 20, 40, 60, 80].forEach(k => T = bstInsert(T, k)); };
    preset();
    const CODES = {
      pre: ['def preorder(node):', '    if node is None:', '        return', '    print(node.key)        # ① เยี่ยมโหนด (Root)', '    preorder(node.left)    # ② ไปซ้าย', '    preorder(node.right)   # ③ ไปขวา'],
      in: ['def inorder(node):', '    if node is None:', '        return', '    inorder(node.left)     # ① ไปซ้าย', '    print(node.key)        # ② เยี่ยมโหนด (Root)', '    inorder(node.right)    # ③ ไปขวา'],
      post: ['def postorder(node):', '    if node is None:', '        return', '    postorder(node.left)   # ① ไปซ้าย', '    postorder(node.right)  # ② ไปขวา', '    print(node.key)        # ③ เยี่ยมโหนด (Root)']
    };
    const NAME = { pre: 'preorder', in: 'inorder', post: 'postorder' };
    const RULE = { pre: 'Root → Left → Right', in: 'Left → Root → Right', post: 'Left → Right → Root' };
    let mode = root.dataset.mode || 'pre';
    function run() {
      P.setCode(CODES[mode]);
      const F = [], out = [], stack = [], done = {}, order = {};
      const rec = (msg, line, cur) => {
        const cls = Object.assign({}, done);
        stack.forEach(n => { if (!cls[n.id]) cls[n.id] = 'hl'; });
        if (cur) cls[cur.id] = cls[cur.id] === 'done' ? 'done' : 'act';
        const s = treeScene(T, W, { cls, top2: order, top: 46, gap: 76 });
        const sideHtml = `<div class="cap">Call Stack (บนสุด = กำลังทำงาน)</div><div class="pill-row" style="flex-direction:column;align-items:flex-start">${stack.slice().reverse().map((n, i) => `<span class="pill ${i === 0 ? 'act' : 'on'}">${NAME[mode]}(${n.key})</span>`).join('') || '<span class="pill">ว่าง</span>'}</div><div class="cap">ผลลัพธ์ (${RULE[mode]})</div><div class="pill-row">${out.map(k => `<span class="pill done">${k}</span>`).join('')}</div>`;
        F.push(Object.assign(s, { msg, line, side: sideHtml, vars: { node: cur ? cur.key : null } }));
      };
      const L = mode === 'pre' ? { visit: 4, left: 5, right: 6 } : mode === 'in' ? { left: 4, visit: 5, right: 6 } : { left: 4, right: 5, visit: 6 };
      function visit(n) { out.push(n.key); done[n.id] = 'done'; order[n.id] = '#' + out.length; rec(`พิมพ์ <b>${n.key}</b>`, L.visit, n); }
      function walk(n) {
        stack.push(n);
        rec(`เรียก ${NAME[mode]}(${n.key})`, 1, n);
        const steps = mode === 'pre' ? ['v', 'l', 'r'] : mode === 'in' ? ['l', 'v', 'r'] : ['l', 'r', 'v'];
        for (const s of steps) {
          if (s === 'v') visit(n);
          else {
            const ch = s === 'l' ? n.left : n.right;
            const side = s === 'l' ? 'ซ้าย' : 'ขวา';
            if (ch) { rec(`ไปลูก${side}ของ ${n.key}`, L[s === 'l' ? 'left' : 'right'], n); walk(ch); rec(`กลับมาที่ ${n.key}`, L[s === 'l' ? 'left' : 'right'], n); }
            else rec(`ลูก${side}ของ ${n.key} เป็น None → กลับทันที`, [L[s === 'l' ? 'left' : 'right'], 2, 3], n);
          }
        }
        stack.pop();
      }
      if (!T) return;
      walk(T);
      rec(`เสร็จสิ้น! ลำดับ ${RULE[mode]}: <b>${out.join(', ')}</b>`, null, null);
      F[F.length - 1].tone = 'ok';
      F.forEach(f => { if (/None/.test(f.msg)) f.wait = 650; });
      P.load(F);
    }
    const sel = ui.select([['pre', 'Preorder (Root-L-R)'], ['in', 'Inorder (L-Root-R)'], ['post', 'Postorder (L-R-Root)']], v => { mode = v; run(); }, mode);
    P.controls.append(ui.group(ui.label('แบบ'), sel), ui.btn('▶ เริ่มท่องต้นไม้', run, 'primary'), ui.btn('สุ่มต้นไม้', () => {
      T = null; const used = new Set(); let tries = 0;
      while (used.size < 8 && tries++ < 200) { const k = rand(1, 99); if (used.has(k) || (T && depthOf(T, k) > 3)) continue; used.add(k); T = bstInsert(T, k); }
      run();
    }), ui.btn('ต้นไม้ตัวอย่าง', () => { preset(); run(); }));
    P.setCode(CODES[mode]);
    P.still(Object.assign(treeScene(T, W, { top: 46, gap: 76 }), { msg: 'เลือกรูปแบบการท่อง แล้วกด <b>เริ่มท่องต้นไม้</b> สังเกต Call Stack ด้านขวา — ฟังก์ชันเรียกตัวเอง (Recursion)', side: '' }));
  });

  /* ---------------------------------------------------------
     4) Recursion — factorial(n) กับ Call Stack
     --------------------------------------------------------- */
  register('recursion', root => {
    const P = new Player(root, { w: 680, h: 360, title: 'ฟังก์ชันเรียกตัวเอง (Recursive Function) — factorial(n)', legend: [['act', 'กำลังทำงาน'], ['hl', 'รอผลลัพธ์'], ['done', 'คืนค่าแล้ว'], ['new', 'Base case']] });
    const CODE = ['def factorial(n):', '    if n <= 1:          # Base case (จุดหยุด)', '        return 1', '    return n * factorial(n - 1)   # เรียกตัวเอง', '', 'print(factorial(4))'];
    P.setCode(CODE);
    const inp = ui.input('n', 50, '4');
    const Y = i => 320 - i * 50;
    function run() {
      let n = ui.num(inp);
      if (!(n >= 1 && n <= 6)) { n = Math.max(1, Math.min(6, n || 4)); inp.value = n; }
      const F = [], frames = [];
      const scene = (activeIdx, extra = []) => {
        const nodes = frames.map((f, i) => ({ id: f.id, x: 250, y: Y(i), w: 300, h: 40, text: f.text, cls: 'th ' + (f.cls || (i === activeIdx ? 'act' : 'hl')), enter: { y: Y(i) - 30 } }));
        nodes.push({ id: 'cap', x: 250, y: 18, shape: 'label', text: 'Call Stack', cls: 'title' }, ...extra);
        return { nodes };
      };
      const rec = (msg, line, a, vars, extra) => F.push(Object.assign(scene(a, extra), { msg, line, vars }));
      rec(`เรียก factorial(${n}) จากโปรแกรมหลัก`, 6, -1, {});
      for (let k = n; k >= 1; k--) {
        frames.push({ id: 'f' + k, n: k, text: `factorial(${k})   n = ${k}` });
        const i = frames.length - 1;
        rec(`เข้าสู่ factorial(${k}) — สร้างกล่องใหม่บน Call Stack`, 1, i, { n: k });
        if (k <= 1) {
          frames[i].cls = 'new'; frames[i].text = `factorial(${k}) → Base case`;
          rec(`n = ${k} ≤ 1 เป็น <b>Base case</b> → หยุดเรียกตัวเอง คืนค่า 1`, [2, 3], i, { n: k });
        } else rec(`n = ${k} > 1 → ต้องคำนวณ ${k} × factorial(${k - 1}) จึงเรียกตัวเองอีกครั้ง`, 4, i, { n: k });
      }
      let val = 1;
      for (let i = frames.length - 1; i >= 0; i--) {
        const f = frames[i];
        if (f.n > 1) {
          const nv = f.n * val;
          f.text = `factorial(${f.n}) = ${f.n} × ${val} = ${nv}`; f.cls = 'done';
          rec(`ได้ผล factorial(${f.n - 1}) = ${val} กลับมา → ${f.n} × ${val} = <b>${nv}</b>`, 4, i, { n: f.n, result: nv });
          val = nv;
        } else { f.cls = 'done'; f.text = `factorial(1) = 1`; rec('คืนค่า 1 กลับไปให้ฟังก์ชันที่เรียก', 3, i, { n: 1, result: 1 }); }
        frames.pop();
        rec(`กล่อง factorial(${f.n}) ถูกนำออกจาก Call Stack (เหมือน pop ของสแต็ก)`, f.n > 1 ? 4 : 3, i - 1, { result: val });
      }
      rec(`ผลลัพธ์ factorial(${n}) = <b>${val}</b> 🎉`, 6, -1, { result: val }, [{ id: 'res', x: 560, y: 180, w: 160, h: 60, text: `= ${val}`, cls: 'done' }]);
      F[F.length - 1].tone = 'ok';
      P.load(F);
    }
    P.controls.append(ui.group(ui.label('n (1–6)'), inp), ui.btn('▶ คำนวณ factorial(n)', run, 'primary'));
    ui.onEnter(inp, run);
    P.still({ nodes: [{ id: 'cap', x: 250, y: 18, shape: 'label', text: 'Call Stack', cls: 'title' }], msg: 'factorial(4) = 4 × 3 × 2 × 1 = 24 กด <b>คำนวณ</b> เพื่อดูว่าคอมพิวเตอร์ใช้ Call Stack เก็บการเรียกฟังก์ชันอย่างไร' });
  });

  /* ---------------------------------------------------------
     5) Directed vs Undirected Graph
     --------------------------------------------------------- */
  register('graphtypes', root => {
    const P = new Player(root, { w: 840, h: 320, title: 'กราฟแบบไม่มีทิศทาง vs กราฟแบบมีทิศทาง', noAside: true, badge: 'คลิกดู' });
    P.playBar.style.display = 'none';
    const V = { A: [90, 90], B: [270, 70], C: [330, 210], D: [170, 280], E: [50, 220] };
    const UE = [['A', 'B'], ['A', 'E'], ['B', 'C'], ['C', 'D'], ['D', 'E'], ['B', 'D']];
    const DE = [['A', 'B'], ['E', 'A'], ['B', 'C'], ['C', 'D'], ['D', 'E'], ['D', 'B']];
    function scene(sel) {
      const nodes = [], edges = [];
      [['u', 0, 'Undirected Graph (ไม่มีทิศทาง)'], ['d', 440, 'Directed Graph (มีทิศทาง)']].forEach(([p, ox, title]) => {
        nodes.push({ id: p + 'title', x: ox + 190, y: 20, shape: 'label', text: title, cls: 'title' });
        Object.entries(V).forEach(([k, [x, y]]) => nodes.push({ id: p + k, x: ox + x, y: y + 10, shape: 'circle', w: 44, text: k, cls: sel === k ? 'act' : '' }));
      });
      const un = new Set(), dn = new Set();
      UE.forEach(([a, b]) => { const on = sel && (a === sel || b === sel); if (on) un.add(a === sel ? b : a); edges.push({ from: 'u' + a, to: 'u' + b, dir: false, cls: on ? 'act' : '' }); });
      DE.forEach(([a, b]) => { const on = sel && a === sel; if (on) dn.add(b); edges.push({ from: 'd' + a, to: 'd' + b, cls: on ? 'act' : sel && b === sel ? 'thin dash' : '' }); });
      nodes.forEach(n => { const k = n.id.slice(1); if (n.id[0] === 'u' && un.has(k)) n.cls = 'hl'; if (n.id[0] === 'd' && dn.has(k)) n.cls = 'hl'; });
      return { nodes, edges, un: [...un].sort(), dn: [...dn].sort() };
    }
    const show = sel => {
      const s = scene(sel);
      s.msg = sel ? `จาก <b>${sel}</b> — กราฟไม่มีทิศทาง ไปได้: <b>${s.un.join(', ') || '-'}</b> &nbsp;|&nbsp; กราฟมีทิศทาง ไปได้เฉพาะตามลูกศร: <b>${s.dn.join(', ') || 'ไม่มี'}</b>`
        : 'เลือกจุดยอด (Vertex) เพื่อดูว่าเดินทางไปจุดใดได้บ้างในกราฟแต่ละแบบ';
      P.still(s);
    };
    P.controls.append(ui.label('เริ่มจาก:'), ...Object.keys(V).map(k => ui.btn(k, () => show(k))));
    show(null);
  });

  /* ---------------------------------------------------------
     6) Adjacency Matrix & Adjacency List
     --------------------------------------------------------- */
  register('graphrep', root => {
    const P = new Player(root, { w: 460, h: 330, side: true, sideTitle: 'Adjacency Matrix และ Adjacency List', title: 'การแทนกราฟในหน่วยความจำ' });
    const VS = ['A', 'B', 'C', 'D', 'E'];
    const POS = { A: [80, 70], B: [260, 50], C: [390, 160], D: [270, 280], E: [80, 240] };
    const ED = [['A', 'B'], ['A', 'E'], ['B', 'C'], ['B', 'D'], ['C', 'D'], ['D', 'E']];
    let directed = root.dataset.directed === '1';
    const CODE = () => ['V = ["A", "B", "C", "D", "E"]', 'matrix = [[0] * 5 for _ in range(5)]', 'adj = {v: [] for v in V}', '', 'for u, v in edges:', '    i, j = V.index(u), V.index(v)', '    matrix[i][j] = 1', directed ? '    # กราฟมีทิศทาง: ไม่ต้องใส่ matrix[j][i]' : '    matrix[j][i] = 1    # ไม่มีทิศทาง ใส่ทั้งสองฝั่ง', '    adj[u].append(v)', directed ? '    # กราฟมีทิศทาง: ไม่ต้องเพิ่ม adj[v]' : '    adj[v].append(u)    # ไม่มีทิศทาง ใส่ทั้งสองฝั่ง'];
    function run() {
      P.setCode(CODE());
      const mat = VS.map(() => VS.map(() => 0)), adj = {}; VS.forEach(v => adj[v] = []);
      const F = [], doneE = new Set();
      const sideHtml = (hlCells = [], hlList = []) => {
        let t = '<div class="cap">Adjacency Matrix</div><table><tr><th></th>' + VS.map(v => `<th>${v}</th>`).join('') + '</tr>';
        VS.forEach((r, i) => { t += `<tr><th>${r}</th>` + VS.map((c, j) => `<td class="${hlCells.some(([a, b]) => a === i && b === j) ? 'on' : ''}">${mat[i][j]}</td>`).join('') + '</tr>'; });
        t += '</table><div class="cap" style="margin-top:10px">Adjacency List</div><div style="font-family:var(--mono);font-size:.8rem">';
        VS.forEach(v => { t += `<div>${v} → ${adj[v].map((x, k) => hlList.some(([a, idx]) => a === v && idx === k) ? `<span class="pill on">${x}</span>` : `<span class="pill">${x}</span>`).join(' ') || '<span style="color:var(--muted)">[ ]</span>'}</div>`; });
        return t + '</div>';
      };
      const scene = (cur) => ({
        nodes: VS.map(v => ({ id: v, x: POS[v][0], y: POS[v][1], shape: 'circle', w: 46, text: v, cls: cur && cur.includes(v) ? 'act' : '' })),
        edges: ED.map(([a, b]) => ({ from: a, to: b, dir: directed, cls: cur && cur[0] === a && cur[1] === b ? 'act' : doneE.has(a + b) ? '' : 'thin dash' }))
      });
      F.push(Object.assign(scene(), { msg: `เริ่มจากตาราง ${VS.length}×${VS.length} ที่เป็น 0 ทั้งหมด และลิสต์ว่างของทุกจุดยอด`, line: [2, 3], side: sideHtml() }));
      ED.forEach(([u, v]) => {
        const i = VS.indexOf(u), j = VS.indexOf(v);
        F.push(Object.assign(scene([u, v]), { msg: `เส้นเชื่อม ${u} ${directed ? '→' : '—'} ${v}  (i = ${i}, j = ${j})`, line: [5, 6], side: sideHtml(), vars: { u, v, i, j } }));
        mat[i][j] = 1; if (!directed) mat[j][i] = 1;
        F.push(Object.assign(scene([u, v]), { msg: directed ? `ใส่ 1 ที่ matrix[${i}][${j}] (แถว ${u} คอลัมน์ ${v})` : `ใส่ 1 ที่ matrix[${i}][${j}] และ matrix[${j}][${i}] (ตารางจะสมมาตร)`, line: directed ? 7 : [7, 8], side: sideHtml(directed ? [[i, j]] : [[i, j], [j, i]]), vars: { u, v, i, j } }));
        adj[u].push(v); const hl = [[u, adj[u].length - 1]];
        if (!directed) { adj[v].push(u); hl.push([v, adj[v].length - 1]); }
        doneE.add(u + v);
        F.push(Object.assign(scene([u, v]), { msg: directed ? `เพิ่ม ${v} ในลิสต์ของ ${u}` : `เพิ่ม ${v} ในลิสต์ของ ${u} และเพิ่ม ${u} ในลิสต์ของ ${v}`, line: directed ? 9 : [9, 10], side: sideHtml([], hl), vars: { u, v } }));
      });
      const ones = mat.flat().filter(Boolean).length;
      F.push(Object.assign(scene(), { msg: `เสร็จ! Matrix ใช้ ${VS.length * VS.length} ช่องเสมอ (มีค่า 1 อยู่ ${ones} ช่อง) ส่วน List เก็บเฉพาะเพื่อนบ้านจริง ${ones} รายการ — List ประหยัดกว่าเมื่อกราฟมีเส้นเชื่อมน้อย`, side: sideHtml(), tone: 'ok' }));
      P.load(F);
    }
    const sel = ui.select([['0', 'ไม่มีทิศทาง (Undirected)'], ['1', 'มีทิศทาง (Directed)']], v => { directed = v === '1'; run(); }, directed ? '1' : '0');
    P.controls.append(ui.group(ui.label('ชนิดกราฟ'), sel), ui.btn('▶ สร้าง Matrix และ List', run, 'primary'));
    run(); P.pause(); P.show(0);
  });

  /* ---------------------------------------------------------
     7) BFS / DFS และการค้นหาเส้นทาง
     --------------------------------------------------------- */
  register('graphsearch', root => {
    const P = new Player(root, { w: 840, h: 340, side: true, sideTitle: 'โครงสร้างข้อมูลที่ใช้', title: root.dataset.title || 'การท่องกราฟ BFS และ DFS — ค้นหาเส้นทาง', legend: [['hl', 'รอใน Queue/Stack'], ['act', 'กำลังเยี่ยม'], ['done', 'เยี่ยมแล้ว'], ['new', 'เส้นทางที่พบ']] });
    const V = { A: [70, 170], B: [210, 70], C: [210, 270], D: [370, 170], E: [520, 60], F: [530, 280], G: [670, 170], H: [790, 70] };
    const ES = [['A', 'B'], ['A', 'C'], ['B', 'D'], ['C', 'D'], ['B', 'E'], ['D', 'E'], ['D', 'F'], ['C', 'F'], ['E', 'G'], ['F', 'G'], ['G', 'H'], ['E', 'H']];
    const adj = {}; Object.keys(V).forEach(k => adj[k] = []);
    ES.forEach(([a, b]) => { adj[a].push(b); adj[b].push(a); });
    Object.values(adj).forEach(l => l.sort());
    const ek = (a, b) => (a < b ? a + b : b + a);
    let algo = root.dataset.algo || 'bfs';
    const CODES = {
      bfs: ['def bfs(graph, start, goal):', '    visited = {start}', '    queue = deque([start])', '    parent = {start: None}', '    while queue:', '        u = queue.popleft()     # ดึงหัวคิว', '        if u == goal:', '            break', '        for v in graph[u]:', '            if v not in visited:', '                visited.add(v)', '                parent[v] = u', '                queue.append(v)  # ต่อท้ายคิว'],
      dfs: ['def dfs(graph, start, goal):', '    visited = set()', '    stack = [start]', '    parent = {start: None}', '    while stack:', '        u = stack.pop()         # ดึงบนสุด', '        if u in visited:', '            continue', '        visited.add(u)', '        if u == goal:', '            break', '        for v in reversed(graph[u]):', '            if v not in visited:', '                parent[v] = u', '                stack.append(v)']
    };
    const selA = ui.select([['bfs', 'BFS (ใช้ Queue)'], ['dfs', 'DFS (ใช้ Stack)']], v => { algo = v; P.setCode(CODES[algo]); }, algo);
    const opts = Object.keys(V).map(k => [k, k]);
    const selS = ui.select(opts, null, 'A'), selG = ui.select([['', '(ท่องทั้งกราฟ)']].concat(opts), null, 'H');
    function run() {
      const start = selS.value, goal = selG.value || null;
      P.setCode(CODES[algo]);
      const F = [], st = {}, est = {}, order = [], parent = { [start]: null };
      let box = [];
      const scene = () => ({
        nodes: Object.entries(V).map(([k, [x, y]]) => ({ id: k, x, y, shape: 'circle', w: 48, text: k, cls: st[k] || '', top: order.includes(k) ? '#' + (order.indexOf(k) + 1) : '' })),
        edges: ES.map(([a, b]) => ({ from: a, to: b, dir: false, cls: est[ek(a, b)] || '' }))
      });
      const side = () => `<div class="cap">${algo === 'bfs' ? 'Queue (ซ้าย = หัวคิว ออกก่อน)' : 'Stack (ขวา = บนสุด ออกก่อน)'}</div><div class="pill-row">${box.map(k => `<span class="pill on">${k}</span>`).join('') || '<span class="pill">ว่าง</span>'}</div><div class="cap">ลำดับการเยี่ยม</div><div class="pill-row">${order.map(k => `<span class="pill done">${k}</span>`).join('')}</div>`;
      const rec = (msg, line, extra = {}) => F.push(Object.assign(scene(), { msg, line, side: side(), vars: extra.vars || {} }, extra.f || {}));
      let found = false;
      if (algo === 'bfs') {
        const vis = new Set([start]); box = [start]; st[start] = 'hl';
        rec(`เริ่มที่ ${start}: ทำเครื่องหมายว่าเยี่ยมแล้ว และใส่ลงในคิว`, [2, 3, 4]);
        while (box.length) {
          const u = box.shift(); st[u] = 'act'; order.push(u);
          rec(`ดึง <b>${u}</b> ออกจากหัวคิว`, 6, { vars: { u } });
          if (u === goal) { found = true; rec(`${u} คือจุดหมาย! หยุดค้นหา`, [7, 8], { vars: { u } }); break; }
          for (const v of adj[u]) {
            if (!vis.has(v)) {
              vis.add(v); parent[v] = u; box.push(v); st[v] = 'hl'; est[ek(u, v)] = 'done';
              rec(`${v} ยังไม่เคยเยี่ยม → บันทึก parent[${v}] = ${u} แล้วต่อท้ายคิว`, [10, 11, 12, 13], { vars: { u, v } });
            } else rec(`${v} เคยพบแล้ว → ข้าม`, [9, 10], { vars: { u, v }, f: { wait: 600 } });
          }
          st[u] = 'done';
        }
      } else {
        const vis = new Set(); box = [start]; st[start] = 'hl';
        rec(`เริ่มที่ ${start}: ใส่ลงในสแต็ก`, [2, 3, 4]);
        while (box.length) {
          const u = box.pop();
          if (vis.has(u)) { rec(`ดึง ${u} ออกมา แต่เคยเยี่ยมแล้ว → ข้าม`, [6, 7, 8], { vars: { u }, f: { wait: 600 } }); continue; }
          vis.add(u); st[u] = 'act'; order.push(u);
          if (parent[u]) est[ek(u, parent[u])] = 'done';
          rec(`ดึง <b>${u}</b> ออกจากบนสุดของสแต็ก และเยี่ยม`, [6, 9], { vars: { u } });
          if (u === goal) { found = true; rec(`${u} คือจุดหมาย! หยุดค้นหา`, [10, 11], { vars: { u } }); break; }
          const pushed = [];
          for (const v of adj[u].slice().reverse()) if (!vis.has(v)) { parent[v] = u; box.push(v); if (st[v] !== 'done') st[v] = 'hl'; pushed.push(v); }
          if (pushed.length) rec(`ใส่เพื่อนบ้านที่ยังไม่เยี่ยม (${pushed.slice().reverse().join(', ')}) ลงสแต็ก — ตัวอักษรน้อยสุดจะอยู่บนสุด`, [12, 13, 14, 15], { vars: { u } });
          st[u] = 'done';
        }
      }
      if (goal) {
        if (found) {
          const path = []; let c = goal; while (c) { path.unshift(c); c = parent[c]; }
          Object.keys(est).forEach(k => { if (est[k] === 'done') est[k] = 'thin'; });
          path.forEach((k, i) => { st[k] = 'new'; if (i) est[ek(k, path[i - 1])] = 'new'; });
          rec(`เส้นทางที่พบ: <b>${path.join(' → ')}</b> (${path.length - 1} ช่วง)${algo === 'bfs' ? ' — BFS ให้เส้นทางที่ผ่านจุดน้อยที่สุดเสมอ' : ' — DFS พบเส้นทางได้ แต่อาจไม่ใช่เส้นทางที่สั้นที่สุด'}`, null, { f: { tone: 'ok' } });
        } else rec(`ไม่พบเส้นทางไปยัง ${goal}`, null, { f: { tone: 'err' } });
      } else rec(`ท่องครบทุกจุดแล้ว ลำดับ: <b>${order.join(' → ')}</b>`, null, { f: { tone: 'ok' } });
      P.load(F);
    }
    P.controls.append(ui.group(ui.label('อัลกอริทึม'), selA), ui.group(ui.label('เริ่ม'), selS), ui.group(ui.label('ปลายทาง'), selG), ui.btn('▶ เริ่มค้นหา', run, 'primary'));
    P.setCode(CODES[algo]);
    P.still({
      nodes: Object.entries(V).map(([k, [x, y]]) => ({ id: k, x, y, shape: 'circle', w: 48, text: k })),
      edges: ES.map(([a, b]) => ({ from: a, to: b, dir: false })),
      msg: 'สมมติว่าแต่ละจุดคือสถานที่ และเส้นคือถนน เลือกอัลกอริทึม จุดเริ่มต้น และปลายทาง แล้วกด <b>เริ่มค้นหา</b>', side: ''
    });
  });

  /* ---------------------------------------------------------
     8) กราฟเปรียบเทียบ Big-O
     --------------------------------------------------------- */
  register('bigo', root => {
    root.classList.add('viz');
    root.innerHTML = '';
    const S = [
      { k: 'O(1)', f: n => 1, c: 'var(--s1)', d: 'คงที่ — เข้าถึงอาร์เรย์ด้วย index' },
      { k: 'O(log n)', f: n => Math.log2(Math.max(n, 1)), c: 'var(--s2)', d: 'ลอการิทึม — Binary Search, ค้นหาใน BST' },
      { k: 'O(n)', f: n => n, c: 'var(--s3)', d: 'เชิงเส้น — Sequential Search, ท่องลิสต์' },
      { k: 'O(n log n)', f: n => n * Math.log2(Math.max(n, 1)), c: 'var(--s4)', d: 'Merge Sort, Quick Sort (เฉลี่ย)' },
      { k: 'O(n²)', f: n => n * n, c: 'var(--s5)', d: 'กำลังสอง — Bubble, Selection, Insertion Sort' }
    ];
    const on = S.map(() => true);
    const NX = 32, YMAX = 160;
    const W = 720, H = 340, L = 52, R = 110, T = 16, B = 40;
    const sx = n => L + (n / NX) * (W - L - R), sy = v => T + (1 - Math.min(v, YMAX) / YMAX) * (H - T - B);
    root.append(h('div', { class: 'viz-head' }, h('span', { class: 'viz-badge' }, 'โต้ตอบได้'), h('span', { class: 'viz-title' }, 'การเติบโตของจำนวนขั้นตอนตามขนาดข้อมูล (Big-O)')));
    const body = h('div', { class: 'bench' });
    root.append(body);
    const legend = h('div', { class: 'chart-legend' });
    S.forEach((s, i) => {
      const cb = h('input', { type: 'checkbox', checked: true });
      cb.addEventListener('change', () => { on[i] = cb.checked; draw(); });
      legend.append(h('label', null, cb, h('span', { class: 'sw', style: `background:${s.c}` }), s.k));
    });
    const slider = h('input', { type: 'range', min: 1, max: NX, value: 16, style: 'flex:1;accent-color:var(--primary)', 'aria-label': 'ขนาดข้อมูล n' });
    const nLab = h('b', { style: 'font-family:var(--mono);min-width:70px' });
    const wrap = h('div', { style: 'position:relative' });
    const chart = svg('svg', { class: 'chart-svg', viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'กราฟเส้นเปรียบเทียบ Big-O' });
    const tip = h('div', { class: 'tooltip', style: 'display:none' });
    wrap.append(chart, tip);
    const table = h('div', { class: 'table-wrap' });
    body.append(legend, wrap, h('div', { style: 'display:flex;gap:12px;align-items:center;margin:8px 0' }, h('span', null, 'ขนาดข้อมูล n ='), nLab, slider), table);
    slider.addEventListener('input', draw);
    function draw() {
      const n = +slider.value;
      nLab.textContent = n;
      chart.innerHTML = '';
      const g = svg('g', { class: 'grid' }, chart);
      for (let v = 0; v <= YMAX; v += 40) { svg('line', { x1: L, x2: W - R, y1: sy(v), y2: sy(v) }, g); svg('text', { x: L - 8, y: sy(v) + 4, 'text-anchor': 'end', class: 'ax' }, chart).textContent = v; }
      for (let x = 0; x <= NX; x += 8) svg('text', { x: sx(x), y: H - B + 18, 'text-anchor': 'middle', class: 'ax' }, chart).textContent = x;
      svg('text', { x: (L + W - R) / 2, y: H - 6, 'text-anchor': 'middle', class: 'ax' }, chart).textContent = 'ขนาดข้อมูล (n)';
      svg('text', { x: 14, y: T + (H - T - B) / 2, 'text-anchor': 'middle', class: 'ax', transform: `rotate(-90 14 ${T + (H - T - B) / 2})` }, chart).textContent = 'จำนวนขั้นตอน';
      svg('line', { x1: sx(n), x2: sx(n), y1: T, y2: H - B, class: 'cross' }, chart);
      const labels = [];
      S.forEach((s, i) => {
        if (!on[i]) return;
        const gs = svg('g', { class: 'series' }, chart);
        let d = '';
        for (let x = 1; x <= NX; x += 0.25) { const v = s.f(x); d += (d ? 'L' : 'M') + sx(x).toFixed(1) + ',' + sy(v).toFixed(1); if (v > YMAX) break; }
        svg('path', { d, style: `stroke:${s.c}` }, gs);
        const v = s.f(n);
        if (v <= YMAX) svg('circle', { cx: sx(n), cy: sy(v), r: 5, style: `fill:${s.c}` }, gs);
        let lx = NX, lv = s.f(NX);
        if (lv > YMAX) { lx = 1; while (s.f(lx + 0.25) <= YMAX) lx += 0.25; lv = YMAX; }
        labels.push({ x: Math.min(sx(lx) + 8, W - R + 8), y: sy(lv) + 4, t: s.k });
      });
      labels.sort((a, b) => b.y - a.y);
      for (let i = 1; i < labels.length; i++) if (Math.abs(labels[i].x - labels[i - 1].x) < 60 && labels[i - 1].y - labels[i].y < 15) labels[i].y = labels[i - 1].y - 15;
      labels.forEach(l => { svg('text', { x: l.x, y: l.y, class: 'dl' }, chart).textContent = l.t; });
      table.innerHTML = '<table><tr><th>Big-O</th><th>ตัวอย่างอัลกอริทึม</th><th class="num">ขั้นตอนเมื่อ n = ' + n + '</th><th class="num">เมื่อ n = 1,000</th></tr>' +
        S.map(s => `<tr><td><b style="font-family:var(--mono)">${s.k}</b></td><td>${s.d}</td><td class="num">${Math.round(s.f(n)).toLocaleString()}</td><td class="num">${Math.round(s.f(1000)).toLocaleString()}</td></tr>`).join('') + '</table>';
    }
    chart.addEventListener('mousemove', e => {
      const r = chart.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width * W;
      const n = Math.round(((x - L) / (W - L - R)) * NX);
      if (n < 1 || n > NX) { tip.style.display = 'none'; return; }
      slider.value = n; draw();
      tip.style.display = 'block';
      tip.innerHTML = `n = <b>${n}</b><br>` + S.filter((s, i) => on[i]).map(s => `<span style="color:${s.c}">■</span> ${s.k}: <b>${Math.round(s.f(n)).toLocaleString()}</b>`).join('<br>');
      const px = e.clientX - r.left;
      tip.style.left = (px > r.width / 2 ? px - tip.offsetWidth - 14 : px + 14) + 'px';
      tip.style.top = '10px';
    });
    chart.addEventListener('mouseleave', () => { tip.style.display = 'none'; });
    draw();
  });
})();
