/* =========================================================
   viz-sortsearch.js — การจัดเรียง การค้นหา และ Hashing
   sort | search | hash | bench
   ========================================================= */
(function () {
  'use strict';
  const { Player, ui, uid, rand, h, svg, register } = DSA;

  /* ---------------------------------------------------------
     1) การจัดเรียงข้อมูล (Bubble / Selection / Insertion / Quick / Merge)
     --------------------------------------------------------- */
  const SORT_CODE = {
    bubble: ['def bubble_sort(a):', '    n = len(a)', '    for i in range(n - 1):', '        for j in range(n - 1 - i):', '            if a[j] > a[j + 1]:', '                a[j], a[j + 1] = a[j + 1], a[j]'],
    selection: ['def selection_sort(a):', '    n = len(a)', '    for i in range(n - 1):', '        min_idx = i', '        for j in range(i + 1, n):', '            if a[j] < a[min_idx]:', '                min_idx = j', '        a[i], a[min_idx] = a[min_idx], a[i]'],
    insertion: ['def insertion_sort(a):', '    for i in range(1, len(a)):', '        key = a[i]', '        j = i - 1', '        while j >= 0 and a[j] > key:', '            a[j + 1] = a[j]', '            j -= 1', '        a[j + 1] = key'],
    quick: ['def quick_sort(a, low, high):', '    if low < high:', '        p = partition(a, low, high)', '        quick_sort(a, low, p - 1)', '        quick_sort(a, p + 1, high)', '', 'def partition(a, low, high):', '    pivot = a[high]', '    i = low - 1', '    for j in range(low, high):', '        if a[j] <= pivot:', '            i += 1', '            a[i], a[j] = a[j], a[i]', '    a[i + 1], a[high] = a[high], a[i + 1]', '    return i + 1'],
    merge: ['def merge_sort(a, lo, hi):', '    if hi - lo < 1:', '        return', '    mid = (lo + hi) // 2', '    merge_sort(a, lo, mid)', '    merge_sort(a, mid + 1, hi)', '    merge(a, lo, mid, hi)', '', 'def merge(a, lo, mid, hi):', '    temp = []', '    i, j = lo, mid + 1', '    while i <= mid and j <= hi:', '        if a[i] <= a[j]:', '            temp.append(a[i]); i += 1', '        else:', '            temp.append(a[j]); j += 1', '    temp += a[i:mid + 1] + a[j:hi + 1]', '    a[lo:hi + 1] = temp']
  };
  const SORT_NAME = { bubble: 'Bubble Sort', selection: 'Selection Sort', insertion: 'Insertion Sort', quick: 'Quick Sort', merge: 'Merge Sort' };
  const SORT_BIGO = { bubble: 'O(n²)', selection: 'O(n²)', insertion: 'O(n²)', quick: 'O(n log n) โดยเฉลี่ย', merge: 'O(n log n)' };

  register('sort', root => {
    const fixed = root.dataset.algo;
    let algo = fixed || 'bubble';
    const W = 760;
    const P = new Player(root, { w: W, h: 210, title: root.dataset.title || (fixed ? `${SORT_NAME[algo]}` : 'เปรียบเทียบอัลกอริทึมการจัดเรียง'), legend: [['hl', 'กำลังเปรียบเทียบ'], ['err', 'สลับตำแหน่ง'], ['act', 'ค่าน้อยสุด/ตัวที่เลือก'], ['piv', 'Pivot'], ['new', 'Key / ข้อมูลชั่วคราว'], ['done', 'อยู่ตำแหน่งถูกต้อง']] });
    let base = [];
    const genRandom = (n = 10) => { const s = new Set(); while (s.size < n) s.add(rand(5, 99)); return [...s]; };
    const setData = vals => { base = vals.map(v => ({ id: uid('b'), v })); };
    setData(genRandom());
    const twoRow = () => algo === 'merge' || algo === 'insertion';

    function makeScene(arr, n) {
      const step = (W - 60) / n;
      const X = i => 30 + step * (i + 0.5), BW = Math.min(52, step * 0.72);
      const hgt = v => 18 + v / 100 * 118;
      return function (o = {}) {
        const nodes = [];
        const sorted = o.sorted || new Set();
        arr.forEach((e, i) => {
          if (!e) return;
          let x = X(i), baseY = 165;
          if (o.temp && o.temp[e.id] !== undefined) { x = X(o.temp[e.id]); baseY = 335; }
          const hh = hgt(e.v);
          let cls = (o.cls && o.cls[e.id]) || (sorted.has(e.id) ? 'done' : '');
          if (o.range && (i < o.range[0] || i > o.range[1]) && !(o.temp && o.temp[e.id] !== undefined)) cls += ' dim';
          nodes.push({ id: e.id, x, y: baseY - hh / 2, w: BW, h: hh, shape: 'bar', text: e.v, cls });
        });
        (o.extra || []).forEach(e => { const hh = hgt(e.v); nodes.push({ id: e.id, x: X(e.at), y: 335 - hh / 2, w: BW, h: hh, shape: 'bar', text: e.v, cls: e.cls || 'new' }); });
        const used = {};
        (o.ptr || []).forEach(p => {
          if (p.i < 0 || p.i >= n) return;
          const k = used[p.i] = (used[p.i] || 0) + 1;
          nodes.push({ id: 'ptr-' + p.n, x: X(p.i), y: 168 + k * 15, shape: 'label', text: '▲' + p.n, cls: 'sm ' + (p.cls || '') });
        });
        return { nodes };
      };
    }

    function generate() {
      const arr = base.map(e => ({ id: e.id, v: e.v }));
      const n = arr.length;
      const scene = makeScene(arr, n);
      const F = [];
      let comps = 0, swaps = 0;
      const sorted = new Set();
      const rec = (msg, line, o = {}, vars = {}) => F.push(Object.assign(scene(Object.assign({ sorted }, o)), { msg, line, vars: Object.assign({ 'เปรียบเทียบ': comps, 'สลับ/ย้าย': swaps }, vars) }));
      const swap = (i, j) => { const t = arr[i]; arr[i] = arr[j]; arr[j] = t; swaps++; };
      const vals = () => '[' + arr.map(e => e.v).join(', ') + ']';
      rec(`ข้อมูลเริ่มต้น ${vals()} — ${SORT_NAME[algo]} มีประสิทธิภาพ ${SORT_BIGO[algo]}`, 1);

      if (algo === 'bubble') {
        for (let i = 0; i < n - 1; i++) {
          let swapped = false;
          for (let j = 0; j < n - 1 - i; j++) {
            comps++;
            rec(`เปรียบเทียบ ${arr[j].v} กับ ${arr[j + 1].v}`, [4, 5], { cls: { [arr[j].id]: 'hl', [arr[j + 1].id]: 'hl' }, ptr: [{ n: 'j', i: j }] }, { i, j });
            if (arr[j].v > arr[j + 1].v) {
              swap(j, j + 1); swapped = true;
              rec(`${arr[j + 1].v} > ${arr[j].v} → สลับตำแหน่ง`, 6, { cls: { [arr[j].id]: 'err', [arr[j + 1].id]: 'err' }, ptr: [{ n: 'j', i: j }] }, { i, j });
            }
          }
          sorted.add(arr[n - 1 - i].id);
          rec(`จบรอบที่ ${i + 1}: ค่ามากสุด (${arr[n - 1 - i].v}) "ลอย" ไปอยู่ท้ายสุดเหมือนฟองอากาศ`, 3, {}, { i });
          if (!swapped) { arr.forEach(e => sorted.add(e.id)); rec('รอบนี้ไม่มีการสลับเลย แสดงว่าเรียงเสร็จแล้ว หยุดได้ก่อนกำหนด', 3); break; }
        }
      } else if (algo === 'selection') {
        for (let i = 0; i < n - 1; i++) {
          let m = i;
          rec(`รอบที่ ${i + 1}: สมมติให้ a[${i}] = ${arr[i].v} เป็นค่าน้อยสุด`, [3, 4], { cls: { [arr[m].id]: 'act' }, ptr: [{ n: 'i', i }, { n: 'min', i: m, cls: 'act' }] }, { i, min_idx: m });
          for (let j = i + 1; j < n; j++) {
            comps++;
            rec(`${arr[j].v} < ${arr[m].v} ?`, [5, 6], { cls: { [arr[m].id]: 'act', [arr[j].id]: 'hl' }, ptr: [{ n: 'i', i }, { n: 'min', i: m, cls: 'act' }, { n: 'j', i: j }] }, { i, j, min_idx: m });
            if (arr[j].v < arr[m].v) { m = j; rec(`ใช่ → ค่าน้อยสุดใหม่คือ ${arr[m].v}`, 7, { cls: { [arr[m].id]: 'act' }, ptr: [{ n: 'i', i }, { n: 'min', i: m, cls: 'act' }] }, { i, j, min_idx: m }); }
          }
          if (m !== i) { swap(i, m); rec(`สลับค่าน้อยสุด ${arr[i].v} มาไว้ที่ตำแหน่ง ${i}`, 8, { cls: { [arr[i].id]: 'err', [arr[m].id]: 'err' } }, { i, min_idx: m }); }
          else rec(`ค่าน้อยสุดอยู่ตำแหน่ง ${i} แล้ว ไม่ต้องสลับ`, 8, {}, { i, min_idx: m });
          sorted.add(arr[i].id);
        }
      } else if (algo === 'insertion') {
        sorted.add(arr[0].id);
        for (let i = 1; i < n; i++) {
          const key = arr[i];
          const kpos = i;
          arr[i] = null;
          let j = i - 1;
          rec(`หยิบ key = ${key.v} ออกมา แล้วหาตำแหน่งแทรกในส่วนที่เรียงแล้วด้านซ้าย`, [3, 4], { extra: [{ id: key.id, v: key.v, at: kpos }], ptr: [{ n: 'j', i: j }] }, { i, key: key.v, j });
          while (j >= 0) {
            comps++;
            if (arr[j].v > key.v) {
              rec(`${arr[j].v} > ${key.v} → เลื่อน ${arr[j].v} ไปทางขวา`, 5, { cls: { [arr[j].id]: 'hl' }, extra: [{ id: key.id, v: key.v, at: j + 1 }], ptr: [{ n: 'j', i: j }] }, { i, key: key.v, j });
              arr[j + 1] = arr[j]; arr[j] = null; swaps++;
              rec('เลื่อนแล้ว', [6, 7], { cls: { [arr[j + 1].id]: 'hl' }, extra: [{ id: key.id, v: key.v, at: j }], ptr: [{ n: 'j', i: j - 1 }] }, { i, key: key.v, j: j - 1 });
              j--;
            } else { rec(`${arr[j].v} ≤ ${key.v} → หยุด`, 5, { cls: { [arr[j].id]: 'act' }, extra: [{ id: key.id, v: key.v, at: j + 1 }], ptr: [{ n: 'j', i: j }] }, { i, key: key.v, j }); break; }
          }
          arr[j + 1] = key;
          for (let k = 0; k <= i; k++) sorted.add(arr[k].id);
          rec(`แทรก ${key.v} ที่ตำแหน่ง ${j + 1}`, 8, { cls: { [key.id]: 'new' } }, { i, key: key.v, j });
        }
      } else if (algo === 'quick') {
        const qs = (lo, hi) => {
          if (lo > hi) return;
          if (lo === hi) { sorted.add(arr[lo].id); rec(`ช่วง [${lo}] มีตัวเดียว เรียงแล้วโดยปริยาย`, 2, { range: [lo, hi] }, { low: lo, high: hi }); return; }
          const pv = arr[hi];
          rec(`พิจารณาช่วง [${lo}..${hi}] เลือก pivot = ${pv.v} (ตัวสุดท้าย)`, [7, 8], { range: [lo, hi], cls: { [pv.id]: 'piv' } }, { low: lo, high: hi, pivot: pv.v });
          let i = lo - 1;
          for (let j = lo; j < hi; j++) {
            comps++;
            rec(`${arr[j].v} ≤ ${pv.v} ?`, [10, 11], { range: [lo, hi], cls: { [pv.id]: 'piv', [arr[j].id]: 'hl' }, ptr: [{ n: 'i', i }, { n: 'j', i: j }] }, { low: lo, high: hi, pivot: pv.v, i, j });
            if (arr[j].v <= pv.v) {
              i++;
              if (i !== j) { swap(i, j); rec(`ใช่ → i = ${i} แล้วสลับ ${arr[i].v} ↔ ${arr[j].v} (ย้ายค่าน้อยไปฝั่งซ้าย)`, [12, 13], { range: [lo, hi], cls: { [pv.id]: 'piv', [arr[i].id]: 'err', [arr[j].id]: 'err' }, ptr: [{ n: 'i', i }, { n: 'j', i: j }] }, { low: lo, high: hi, pivot: pv.v, i, j }); }
              else rec(`ใช่ → i = ${i} (อยู่ตำแหน่งเดิม ไม่ต้องสลับ)`, 12, { range: [lo, hi], cls: { [pv.id]: 'piv', [arr[i].id]: 'act' }, ptr: [{ n: 'i', i }, { n: 'j', i: j }] }, { low: lo, high: hi, pivot: pv.v, i, j });
            }
          }
          swap(i + 1, hi);
          sorted.add(pv.id);
          rec(`วาง pivot ${pv.v} ที่ตำแหน่ง ${i + 1} — ซ้ายมีแต่ค่าน้อยกว่า ขวามีแต่ค่ามากกว่า`, [14, 15], { range: [lo, hi], cls: { [pv.id]: 'piv' } }, { low: lo, high: hi, p: i + 1 });
          qs(lo, i); qs(i + 2, hi);
        };
        qs(0, n - 1);
      } else if (algo === 'merge') {
        const ms = (lo, hi) => {
          if (hi - lo < 1) return;
          const mid = (lo + hi) >> 1;
          rec(`แบ่งช่วง [${lo}..${hi}] ออกเป็น [${lo}..${mid}] และ [${mid + 1}..${hi}]`, [4, 5, 6], { range: [lo, hi] }, { lo, mid, hi });
          ms(lo, mid); ms(mid + 1, hi);
          const cls = {};
          for (let k = lo; k <= hi; k++) cls[arr[k].id] = k <= mid ? 'act' : 'hl';
          rec(`รวม (merge) ส่วนซ้าย <span style="color:var(--act)">■</span> กับส่วนขวา <span style="color:var(--hl)">■</span> ให้เรียงกัน`, [7, 10, 11], { range: [lo, hi], cls }, { lo, mid, hi });
          const temp = {}; const out = [];
          let i = lo, j = mid + 1, k = lo;
          while (i <= mid && j <= hi) {
            comps++;
            const pick = arr[i].v <= arr[j].v ? arr[i++] : arr[j++];
            temp[pick.id] = k++; out.push(pick); swaps++;
            rec(`เลือกค่าที่น้อยกว่า ${pick.v} ลงใน temp`, [12, 13, 14, 15, 16], { range: [lo, hi], cls: Object.assign({}, cls, { [pick.id]: 'new' }), temp: Object.assign({}, temp) }, { lo, mid, hi });
          }
          while (i <= mid) { const p = arr[i++]; temp[p.id] = k++; out.push(p); swaps++; }
          while (j <= hi) { const p = arr[j++]; temp[p.id] = k++; out.push(p); swaps++; }
          rec('นำค่าที่เหลือต่อท้าย temp', 17, { range: [lo, hi], cls: Object.fromEntries(out.map(e => [e.id, 'new'])), temp: Object.assign({}, temp) }, { lo, mid, hi });
          out.forEach((e, q) => arr[lo + q] = e);
          if (lo === 0 && hi === n - 1) arr.forEach(e => sorted.add(e.id));
          rec(`คัดลอก temp กลับไปที่ a[${lo}..${hi}] — ช่วงนี้เรียงแล้ว`, 18, { range: [lo, hi], cls: Object.fromEntries(out.map(e => [e.id, 'done'])) }, { lo, mid, hi });
        };
        ms(0, n - 1);
      }
      arr.forEach(e => sorted.add(e.id));
      rec(`เรียงเสร็จแล้ว! ${vals()} — เปรียบเทียบ ${comps} ครั้ง, สลับ/ย้าย ${swaps} ครั้ง`, null);
      F[F.length - 1].tone = 'ok';
      F.forEach(f => { f.wait = 900; });
      return F;
    }

    function refresh(msg) {
      P.stage.setSize(W, twoRow() ? 350 : 210);
      P.setCode(SORT_CODE[algo]);
      const arr = base.map(e => ({ id: e.id, v: e.v }));
      P.still(Object.assign(makeScene(arr, arr.length)({}), { msg: msg || `${SORT_NAME[algo]} — ประสิทธิภาพ ${SORT_BIGO[algo]} กด <b>เริ่มเรียง</b> เพื่อดูการทำงานทีละขั้น` }));
    }
    const inp = ui.input('เช่น 5,3,8,1', 150);
    const ctl = [];
    if (!fixed) ctl.push(ui.group(ui.label('อัลกอริทึม'), ui.select(Object.entries(SORT_NAME), v => { algo = v; refresh(); }, algo)), ui.sep());
    ctl.push(
      ui.btn('▶ เริ่มเรียง', () => { P.stage.setSize(W, twoRow() ? 350 : 210); P.setCode(SORT_CODE[algo]); P.load(generate()); }, 'primary'),
      ui.btn('สุ่มใหม่', () => { setData(genRandom()); refresh(); }),
      ui.btn('มากไปน้อย (กรณีแย่สุด)', () => { setData(genRandom().sort((a, b) => b - a)); refresh('ข้อมูลเรียงกลับด้าน — เป็นกรณีที่แย่ที่สุด (Worst case) ของหลายอัลกอริทึม'); }),
      ui.btn('เกือบเรียงแล้ว', () => { const a = genRandom().sort((x, y) => x - y); const i = rand(0, a.length - 2); [a[i], a[i + 1]] = [a[i + 1], a[i]]; setData(a); refresh('ข้อมูลเกือบเรียงแล้ว — Insertion Sort ทำงานได้เร็วมากในกรณีนี้'); }),
      ui.sep(), inp,
      ui.btn('ใช้ข้อมูลนี้', () => {
        const vals = inp.value.split(/[\s,]+/).map(Number).filter(v => Number.isFinite(v) && v >= 1 && v <= 99).slice(0, 14);
        if (vals.length < 2) return P.still(Object.assign(makeScene(base, base.length)({}), { msg: 'กรอกตัวเลข 1–99 อย่างน้อย 2 ตัว คั่นด้วยจุลภาค (สูงสุด 14 ตัว)', tone: 'err' }));
        setData(vals); refresh();
      })
    );
    P.controls.append(...ctl);
    refresh();
  });

  /* ---------------------------------------------------------
     2) การค้นหา Sequential / Binary Search
     --------------------------------------------------------- */
  register('search', root => {
    let algo = root.dataset.algo || 'binary';
    const N = 15, W = 820;
    const P = new Player(root, { w: W, h: 210, title: root.dataset.title || (algo === 'binary' ? 'Binary Search (การค้นหาแบบทวิภาค)' : 'Sequential Search (การค้นหาแบบลำดับ)'), legend: [['hl', 'กำลังเปรียบเทียบ'], ['done', 'พบข้อมูล'], ['act', 'ช่วงที่ยังค้นหา']] });
    let data = [];
    const gen = () => { const s = new Set(); while (s.size < N) s.add(rand(1, 99)); data = [...s]; if (algo === 'binary') data.sort((a, b) => a - b); };
    gen();
    const X = i => 36 + i * 53, Y = 108;
    const CODE = {
      seq: ['def sequential_search(a, target):', '    for i in range(len(a)):', '        if a[i] == target:', '            return i       # พบที่ตำแหน่ง i', '    return -1              # ไม่พบ'],
      binary: ['def binary_search(a, target):    # a ต้องเรียงแล้ว!', '    low, high = 0, len(a) - 1', '    while low <= high:', '        mid = (low + high) // 2', '        if a[mid] == target:', '            return mid', '        elif a[mid] < target:', '            low = mid + 1     # ตัดครึ่งซ้ายทิ้ง', '        else:', '            high = mid - 1    # ตัดครึ่งขวาทิ้ง', '    return -1']
    };
    function scene(o = {}) {
      const nodes = data.map((v, i) => {
        let cls = (o.cls && o.cls[i]) || '';
        if (o.range && (i < o.range[0] || i > o.range[1])) cls += ' dim';
        return { id: 'c' + i, x: X(i), y: Y, w: 46, h: 46, text: v, sub: `[${i}]`, cls };
      });
      (o.ptr || []).forEach(p => nodes.push({ id: 'p' + p.n, x: X(p.i), y: p.up ? Y - 48 : Y + 44 + (p.k || 0) * 18, shape: 'label', text: p.up ? p.n + ' ▼' : '▲ ' + p.n, cls: 'sm ' + (p.cls || '') }));
      return { nodes };
    }
    const inp = ui.input('ค่า', 60);
    function run() {
      const t = ui.num(inp);
      if (Number.isNaN(t)) return P.still(Object.assign(scene(), { msg: 'กรุณากรอกค่าที่ต้องการค้นหา', tone: 'err' }));
      P.setCode(CODE[algo]);
      const F = []; let c = 0;
      const rec = (msg, line, o, vars, tone) => F.push(Object.assign(scene(o), { msg, line, vars: Object.assign({ target: t, 'จำนวนครั้งที่เปรียบเทียบ': c }, vars), tone }));
      if (algo === 'seq') {
        for (let i = 0; i < N; i++) {
          c++;
          rec(`a[${i}] = ${data[i]} เท่ากับ ${t} หรือไม่?`, [2, 3], { cls: { [i]: 'hl' }, ptr: [{ n: 'i', i, up: true, cls: 'hl' }] }, { i });
          if (data[i] === t) { rec(`พบ ${t} ที่ตำแหน่ง ${i} — ตรวจไป ${c} ครั้ง`, 4, { cls: { [i]: 'done' }, ptr: [{ n: 'i', i, up: true, cls: 'done' }] }, { i }, 'ok'); return P.load(F); }
        }
        rec(`ตรวจครบทั้ง ${N} ช่องแล้วไม่พบ ${t} → คืนค่า -1 (กรณีแย่สุดต้องตรวจทุกตัว: O(n))`, 5, {}, {}, 'err');
      } else {
        let lo = 0, hi = N - 1;
        rec(`เริ่มต้น low = 0, high = ${hi} (ค้นหาทั้งอาร์เรย์)`, 2, { range: [lo, hi], ptr: [{ n: 'low', i: lo, cls: 'done' }, { n: 'high', i: hi, cls: 'err', k: lo === hi ? 1 : 0 }] }, { low: lo, high: hi });
        while (lo <= hi) {
          const mid = (lo + hi) >> 1;
          const ptr = [{ n: 'low', i: lo, cls: 'done' }, { n: 'high', i: hi, cls: 'err', k: lo === hi ? 1 : 0 }, { n: 'mid', i: mid, up: true, cls: 'hl' }];
          c++;
          rec(`mid = (${lo} + ${hi}) // 2 = ${mid} → a[mid] = ${data[mid]}`, [3, 4], { range: [lo, hi], cls: { [mid]: 'hl' }, ptr }, { low: lo, high: hi, mid });
          if (data[mid] === t) { rec(`a[${mid}] = ${t} พบแล้ว! เปรียบเทียบเพียง ${c} ครั้ง (Sequential อาจต้องตรวจถึง ${mid + 1} ครั้ง)`, [5, 6], { range: [lo, hi], cls: { [mid]: 'done' }, ptr }, { low: lo, high: hi, mid }, 'ok'); return P.load(F); }
          if (data[mid] < t) { lo = mid + 1; rec(`${data[mid]} < ${t} → ค่าที่หาต้องอยู่ทางขวา ตัดครึ่งซ้ายทิ้ง low = ${lo}`, [7, 8], { range: [lo, hi], ptr: [{ n: 'low', i: lo, cls: 'done' }, { n: 'high', i: hi, cls: 'err', k: lo === hi ? 1 : 0 }] }, { low: lo, high: hi, mid }); }
          else { hi = mid - 1; rec(`${data[mid]} > ${t} → ค่าที่หาต้องอยู่ทางซ้าย ตัดครึ่งขวาทิ้ง high = ${hi}`, [9, 10], { range: [lo, hi], ptr: [{ n: 'low', i: lo, cls: 'done' }, { n: 'high', i: hi, cls: 'err', k: lo === hi ? 1 : 0 }] }, { low: lo, high: hi, mid }); }
        }
        rec(`low > high แล้ว (ไม่เหลือช่วงให้ค้นหา) → ไม่พบ ${t} ใช้ไปเพียง ${c} ครั้ง`, 11, { range: [1, 0] }, { low: lo, high: hi }, 'err');
      }
      P.load(F);
    }
    const ctl = [];
    if (!root.dataset.algo) ctl.push(ui.group(ui.label('วิธี'), ui.select([['binary', 'Binary Search'], ['seq', 'Sequential Search']], v => { algo = v; if (v === 'binary') data.sort((a, b) => a - b); P.setCode(CODE[algo]); P.still(Object.assign(scene(), { msg: v === 'binary' ? 'Binary Search ต้องใช้ข้อมูลที่ <b>เรียงลำดับแล้ว</b> จึงเรียงข้อมูลให้ก่อน' : 'Sequential Search ใช้กับข้อมูลที่ไม่เรียงก็ได้' })); }, algo)), ui.sep());
    ctl.push(ui.group(ui.label('ค้นหาค่า'), inp), ui.btn('▶ ค้นหา', run, 'primary'),
      ui.btn('สุ่มค่าที่มีอยู่', () => { inp.value = data[rand(0, N - 1)]; run(); }),
      ui.btn('สุ่มข้อมูลใหม่', () => { gen(); P.still(Object.assign(scene(), { msg: algo === 'binary' ? 'สุ่มข้อมูลใหม่และเรียงลำดับให้แล้ว (เงื่อนไขของ Binary Search)' : 'สุ่มข้อมูลใหม่ (ไม่ได้เรียงลำดับ)' })); }));
    ui.onEnter(inp, run);
    P.controls.append(...ctl);
    inp.value = data[algo === 'binary' ? 11 : 9];
    P.setCode(CODE[algo]);
    P.still(Object.assign(scene(), { msg: algo === 'binary' ? 'ข้อมูล 15 ตัวที่ <b>เรียงลำดับแล้ว</b> — Binary Search ตัดช่วงค้นหาออกครึ่งหนึ่งทุกครั้ง' : 'ข้อมูล 15 ตัว (ไม่ได้เรียงลำดับ) — Sequential Search ตรวจทีละตัวตั้งแต่ตัวแรก' }));
  });

  /* ---------------------------------------------------------
     3) Hash Table — Chaining / Linear Probing
     --------------------------------------------------------- */
  register('hash', root => {
    const SIZE = 7, W = 820;
    let mode = root.dataset.mode || 'chain';
    const P = new Player(root, { w: W, h: 330, title: 'Hash Table และการจัดการการชนกัน (Collision)', legend: [['new', 'คีย์ที่กำลังเพิ่ม/ค้นหา'], ['hl', 'ช่องที่คำนวณได้'], ['err', 'ชนกัน (Collision)'], ['done', 'พบ / เพิ่มสำเร็จ']] });
    let chain, probe;
    const reset = () => { chain = Array.from({ length: SIZE }, () => []); probe = Array(SIZE).fill(null); };
    reset();
    const Y = i => 34 + i * 42, BX = 150, CX = 262, CS = 88;
    const CODE = {
      chain: ['SIZE = 7', 'table = [[] for _ in range(SIZE)]', '', 'def hash_func(key):', '    return key % SIZE', '', 'def insert(key):', '    idx = hash_func(key)', '    table[idx].append(key)   # ต่อท้ายลิสต์ในช่องนั้น', '', 'def search(key):', '    idx = hash_func(key)', '    for k in table[idx]:', '        if k == key:', '            return True', '    return False'],
      probe: ['SIZE = 7', 'table = [None] * SIZE', '', 'def hash_func(key):', '    return key % SIZE', '', 'def insert(key):', '    idx = hash_func(key)', '    while table[idx] is not None:', '        idx = (idx + 1) % SIZE   # ชน! ไปช่องถัดไป', '    table[idx] = key', '', 'def search(key):', '    idx = hash_func(key)', '    while table[idx] is not None:', '        if table[idx] == key:', '            return True', '        idx = (idx + 1) % SIZE', '    return False']
    };
    function scene(o = {}) {
      const nodes = [], edges = [];
      for (let i = 0; i < SIZE; i++) {
        nodes.push({ id: 'ix' + i, x: 70, y: Y(i), shape: 'label', text: `[${i}]`, cls: 'th' });
        nodes.push({ id: 'b' + i, x: BX, y: Y(i), w: mode === 'chain' ? 40 : 90, h: 34, cls: 'slot ' + ((o.b && o.b[i]) || ''), text: '' });
      }
      if (mode === 'chain') {
        chain.forEach((lst, i) => lst.forEach((e, k) => {
          nodes.push({ id: e.id, x: CX + k * CS, y: Y(i), w: 64, h: 32, text: e.v, cls: (o.cls && o.cls[e.id]) || '', enter: o.enter && o.enter[e.id] });
          edges.push({ from: k ? lst[k - 1].id : 'b' + i, to: e.id, cls: 'thin' });
        }));
      } else probe.forEach((e, i) => { if (e) nodes.push({ id: e.id, x: BX, y: Y(i), w: 80, h: 28, text: e.v, cls: (o.cls && o.cls[e.id]) || '', enter: o.enter && o.enter[e.id] }); });
      if (o.key) nodes.push({ id: 'key', x: o.kx ?? 720, y: o.ky ?? 50, w: 64, h: 34, text: o.key, cls: o.keyCls || 'new' });
      if (o.calc) nodes.push({ id: 'calc', x: 680, y: 110, shape: 'label', text: o.calc, cls: 'big' });
      return { nodes, edges };
    }
    const inp = ui.input('คีย์', 64, '15');
    let F;
    const rec = (msg, line, o = {}, vars = {}, tone) => F.push(Object.assign(scene(o), { msg, line, vars, tone }));
    function insert() {
      const key = ui.num(inp); if (Number.isNaN(key) || key < 0) return P.still(Object.assign(scene(), { msg: 'กรุณากรอกคีย์เป็นจำนวนเต็มบวก', tone: 'err' }));
      F = []; P.setCode(CODE[mode]);
      const idx0 = key % SIZE;
      const calc = `h(${key}) = ${key} % ${SIZE} = ${idx0}`;
      rec(`เพิ่มคีย์ ${key}: คำนวณตำแหน่งด้วยฟังก์ชันแฮช`, [8, 5], { key, calc }, { key });
      rec(`${calc} → ไปที่ช่อง [${idx0}]`, 8, { key, calc, b: { [idx0]: 'hl' } }, { key, idx: idx0 });
      if (mode === 'chain') {
        if (chain[idx0].length >= 5) { rec('ช่องนี้มีข้อมูลยาวเกินพื้นที่แสดงผล ลองล้างตาราง', null, { b: { [idx0]: 'err' } }, {}, 'err'); return P.load(F); }
        const e = { id: uid('h'), v: key };
        const coll = chain[idx0].length > 0;
        if (coll) rec(`ช่อง [${idx0}] มีข้อมูลอยู่แล้ว (${chain[idx0].map(x => x.v).join(', ')}) → <b>Collision!</b> แต่ Chaining ต่อท้ายลิสต์ได้เลย`, 9, { key, calc, b: { [idx0]: 'err' }, cls: Object.fromEntries(chain[idx0].map(x => [x.id, 'err'])) }, { key, idx: idx0 });
        chain[idx0].push(e);
        rec(`ต่อ ${key} ไว้ท้ายลิสต์ของช่อง [${idx0}]`, 9, { b: { [idx0]: 'hl' }, cls: { [e.id]: 'done' }, enter: { [e.id]: { x: 720, y: 50 } } }, { key, idx: idx0 }, 'ok');
      } else {
        if (probe.every(Boolean)) { rec('ตารางเต็มแล้ว! ไม่สามารถเพิ่มได้ (Linear Probing เก็บได้ไม่เกินขนาดตาราง)', null, { key, keyCls: 'err' }, {}, 'err'); return P.load(F); }
        let idx = idx0, tries = 0;
        while (probe[idx]) {
          rec(`ช่อง [${idx}] มี ${probe[idx].v} อยู่แล้ว → <b>Collision!</b>`, 9, { key, calc, kx: BX + 120, ky: Y(idx), b: { [idx]: 'err' }, cls: { [probe[idx].id]: 'err' } }, { key, idx });
          idx = (idx + 1) % SIZE; tries++;
          rec(`ลองช่องถัดไป idx = (idx + 1) % ${SIZE} = ${idx}`, 10, { key, calc, kx: BX + 120, ky: Y(idx), b: { [idx]: 'hl' } }, { key, idx });
        }
        const e = { id: uid('h'), v: key };
        probe[idx] = e;
        rec(`ช่อง [${idx}] ว่าง → เก็บ ${key} ไว้ที่นี่${tries ? ` (ขยับไป ${tries} ช่อง)` : ''}`, 11, { b: { [idx]: 'done' }, cls: { [e.id]: 'done' }, enter: { [e.id]: { x: BX + 120, y: Y(idx) } } }, { key, idx }, 'ok');
      }
      P.load(F);
    }
    function search() {
      const key = ui.num(inp); if (Number.isNaN(key)) return;
      F = []; P.setCode(CODE[mode]);
      const idx0 = key % SIZE, calc = `h(${key}) = ${key} % ${SIZE} = ${idx0}`;
      rec(`ค้นหา ${key}: ${calc} → ไปที่ช่อง [${idx0}] ทันที ไม่ต้องไล่ทั้งตาราง`, mode === 'chain' ? 12 : 14, { key, calc, b: { [idx0]: 'hl' } }, { key, idx: idx0 });
      let n = 0;
      if (mode === 'chain') {
        for (const e of chain[idx0]) {
          n++;
          if (e.v === key) { rec(`พบ ${key} ในช่อง [${idx0}] (เปรียบเทียบ ${n} ครั้ง)`, [14, 15], { key, b: { [idx0]: 'hl' }, cls: { [e.id]: 'done' } }, { key, idx: idx0 }, 'ok'); return P.load(F); }
          rec(`${e.v} ≠ ${key} → ดูตัวถัดไปในลิสต์`, [13, 14], { key, b: { [idx0]: 'hl' }, cls: { [e.id]: 'hl' } }, { key, idx: idx0 });
        }
        rec(`ไม่พบ ${key} ในตาราง`, 16, { key, keyCls: 'err', b: { [idx0]: 'err' } }, { key }, 'err');
      } else {
        let idx = idx0, t = 0;
        while (probe[idx] && t < SIZE) {
          if (probe[idx].v === key) { rec(`พบ ${key} ที่ช่อง [${idx}]`, [16, 17], { key, b: { [idx]: 'done' }, cls: { [probe[idx].id]: 'done' } }, { key, idx }, 'ok'); return P.load(F); }
          rec(`ช่อง [${idx}] = ${probe[idx].v} ≠ ${key} → ดูช่องถัดไป`, [15, 16, 18], { key, b: { [idx]: 'hl' }, cls: { [probe[idx].id]: 'hl' } }, { key, idx });
          idx = (idx + 1) % SIZE; t++;
        }
        rec(`เจอช่องว่างที่ [${idx}] → แสดงว่าไม่มี ${key} ในตาราง`, 19, { key, keyCls: 'err', b: { [idx]: 'err' } }, { key, idx }, 'err');
      }
      P.load(F);
    }
    const sel = ui.select([['chain', 'Separate Chaining (ต่อลิสต์)'], ['probe', 'Linear Probing (หาช่องถัดไป)']], v => { mode = v; reset(); P.setCode(CODE[mode]); P.still(Object.assign(scene(), { msg: v === 'chain' ? 'Chaining: แต่ละช่องเก็บลิสต์ของคีย์ที่ชนกัน' : 'Linear Probing: ถ้าช่องไม่ว่าง ให้ขยับไปช่องถัดไปจนกว่าจะเจอช่องว่าง' })); }, mode);
    ui.onEnter(inp, insert);
    let demo = 0; const DEMO = [15, 22, 8, 29, 10, 36, 4];
    P.controls.append(ui.group(ui.label('วิธีจัดการการชน'), sel), ui.sep(), ui.group(ui.label('คีย์'), inp), ui.btn('เพิ่ม (Insert)', insert, 'primary'), ui.btn('ค้นหา (Search)', search),
      ui.btn('ใส่ตัวอย่างถัดไป', () => { inp.value = DEMO[demo++ % DEMO.length]; insert(); }), ui.btn('ล้างตาราง', () => { reset(); demo = 0; P.still(Object.assign(scene(), { msg: 'ล้างตารางแล้ว' })); }));
    P.setCode(CODE[mode]);
    P.still(Object.assign(scene(), { msg: 'ตาราง 7 ช่อง ใช้ฟังก์ชันแฮช <b>h(key) = key % 7</b> ลองเพิ่ม 15, 22, 8 (สังเกตว่า 15 กับ 22 จะชนกัน!) หรือกด "ใส่ตัวอย่างถัดไป"' }));
  });

  /* ---------------------------------------------------------
     4) วัดเวลาการทำงานจริง (Benchmark) + กราฟเปรียบเทียบ
     --------------------------------------------------------- */
  const JS_SORT = {
    bubble(a) { const n = a.length; for (let i = 0; i < n - 1; i++) for (let j = 0; j < n - 1 - i; j++) if (a[j] > a[j + 1]) { const t = a[j]; a[j] = a[j + 1]; a[j + 1] = t; } },
    selection(a) { const n = a.length; for (let i = 0; i < n - 1; i++) { let m = i; for (let j = i + 1; j < n; j++) if (a[j] < a[m]) m = j; const t = a[i]; a[i] = a[m]; a[m] = t; } },
    insertion(a) { for (let i = 1; i < a.length; i++) { const k = a[i]; let j = i - 1; while (j >= 0 && a[j] > k) { a[j + 1] = a[j]; j--; } a[j + 1] = k; } },
    quick(a) {
      const st = [[0, a.length - 1]];
      while (st.length) {
        const [lo, hi] = st.pop(); if (lo >= hi) continue;
        const pv = a[(lo + hi) >> 1]; let i = lo, j = hi;
        while (i <= j) { while (a[i] < pv) i++; while (a[j] > pv) j--; if (i <= j) { const t = a[i]; a[i] = a[j]; a[j] = t; i++; j--; } }
        st.push([lo, j], [i, hi]);
      }
    },
    merge(a) {
      const tmp = new Array(a.length);
      for (let w = 1; w < a.length; w *= 2) for (let lo = 0; lo < a.length; lo += 2 * w) {
        const mid = Math.min(lo + w, a.length), hi = Math.min(lo + 2 * w, a.length);
        let i = lo, j = mid, k = lo;
        while (i < mid && j < hi) tmp[k++] = a[i] <= a[j] ? a[i++] : a[j++];
        while (i < mid) tmp[k++] = a[i++]; while (j < hi) tmp[k++] = a[j++];
        for (let q = lo; q < hi; q++) a[q] = tmp[q];
      }
    }
  };

  function lineChart(host, { series, xs, xLabel, yLabel, fmtY }) {
    host.innerHTML = '';
    const W = 720, H = 320, L = 64, R = 120, T = 16, B = 44;
    const maxY = Math.max(1e-9, ...series.flatMap(s => s.ys.filter(v => v != null))) * 1.08;
    const maxX = Math.max(...xs);
    const sx = x => L + x / maxX * (W - L - R), sy = y => T + (1 - y / maxY) * (H - T - B);
    const wrap = h('div', { style: 'position:relative' });
    const c = svg('svg', { class: 'chart-svg', viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': yLabel });
    const tip = h('div', { class: 'tooltip', style: 'display:none' });
    wrap.append(c, tip); host.append(wrap);
    const g = svg('g', { class: 'grid' }, c);
    for (let k = 0; k <= 4; k++) { const v = maxY * k / 4; svg('line', { x1: L, x2: W - R, y1: sy(v), y2: sy(v) }, g); svg('text', { x: L - 8, y: sy(v) + 4, 'text-anchor': 'end', class: 'ax' }, c).textContent = fmtY(v); }
    xs.forEach(x => svg('text', { x: sx(x), y: H - B + 18, 'text-anchor': 'middle', class: 'ax' }, c).textContent = x.toLocaleString());
    svg('text', { x: (L + W - R) / 2, y: H - 6, 'text-anchor': 'middle', class: 'ax' }, c).textContent = xLabel;
    svg('text', { x: 14, y: (T + H - B) / 2, 'text-anchor': 'middle', class: 'ax', transform: `rotate(-90 14 ${(T + H - B) / 2})` }, c).textContent = yLabel;
    const cross = svg('line', { class: 'cross', y1: T, y2: H - B, x1: -10, x2: -10 }, c);
    const labels = [];
    series.forEach(s => {
      const gs = svg('g', { class: 'series' }, c);
      const pts = xs.map((x, i) => [x, s.ys[i]]).filter(p => p[1] != null);
      if (!pts.length) return;
      svg('path', { d: pts.map((p, i) => (i ? 'L' : 'M') + sx(p[0]) + ',' + sy(p[1])).join(''), style: `stroke:${s.color}` }, gs);
      pts.forEach(p => svg('circle', { cx: sx(p[0]), cy: sy(p[1]), r: 4, style: `fill:${s.color}` }, gs));
      const last = pts[pts.length - 1];
      labels.push({ y: sy(last[1]) + 4, x: sx(last[0]) + 8, t: s.name });
    });
    labels.sort((a, b) => a.y - b.y);
    for (let i = 1; i < labels.length; i++) if (labels[i].y - labels[i - 1].y < 14) labels[i].y = labels[i - 1].y + 14;
    labels.forEach(l => { svg('text', { x: l.x, y: l.y, class: 'dl' }, c).textContent = l.t; });
    c.addEventListener('mousemove', e => {
      const r = c.getBoundingClientRect();
      const mx = (e.clientX - r.left) / r.width * W;
      let best = 0; xs.forEach((x, i) => { if (Math.abs(sx(x) - mx) < Math.abs(sx(xs[best]) - mx)) best = i; });
      cross.setAttribute('x1', sx(xs[best])); cross.setAttribute('x2', sx(xs[best]));
      tip.style.display = 'block';
      tip.innerHTML = `n = <b>${xs[best].toLocaleString()}</b><br>` + series.filter(s => s.ys[best] != null).map(s => `<span style="color:${s.color}">■</span> ${s.name}: <b>${fmtY(s.ys[best])}</b>`).join('<br>');
      const px = e.clientX - r.left;
      tip.style.left = (px > r.width / 2 ? px - tip.offsetWidth - 14 : px + 14) + 'px'; tip.style.top = '10px';
    });
    c.addEventListener('mouseleave', () => { tip.style.display = 'none'; cross.setAttribute('x1', -10); cross.setAttribute('x2', -10); });
  }

  register('bench', root => {
    root.classList.add('viz'); root.innerHTML = '';
    root.append(h('div', { class: 'viz-head' }, h('span', { class: 'viz-badge' }, 'ทดลองจริง'), h('span', { class: 'viz-title' }, 'วัดเวลาการทำงานจริงบนเครื่องของนักเรียน (Execution Time)')));
    const controls = h('div', { class: 'viz-controls' });
    const body = h('div', { class: 'bench' });
    root.append(controls, body);
    const COLORS = ['var(--s1)', 'var(--s2)', 'var(--s3)', 'var(--s4)', 'var(--s5)'];
    let mode = 'sort';
    const modeSel = ui.select([['sort', 'อัลกอริทึมการจัดเรียง'], ['search', 'อัลกอริทึมการค้นหา']], v => { mode = v; info(); });
    const runBtn = ui.btn('▶ เริ่มทดสอบ', () => run(), 'primary');
    controls.append(ui.group(ui.label('ทดสอบ'), modeSel), runBtn);
    const status = h('div', { style: 'font-size:.88rem;color:var(--text-2)' });
    const bar = h('div', { class: 'progress' }, h('div'));
    const chartBox = h('div'), tableBox = h('div', { class: 'table-wrap' });
    body.append(status, bar, chartBox, tableBox);
    const info = () => {
      status.innerHTML = mode === 'sort'
        ? 'สุ่มตัวเลขขนาด 1,000 – 8,000 ตัว แล้วจับเวลาการเรียงของทั้ง 5 อัลกอริทึมด้วยข้อมูลชุดเดียวกัน (หน่วย: มิลลิวินาที)'
        : 'สร้างข้อมูลที่เรียงแล้วขนาด 10,000 – 1,000,000 ตัว แล้วจับเวลาเฉลี่ยในการค้นหา 1 ครั้ง (หน่วย: ไมโครวินาที)';
      chartBox.innerHTML = ''; tableBox.innerHTML = ''; bar.firstChild.style.width = '0';
    };
    info();
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    function time(fn, prepare) {
      let total = 0, reps = 0;
      while (total < 20 && reps < 50) { const data = prepare(); const t0 = performance.now(); fn(data); total += performance.now() - t0; reps++; }
      return total / reps;
    }
    async function run() {
      runBtn.disabled = true; modeSel.disabled = true;
      chartBox.innerHTML = ''; tableBox.innerHTML = '';
      if (mode === 'sort') {
        const xs = [1000, 2000, 4000, 6000, 8000];
        const keys = Object.keys(JS_SORT);
        const res = keys.map(() => xs.map(() => null));
        let done = 0;
        for (let xi = 0; xi < xs.length; xi++) {
          const n = xs[xi];
          const src = Array.from({ length: n }, () => Math.floor(Math.random() * 1e6));
          for (let k = 0; k < keys.length; k++) {
            status.textContent = `กำลังทดสอบ ${SORT_NAME[keys[k]]} กับข้อมูล ${n.toLocaleString()} ตัว ...`;
            await sleep(20);
            res[k][xi] = time(JS_SORT[keys[k]], () => src.slice());
            done++; bar.firstChild.style.width = (done / (xs.length * keys.length) * 100) + '%';
          }
          draw(xs, keys.map((k, i) => ({ name: SORT_NAME[k], color: COLORS[i], ys: res[i] })), 'มิลลิวินาที (ms)', v => v.toFixed(v < 10 ? 2 : 1));
        }
        status.innerHTML = 'เสร็จแล้ว! สังเกตว่ากลุ่ม O(n²) ใช้เวลาเพิ่มขึ้นแบบก้าวกระโดดเมื่อข้อมูลมากขึ้น ส่วน Quick และ Merge Sort แทบไม่เปลี่ยน (ผลลัพธ์ต่างกันไปตามสเปกเครื่อง)';
      } else {
        const xs = [10000, 100000, 250000, 500000, 1000000];
        const res = [xs.map(() => null), xs.map(() => null)];
        let done = 0;
        for (let xi = 0; xi < xs.length; xi++) {
          const n = xs[xi];
          const a = Array.from({ length: n }, (_, i) => i * 2);
          const targets = Array.from({ length: 300 }, () => Math.floor(Math.random() * n) * 2);
          status.textContent = `กำลังทดสอบการค้นหาในข้อมูล ${n.toLocaleString()} ตัว ...`;
          await sleep(20);
          let t0 = performance.now(), sink = 0;
          for (const t of targets) { for (let i = 0; i < n; i++) if (a[i] === t) { sink += i; break; } }
          res[0][xi] = (performance.now() - t0) / targets.length * 1000;
          t0 = performance.now();
          for (let r = 0; r < 50; r++) for (const t of targets) { let lo = 0, hi = n - 1; while (lo <= hi) { const m = (lo + hi) >> 1; if (a[m] === t) { sink += m; break; } if (a[m] < t) lo = m + 1; else hi = m - 1; } }
          res[1][xi] = (performance.now() - t0) / (targets.length * 50) * 1000;
          if (sink < 0) console.log(sink);
          done++; bar.firstChild.style.width = (done / xs.length * 100) + '%';
          draw(xs, [{ name: 'Sequential Search', color: COLORS[0], ys: res[0] }, { name: 'Binary Search', color: COLORS[1], ys: res[1] }], 'ไมโครวินาที (µs) ต่อการค้นหา 1 ครั้ง', v => v < 1 ? v.toFixed(3) : v.toFixed(1));
        }
        status.innerHTML = 'เสร็จแล้ว! Binary Search แทบไม่ใช้เวลาเพิ่มเลยแม้ข้อมูลจะเพิ่มเป็นล้านตัว (ข้อมูลล้านตัวใช้เปรียบเทียบเพียงประมาณ 20 ครั้ง)';
      }
      runBtn.disabled = false; modeSel.disabled = false;
    }
    function draw(xs, series, yLabel, fmtY) {
      lineChart(chartBox, { series, xs, xLabel: 'ขนาดข้อมูล (n)', yLabel, fmtY });
      tableBox.innerHTML = '<table><tr><th>อัลกอริทึม</th>' + xs.map(x => `<th class="num">n = ${x.toLocaleString()}</th>`).join('') + '</tr>' +
        series.map(s => `<tr><td><span style="color:${s.color}">■</span> ${s.name}</td>` + s.ys.map(v => `<td class="num">${v == null ? '…' : fmtY(v)}</td>`).join('') + '</tr>').join('') + '</table>';
    }
  });
})();
