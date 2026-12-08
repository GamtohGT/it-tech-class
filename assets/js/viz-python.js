/* =========================================================
   viz-python.js — แอนิเมชันสอนพื้นฐาน Python (หน่วยที่ 0)
   แสดง "กล่องตัวแปร" ในหน่วยความจำขณะโปรแกรมทำงานทีละบรรทัด
   <div data-viz="pytrace" data-ex="vars|ifelse|while|range|forlist|list|func|class|stack"></div>
   ========================================================= */
(function () {
  'use strict';
  const { Player, ui, uid, register } = DSA;

  const show = v => {
    if (v === null || v === undefined) return 'None';
    if (v === true) return 'True';
    if (v === false) return 'False';
    if (typeof v === 'string') return `"${v}"`;
    if (typeof v === 'number') return Number.isInteger(v) ? String(v) : String(Math.round(v * 100) / 100);
    return String(v);
  };
  const typeName = v => (v === null ? 'NoneType' : typeof v === 'string' ? 'str' : typeof v === 'boolean' ? 'bool' : typeof v === 'number' ? (Number.isInteger(v) ? 'int' : 'float') : v && v.list ? 'list' : 'object');

  /* ---------- สร้างฉากจากสถานะหน่วยความจำ ---------- */
  function scene(st, marks) {
    const nodes = [], edges = [];
    const hasHeap = Object.keys(st.heap).length > 0;
    const AW = hasHeap ? 440 : 730, ROW = 62;
    let y = 12;
    st.frames.forEach((fr, fi) => {
      const n = fr.vars.length, hh = 46 + Math.max(1, n) * ROW;
      const isCall = fi > 0;
      nodes.push({ id: 'fr' + fi + fr.name, x: 16 + AW / 2, y: y + hh / 2, w: AW, h: hh, shape: 'area', text: fr.name, cls: isCall ? 'act' : '', enter: isCall ? { x: 16 + AW / 2 + 40 } : undefined });
      fr.vars.forEach(([name, v], k) => {
        const vy = y + 62 + k * ROW, key = fi + ':' + name;
        nodes.push({ id: 'n' + key, x: 82, y: vy, shape: 'label', text: name, cls: 'big', sub: typeName(v) });
        if (v && v.list) {
          if (!v.list.length) nodes.push({ id: 'v' + key, x: 196, y: vy, w: 60, h: 40, text: '[ ]', cls: marks.get(key) || '' });
          v.list.forEach((e, j) => nodes.push({ id: e.id, x: 180 + j * 64, y: vy, w: 58, h: 40, text: show(e.v), sub: `[${j}]`, cls: (marks.get(e.id) || '') + (typeof e.v === 'string' ? ' th' : '') }));
        } else if (v && v.ref) {
          nodes.push({ id: 'v' + key, x: 176, y: vy, w: 40, h: 36, text: '●', cls: marks.get(key) || '' });
          edges.push({ id: 'r' + key + v.ref, from: 'v' + key, to: 'o' + v.ref, cls: 'ptr' });
        } else {
          const t = show(v);
          nodes.push({ id: 'v' + key, x: 160 + Math.max(90, t.length * 11 + 26) / 2, y: vy, w: Math.max(90, t.length * 11 + 26), h: 40, text: t, cls: (marks.get(key) || '') + (typeof v === 'string' ? ' th' : '') });
        }
      });
      if (!n) nodes.push({ id: 'empty' + fi, x: 16 + AW / 2, y: y + 70, shape: 'label', text: '(ยังไม่มีตัวแปร)', cls: 'th' });
      y += hh + 14;
    });
    if (hasHeap) {
      nodes.push({ id: 'heapT', x: 610, y: 22, shape: 'label', text: 'หน่วยความจำส่วนเก็บวัตถุ', cls: 'title' });
      Object.entries(st.heap).forEach(([id, o], k) => {
        const x = 590, oy = 84 + k * 120;
        nodes.push({ id: 'o' + id, x, y: oy, shape: 'node2', w: 120, h: 46, text: show(o.data), top: 'วัตถุ Node', sub: 'data        next', cls: marks.get('o' + id) || '', enter: { x: x + 60 } });
        if (o.next) edges.push({ id: 'nx' + id + o.next, from: 'o' + id, to: 'o' + o.next, fs: 'r', curve: -40, cls: marks.get('nx' + id) || '' });
        else { nodes.push({ id: 'none' + id, x: x + 105, y: oy, shape: 'label', text: 'None', cls: 'th' }); edges.push({ id: 'nn' + id, from: 'o' + id, to: 'none' + id, fs: 'r', cls: 'thin' }); }
        y = Math.max(y, oy + 60);
      });
    }
    return { nodes, edges, H: y };
  }

  /* ---------- ตัวช่วยบันทึกการทำงานทีละบรรทัด ---------- */
  function tracer() {
    const st = { frames: [{ name: 'ตัวแปรของโปรแกรมหลัก', vars: [] }], heap: {}, out: [] };
    const F = [];
    let marks = new Map();
    const top = () => st.frames[st.frames.length - 1];
    const api = {
      st,
      get(name) { const f = top().vars.find(v => v[0] === name) || st.frames[0].vars.find(v => v[0] === name); return f && f[1]; },
      set(name, v, cls = 'hl') {
        const fr = top(), fi = st.frames.length - 1;
        const f = fr.vars.find(x => x[0] === name);
        if (f) f[1] = v; else fr.vars.push([name, v]);
        marks.set(fi + ':' + name, cls);
      },
      mark(id, cls) { marks.set(id, cls); },
      list(vals) { return { list: vals.map(v => ({ id: uid('e'), v })) }; },
      print(...a) { st.out.push(a.map(x => (typeof x === 'string' ? x : show(x))).join(' ')); },
      call(name) { st.frames.push({ name, vars: [] }); },
      ret() { st.frames.pop(); },
      obj(data) { const id = uid('o'); st.heap[id] = { data, next: null }; marks.set('o' + id, 'new'); return id; },
      step(line, msg, tone) {
        const s = scene(st, marks);
        const term = `<div class="cap">หน้าจอแสดงผล (Output)</div><div class="term">${st.out.map(DSA.esc).join('\n') || '&nbsp;'}</div>`;
        F.push(Object.assign(s, { line, msg, tone, side: term }));
        marks = new Map();
      },
      frames: F
    };
    return api;
  }

  /* ---------- ตัวอย่างโปรแกรม ---------- */
  const EX = {
    vars: {
      title: 'ตัวแปรและชนิดข้อมูล',
      code: () => ['name = "สมชาย"', 'age = 16', 'height = 1.72', 'age = age + 1', 'is_student = True', 'print(name, "อายุ", age, "ปี")'],
      run(T) {
        T.step(null, 'โปรแกรมทำงานจาก <b>บรรทัดบนลงล่าง</b> ทีละบรรทัด ตัวแปรเปรียบเหมือน <b>กล่องที่มีชื่อ</b> ไว้เก็บข้อมูล');
        T.set('name', 'สมชาย'); T.step(1, 'สร้างกล่องชื่อ <code>name</code> เก็บ <b>ข้อความ (str)</b> "สมชาย" — ข้อความต้องอยู่ในเครื่องหมายคำพูด " "');
        T.set('age', 16); T.step(2, 'สร้างกล่อง <code>age</code> เก็บ <b>จำนวนเต็ม (int)</b> 16 — ตัวเลขไม่ต้องใส่เครื่องหมายคำพูด');
        T.set('height', 1.72); T.step(3, 'สร้างกล่อง <code>height</code> เก็บ <b>ทศนิยม (float)</b> 1.72');
        T.step(4, 'เครื่องหมาย <code>=</code> ไม่ได้แปลว่า "เท่ากับ" แต่แปลว่า <b>"นำค่าด้านขวาไปใส่กล่องด้านซ้าย"</b> — คำนวณด้านขวาก่อน: age + 1 = 16 + 1 = 17');
        T.set('age', 17); T.step(4, 'นำ 17 ไปเก็บทับในกล่อง <code>age</code> ค่าเดิม (16) หายไป');
        T.set('is_student', true); T.step(5, 'สร้างกล่อง <code>is_student</code> เก็บ <b>ค่าความจริง (bool)</b> ซึ่งมีแค่ True (จริง) หรือ False (เท็จ)');
        T.print('สมชาย', 'อายุ', 17, 'ปี'); T.step(6, '<code>print()</code> แสดงผลออกทางหน้าจอ ค่าที่คั่นด้วย , จะเว้นวรรคให้อัตโนมัติ', 'ok');
      }
    },
    ifelse: {
      title: 'การตัดสินใจด้วย if / elif / else',
      param: { label: 'คะแนน', def: 72 },
      code: p => [`score = ${p}`, 'if score >= 80:', '    grade = "A"', 'elif score >= 70:', '    grade = "B"', 'elif score >= 60:', '    grade = "C"', 'else:', '    grade = "F"', 'print("ได้เกรด", grade)'],
      run(T, p) {
        T.set('score', p); T.step(1, `เก็บคะแนน ${p} ไว้ในกล่อง score`);
        const conds = [[80, 'A', 2, 3], [70, 'B', 4, 5], [60, 'C', 6, 7]];
        let g = null;
        for (const [c, gr, l, body] of conds) {
          const ok = p >= c;
          T.mark('0:score', 'hl'); T.step(l, `ตรวจเงื่อนไข ${p} >= ${c} ? → <b>${ok ? 'จริง (True)' : 'เท็จ (False)'}</b>${ok ? ' จึงทำคำสั่งที่ย่อหน้าอยู่ด้านใน' : ' ข้ามไปตรวจเงื่อนไขถัดไป'}`);
          if (ok) { g = gr; T.set('grade', gr); T.step(body, `grade = "${gr}" แล้ว <b>ข้ามเงื่อนไขที่เหลือทั้งหมด</b> (ทำได้เพียงทางเดียว)`); break; }
        }
        if (!g) { T.step(8, 'ทุกเงื่อนไขเป็นเท็จ จึงมาทำที่ else'); g = 'F'; T.set('grade', 'F'); T.step(9, 'grade = "F"'); }
        T.print('ได้เกรด', g); T.step(10, `แสดงผล "ได้เกรด ${g}" — ลองเปลี่ยนคะแนนแล้วรันใหม่ดูนะ`, 'ok');
      }
    },
    while: {
      title: 'การวนซ้ำด้วย while',
      param: { label: 'บวกถึง', def: 5, min: 1, max: 8 },
      code: p => ['total = 0', 'i = 1', `while i <= ${p}:`, '    total = total + i', '    i = i + 1', 'print("ผลรวม =", total)'],
      run(T, p) {
        T.set('total', 0); T.step(1, 'เริ่มต้นผลรวมเป็น 0');
        T.set('i', 1); T.step(2, 'ตัวนับ i เริ่มที่ 1');
        let total = 0, i = 1;
        while (true) {
          T.mark('0:i', 'hl'); T.step(3, `ตรวจ ${i} <= ${p} ? → <b>${i <= p ? 'จริง ทำในลูปต่อ' : 'เท็จ ออกจากลูป'}</b>`);
          if (i > p) break;
          total += i; T.set('total', total); T.step(4, `total = ${total - i} + ${i} = ${total}`);
          i++; T.set('i', i); T.step(5, `เพิ่มตัวนับ i เป็น ${i} แล้ว <b>กลับขึ้นไปตรวจเงื่อนไขอีกครั้ง</b>`);
        }
        T.print('ผลรวม =', total); T.step(6, `ผลรวม 1 ถึง ${p} = ${total} — ถ้าลืมเพิ่มค่า i ลูปจะวนไม่รู้จบ (Infinite Loop)!`, 'ok');
      }
    },
    range: {
      title: 'การวนซ้ำด้วย for และ range()',
      code: () => ['for i in range(1, 6):', '    print(i, "x 2 =", i * 2)', 'print("จบ")'],
      run(T) {
        T.step(1, '<code>range(1, 6)</code> สร้างตัวเลข 1, 2, 3, 4, 5 (<b>ไม่รวม 6</b>) ลูป for จะหยิบมาใส่ i ทีละตัว');
        for (let i = 1; i <= 5; i++) {
          T.set('i', i); T.step(1, `รอบที่ ${i}: i = ${i}`);
          T.print(i, 'x 2 =', i * 2); T.step(2, `แสดงผล ${i} x 2 = ${i * 2}`);
        }
        T.step(1, 'ตัวเลขใน range หมดแล้ว ออกจากลูป');
        T.print('จบ'); T.step(3, 'ทำคำสั่งถัดไปที่ <b>ไม่ได้ย่อหน้า</b> (อยู่นอกลูป)', 'ok');
      }
    },
    forlist: {
      title: 'วนซ้ำข้อมูลในลิสต์',
      code: () => ['scores = [65, 80, 72, 90]', 'total = 0', 'for s in scores:', '    total = total + s', 'avg = total / len(scores)', 'print("ค่าเฉลี่ย =", avg)'],
      run(T) {
        const L = T.list([65, 80, 72, 90]);
        T.set('scores', L); T.step(1, '<b>ลิสต์ (list)</b> คือกล่องใหญ่ที่มีหลายช่องเรียงกัน แต่ละช่องมีหมายเลข <b>index เริ่มที่ 0</b>');
        T.set('total', 0); T.step(2, 'ผลรวมเริ่มที่ 0');
        let total = 0;
        L.list.forEach((e, k) => {
          T.set('s', e.v); T.mark(e.id, 'act'); T.step(3, `รอบที่ ${k + 1}: หยิบ scores[${k}] = ${e.v} มาใส่ s`);
          total += e.v; T.set('total', total); T.mark(e.id, 'act'); T.step(4, `total = ${total - e.v} + ${e.v} = ${total}`);
        });
        const avg = total / 4;
        T.set('avg', avg); T.step(5, `len(scores) = 4 (จำนวนข้อมูล) → ${total} / 4 = ${avg}`);
        T.print('ค่าเฉลี่ย =', avg); T.step(6, 'แสดงผลค่าเฉลี่ย', 'ok');
      }
    },
    list: {
      title: 'คำสั่งจัดการลิสต์',
      code: () => ['fruits = ["ส้ม", "มะม่วง"]', 'fruits.append("กล้วย")', 'fruits.insert(0, "แตงโม")', 'print(fruits[1])', 'last = fruits.pop()', 'fruits[0] = "ลำไย"', 'print(len(fruits))'],
      run(T) {
        const L = T.list(['ส้ม', 'มะม่วง']);
        T.set('fruits', L); T.step(1, 'สร้างลิสต์ 2 ช่อง');
        const b = { id: uid('e'), v: 'กล้วย' }; L.list.push(b); T.mark(b.id, 'new'); T.step(2, '<code>append()</code> เพิ่มข้อมูล <b>ต่อท้าย</b> ลิสต์');
        const w = { id: uid('e'), v: 'แตงโม' }; L.list.unshift(w); T.mark(w.id, 'new'); T.step(3, '<code>insert(0, ...)</code> แทรกที่ index 0 — ข้อมูลเดิมทุกตัว <b>เลื่อนไปทางขวา</b> 1 ช่อง');
        T.mark(L.list[1].id, 'act'); T.print('ส้ม'); T.step(4, '<code>fruits[1]</code> คือช่องที่ 2 (index เริ่มที่ 0) จึงได้ "ส้ม"');
        const p = L.list.pop(); T.set('last', p.v); T.step(5, `<code>pop()</code> นำตัวท้ายสุด ("${p.v}") ออกจากลิสต์ แล้วเก็บไว้ในตัวแปร last`);
        L.list[0] = { id: uid('e'), v: 'ลำไย' }; T.mark(L.list[0].id, 'new'); T.step(6, 'แก้ไขข้อมูลช่อง [0] เป็น "ลำไย"');
        T.print(L.list.length); T.step(7, `<code>len()</code> บอกจำนวนข้อมูลในลิสต์ = ${L.list.length}`, 'ok');
      }
    },
    stack: {
      title: 'ใช้ลิสต์เป็นสแต็ก (ปูพื้นสู่หน่วยที่ 1)',
      code: () => ['stack = []', 'stack.append("A")', 'stack.append("B")', 'stack.append("C")', 'top = stack.pop()', 'print(top)'],
      run(T) {
        const L = T.list([]);
        T.set('stack', L); T.step(1, 'สร้างลิสต์ว่าง');
        ['A', 'B', 'C'].forEach((v, k) => { const e = { id: uid('e'), v }; L.list.push(e); T.mark(e.id, 'new'); T.step(2 + k, `append("${v}") วางต่อท้าย (เปรียบเหมือนวางจานไว้บนสุด)`); });
        const p = L.list.pop(); T.set('top', p.v); T.step(5, `pop() หยิบตัวที่ใส่ล่าสุด ("${p.v}") ออกมาก่อน — นี่คือหลัก <b>LIFO</b> ของสแต็ก`);
        T.print(p.v); T.step(6, 'แสดงผล C', 'ok');
      }
    },
    func: {
      title: 'ฟังก์ชัน (Function)',
      code: () => ['def area(w, h):', '    result = w * h', '    return result', '', 'a = area(3, 4)', 'b = area(5, 2)', 'print("รวม =", a + b)'],
      run(T) {
        T.step(1, '<code>def</code> คือการ <b>สร้างฟังก์ชัน</b> (สูตรสำเร็จ) ไว้ก่อน — บรรทัด 2–3 <b>ยังไม่ทำงาน</b> จนกว่าจะถูกเรียกใช้');
        [[3, 4, 'a', 5], [5, 2, 'b', 6]].forEach(([w, hh, name, line]) => {
          T.step(line, `เรียกใช้ area(${w}, ${hh}) — โปรแกรมกระโดดเข้าไปทำงานในฟังก์ชัน`);
          T.call(`ตัวแปรภายในฟังก์ชัน area(w, h)`); T.set('w', w, 'new'); T.set('h', hh, 'new');
          T.step(1, `สร้างพื้นที่ของฟังก์ชันใหม่ ส่งค่า ${w} → w และ ${hh} → h (เรียกว่า <b>พารามิเตอร์</b>)`);
          T.set('result', w * hh); T.step(2, `result = ${w} × ${hh} = ${w * hh}`);
          T.step(3, `<code>return</code> ส่งค่า ${w * hh} กลับไปยังจุดที่เรียก แล้วตัวแปรในฟังก์ชันจะ <b>หายไป</b>`);
          T.ret(); T.set(name, w * hh); T.step(line, `นำค่าที่ได้ (${w * hh}) เก็บไว้ใน ${name}`);
        });
        T.print('รวม =', 22); T.step(7, 'เขียนฟังก์ชันครั้งเดียว เรียกใช้ซ้ำได้หลายครั้ง', 'ok');
      }
    },
    class: {
      title: 'คลาสและวัตถุ (ปูพื้นสู่ลิงก์ลิสต์)',
      code: () => ['class Node:', '    def __init__(self, data):', '        self.data = data', '        self.next = None', '', 'a = Node(10)', 'b = Node(20)', 'a.next = b', 'print(a.next.data)'],
      run(T) {
        T.step(1, '<b>คลาส (class)</b> คือ <b>แม่แบบ</b> สำหรับสร้างวัตถุ เหมือนแม่พิมพ์ขนม — ยังไม่มีวัตถุจริงเกิดขึ้น');
        const o1 = T.obj(10); T.step([2, 3, 4], '<code>Node(10)</code> สร้างวัตถุใหม่ตามแม่แบบ <code>__init__</code> ทำงานอัตโนมัติ: data = 10, next = None');
        T.set('a', { ref: o1 }); T.step(6, 'ตัวแปร a <b>ไม่ได้เก็บวัตถุไว้ในกล่อง</b> แต่เก็บ <b>ลูกศรชี้</b> ไปยังวัตถุ (เรียกว่า Reference หรือ Pointer)');
        const o2 = T.obj(20); T.step([2, 3, 4], 'สร้างวัตถุ Node อีกตัว data = 20');
        T.set('b', { ref: o2 }); T.step(7, 'ตัวแปร b ชี้ไปยังวัตถุตัวที่สอง');
        T.st.heap[o1].next = o2; T.mark('nx' + o1, 'new'); T.mark('o' + o1, 'hl'); T.step(8, '<code>a.next = b</code> ให้ช่อง next ของวัตถุแรก <b>ชี้ไปยังวัตถุตัวที่สอง</b> — วัตถุสองตัวต่อกันแล้ว นี่คือ <b>ลิงก์ลิสต์</b>!');
        T.print(20); T.mark('o' + o2, 'act'); T.step(9, 'a.next คือวัตถุที่สอง → .data จึงได้ 20 (เดินตามลูกศรไปหาข้อมูล)', 'ok');
      }
    }
  };

  register('pytrace', root => {
    const ex = EX[root.dataset.ex] || EX.vars;
    const P = new Player(root, { w: 760, h: 260, title: root.dataset.title || ex.title, side: true, sideTitle: 'ผลลัพธ์', noVars: true, badge: 'ดูโปรแกรมทำงาน' });
    let inp = null;
    const param = () => {
      if (!ex.param) return undefined;
      let v = ui.num(inp);
      if (Number.isNaN(v)) v = ex.param.def;
      if (ex.param.min != null) v = Math.max(ex.param.min, Math.min(ex.param.max, v));
      inp.value = v;
      return v;
    };
    function build(autoplay) {
      const p = param();
      P.setCode(ex.code(p));
      const T = tracer();
      ex.run(T, p);
      const H = Math.max(200, ...T.frames.map(f => f.H)) + 10;
      P.stage.setSize(760, H);
      P.load(T.frames, autoplay);
      if (!autoplay) { P.pause(); P.show(0); }
    }
    if (ex.param) { inp = ui.input(ex.param.label, 70, ex.param.def); ui.onEnter(inp, () => build(true)); P.controls.append(ui.group(ui.label(ex.param.label), inp)); }
    P.controls.append(ui.btn('▶ รันโปรแกรมทีละบรรทัด', () => build(true), 'primary'));
    build(false);
  });
})();
