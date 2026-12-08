/* =========================================================
   viz-app.js — แอนิเมชันสำหรับหน่วยที่ 4
   flowchart (ผังงาน ↔ รหัสเทียม) | undo (Undo/Redo ด้วย 2 สแต็ก)
   ========================================================= */
(function () {
  'use strict';
  const { Player, ui, uid, rand, register } = DSA;

  /* ---------------------------------------------------------
     1) ผังงานหาค่ามากที่สุด ทำงานทีละขั้นคู่กับรหัสเทียม
     --------------------------------------------------------- */
  register('flowchart', root => {
    const P = new Player(root, { w: 700, h: 500, title: 'ผังงาน (Flowchart) และรหัสเทียม (Pseudocode): หาค่ามากที่สุด', codeTitle: 'รหัสเทียม (Pseudocode)', codeLang: 'pseudo', legend: [['act', 'ขั้นตอนที่กำลังทำ'], ['hl', 'ทางที่เลือก']] });
    const N = {
      start: [200, 34, 'oval', 140, 42, 'เริ่มต้น'],
      input: [200, 104, 'para', 210, 44, 'รับข้อมูล a'],
      init: [200, 174, 'rect', 210, 44, 'max ← a[0], i ← 1'],
      loop: [200, 262, 'diamond', 200, 76, 'i < ความยาว a ?'],
      cmp: [200, 366, 'diamond', 190, 72, 'a[i] > max ?'],
      set: [440, 366, 'rect', 150, 44, 'max ← a[i]'],
      inc: [200, 458, 'rect', 150, 42, 'i ← i + 1'],
      out: [500, 262, 'para', 170, 44, 'แสดงผล max'],
      end: [500, 172, 'oval', 120, 42, 'จบ']
    };
    const E = [
      ['start', 'input'], ['input', 'init'], ['init', 'loop'],
      ['loop', 'cmp', 'จริง', null, -26, 0], ['loop', 'out', 'เท็จ', null, 0, -12],
      ['cmp', 'set', 'จริง', null, 0, -12], ['cmp', 'inc', 'เท็จ', null, -26, 0],
      ['set', 'inc', '', [[440, 458]]], ['inc', 'loop', '', [[60, 458], [60, 262]]], ['out', 'end']
    ];
    const LINE = { start: 1, input: 2, init: 3, loop: 4, cmp: 5, set: 6, inc: 7, out: 8, end: 9 };
    P.setCode(['เริ่มต้น', 'รับข้อมูลรายการ a', 'max ← a[0], i ← 1', 'ขณะที่ i < ความยาวของ a ทำ', '    ถ้า a[i] > max แล้ว', '        max ← a[i]', '    i ← i + 1', 'แสดงผล max', 'จบ']);
    function scene(cur, edge, a, vars) {
      const nodes = Object.entries(N).map(([k, [x, y, shape, w, hh, text]]) => ({ id: k, x, y, shape, w, h: hh, text, cls: 'th ' + (k === cur ? 'act' : '') }));
      const edges = E.map(([f, t, label, via, lx, ly]) => ({ from: f, to: t, label: label || null, via, lx, ly, cls: edge && edge[0] === f && edge[1] === t ? 'hl' : '' }));
      if (a) a.forEach((v, i) => nodes.push({ id: 'a' + i, x: 410 + i * 50, y: 64, w: 42, h: 36, text: v, sub: `[${i}]`, cls: vars && vars.i === i ? 'hl' : vars && vars.max === v && vars.maxIdx === i ? 'done' : '' }));
      return { nodes, edges };
    }
    function run() {
      const a = Array.from({ length: 5 }, () => rand(1, 30));
      const F = [];
      let prev = null;
      const go = (k, msg, vars = {}) => { F.push(Object.assign(scene(k, prev ? [prev, k] : null, a, vars), { msg, line: LINE[k], vars: { max: vars.max, i: vars.i } })); prev = k; };
      go('start', 'เริ่มต้นโปรแกรม (สัญลักษณ์วงรี = จุดเริ่มต้น/สิ้นสุด)');
      go('input', `รับข้อมูล a = [${a.join(', ')}] (สี่เหลี่ยมด้านขนาน = รับ/แสดงข้อมูล)`);
      let max = a[0], mi = 0, i = 1;
      go('init', `กำหนดค่าเริ่มต้น max = ${max}, i = 1 (สี่เหลี่ยมผืนผ้า = การประมวลผล)`, { max, i, maxIdx: mi });
      while (true) {
        go('loop', `ตรวจเงื่อนไข ${i} < ${a.length} ? → ${i < a.length ? 'จริง' : 'เท็จ'} (สี่เหลี่ยมขนมเปียกปูน = การตัดสินใจ)`, { max, i, maxIdx: mi });
        if (i >= a.length) break;
        const bigger = a[i] > max;
        go('cmp', `a[${i}] = ${a[i]} > max (${max}) ? → ${bigger ? 'จริง' : 'เท็จ'}`, { max, i, maxIdx: mi });
        if (bigger) { max = a[i]; mi = i; go('set', `เปลี่ยน max เป็น ${max}`, { max, i, maxIdx: mi }); }
        i++;
        go('inc', `เพิ่ม i เป็น ${i} แล้ววนกลับไปตรวจเงื่อนไข`, { max, i: i < a.length ? i : undefined, maxIdx: mi });
      }
      go('out', `แสดงผล: ค่ามากที่สุดคือ <b>${max}</b>`, { max, maxIdx: mi });
      go('end', 'จบการทำงาน', { max, maxIdx: mi });
      F[F.length - 1].tone = 'ok';
      P.load(F);
    }
    P.controls.append(ui.btn('▶ สุ่มข้อมูลและทำงานทีละขั้น', run, 'primary'));
    P.still(Object.assign(scene(null), { msg: 'แต่ละสัญลักษณ์ในผังงานตรงกับรหัสเทียม 1 บรรทัด กดปุ่มเพื่อดูการทำงานไปพร้อมกัน' }));
  });

  /* ---------------------------------------------------------
     2) Undo / Redo ด้วยสแต็ก 2 ตัว
     --------------------------------------------------------- */
  register('undo', root => {
    const CAP = 6;
    const P = new Player(root, { w: 760, h: 380, title: 'ระบบ Undo / Redo ของโปรแกรมพิมพ์งาน (ใช้ Stack 2 ตัว)', legend: [['new', 'คำที่เพิ่งพิมพ์'], ['hl', 'คำที่ย้ายระหว่างสแต็ก']] });
    let U = [], R = [];
    const UX = 190, RX = 570, Y = i => 340 - i * 44;
    const CODE = ['undo_stack = []', 'redo_stack = []', '', 'def type_word(w):', '    undo_stack.append(w)', '    redo_stack.clear()', '', 'def undo():', '    if undo_stack:', '        w = undo_stack.pop()', '        redo_stack.append(w)', '', 'def redo():', '    if redo_stack:', '        w = redo_stack.pop()', '        undo_stack.append(w)'];
    P.setCode(CODE);
    function scene(o = {}) {
      const nodes = [];
      for (let i = 0; i < CAP; i++) {
        nodes.push({ id: 'us' + i, x: UX, y: Y(i), w: 170, h: 38, cls: 'slot' });
        nodes.push({ id: 'rs' + i, x: RX, y: Y(i), w: 170, h: 38, cls: 'slot' });
      }
      nodes.push({ id: 'ul', x: UX, y: 96, shape: 'label', text: 'undo_stack', cls: 'title' });
      nodes.push({ id: 'rl', x: RX, y: 96, shape: 'label', text: 'redo_stack', cls: 'title' });
      U.forEach((e, i) => nodes.push({ id: e.id, x: UX, y: Y(i), w: 156, h: 32, text: e.v, cls: 'th ' + ((o.cls && o.cls[e.id]) || ''), enter: o.enter && o.enter[e.id] }));
      R.forEach((e, i) => nodes.push({ id: e.id, x: RX, y: Y(i), w: 156, h: 32, text: e.v, cls: 'th ' + ((o.cls && o.cls[e.id]) || '') }));
      const doc = U.map(e => e.v).join(' ');
      nodes.push({ id: 'doc', x: 380, y: 36, w: 640, h: 46, text: '📄 ' + (doc || '(เอกสารว่าง)'), cls: 'th' });
      return { nodes };
    }
    const show = (msg, line, o, tone) => P.load([Object.assign(scene(o), { msg, line, tone, vars: { undo_stack: U.map(e => e.v), redo_stack: R.map(e => e.v) } })], false);
    const words = ['วันนี้', 'เรียน', 'โครงสร้าง', 'ข้อมูล', 'สนุก', 'มาก'];
    let wi = 0;
    const inp = ui.input('พิมพ์คำ', 110, words[0]);
    function type() {
      const w = String(inp.value).trim(); if (!w) return;
      if (U.length >= CAP) return show('ตัวอย่างนี้เก็บได้ 6 คำ ลอง Undo ก่อน', null, {}, 'err');
      const e = { id: uid('w'), v: w };
      const cleared = R.length;
      U.push(e); R = [];
      show(`พิมพ์ "${w}" → push ลง undo_stack${cleared ? ' และล้าง redo_stack (เพราะเริ่มประวัติใหม่)' : ''}`, cleared ? [4, 5, 6] : [4, 5], { cls: { [e.id]: 'new' }, enter: { [e.id]: { y: 36 } } });
      wi++; inp.value = words[wi % words.length];
    }
    function undo() {
      if (!U.length) return show('undo_stack ว่าง — ไม่มีอะไรให้ย้อนกลับ', [8, 9], {}, 'err');
      const e = U.pop(); R.push(e);
      show(`Undo: pop "${e.v}" ออกจาก undo_stack แล้ว push ไปเก็บใน redo_stack`, [8, 9, 10, 11], { cls: { [e.id]: 'hl' } });
    }
    function redo() {
      if (!R.length) return show('redo_stack ว่าง — ไม่มีอะไรให้ทำซ้ำ', [13, 14], {}, 'err');
      const e = R.pop(); U.push(e);
      show(`Redo: pop "${e.v}" ออกจาก redo_stack แล้ว push กลับไปที่ undo_stack`, [13, 14, 15, 16], { cls: { [e.id]: 'hl' } });
    }
    ui.onEnter(inp, type);
    P.controls.append(inp, ui.btn('พิมพ์', type, 'primary'), ui.sep(), ui.btn('↶ Undo (Ctrl+Z)', undo), ui.btn('↷ Redo (Ctrl+Y)', redo),
      ui.btn('ล้าง', () => { U = []; R = []; show('เริ่มเอกสารใหม่'); }));
    show('ลองพิมพ์คำ 3–4 คำ แล้วกด Undo และ Redo สังเกตว่าคำที่ย้อนกลับล่าสุดจะถูก Redo ก่อน (LIFO)');
  });
})();
