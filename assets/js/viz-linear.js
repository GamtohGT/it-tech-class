/* =========================================================
   viz-linear.js — แอนิเมชันโครงสร้างข้อมูลเชิงเส้น
   array | memory | linkedlist | stack | queue | git
   ========================================================= */
(function () {
  'use strict';
  const { Player, ui, uid, rand, h, register } = DSA;

  /* ---------------------------------------------------------
     1) อาร์เรย์ (Array) : เข้าถึง / แทรก / ลบ / ค้นหา
     --------------------------------------------------------- */
  register('array', root => {
    const CAP = 8;
    const P = new Player(root, { w: 760, h: 200, title: root.dataset.title || 'อาร์เรย์ (Array) — ข้อมูลเรียงต่อกันในหน่วยความจำ', legend: ['hl', 'act', 'new', 'err', 'done'] });
    let cells = [];
    const reset = () => { cells = Array(CAP).fill(null); [12, 25, 7, 40, 18].forEach((v, i) => cells[i] = { id: uid('a'), v }); };
    reset();
    const X = i => 60 + i * 91, Y = 108;
    const count = () => cells.filter(Boolean).length;

    function scene(o = {}) {
      const nodes = [];
      for (let i = 0; i < CAP; i++) nodes.push({ id: 'slot' + i, x: X(i), y: Y, w: 72, h: 56, cls: 'slot ' + ((o.slot && o.slot[i]) || ''), sub: `[${i}]`, subBig: true, top: '#' + (1000 + i * 4) });
      cells.forEach((c, i) => { if (c) nodes.push({ id: c.id, x: X(i), y: Y, w: 62, h: 46, text: c.v, cls: (o.cls && o.cls[c.id]) || '', enter: o.enter && o.enter[c.id] }); });
      (o.extra || []).forEach(n => nodes.push(n));
      return { nodes };
    }
    let F = [];
    const rec = (msg, line, o = {}, vars = {}, extra = {}) => F.push(Object.assign(scene(o), { msg, line, vars }, extra));

    const CODE = {
      access: ['# เข้าถึงข้อมูลด้วย index ใช้เวลาเท่ากันทุกช่อง O(1)', 'value = arr[index]', 'print(value)'],
      insert: ['def insert(arr, n, index, value):', '    for i in range(n - 1, index - 1, -1):', '        arr[i + 1] = arr[i]   # เลื่อนไปทางขวา', '    arr[index] = value', '    return n + 1'],
      remove: ['def delete(arr, n, index):', '    for i in range(index, n - 1):', '        arr[i] = arr[i + 1]   # เลื่อนไปทางซ้าย', '    arr[n - 1] = None', '    return n - 1'],
      search: ['def search(arr, n, target):', '    for i in range(n):', '        if arr[i] == target:', '            return i', '    return -1']
    };

    const inIdx = ui.input('index', 64), inVal = ui.input('ค่า', 64);
    const err = (msg, code) => { P.setCode(CODE[code]); P.still(Object.assign(scene(), { msg, tone: 'err' })); };

    function access() {
      const i = ui.num(inIdx), n = count();
      if (!(i >= 0 && i < n)) return err(`กรุณากรอก index ระหว่าง 0 ถึง ${n - 1}`, 'access');
      F = []; P.setCode(CODE.access);
      rec(`คำนวณที่อยู่: 1000 + (${i} × 4) = <b>#${1000 + i * 4}</b> แล้วกระโดดไปที่ช่องนั้นได้ทันที`, 2, { slot: { [i]: 'act' } }, { index: i });
      rec(`arr[${i}] = <b>${cells[i].v}</b> — ไม่ต้องไล่ดูช่องอื่นเลย จึงเร็วมาก O(1)`, 3, { cls: { [cells[i].id]: 'done' }, slot: { [i]: 'act' } }, { index: i, value: cells[i].v }, { tone: 'ok' });
      P.load(F);
    }

    function insert() {
      const i = ui.num(inIdx), v = ui.num(inVal), n = count();
      if (Number.isNaN(v)) return err('กรุณากรอกค่าที่จะเพิ่มเป็นตัวเลข', 'insert');
      if (n >= CAP) return err(`อาร์เรย์เต็มแล้ว (ขนาด ${CAP} ช่อง) — อาร์เรย์แบบ Static ขยายขนาดเองไม่ได้`, 'insert');
      if (!(i >= 0 && i <= n)) return err(`index ต้องอยู่ระหว่าง 0 ถึง ${n}`, 'insert');
      F = []; P.setCode(CODE.insert);
      rec(`ต้องการแทรก ${v} ที่ตำแหน่ง [${i}] ต้องเลื่อนข้อมูลตั้งแต่ [${i}] ไปทางขวาก่อน`, 1, { slot: { [i]: 'hl' } }, { n, index: i, value: v });
      for (let j = n - 1; j >= i; j--) {
        const c = cells[j];
        rec(`เลื่อน arr[${j}] = ${c.v} ไปไว้ที่ arr[${j + 1}]`, [2, 3], { cls: { [c.id]: 'hl' } }, { n, index: i, value: v, i: j });
        cells[j + 1] = c; cells[j] = null;
        rec(`เลื่อนแล้ว`, 3, { cls: { [c.id]: 'hl' } }, { n, index: i, value: v, i: j });
      }
      const nc = { id: uid('a'), v };
      cells[i] = nc;
      rec(`ใส่ค่า ${v} ลงใน arr[${i}]`, 4, { cls: { [nc.id]: 'new' }, enter: { [nc.id]: { y: 20 } } }, { n, index: i, value: v });
      rec(`แทรกเสร็จ! ต้องเลื่อนข้อมูล ${n - i} ครั้ง — ยิ่งแทรกใกล้หัวอาร์เรย์ ยิ่งต้องเลื่อนมาก`, 5, { cls: { [nc.id]: 'done' } }, { n: n + 1 }, { tone: 'ok' });
      P.load(F);
    }

    function remove() {
      const i = ui.num(inIdx), n = count();
      if (!(i >= 0 && i < n)) return err(`กรุณากรอก index ระหว่าง 0 ถึง ${n - 1}`, 'remove');
      F = []; P.setCode(CODE.remove);
      const del = cells[i];
      rec(`ต้องการลบ arr[${i}] = ${del.v}`, 1, { cls: { [del.id]: 'err' } }, { n, index: i });
      cells[i] = null;
      rec(`นำค่า ${del.v} ออก ช่อง [${i}] ว่าง ต้องเลื่อนข้อมูลด้านหลังมาเติม`, 1, { extra: [{ id: del.id, x: X(i), y: 18, w: 62, h: 46, text: del.v, cls: 'err', o: 0 }] }, { n, index: i });
      for (let j = i; j < n - 1; j++) {
        const c = cells[j + 1];
        rec(`เลื่อน arr[${j + 1}] = ${c.v} มาไว้ที่ arr[${j}]`, [2, 3], { cls: { [c.id]: 'hl' } }, { n, index: i, i: j });
        cells[j] = c; cells[j + 1] = null;
        rec('เลื่อนแล้ว', 3, { cls: { [c.id]: 'hl' } }, { n, index: i, i: j });
      }
      rec(`ช่องสุดท้าย arr[${n - 1}] กลายเป็น None`, 4, { slot: { [n - 1]: 'hl' } }, { n });
      rec(`ลบเสร็จ! จำนวนข้อมูลเหลือ ${n - 1} ตัว`, 5, {}, { n: n - 1 }, { tone: 'ok' });
      P.load(F);
    }

    function search() {
      const v = ui.num(inVal), n = count();
      if (Number.isNaN(v)) return err('กรุณากรอกค่าที่ต้องการค้นหาในช่อง "ค่า"', 'search');
      F = []; P.setCode(CODE.search);
      for (let i = 0; i < n; i++) {
        rec(`ตรวจ arr[${i}] = ${cells[i].v} เท่ากับ ${v} หรือไม่?`, [2, 3], { cls: { [cells[i].id]: 'hl' } }, { i, target: v });
        if (cells[i].v === v) { rec(`พบ ${v} ที่ index ${i} (ตรวจไป ${i + 1} ช่อง)`, 4, { cls: { [cells[i].id]: 'done' } }, { i, target: v }, { tone: 'ok' }); return P.load(F); }
      }
      rec(`ไม่พบ ${v} ในอาร์เรย์ คืนค่า -1`, 5, {}, { target: v }, { tone: 'err' });
      P.load(F);
    }

    P.controls.append(
      ui.group(ui.label('index'), inIdx, ui.label('ค่า'), inVal),
      ui.sep(),
      ui.btn('เข้าถึง arr[index]', access),
      ui.btn('แทรก', insert, 'primary'),
      ui.btn('ลบ', remove, 'danger'),
      ui.btn('ค้นหาค่า', search),
      ui.btn('รีเซ็ต', () => { reset(); P.setCode(CODE.insert); P.still(Object.assign(scene(), { msg: 'รีเซ็ตอาร์เรย์แล้ว' })); })
    );
    inIdx.value = 1; inVal.value = 99;
    P.setCode(CODE.insert);
    P.still(Object.assign(scene(), { msg: 'อาร์เรย์ขนาด 8 ช่อง เก็บข้อมูล 5 ตัว ตัวเลข # ด้านบนคือที่อยู่ในหน่วยความจำ (เพิ่มทีละ 4 ไบต์) ลองกด <b>แทรก</b> ดูนะ' }));
  });

  /* ---------------------------------------------------------
     2) Static vs Dynamic Memory Allocation
     --------------------------------------------------------- */
  register('memory', root => {
    const COLS = 8, ROWS = 3;
    const P = new Player(root, { w: 800, h: 310, title: 'การจองหน่วยความจำแบบ Static และ Dynamic', noAside: true, legend: [['act', 'Static (อาร์เรย์)'], ['new', 'Dynamic (โหนด)']] });
    const X = c => 62 + c * 96, Y = r => 62 + r * 92;
    let cells, dyn, stat;
    const reset = () => { cells = []; for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) cells.push({ r, c, owner: null, text: '' }); dyn = []; stat = null; };
    reset();
    function scene(hl) {
      const nodes = cells.map((m, k) => ({
        id: 'm' + k, x: X(m.c), y: Y(m.r), w: 86, h: 50, text: m.text, top: '0x' + (0x1A0 + k * 4).toString(16).toUpperCase(),
        cls: (m.owner === 'S' ? 'act' : m.owner === 'D' ? 'new' : 'slot') + (hl === k ? ' hl' : ''), sub: m.sub || ''
      }));
      const edges = [];
      for (let i = 1; i < dyn.length; i++) edges.push({ from: 'm' + dyn[i - 1], to: 'm' + dyn[i], cls: 'new', curve: 18 });
      return { nodes, edges };
    }
    function staticAlloc() {
      if (stat) return P.still(Object.assign(scene(), { msg: 'จองอาร์เรย์ไปแล้ว — ขนาดของอาร์เรย์แบบ Static ถูกกำหนดตายตัว เปลี่ยนไม่ได้ขณะโปรแกรมทำงาน', tone: 'err' }));
      const free = [];
      for (let r = 0; r < ROWS; r++) for (let c = 0; c <= COLS - 5; c++) {
        const ks = [0, 1, 2, 3, 4].map(d => r * COLS + c + d);
        if (ks.every(k => !cells[k].owner)) free.push(ks);
      }
      if (!free.length) return P.still(Object.assign(scene(), { msg: 'ไม่มีพื้นที่ว่างต่อเนื่องกัน 5 ช่อง! นี่คือข้อจำกัดของ Static — ต้องหาช่องว่างที่ติดกัน', tone: 'err' }));
      stat = free[rand(0, free.length - 1)];
      const F = [];
      stat.forEach((k, i) => { cells[k].owner = 'S'; cells[k].sub = `arr[${i}]`; cells[k].text = '?'; });
      F.push(Object.assign(scene(), { msg: 'โปรแกรมประกาศ <code>arr = [0] * 5</code> ระบบจองหน่วยความจำ <b>ติดกัน 5 ช่อง</b> ไว้ล่วงหน้าทันที (แม้ยังไม่ได้ใช้ก็ตาม)' }));
      stat.forEach((k, i) => { cells[k].text = (i + 1) * 10; });
      F.push(Object.assign(scene(), { msg: 'ใส่ข้อมูลลงในอาร์เรย์ ที่อยู่ของแต่ละช่องห่างกันเท่า ๆ กัน จึงคำนวณตำแหน่งได้ทันที', tone: 'ok' }));
      P.load(F);
    }
    function dynAlloc() {
      const free = cells.map((m, k) => (m.owner ? -1 : k)).filter(k => k >= 0);
      if (!free.length) return P.still(Object.assign(scene(), { msg: 'หน่วยความจำเต็ม (Out of memory)', tone: 'err' }));
      const k = free[rand(0, free.length - 1)];
      const F = [];
      F.push(Object.assign(scene(k), { msg: `ขอหน่วยความจำใหม่ขณะโปรแกรมทำงาน <code>Node(${(dyn.length + 1) * 5})</code> ระบบหาช่องว่างที่ไหนก็ได้ → ได้ที่อยู่ 0x${(0x1A0 + k * 4).toString(16).toUpperCase()}` }));
      cells[k].owner = 'D'; cells[k].text = (dyn.length + 1) * 5; cells[k].sub = 'node' + (dyn.length + 1);
      dyn.push(k);
      F.push(Object.assign(scene(), { msg: dyn.length > 1 ? 'โหนดไม่ได้อยู่ติดกัน จึงต้องใช้ <b>พอยน์เตอร์ (ลูกศร)</b> ชี้ไปยังโหนดถัดไป' : 'ได้โหนดแรกแล้ว ลองกดเพิ่มอีกหลาย ๆ ครั้ง', tone: 'ok' }));
      P.load(F);
    }
    function freeNode() {
      if (!dyn.length) return P.still(Object.assign(scene(), { msg: 'ยังไม่มีโหนดแบบ Dynamic ให้คืนหน่วยความจำ', tone: 'err' }));
      const k = dyn.pop();
      const F = [Object.assign(scene(k), { msg: `คืนหน่วยความจำของ ${cells[k].sub} (เหมือน <code>del node</code>) ให้ระบบนำไปใช้ใหม่ได้` })];
      Object.assign(cells[k], { owner: null, text: '', sub: '' });
      F.push(Object.assign(scene(), { msg: 'คืนหน่วยความจำแล้ว — Dynamic ใช้หน่วยความจำเท่าที่จำเป็นจริง ๆ', tone: 'ok' }));
      P.load(F);
    }
    P.controls.append(
      ui.btn('Static: จองอาร์เรย์ 5 ช่อง', staticAlloc, 'primary'),
      ui.btn('Dynamic: สร้างโหนดใหม่', dynAlloc, 'primary'),
      ui.btn('Dynamic: คืนหน่วยความจำ', freeNode, 'danger'),
      ui.btn('ล้างหน่วยความจำ', () => { reset(); P.still(Object.assign(scene(), { msg: 'หน่วยความจำว่างทั้งหมด' })); })
    );
    P.still(Object.assign(scene(), { msg: 'แต่ละช่องคือหน่วยความจำ 1 ตำแหน่ง ตัวเลขด้านบนคือที่อยู่ (Address) ลองกดปุ่มด้านบนเพื่อเปรียบเทียบการจองทั้ง 2 แบบ' }));
  });

  /* ---------------------------------------------------------
     3) ลิงก์ลิสต์ (Singly / Doubly Linked List)
     --------------------------------------------------------- */
  register('linkedlist', root => {
    const dbl = root.dataset.variant === 'double';
    const MAXN = dbl ? 5 : 6;
    const W = dbl ? 860 : 860, Y = 110, FY = 218;
    const STEP = dbl ? 142 : 124, X0 = dbl ? 85 : 75;
    const NW = dbl ? 104 : 86;
    const P = new Player(root, { w: W, h: 270, side: true, sideTitle: 'ผลลัพธ์', title: root.dataset.title || (dbl ? 'Doubly Linked List — ลิงก์ลิสต์สองทาง' : 'Singly Linked List — ลิงก์ลิสต์ทางเดียว'), legend: [['act', 'pointer cur'], ['new', 'โหนดใหม่'], ['hl', 'กำลังตรวจสอบ'], ['err', 'โหนดที่จะลบ'], ['done', 'พบข้อมูล']] });
    let M, head;
    function reset() {
      M = new Map(); head = null;
      let prev = null;
      [10, 20, 30, 40].forEach(v => {
        const id = uid('n'); M.set(id, { id, v, next: null, prev: prev, fx: 0, fy: FY });
        if (prev) M.get(prev).next = id; else head = id;
        prev = id;
      });
    }
    reset();
    const X = i => X0 + i * STEP;
    function chain() { const out = []; let c = head, guard = 0; while (c && guard++ < 20) { out.push(c); c = M.get(c).next; } return out; }

    function scene(o = {}) {
      const order = o.order || chain();
      const pos = {};
      order.forEach((id, i) => pos[id] = { x: X(i), y: Y });
      Object.assign(pos, o.pos || {});
      const nodes = [], edges = [];
      for (const m of M.values()) {
        const p = pos[m.id] || { x: m.fx, y: m.fy };
        nodes.push({ id: m.id, x: p.x, y: p.y, w: NW, h: 46, shape: dbl ? 'node3' : 'node2', text: m.v, cls: (o.cls && o.cls[m.id]) || '', enter: o.enter && o.enter[m.id] });
      }
      const nullX = X(order.length);
      nodes.push({ id: 'null', x: nullX - (dbl ? 20 : 25), y: Y, shape: 'label', text: 'None', cls: 'th' });
      for (const m of M.values()) {
        if (m.next) edges.push({ from: m.id, to: m.next, fs: 'r', dy: dbl ? -7 : undefined, cls: (o.ecls && o.ecls[m.id]) || '' });
        else if (order.includes(m.id) && order[order.length - 1] === m.id) edges.push({ from: m.id, to: 'null', fs: 'r', cls: 'thin' });
        if (dbl && m.prev) edges.push({ id: 'p' + m.id + '>' + m.prev, from: m.id, to: m.prev, fs: 'l', dy: 7, cls: 'thin ' + ((o.pcls && o.pcls[m.id]) || '') });
      }
      // พอยน์เตอร์ head / cur / prev
      const ptr = (name, target, below, cls, dx = 0) => {
        const tp = target ? (pos[target] || { x: M.get(target).fx, y: M.get(target).fy }) : { x: nullX - 25, y: Y };
        nodes.push({ id: 'p-' + name, x: tp.x + dx, y: below ? tp.y + 62 : tp.y - 64, shape: 'label', text: name, cls });
        edges.push({ id: 'pe-' + name, from: 'p-' + name, to: target || 'null', cls: 'ptr' });
      };
      ptr('head', head, false, '');
      if (o.cur !== undefined) ptr('cur', o.cur, true, 'hl', o.prev !== undefined ? 14 : 0);
      if (o.prev !== undefined && o.prev !== null) ptr('prev', o.prev, true, 'new', -14);
      return { nodes, edges };
    }

    let F = [];
    let out = '';
    const rec = (msg, line, o = {}, vars = {}, extra = {}) => F.push(Object.assign(scene(o), { msg, line, vars, side: `<div class="cap">ผลการทำงาน</div><div class="term">${out || '&nbsp;'}</div>` }, extra));
    const val = id => (id ? M.get(id).v : 'None');

    const CODE = dbl ? {
      head: ['def insert_head(data):', '    global head', '    new_node = Node(data)', '    new_node.next = head', '    if head is not None:', '        head.prev = new_node', '    head = new_node'],
      tail: ['def insert_tail(data):', '    global head', '    new_node = Node(data)', '    if head is None:', '        head = new_node; return', '    cur = head', '    while cur.next is not None:', '        cur = cur.next', '    cur.next = new_node', '    new_node.prev = cur'],
      del: ['def delete(key):', '    global head', '    cur = head', '    while cur and cur.data != key:', '        cur = cur.next', '    if cur is None: return', '    if cur.prev: cur.prev.next = cur.next', '    else: head = cur.next', '    if cur.next: cur.next.prev = cur.prev', '    del cur   # คืนหน่วยความจำ'],
      trav: ['def traverse():', '    cur = head', '    while cur is not None:', '        print(cur.data, end=" <-> ")', '        cur = cur.next', '    print("None")']
    } : {
      head: ['def insert_head(data):', '    global head', '    new_node = Node(data)', '    new_node.next = head', '    head = new_node'],
      tail: ['def insert_tail(data):', '    global head', '    new_node = Node(data)', '    if head is None:', '        head = new_node; return', '    cur = head', '    while cur.next is not None:', '        cur = cur.next', '    cur.next = new_node'],
      pos: ['def insert_at(pos, data):   # pos เริ่มนับที่ 0', '    if pos == 0:', '        return insert_head(data)', '    cur = head', '    for i in range(pos - 1):', '        cur = cur.next', '    new_node = Node(data)', '    new_node.next = cur.next', '    cur.next = new_node'],
      del: ['def delete(key):', '    global head', '    cur, prev = head, None', '    while cur is not None and cur.data != key:', '        prev = cur', '        cur = cur.next', '    if cur is None:', '        return             # ไม่พบข้อมูล', '    if prev is None:', '        head = cur.next    # ลบโหนดแรก', '    else:', '        prev.next = cur.next', '    del cur                # คืนหน่วยความจำ'],
      trav: ['def traverse():', '    cur = head', '    while cur is not None:', '        print(cur.data, end=" -> ")', '        cur = cur.next', '    print("None")'],
      search: ['def search(key):', '    cur = head', '    index = 0', '    while cur is not None:', '        if cur.data == key:', '            return index', '        cur = cur.next', '        index += 1', '    return -1']
    };

    const inVal = ui.input('ค่า', 64, '25'), inPos = ui.input('ตำแหน่ง', 70, '2');
    const err = (msg, code) => { P.setCode(CODE[code]); P.still(Object.assign(scene(), { msg, tone: 'err' })); };
    const newNode = (v, x) => { const id = uid('n'); M.set(id, { id, v, next: null, prev: null, fx: x, fy: FY }); return id; };

    function insHead() {
      const v = ui.num(inVal); if (Number.isNaN(v)) return err('กรุณากรอกค่าเป็นตัวเลข', 'head');
      if (M.size >= MAXN) return err(`ตัวอย่างนี้แสดงได้สูงสุด ${MAXN} โหนด ลองลบโหนดก่อน`, 'head');
      F = []; out = ''; P.setCode(CODE.head);
      const n = newNode(v, X(0));
      rec(`สร้างโหนดใหม่ data = ${v} (ระบบจองหน่วยความจำให้แบบ Dynamic)`, 3, { cls: { [n]: 'new' }, enter: { [n]: { y: FY + 40 } } }, { data: v });
      M.get(n).next = head;
      rec(`ให้ new_node.next ชี้ไปที่โหนดแรกเดิม (${val(head)})`, 4, { cls: { [n]: 'new' }, ecls: { [n]: 'new' } }, { data: v });
      if (dbl && head) { M.get(head).prev = n; rec(`ให้ head.prev ชี้กลับมาที่โหนดใหม่`, [5, 6], { cls: { [n]: 'new' }, pcls: { [head]: 'new' } }, { data: v }); }
      head = n;
      rec(`ย้าย head มาชี้ที่โหนดใหม่ → โหนดใหม่กลายเป็นโหนดแรก`, dbl ? 7 : 5, { cls: { [n]: 'new' } }, { data: v });
      rec(`เพิ่มที่ต้นลิสต์เสร็จ ไม่ต้องเลื่อนข้อมูลใด ๆ เลย ใช้เวลา O(1)`, null, { cls: { [n]: 'done' } }, {}, { tone: 'ok' });
      P.load(F);
    }

    function insTail() {
      const v = ui.num(inVal); if (Number.isNaN(v)) return err('กรุณากรอกค่าเป็นตัวเลข', 'tail');
      if (M.size >= MAXN) return err(`ตัวอย่างนี้แสดงได้สูงสุด ${MAXN} โหนด ลองลบโหนดก่อน`, 'tail');
      F = []; out = ''; P.setCode(CODE.tail);
      const ord = chain();
      const n = newNode(v, X(ord.length));
      rec(`สร้างโหนดใหม่ data = ${v}`, 3, { cls: { [n]: 'new' }, enter: { [n]: { y: FY + 40 } } }, { data: v });
      if (!head) { head = n; rec('ลิสต์ว่าง ให้ head ชี้ที่โหนดใหม่เลย', [4, 5], { cls: { [n]: 'new' } }); P.load(F); return; }
      let cur = head;
      rec(`เริ่มที่ cur = head (${val(cur)})`, 6, { cur, cls: { [n]: 'new', [cur]: 'hl' } }, { cur: val(cur) });
      while (M.get(cur).next) {
        rec(`cur.next ไม่ใช่ None → เดินต่อ`, 7, { cur, cls: { [n]: 'new', [cur]: 'hl' } }, { cur: val(cur) });
        cur = M.get(cur).next;
        rec(`cur = cur.next (${val(cur)})`, 8, { cur, cls: { [n]: 'new', [cur]: 'hl' } }, { cur: val(cur) });
      }
      rec(`cur.next เป็น None แสดงว่า cur คือโหนดสุดท้าย`, 7, { cur, cls: { [n]: 'new', [cur]: 'act' } }, { cur: val(cur) });
      M.get(cur).next = n;
      rec(`ให้ cur.next ชี้ไปที่โหนดใหม่`, 9, { cur, cls: { [n]: 'new', [cur]: 'act' }, ecls: { [cur]: 'new' } }, { cur: val(cur) });
      if (dbl) { M.get(n).prev = cur; rec(`ให้ new_node.prev ชี้กลับไปที่ cur`, 10, { cur, cls: { [n]: 'new' }, pcls: { [n]: 'new' } }, { cur: val(cur) }); }
      rec(`เพิ่มท้ายลิสต์เสร็จ (ต้องเดินผ่านทุกโหนด จึงใช้เวลา O(n))`, null, { cls: { [n]: 'done' } }, {}, { tone: 'ok' });
      P.load(F);
    }

    function insPos() {
      const v = ui.num(inVal), p = ui.num(inPos), len = chain().length;
      if (Number.isNaN(v)) return err('กรุณากรอกค่าเป็นตัวเลข', 'pos');
      if (!(p >= 0 && p <= len)) return err(`ตำแหน่งต้องอยู่ระหว่าง 0 ถึง ${len}`, 'pos');
      if (M.size >= MAXN) return err(`ตัวอย่างนี้แสดงได้สูงสุด ${MAXN} โหนด`, 'pos');
      if (p === 0) return insHead();
      F = []; out = ''; P.setCode(CODE.pos);
      let cur = head;
      rec(`เริ่มที่ cur = head (${val(cur)}) ต้องเดินไปหาโหนดก่อนตำแหน่ง ${p}`, 4, { cur, cls: { [cur]: 'hl' } }, { pos: p, cur: val(cur) });
      for (let i = 0; i < p - 1; i++) {
        cur = M.get(cur).next;
        rec(`cur = cur.next (${val(cur)})`, [5, 6], { cur, cls: { [cur]: 'hl' } }, { pos: p, i, cur: val(cur) });
      }
      const ord = chain();
      const idx = ord.indexOf(cur);
      const n = newNode(v, (X(idx) + X(idx + 1)) / 2);
      rec(`สร้างโหนดใหม่ data = ${v}`, 7, { cur, cls: { [n]: 'new', [cur]: 'act' }, enter: { [n]: { y: FY + 40 } } }, { pos: p, cur: val(cur) });
      M.get(n).next = M.get(cur).next;
      rec(`new_node.next = cur.next (ชี้ไปที่ ${val(M.get(n).next)}) — ต้องทำขั้นนี้ก่อน ไม่อย่างนั้นจะหาโหนดที่เหลือไม่เจอ!`, 8, { cur, order: ord, cls: { [n]: 'new', [cur]: 'act' }, ecls: { [n]: 'new' } }, { pos: p, cur: val(cur) });
      M.get(cur).next = n;
      rec(`cur.next = new_node — ต่อโหนดใหม่เข้ากับลิสต์`, 9, { cur, order: ord, cls: { [n]: 'new', [cur]: 'act' }, ecls: { [cur]: 'new' } }, { pos: p, cur: val(cur) });
      rec(`แทรกที่ตำแหน่ง ${p} เสร็จ — เปลี่ยนแค่ลูกศร 2 เส้น ไม่ต้องเลื่อนข้อมูลเหมือนอาร์เรย์`, null, { cls: { [n]: 'done' } }, {}, { tone: 'ok' });
      P.load(F);
    }

    function del() {
      const v = ui.num(inVal); if (Number.isNaN(v)) return err('กรุณากรอกค่าที่ต้องการลบ', 'del');
      F = []; out = ''; P.setCode(CODE.del);
      const ord = chain();
      let cur = head, prev = null;
      if (dbl) {
        rec(`เริ่มที่ cur = head`, 3, { cur, cls: cur ? { [cur]: 'hl' } : {} }, { key: v, cur: val(cur) });
        while (cur && M.get(cur).v !== v) {
          cur = M.get(cur).next;
          rec(`ยังไม่ใช่ ${v} → cur = cur.next`, [4, 5], { cur, cls: cur ? { [cur]: 'hl' } : {} }, { key: v, cur: val(cur) });
        }
        if (!cur) { rec(`ไม่พบ ${v} ในลิสต์`, 6, { cur: null }, { key: v }, { tone: 'err' }); return P.load(F); }
        const m = M.get(cur);
        rec(`พบโหนด ${v} ที่ต้องการลบ`, 6, { cur, cls: { [cur]: 'err' } }, { key: v, cur: v });
        if (m.prev) M.get(m.prev).next = m.next; else head = m.next;
        rec(m.prev ? `ให้โหนดก่อนหน้า (${val(m.prev)}) ข้ามไปชี้ ${val(m.next)}` : `ลบโหนดแรก → head = cur.next`, [7, 8], { cur, order: ord, cls: { [cur]: 'err' }, ecls: m.prev ? { [m.prev]: 'new' } : {} }, { key: v });
        if (m.next) { M.get(m.next).prev = m.prev; rec(`ให้โหนดถัดไป (${val(m.next)}).prev ชี้ย้อนกลับไป ${val(m.prev)}`, 9, { cur, order: ord, cls: { [cur]: 'err' }, pcls: { [m.next]: 'new' } }, { key: v }); }
        rec('นำโหนดออกจากลิสต์และคืนหน่วยความจำ', 10, { cur, order: ord, pos: { [cur]: { x: X(ord.indexOf(cur)), y: FY + 20 } }, cls: { [cur]: 'err' } }, { key: v });
        M.delete(cur);
        rec(`ลบ ${v} เสร็จแล้ว`, null, {}, {}, { tone: 'ok' });
        return P.load(F);
      }
      rec(`เริ่มที่ cur = head, prev = None`, 3, { cur, prev: null, cls: cur ? { [cur]: 'hl' } : {} }, { key: v, cur: val(cur), prev: null });
      while (cur && M.get(cur).v !== v) {
        rec(`${M.get(cur).v} ≠ ${v} → เดินต่อ`, 4, { cur, prev, cls: { [cur]: 'hl' } }, { key: v, cur: val(cur), prev: val(prev) });
        prev = cur; cur = M.get(cur).next;
        rec(`prev = cur, cur = cur.next`, [5, 6], { cur, prev, cls: cur ? { [cur]: 'hl' } : {} }, { key: v, cur: val(cur), prev: val(prev) });
      }
      if (!cur) { rec(`cur เป็น None แสดงว่าไม่พบ ${v}`, [7, 8], { cur: null, prev }, { key: v, cur: null }, { tone: 'err' }); return P.load(F); }
      rec(`พบ ${v} แล้ว! นี่คือโหนดที่จะลบ`, 4, { cur, prev, cls: { [cur]: 'err' } }, { key: v, cur: v, prev: val(prev) });
      const nx = M.get(cur).next;
      if (!prev) {
        head = nx;
        rec(`prev เป็น None แสดงว่าเป็นโหนดแรก → ย้าย head ไปที่ ${val(nx)}`, [9, 10], { cur, order: ord, cls: { [cur]: 'err' } }, { key: v, cur: v, prev: null });
      } else {
        M.get(prev).next = nx;
        rec(`prev.next = cur.next — ให้ ${val(prev)} ข้ามไปชี้ ${val(nx)} (ข้ามโหนดที่จะลบ)`, 12, { cur, prev, order: ord, cls: { [cur]: 'err' }, ecls: { [prev]: 'new' } }, { key: v, cur: v, prev: val(prev) });
      }
      rec(`ลบโหนดออกและคืนหน่วยความจำ (del cur)`, 13, { order: ord, pos: { [cur]: { x: X(ord.indexOf(cur)), y: FY + 20 } }, cls: { [cur]: 'err' } }, { key: v });
      M.delete(cur);
      rec(`ลบ ${v} เสร็จแล้ว — โหนดที่เหลือต่อกันเหมือนเดิม`, null, {}, {}, { tone: 'ok' });
      P.load(F);
    }

    function traverse(findKey) {
      const isSearch = findKey !== undefined && !dbl;
      F = []; out = ''; P.setCode(isSearch ? CODE.search : CODE.trav);
      let cur = head, i = 0;
      const sep = dbl ? ' <-> ' : ' -> ';
      if (isSearch) {
        rec(`เริ่มที่ cur = head, index = 0`, [2, 3], { cur, cls: cur ? { [cur]: 'hl' } : {} }, { key: findKey, index: 0, cur: val(cur) });
        while (cur) {
          if (M.get(cur).v === findKey) { rec(`พบ ${findKey} ที่ index ${i}`, [5, 6], { cur, cls: { [cur]: 'done' } }, { key: findKey, index: i, cur: val(cur) }, { tone: 'ok' }); return P.load(F); }
          rec(`${M.get(cur).v} ≠ ${findKey}`, 5, { cur, cls: { [cur]: 'hl' } }, { key: findKey, index: i, cur: val(cur) });
          cur = M.get(cur).next; i++;
          rec(`cur = cur.next, index = ${i}`, [7, 8], { cur, cls: cur ? { [cur]: 'hl' } : {} }, { key: findKey, index: i, cur: val(cur) });
        }
        rec(`cur เป็น None แล้ว ไม่พบ ${findKey} คืนค่า -1`, 9, { cur: null }, { key: findKey }, { tone: 'err' });
        return P.load(F);
      }
      rec('เริ่มต้นที่ cur = head', 2, { cur, cls: cur ? { [cur]: 'act' } : {} }, { cur: val(cur) });
      const done = {};
      while (cur) {
        rec('cur ไม่ใช่ None → ทำงานต่อ', 3, { cur, cls: Object.assign({}, done, { [cur]: 'act' }) }, { cur: val(cur) });
        out += M.get(cur).v + sep;
        rec(`พิมพ์ ${M.get(cur).v}`, 4, { cur, cls: Object.assign({}, done, { [cur]: 'act' }) }, { cur: val(cur) });
        done[cur] = 'done';
        cur = M.get(cur).next;
        rec(`เลื่อน cur ไปโหนดถัดไป`, 5, { cur, cls: Object.assign({}, done, cur ? { [cur]: 'act' } : {}) }, { cur: val(cur) });
      }
      out += 'None';
      rec('cur เป็น None แล้ว จบการท่องลิสต์', 6, { cur: null, cls: done }, { cur: null }, { tone: 'ok' });
      P.load(F);
    }

    const ctl = [ui.group(ui.label('ค่า'), inVal)];
    if (!dbl) ctl.push(ui.group(ui.label('ตำแหน่ง'), inPos));
    ctl.push(ui.sep(), ui.btn('เพิ่มที่หัว', insHead, 'primary'), ui.btn('เพิ่มที่ท้าย', insTail, 'primary'));
    if (!dbl) ctl.push(ui.btn('แทรกตามตำแหน่ง', insPos, 'primary'));
    ctl.push(ui.btn('ลบตามค่า', del, 'danger'), ui.btn('ท่องลิสต์', () => traverse()));
    if (!dbl) ctl.push(ui.btn('ค้นหา', () => { const v = ui.num(inVal); if (Number.isNaN(v)) return err('กรอกค่าที่จะค้นหา', 'search'); traverse(v); }));
    ctl.push(ui.btn('รีเซ็ต', () => { reset(); out = ''; P.still(Object.assign(scene(), { msg: 'รีเซ็ตลิสต์แล้ว' })); }));
    P.controls.append(...ctl);
    P.setCode(CODE.trav);
    P.still(Object.assign(scene(), {
      msg: dbl ? 'แต่ละโหนดมี 3 ส่วน: <b>prev | data | next</b> ลูกศรบนชี้ไปข้างหน้า ลูกศรล่างชี้ย้อนกลับ ทำให้เดินได้ทั้งสองทิศทาง'
        : 'แต่ละโหนดมี 2 ส่วน: <b>data</b> (ข้อมูล) และ <b>next</b> (พอยน์เตอร์ชี้โหนดถัดไป) โหนดสุดท้ายชี้ไปที่ None',
      side: '<div class="cap">ผลการทำงาน</div><div class="term">&nbsp;</div>'
    }));
  });

  /* ---------------------------------------------------------
     4) สแต็ก (Stack) — LIFO
     --------------------------------------------------------- */
  register('stack', root => {
    const MAX = 5;
    const P = new Player(root, { w: 640, h: 360, title: root.dataset.title || 'สแต็ก (Stack) — เข้าหลัง ออกก่อน (LIFO)', legend: [['new', 'ข้อมูลที่เพิ่ม'], ['act', 'ข้อมูลบนสุด (top)'], ['hl', 'ข้อมูลที่ถูกดึงออก'], ['err', 'Overflow / Underflow']] });
    let st = [], top = -1, out = null;
    const SX = 300, Yi = i => 305 - i * 52;
    function scene(o = {}) {
      const nodes = [];
      for (let i = 0; i < MAX; i++) {
        nodes.push({ id: 'slot' + i, x: SX, y: Yi(i), w: 150, h: 46, cls: 'slot ' + (o.slotCls || '') });
        nodes.push({ id: 'ix' + i, x: SX - 112, y: Yi(i), shape: 'label', text: `[${i}]`, cls: 'th' });
      }
      st.forEach((e, i) => nodes.push({ id: e.id, x: SX, y: Yi(i), w: 136, h: 40, text: e.v, cls: (o.cls && o.cls[e.id]) || (i === top ? 'act' : ''), enter: o.enter && o.enter[e.id] }));
      const ty = top >= 0 ? Yi(top) : Yi(0) + 46;
      nodes.push({ id: 'ptr', x: SX + 150, y: ty, shape: 'label', text: `◀ top = ${top}`, cls: 'big' });
      if (out) nodes.push({ id: out.id, x: 545, y: 120, w: 110, h: 40, text: out.v, cls: 'hl', sub: 'ค่าที่ pop ได้' });
      nodes.push({ id: 'cap', x: SX, y: 30, shape: 'label', text: `MAX = ${MAX}`, cls: 'th' });
      return { nodes };
    }
    const CODE = {
      push: ['MAX = 5', 'stack = [None] * MAX', 'top = -1', '', 'def push(item):', '    global top', '    if top == MAX - 1:', '        print("Stack Overflow!")', '        return', '    top += 1', '    stack[top] = item'],
      pop: ['def pop():', '    global top', '    if top == -1:', '        print("Stack Underflow!")', '        return None', '    item = stack[top]', '    stack[top] = None   # คืนหน่วยความจำ', '    top -= 1', '    return item'],
      peek: ['def peek():', '    if top == -1:', '        return None', '    return stack[top]   # ดูค่าโดยไม่ลบ']
    };
    const inVal = ui.input('ค่า', 70, 'A');
    let F;
    const rec = (msg, line, o = {}, extra = {}) => F.push(Object.assign(scene(o), { msg, line, vars: { top, MAX } }, extra));
    let auto = 0;
    function push() {
      let v = String(inVal.value).trim() || String.fromCharCode(65 + (auto % 26));
      auto++;
      F = []; P.setCode(CODE.push); out = null;
      rec(`เรียก push("${v}") ตรวจสอบก่อนว่าสแต็กเต็มหรือยัง (top == MAX - 1 ?)`, 7);
      if (top === MAX - 1) {
        rec(`top = ${top} เท่ากับ MAX - 1 → <b>Stack Overflow!</b> ไม่สามารถเพิ่มข้อมูลได้`, [7, 8, 9], { slotCls: 'err' }, { tone: 'err' });
        return P.load(F);
      }
      top++;
      rec(`ยังไม่เต็ม → เพิ่มค่า top เป็น ${top}`, 10);
      const e = { id: uid('s'), v };
      st[top] = e;
      rec(`นำ "${v}" ใส่ลงใน stack[${top}] (วางไว้บนสุด)`, 11, { cls: { [e.id]: 'new' }, enter: { [e.id]: { y: 20 } } });
      rec(`push สำเร็จ ตอนนี้มีข้อมูล ${top + 1} ตัว`, null, {}, { tone: 'ok' });
      inVal.value = String.fromCharCode(65 + (auto % 26));
      P.load(F);
    }
    function pop() {
      F = []; P.setCode(CODE.pop); out = null;
      rec('เรียก pop() ตรวจสอบก่อนว่าสแต็กว่างหรือไม่ (top == -1 ?)', 3);
      if (top === -1) { rec('top = -1 → <b>Stack Underflow!</b> ไม่มีข้อมูลให้ดึง', [3, 4, 5], { slotCls: 'err' }, { tone: 'err' }); return P.load(F); }
      const e = st[top];
      rec(`item = stack[${top}] = "${e.v}" (ข้อมูลที่อยู่บนสุดเสมอ)`, 6, { cls: { [e.id]: 'hl' } });
      st.length = top; out = e;
      rec(`stack[${top}] = None — ล้างช่องเพื่อคืนหน่วยความจำ`, 7);
      top--;
      rec(`ลดค่า top เป็น ${top}`, 8);
      rec(`pop ได้ค่า "${e.v}" — ข้อมูลที่เข้ามาหลังสุดจะออกก่อน (LIFO)`, 9, {}, { tone: 'ok' });
      P.load(F);
    }
    function peek() {
      F = []; P.setCode(CODE.peek); out = null;
      if (top === -1) { rec('สแต็กว่าง peek() คืนค่า None', [2, 3], {}, { tone: 'err' }); return P.load(F); }
      rec(`ดูค่าบนสุด stack[${top}] = "${st[top].v}" โดยไม่ลบออก`, 4, { cls: { [st[top].id]: 'hl' } }, { tone: 'ok' });
      P.load(F);
    }
    P.controls.append(ui.group(ui.label('ค่า'), inVal), ui.sep(), ui.btn('Push', push, 'primary'), ui.btn('Pop', pop, 'danger'), ui.btn('Peek', peek),
      ui.btn('ล้าง', () => { st = []; top = -1; out = null; P.still(Object.assign(scene(), { msg: 'สแต็กว่างแล้ว', vars: { top, MAX } })); }));
    ui.onEnter(inVal, push);
    P.setCode(CODE.push);
    P.still(Object.assign(scene(), { msg: 'สแต็กเหมือนจานที่วางซ้อนกัน — วางจานใบใหม่ไว้บนสุด และหยิบจากบนสุดเท่านั้น ลองกด <b>Push</b> หลาย ๆ ครั้งจนเต็ม', vars: { top, MAX } }));
  });

  /* ---------------------------------------------------------
     5) คิว (Queue) — FIFO แบบวงกลม (Circular Queue)
     --------------------------------------------------------- */
  register('queue', root => {
    const MAX = 5;
    const P = new Player(root, { w: 760, h: 290, title: root.dataset.title || 'คิว (Queue) — เข้าก่อน ออกก่อน (FIFO)', legend: [['new', 'เข้าคิว (enqueue)'], ['hl', 'ออกจากคิว (dequeue)'], ['err', 'Queue Full / Empty']] });
    let q = Array(MAX).fill(null), front = 0, rear = -1, count = 0, out = null;
    const X = i => 180 + i * 102, Y = 150;
    function scene(o = {}) {
      const nodes = [];
      for (let i = 0; i < MAX; i++) nodes.push({ id: 'slot' + i, x: X(i), y: Y, w: 88, h: 56, cls: 'slot ' + (o.slotCls || ''), sub: `[${i}]`, subBig: true });
      q.forEach((e, i) => { if (e) nodes.push({ id: e.id, x: X(i), y: Y, w: 78, h: 46, text: e.v, cls: (o.cls && o.cls[e.id]) || '', enter: o.enter && o.enter[e.id] }); });
      nodes.push({ id: 'pf', x: X(front), y: Y - 66, shape: 'label', text: `front ▼`, cls: 'done' });
      const r = rear < 0 ? -1 : rear;
      nodes.push({ id: 'pr', x: r < 0 ? X(0) - 100 : X(r), y: Y + 68, shape: 'label', text: `▲ rear = ${rear}`, cls: 'new' });
      nodes.push({ id: 'in', x: 715, y: Y, shape: 'label', text: '◀ เข้า', cls: 'th' });
      nodes.push({ id: 'outl', x: 50, y: Y - 40, shape: 'label', text: 'ออก ◀', cls: 'th' });
      if (out) nodes.push({ id: out.id, x: 55, y: Y, w: 78, h: 46, text: out.v, cls: 'hl' });
      nodes.push({ id: 'wrap', x: 384, y: 262, shape: 'label', text: '↺ เมื่อถึงช่องสุดท้าย จะวนกลับไปช่อง [0] ด้วย (index + 1) % MAX', cls: 'th' });
      return { nodes };
    }
    const CODE = {
      enq: ['MAX = 5', 'queue = [None] * MAX', 'front, rear, count = 0, -1, 0', '', 'def enqueue(item):', '    global rear, count', '    if count == MAX:', '        print("Queue Full!")', '        return', '    rear = (rear + 1) % MAX', '    queue[rear] = item', '    count += 1'],
      deq: ['def dequeue():', '    global front, count', '    if count == 0:', '        print("Queue Empty!")', '        return None', '    item = queue[front]', '    queue[front] = None   # คืนหน่วยความจำ', '    front = (front + 1) % MAX', '    count -= 1', '    return item']
    };
    const inVal = ui.input('ค่า', 70, 'ก้อง');
    const names = ['ก้อง', 'แนน', 'บอส', 'ฝน', 'ต้น', 'มายด์', 'เจ', 'พลอย', 'นัท', 'ปาล์ม'];
    let auto = 1, F;
    const rec = (msg, line, o = {}, extra = {}) => F.push(Object.assign(scene(o), { msg, line, vars: { front, rear, count, MAX } }, extra));
    function enq() {
      const v = String(inVal.value).trim() || names[auto % names.length];
      F = []; P.setCode(CODE.enq); out = null;
      rec(`enqueue("${v}") — ตรวจสอบก่อนว่าคิวเต็มหรือไม่ (count == MAX ?)`, 7);
      if (count === MAX) { rec(`count = ${count} เท่ากับ MAX → <b>Queue Full!</b> ต้องรอให้มีคนออกจากคิวก่อน`, [7, 8, 9], { slotCls: 'err' }, { tone: 'err' }); return P.load(F); }
      const old = rear;
      rear = (rear + 1) % MAX;
      rec(`rear = (${old} + 1) % ${MAX} = ${rear}`, 10);
      const e = { id: uid('q'), v };
      q[rear] = e;
      rec(`นำ "${v}" ไปต่อท้ายคิวที่ queue[${rear}]`, 11, { cls: { [e.id]: 'new' }, enter: { [e.id]: { x: 720 } } });
      count++;
      rec(`count = ${count} — เข้าคิวสำเร็จ`, 12, {}, { tone: 'ok' });
      auto++; inVal.value = names[auto % names.length];
      P.load(F);
    }
    function deq() {
      F = []; P.setCode(CODE.deq); out = null;
      rec('dequeue() — ตรวจสอบก่อนว่าคิวว่างหรือไม่ (count == 0 ?)', 3);
      if (count === 0) { rec('count = 0 → <b>Queue Empty!</b> ไม่มีข้อมูลในคิว', [3, 4, 5], { slotCls: 'err' }, { tone: 'err' }); return P.load(F); }
      const e = q[front];
      rec(`item = queue[${front}] = "${e.v}" (คนที่อยู่หน้าสุด)`, 6, { cls: { [e.id]: 'hl' } });
      q[front] = null; out = e;
      rec(`queue[${front}] = None — ล้างช่องเพื่อคืนหน่วยความจำ`, 7);
      const old = front;
      front = (front + 1) % MAX;
      rec(`front = (${old} + 1) % ${MAX} = ${front}`, 8);
      count--;
      rec(`count = ${count} — "${e.v}" ได้รับบริการแล้ว (เข้าก่อน ออกก่อน)`, [9, 10], {}, { tone: 'ok' });
      P.load(F);
    }
    P.controls.append(ui.group(ui.label('ค่า'), inVal), ui.sep(), ui.btn('Enqueue', enq, 'primary'), ui.btn('Dequeue', deq, 'danger'),
      ui.btn('ล้าง', () => { q = Array(MAX).fill(null); front = 0; rear = -1; count = 0; out = null; P.still(Object.assign(scene(), { msg: 'คิวว่างแล้ว', vars: { front, rear, count, MAX } })); }));
    ui.onEnter(inVal, enq);
    P.setCode(CODE.enq);
    P.still(Object.assign(scene(), { msg: 'คิวเหมือนการต่อแถวซื้ออาหาร — คนมาก่อนได้ก่อน เข้าทางท้ายแถว (rear) ออกทางหน้าแถว (front)', vars: { front, rear, count, MAX } }));
  });

  /* ---------------------------------------------------------
     6) Git — Working Directory → Staging → Repository → Remote
     --------------------------------------------------------- */
  register('git', root => {
    const P = new Player(root, { w: 900, h: 340, title: 'การทำงานของ Git (ระบบควบคุมเวอร์ชัน)', side: true, sideTitle: 'Terminal', noVars: true, codeTitle: '', stacked: true });
    P.setCode([]);
    const COLX = [115, 338, 561, 784];
    const AREA = ['Working Directory', 'Staging Area', 'Local Repository', 'Remote (GitHub)'];
    const SUBS = ['โฟลเดอร์ที่เราแก้ไขงาน', 'ไฟล์ที่เตรียมบันทึก', 'ประวัติในเครื่องเรา', 'ประวัติบนเซิร์ฟเวอร์'];
    const FILES = ['index.html', 'style.css', 'app.py', 'stack.py', 'README.md', 'queue.py'];
    let wd, stg, commits, pushed, log, fi, cno;
    function reset() { wd = []; stg = []; commits = []; pushed = 0; log = ['$ git init', 'Initialized empty Git repository']; fi = 0; cno = 0; }
    reset();
    function scene(o = {}) {
      const nodes = [], edges = [];
      COLX.forEach((x, i) => nodes.push({ id: 'area' + i, x, y: 180, w: 206, h: 300, shape: 'area', text: AREA[i], cls: o.area === i ? 'act' : '' }));
      COLX.forEach((x, i) => nodes.push({ id: 'sub' + i, x, y: 74, shape: 'label', text: SUBS[i], cls: 'th sm' }));
      wd.forEach((f, k) => nodes.push({ id: f.id, x: COLX[0], y: 112 + k * 40, w: 170, h: 32, text: '✎ ' + f.name, cls: 'hl sm' }));
      stg.forEach((f, k) => nodes.push({ id: f.id, x: COLX[1], y: 112 + k * 40, w: 170, h: 32, text: '+ ' + f.name, cls: 'act sm', enter: o.enter && o.enter[f.id] }));
      (o.absorb || []).forEach(f => nodes.push({ id: f.id, x: COLX[2], y: o.absorbY, w: 40, h: 20, text: '', cls: 'act sm', o: 0 }));
      const vis = commits.slice(-5);
      vis.forEach((c, k) => {
        const y = 300 - k * 46;
        nodes.push({ id: c.id, x: COLX[2] - 50, y, shape: 'circle', w: 36, text: c.n, cls: (c === o.newC ? 'new ' : 'done ') + 'sm' });
        nodes.push({ id: c.id + 'm', x: COLX[2] + 30, y, shape: 'label', text: c.msg, cls: 'th' });
        if (k > 0) edges.push({ from: c.id, to: vis[k - 1].id, cls: 'thin' });
      });
      commits.slice(0, pushed).slice(-5).forEach((c, k, arr) => {
        const y = 300 - k * 46;
        nodes.push({ id: 'r' + c.id, x: COLX[3] - 50, y, shape: 'circle', w: 36, text: c.n, cls: 'done sm', enter: o.renter && o.renter[c.id] });
        nodes.push({ id: 'r' + c.id + 'm', x: COLX[3] + 30, y, shape: 'label', text: c.msg, cls: 'th' });
        if (k > 0) edges.push({ from: 'r' + c.id, to: 'r' + arr[k - 1].id, cls: 'thin' });
      });
      return { nodes, edges };
    }
    const side = () => `<div class="term">${log.slice(-10).map(l => l.startsWith('$') ? `<span class="cmd">${DSA.esc(l)}</span>` : DSA.esc(l)).join('\n')}</div>`;
    const show = (msg, o = {}, tone) => P.load([Object.assign(scene(o), { msg, side: side(), tone })], false);
    function edit() {
      const free = FILES.filter(n => !wd.some(f => f.name === n) && !stg.some(f => f.name === n));
      if (wd.length >= 4 || !free.length) return show('มีไฟล์ที่แก้ไขค้างอยู่หลายไฟล์แล้ว ลอง git add ก่อน', {}, 'err');
      const name = free[fi++ % free.length];
      wd.push({ id: uid('f'), name });
      log.push(`# แก้ไขไฟล์ ${name}`);
      show(`แก้ไขไฟล์ <b>${name}</b> — ไฟล์ที่ถูกแก้ไขจะอยู่ใน Working Directory (Git รู้ว่าเปลี่ยนแต่ยังไม่บันทึก)`, { area: 0 });
    }
    function add() {
      log.push('$ git add .');
      if (!wd.length) return show('ไม่มีไฟล์ที่ถูกแก้ไข ลองกด "แก้ไขไฟล์" ก่อน', {}, 'err');
      const enter = {};
      wd.forEach(f => enter[f.id] = { x: COLX[0] });
      stg = stg.concat(wd); wd = [];
      show('<code>git add</code> ย้ายไฟล์ที่แก้ไขไปยัง Staging Area เพื่อเตรียมบันทึกเป็นเวอร์ชันใหม่', { area: 1, enter });
    }
    function commit() {
      if (!stg.length) { log.push('$ git commit -m "..."', 'nothing to commit'); return show('ไม่มีไฟล์ใน Staging Area ให้ commit — ต้อง git add ก่อน', {}, 'err'); }
      const msg = stg.length === 1 ? `แก้ไข ${stg[0].name}` : `แก้ไข ${stg.length} ไฟล์`;
      cno++;
      const c = { id: uid('c'), n: 'C' + cno, msg };
      log.push(`$ git commit -m "${msg}"`, `[main ${Math.random().toString(16).slice(2, 9)}] ${msg}`);
      const absorb = stg; stg = [];
      commits.push(c);
      const k = Math.min(commits.length, 5) - 1;
      P.load([
        Object.assign(scene({ area: 2, absorb, absorbY: 300 - k * 46 }), { msg: `<code>git commit</code> บันทึกไฟล์ใน Staging เป็นเวอร์ชันใหม่ <b>${c.n}</b> พร้อมข้อความอธิบาย`, side: side() }),
        Object.assign(scene({ area: 2, newC: c }), { msg: `ได้ commit ${c.n} แล้ว — เราย้อนกลับไปเวอร์ชันนี้ได้ทุกเมื่อ`, side: side(), tone: 'ok' })
      ]);
    }
    function push() {
      log.push('$ git push origin main');
      if (pushed === commits.length) { log.push('Everything up-to-date'); return show('ไม่มี commit ใหม่ที่ต้องส่งขึ้นเซิร์ฟเวอร์', {}, 'err'); }
      const renter = {};
      commits.slice(pushed).forEach(c => renter[c.id] = { x: COLX[2] - 50 });
      const n = commits.length - pushed;
      pushed = commits.length;
      log.push(`To github.com:student/ds-project.git  (${n} commit)`);
      show(`<code>git push</code> ส่ง ${n} commit ขึ้นไปเก็บบน GitHub — เพื่อน ๆ ในทีมดึงไปใช้ได้ และเป็นการสำรองงาน`, { area: 3, renter }, 'ok');
    }
    function status() {
      log.push('$ git status');
      if (wd.length) log.push('Changes not staged: ' + wd.map(f => f.name).join(', '));
      if (stg.length) log.push('Changes to be committed: ' + stg.map(f => f.name).join(', '));
      if (!wd.length && !stg.length) log.push('nothing to commit, working tree clean');
      show('<code>git status</code> ใช้ตรวจสอบว่าไฟล์ใดถูกแก้ไขหรือรอ commit อยู่');
    }
    function glog() {
      log.push('$ git log --oneline');
      if (!commits.length) log.push('(ยังไม่มี commit)');
      commits.slice().reverse().forEach(c => log.push(`${c.n}  ${c.msg}`));
      show('<code>git log</code> แสดงประวัติการ commit ทั้งหมด (ใหม่สุดอยู่บน)');
    }
    P.controls.append(
      ui.btn('① แก้ไขไฟล์', edit), ui.btn('② git add .', add, 'primary'), ui.btn('③ git commit', commit, 'primary'), ui.btn('④ git push', push, 'primary'),
      ui.sep(), ui.btn('git status', status), ui.btn('git log', glog), ui.btn('เริ่มใหม่', () => { reset(); show('เริ่มโปรเจกต์ใหม่'); })
    );
    show('ลองกดปุ่มตามลำดับ ① → ② → ③ → ④ เพื่อดูเส้นทางของไฟล์ตั้งแต่แก้ไขจนถึงขึ้น GitHub');
  });
})();
