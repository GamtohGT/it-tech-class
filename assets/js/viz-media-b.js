/* =========================================================
   viz-media-b.js — วิชาโปรแกรมมัลติมีเดีย (หน่วยที่ 4–7)
   cameramove | filename | easing | keyframe | timeline | typo | srt | exportcalc | seo | qacheck
   ต้องโหลดหลัง viz-media-a.js
   ========================================================= */
(function () {
  'use strict';
  const { ui, h, register, esc } = DSA;
  const MD = DSA.media;
  const card = (root, badge, title) => {
    root.classList.add('viz');
    root.prepend(h('div', { class: 'viz-head' }, h('span', { class: 'viz-badge' }, badge), h('span', { class: 'viz-title' }, title)));
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ezIO = t => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

  /* ---------- Cubic Bezier (แบบเดียวกับ CSS / Graph Editor) ---------- */
  function bezier(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const X = t => ((ax * t + bx) * t + cx) * t, Y = t => ((ay * t + by) * t + cy) * t, dX = t => (3 * ax * t + 2 * bx) * t + cx;
    return x => {
      if (x <= 0) return 0; if (x >= 1) return 1;
      let t = x;
      for (let i = 0; i < 8; i++) { const e = X(t) - x, d = dX(t); if (Math.abs(e) < 1e-5) break; if (Math.abs(d) < 1e-6) break; t -= e / d; }
      t = clamp(t, 0, 1);
      return Y(t);
    };
  }
  const EASE = {
    'Linear (คงที่)': [0, 0, 1, 1], 'Ease In (เริ่มช้า)': [0.42, 0, 1, 1], 'Ease Out (จบช้า)': [0, 0, 0.58, 1],
    'Ease In-Out (ช้า-เร็ว-ช้า)': [0.42, 0, 0.58, 1], 'Overshoot (เลยแล้วเด้งกลับ)': [0.34, 1.56, 0.64, 1]
  };

  /* ---------------------------------------------------------
     1) การเคลื่อนกล้อง Pan / Tilt / Zoom / Dolly / Truck / Pedestal
     --------------------------------------------------------- */
  register('cameramove', root => {
    card(root, 'แอนิเมชัน', 'เทคนิคการเคลื่อนกล้อง (Camera Movement)');
    const full = MD.PERSON_SVG();
    const bgOnly = full.replace(/<g id="person">[\s\S]*<\/g>/, ''), person = (full.match(/<g id="person">[\s\S]*<\/g>/) || [''])[0];
    const view = h('div', { class: 'md-frame' });
    view.innerHTML = `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" class="md-shot"><g class="bg">${bgOnly}</g><g class="fg">${person}</g></svg>`;
    const bg = view.querySelector('.bg'), fg = view.querySelector('.fg');
    const diag = h('div', { class: 'md-side' }), msg = h('div', { class: 'viz-msg' });
    const M = {
      Pan: ['หมุนกล้องซ้าย–ขวาบนขาตั้ง (แกนตั้ง)', 'ใช้กวาดดูทิวทัศน์ หรือตามวัตถุที่เคลื่อนที่ด้านข้าง', t => ({ bg: [1, -500 + 1000 * t, 0], fg: [1, -500 + 1000 * t, 0] }), 'rot-h'],
      Tilt: ['ก้ม–เงยกล้องบนขาตั้ง (แกนนอน)', 'ใช้แสดงความสูง เช่น ไล่จากเท้าขึ้นถึงใบหน้า หรืออาคารสูง', t => ({ bg: [1.6, 0, 260 - 520 * t], fg: [1.6, 0, 260 - 520 * t] }), 'rot-v'],
      'Zoom In': ['เปลี่ยนระยะเลนส์ให้ภาพใกล้ขึ้น กล้องอยู่กับที่', 'ฉากหลังขยายเท่ากับวัตถุ (ไม่มีมิติลึก) — มือถือควรใช้ซูมออปติคัล ไม่ใช่ซูมดิจิทัล', t => { const s = 1 + 1.6 * ezIO(t); return { bg: [s, 0, 0, 800, 330], fg: [s, 0, 0, 800, 330] }; }, 'zoom'],
      'Dolly In': ['เคลื่อนกล้องทั้งตัวเข้าหาวัตถุ', 'วัตถุใหญ่ขึ้นเร็วกว่าฉากหลัง เกิดมิติลึก (Parallax) ดูเป็นธรรมชาติกว่าการซูม', t => { const e = ezIO(t); return { bg: [1 + 0.35 * e, 0, 0, 800, 330], fg: [1 + 1.6 * e, 0, 0, 800, 330] }; }, 'dolly'],
      'Truck': ['เคลื่อนกล้องทั้งตัวไปด้านข้าง', 'วัตถุใกล้เคลื่อนเร็ว ฉากหลังเคลื่อนช้า (Parallax) นิยมใช้ตามคนเดิน', t => ({ bg: [1.15, 150 - 300 * t, 0], fg: [1.15, 500 - 1000 * t, 0] }), 'truck'],
      'Pedestal': ['ยกกล้องขึ้น–ลงในแนวดิ่งทั้งตัว (ไม่ก้มเงย)', 'ใช้เปิดเผยฉากจากระดับต่ำขึ้นสูง', t => ({ bg: [1.5, 0, 120 - 240 * t], fg: [1.5, 0, 330 - 660 * t] }), 'ped']
    };
    let raf = 0, cur = 'Pan';
    const xf = ([s, dx, dy, ox = 800, oy = 450]) => `translate(${ox + dx} ${oy + dy}) scale(${s}) translate(${-ox} ${-oy})`;
    function run(name) {
      cur = name; cancelAnimationFrame(raf);
      const m = M[name], t0 = performance.now();
      msg.innerHTML = `<span><b>${name}</b>: ${m[0]} — ${m[1]}</span>`;
      diag.innerHTML = camDiag(m[3]);
      const step = now => { const t = ((now - t0) / 3000) % 1.4, p = Math.min(1, t); const v = m[2](p); bg.setAttribute('transform', xf(v.bg)); fg.setAttribute('transform', xf(v.fg)); raf = requestAnimationFrame(step); };
      raf = requestAnimationFrame(step);
    }
    function camDiag(k) {
      const arrow = { 'rot-h': '<path d="M110 150 A 45 45 0 0 1 190 150" fill="none" stroke="var(--accent)" stroke-width="4" marker-end="url(#ar)"/>', 'rot-v': '<path d="M200 110 A 45 45 0 0 1 200 190" fill="none" stroke="var(--accent)" stroke-width="4" marker-end="url(#ar)"/>', zoom: '<text x="150" y="215" text-anchor="middle" font-size="13" fill="var(--accent)">เลนส์ซูมเข้า (กล้องไม่ขยับ)</text><path d="M175 165 L 235 165" stroke="var(--accent)" stroke-width="4" stroke-dasharray="6 5" marker-end="url(#ar)"/>', dolly: '<path d="M90 200 L 210 200" stroke="var(--accent)" stroke-width="4" marker-end="url(#ar)"/><text x="150" y="222" text-anchor="middle" font-size="13" fill="var(--accent)">กล้องเคลื่อนเข้าหาวัตถุ</text>', truck: '<path d="M80 235 L 230 235" stroke="var(--accent)" stroke-width="4" marker-end="url(#ar)"/>', ped: '<path d="M60 230 L 60 110" stroke="var(--accent)" stroke-width="4" marker-end="url(#ar)"/>' }[k];
      return `<svg viewBox="0 0 300 250" class="md-angle"><defs><marker id="ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10z" fill="var(--accent)"/></marker></defs><rect width="300" height="250" fill="var(--stage-bg)"/>
        <rect x="120" y="150" width="60" height="34" rx="6" fill="var(--primary)"/><polygon points="180,158 200,150 200,184 180,176" fill="var(--primary)"/><line x1="150" y1="184" x2="130" y2="240" stroke="var(--n-stroke)" stroke-width="3"/><line x1="150" y1="184" x2="170" y2="240" stroke="var(--n-stroke)" stroke-width="3"/>${arrow}</svg>`;
    }
    root.append(h('div', { class: 'viz-controls' }, ...Object.keys(M).map(k => ui.btn(k, () => run(k)))), h('div', { class: 'md-grid' }, view, diag), msg);
    run('Pan');
  });

  /* ---------------------------------------------------------
     2) ตั้งชื่อไฟล์ฟุตเทจอย่างเป็นระบบ
     --------------------------------------------------------- */
  register('filename', root => {
    card(root, 'เครื่องมือ', 'ตั้งชื่อไฟล์ฟุตเทจอย่างเป็นระบบ');
    const f = { proj: 'NAMPRIK', scene: 2, shot: 3, take: 1, date: new Date().toISOString().slice(0, 10).replace(/-/g, ''), ok: 'OK', ext: 'mp4' };
    const out = h('div', { class: 'md-info' });
    const inp = (k, lab, type = 'text', w = 100) => { const i = h('input', { type, value: f[k], style: `width:${w}px`, 'aria-label': lab }); i.addEventListener('input', () => { f[k] = type === 'number' ? +i.value : i.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); draw(); }); return ui.group(ui.label(lab), i); };
    const pad = n => String(n).padStart(2, '0');
    function draw() {
      const name = `${f.proj}_S${pad(f.scene)}_SH${pad(f.shot)}_T${pad(f.take)}_${f.date}${f.ok ? '_' + f.ok : ''}.${f.ext}`;
      out.innerHTML = `<div style="font:600 1.05rem var(--mono);word-break:break-all">📄 ${esc(name)}</div>
        <div class="ftree" style="margin-top:10px"><ul><li>📁 ${esc(f.proj)}_Project/<ul><li>📁 01_Script_Storyboard/</li><li>📁 02_Footage/<ul><li>📁 S${pad(f.scene)}/<ul><li>📄 ${esc(name)}</li></ul></li></ul></li><li>📁 03_Audio/ <span style="color:var(--muted)">(เสียงบรรยาย, เพลง, SFX)</span></li><li>📁 04_Graphics/ <span style="color:var(--muted)">(ภาพ, โลโก้ PNG, Motion Graphic)</span></li><li>📁 05_Project_Files/</li><li>📁 06_Export/</li></ul></li></ul></div>`;
    }
    const st = ui.select([['OK', 'OK — ใช้ได้'], ['NG', 'NG — ใช้ไม่ได้'], ['', '(ยังไม่ตรวจ)']], v => { f.ok = v; draw(); }, 'OK');
    root.append(h('div', { class: 'viz-controls' }, inp('proj', 'รหัสโปรเจกต์', 'text', 110), inp('scene', 'ฉาก', 'number', 56), inp('shot', 'ช็อต', 'number', 56), inp('take', 'เทค', 'number', 56), inp('date', 'วันที่', 'text', 96), ui.group(ui.label('ผลตรวจ'), st)), h('div', { style: 'padding:6px 16px 14px' }, out));
    draw();
  });

  /* ---------------------------------------------------------
     3) เปรียบเทียบ Easing
     --------------------------------------------------------- */
  register('easing', root => {
    card(root, 'แอนิเมชัน', 'ความเร็วการเคลื่อนไหว (Easing) แบบต่าง ๆ');
    const lanes = h('div', { class: 'ez-lanes' });
    const items = Object.entries(EASE).map(([n, b]) => {
      const ball = h('div', { class: 'ez-ball' }), f = bezier(...b);
      const pts = Array.from({ length: 21 }, (_, i) => `${i * 3},${30 - f(i / 20) * 26 + 2}`).join(' ');
      lanes.append(h('div', { class: 'ez-lane' }, h('div', { class: 'ez-name', html: `<svg viewBox="-2 -6 64 40" width="64" height="40"><polyline points="${pts}" fill="none" stroke="var(--accent)" stroke-width="2.5"/></svg>${n}` }), h('div', { class: 'ez-track' }, ball)));
      return { ball, f };
    });
    let raf = 0;
    const play = () => {
      cancelAnimationFrame(raf); const t0 = performance.now();
      const step = now => { const t = clamp((now - t0) / 1800, 0, 1); items.forEach(it => { it.ball.style.left = `calc(${it.f(t) * 100}% - ${it.f(t) * 28}px)`; }); if (t < 1) raf = requestAnimationFrame(step); };
      raf = requestAnimationFrame(step);
    };
    root.append(h('div', { class: 'viz-controls' }, ui.btn('▶ เล่นพร้อมกัน', play, 'primary'), h('span', { class: 'md-tip' }, 'ทุกลูกใช้เวลาเท่ากัน (1.8 วินาที) แต่ความเร็วระหว่างทางต่างกัน')), h('div', { style: 'padding:8px 16px 14px' }, lanes));
    setTimeout(play, 300);
  });

  /* ---------------------------------------------------------
     4) Keyframe + Timeline + Graph Editor
     --------------------------------------------------------- */
  register('keyframe', root => {
    card(root, 'ลงมือทำ', 'สร้างภาพเคลื่อนไหวด้วย Keyframe บน Timeline และ Graph Editor');
    const W = 640, H = 360, DUR = 4;
    const PROPS = [['x', 'ตำแหน่ง X', -150, 790, 1], ['y', 'ตำแหน่ง Y', -100, 460, 1], ['s', 'ขนาด (Scale)', 0, 3, 0.05], ['r', 'การหมุน (°)', -360, 360, 1], ['o', 'ความโปร่งใส (Opacity)', 0, 1, 0.05]];
    let K = [{ t: 0, x: -120, y: 180, s: 0.6, r: -30, o: 0 }, { t: 1, x: 320, y: 180, s: 1.15, r: 0, o: 1 }, { t: 1.4, x: 320, y: 180, s: 1, r: 0, o: 1 }, { t: 3.2, x: 320, y: 180, s: 1, r: 0, o: 1 }, { t: 4, x: 320, y: 120, s: 1.4, r: 0, o: 0 }];
    let bez = [0.42, 0, 0.58, 1], ease = bezier(...bez), time = 0, playing = false, raf = 0, last = 0, showPath = true;
    const cv = h('canvas', { width: W, height: H, class: 'md-canvas', 'aria-label': 'เวที Motion Graphic' });
    const tl = h('div', { class: 'kf-tl' }), scrub = h('input', { type: 'range', min: 0, max: DUR, step: 0.01, value: 0, class: 'kf-scrub', 'aria-label': 'ตำแหน่งเวลา' });
    const tLab = h('b', { class: 'kf-time' }), fields = h('div', { class: 'kf-fields' }), ge = h('canvas', { width: 220, height: 220, class: 'kf-graph', 'aria-label': 'Graph Editor' });
    const valAt = t => {
      if (t <= K[0].t) return { ...K[0] }; if (t >= K[K.length - 1].t) return { ...K[K.length - 1] };
      for (let i = 0; i < K.length - 1; i++) if (t >= K[i].t && t <= K[i + 1].t) { const a = K[i], b = K[i + 1], p = ease((t - a.t) / (b.t - a.t || 1)); const o = { t }; PROPS.forEach(([k]) => { o[k] = lerp(a[k], b[k], p); }); return o; }
      return { ...K[0] };
    };
    const kfAt = t => K.find(k => Math.abs(k.t - t) < 0.03);
    function drawStage() {
      const c = cv.getContext('2d'), v = valAt(time);
      const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#1e1b4b'); g.addColorStop(1, '#0f766e'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      if (showPath) { c.strokeStyle = 'rgba(255,255,255,.35)'; c.setLineDash([5, 5]); c.beginPath(); for (let t = 0; t <= DUR; t += 0.04) { const p = valAt(t); t === 0 ? c.moveTo(p.x, p.y) : c.lineTo(p.x, p.y); } c.stroke(); c.setLineDash([]); K.forEach(k => { c.fillStyle = '#ffd54f'; c.save(); c.translate(k.x, k.y); c.rotate(Math.PI / 4); c.fillRect(-5, -5, 10, 10); c.restore(); }); }
      c.save(); c.globalAlpha = clamp(v.o, 0, 1); c.translate(v.x, v.y); c.rotate(v.r * Math.PI / 180); c.scale(v.s, v.s);
      c.fillStyle = '#ff5a36'; MD.roundRect(c, -110, -40, 220, 80, 18); c.fill();
      c.fillStyle = '#fff'; c.font = 'bold 40px "IBM Plex Sans Thai", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ลด 20%', 0, 2);
      c.restore();
      c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(0, H - 26, 150, 26); c.fillStyle = '#fff'; c.font = '13px sans-serif'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(`เวลา ${time.toFixed(2)} / ${DUR} วินาที`, 8, H - 9);
    }
    function drawTL() {
      tl.innerHTML = '';
      for (let s = 0; s <= DUR; s++) tl.append(h('span', { class: 'kf-tick', style: `left:${s / DUR * 100}%` }, s + 's'));
      K.forEach(k => { const d = h('button', { class: 'kf-dia' + (kfAt(time) === k ? ' on' : ''), type: 'button', style: `left:${k.t / DUR * 100}%`, title: `Keyframe ที่ ${k.t.toFixed(2)} วินาที` }); d.addEventListener('click', () => setTime(k.t)); tl.append(d); });
      tl.append(h('div', { class: 'kf-head', style: `left:${time / DUR * 100}%` }));
    }
    function drawFields() {
      const k = kfAt(time), v = k || valAt(time);
      fields.innerHTML = '';
      fields.append(h('div', { class: 'pg-label' }, k ? `✏️ แก้ไข Keyframe ที่ ${k.t.toFixed(2)} วินาที` : `ค่าที่คำนวณได้ ณ ${time.toFixed(2)} วินาที (ยังไม่ใช่ Keyframe)`));
      PROPS.forEach(([key, lab, mn, mx, st]) => {
        const r = h('input', { type: 'range', min: mn, max: mx, step: st, value: v[key], disabled: !k, 'aria-label': lab });
        const out = h('b', null, (+v[key]).toFixed(st < 1 ? 2 : 0));
        r.addEventListener('input', () => { k[key] = +r.value; out.textContent = (+r.value).toFixed(st < 1 ? 2 : 0); drawStage(); });
        fields.append(h('label', { class: 'md-sl' }, h('span', null, lab, ' ', out), r));
      });
      fields.append(k ? ui.btn('🗑️ ลบ Keyframe นี้', () => { if (K.length > 2) { K = K.filter(x => x !== k); refresh(); } }, 'danger') : ui.btn('◆ เพิ่ม Keyframe ที่เวลานี้', () => { K.push({ ...valAt(time), t: time }); K.sort((a, b) => a.t - b.t); refresh(); }, 'primary'));
    }
    function drawGraph() {
      const c = ge.getContext('2d'), S = 220, pad = 30, sz = S - pad * 2;
      const X = v => pad + v * sz, Y = v => S - pad - v * sz;
      c.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--stage-bg') || '#fff'; c.fillRect(0, 0, S, S);
      c.strokeStyle = 'rgba(128,128,128,.3)'; c.strokeRect(pad, pad, sz, sz);
      c.fillStyle = 'rgba(128,128,128,.8)'; c.font = '10px sans-serif'; c.fillText('เวลา →', S - 62, S - 10); c.save(); c.translate(12, 120); c.rotate(-Math.PI / 2); c.fillText('ค่า →', 0, 0); c.restore();
      c.strokeStyle = '#94a3b8'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(X(0), Y(0)); c.lineTo(X(bez[0]), Y(bez[1])); c.moveTo(X(1), Y(1)); c.lineTo(X(bez[2]), Y(bez[3])); c.stroke();
      c.strokeStyle = '#eb6834'; c.lineWidth = 3; c.beginPath(); for (let i = 0; i <= 60; i++) { const x = i / 60; i ? c.lineTo(X(x), Y(ease(x))) : c.moveTo(X(x), Y(ease(x))); } c.stroke();
      [[bez[0], bez[1]], [bez[2], bez[3]]].forEach(([x, y]) => { c.fillStyle = '#2a62d6'; c.beginPath(); c.arc(X(x), Y(y), 7, 0, Math.PI * 2); c.fill(); });
    }
    let drag = -1;
    const gpos = e => { const r = ge.getBoundingClientRect(), p = e.touches ? e.touches[0] : e; return [((p.clientX - r.left) * 220 / r.width - 30) / 160, (220 - 30 - (p.clientY - r.top) * 220 / r.height) / 160]; };
    const gdown = e => { const [x, y] = gpos(e); const d0 = Math.hypot(x - bez[0], y - bez[1]), d1 = Math.hypot(x - bez[2], y - bez[3]); drag = d0 < d1 ? 0 : 1; e.preventDefault(); };
    const gmove = e => { if (drag < 0) return; const [x, y] = gpos(e); bez[drag * 2] = clamp(x, 0, 1); bez[drag * 2 + 1] = clamp(y, -0.5, 1.5); ease = bezier(...bez); bzLab.textContent = `cubic-bezier(${bez.map(v => v.toFixed(2)).join(', ')})`; drawGraph(); drawStage(); e.preventDefault(); };
    ge.addEventListener('mousedown', gdown); window.addEventListener('mousemove', gmove); window.addEventListener('mouseup', () => { drag = -1; });
    ge.addEventListener('touchstart', gdown, { passive: false }); ge.addEventListener('touchmove', gmove, { passive: false }); ge.addEventListener('touchend', () => { drag = -1; });
    const bzLab = h('code', { class: 'kf-bz' });
    function setTime(t) { time = clamp(t, 0, DUR); scrub.value = time; tLab.textContent = time.toFixed(2) + ' s'; drawStage(); drawTL(); drawFields(); }
    function refresh() { setTime(time); drawGraph(); bzLab.textContent = `cubic-bezier(${bez.map(v => v.toFixed(2)).join(', ')})`; }
    scrub.addEventListener('input', () => { pause(); setTime(+scrub.value); });
    const playBtn = ui.btn('▶ เล่น', () => (playing ? pause() : play()), 'primary');
    function play() { playing = true; playBtn.textContent = '⏸ หยุด'; if (time >= DUR) time = 0; last = performance.now(); const step = now => { if (!playing) return; time += (now - last) / 1000; last = now; if (time >= DUR) { time = DUR; pause(); } setTime(time); if (playing) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step); }
    function pause() { playing = false; playBtn.textContent = '▶ เล่น'; cancelAnimationFrame(raf); }
    const pathBox = h('input', { type: 'checkbox', checked: true }); pathBox.addEventListener('change', () => { showPath = pathBox.checked; drawStage(); });
    root.append(h('div', { class: 'viz-controls' }, playBtn, ui.btn('⏮', () => { pause(); setTime(0); }), tLab, h('label', { class: 'lbl', style: 'display:inline-flex;gap:6px;align-items:center' }, pathBox, 'แสดงเส้นทางการเคลื่อนที่')),
      h('div', { class: 'md-grid' }, h('div', null, cv, h('div', { class: 'kf-tlwrap' }, tl, scrub)), fields),
      h('div', { class: 'viz-controls' }, h('b', null, '📈 Graph Editor'), ...Object.entries(EASE).map(([n, b]) => ui.btn(n.split(' (')[0], () => { bez = b.slice(); ease = bezier(...bez); refresh(); }))),
      h('div', { class: 'md-grid', style: 'align-items:center' }, ge, h('div', null, bzLab, h('p', { class: 'md-tip' }, 'ลากจุดสีน้ำเงินเพื่อปรับความเร็ว — เส้นชันมาก = เคลื่อนที่เร็ว, เส้นราบ = เคลื่อนที่ช้า ถ้าเส้นเกินขอบบน = เคลื่อนเลยจุดหมายแล้วเด้งกลับ'), h('p', { class: 'md-tip' }, 'ใน CapCut: แตะคลิป → Animation หรือ Keyframe ◆ → เลือกเส้นโค้งความเร็ว · ใน DaVinci Resolve: Fusion/Inspector → Keyframe → Spline Editor'))));
    refresh();
  });

  /* ---------------------------------------------------------
     5) จำลองการตัดต่อบน Timeline (Cut / Transition / Title / Color)
     --------------------------------------------------------- */
  register('timeline', root => {
    card(root, 'ลงมือทำ', 'จำลองการตัดต่อวิดีโอบน Timeline');
    const W = 640, H = 360;
    const scenes = {
      farm: { name: '🌄 สวนยามเช้า', col: '#7cb342', draw: (c, t) => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#ffcc80'); g.addColorStop(1, '#fff3e0'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.fillStyle = '#ffb300'; c.beginPath(); c.arc(480, 230 - t * 40, 50, 0, Math.PI * 2); c.fill(); c.fillStyle = '#689f38'; c.fillRect(0, 250, W, 110); for (let i = 0; i < 12; i++) { c.fillStyle = '#c62828'; c.beginPath(); c.ellipse(40 + i * 52 - t * 20, 280 + (i % 2) * 18, 8, 16, 0.4, 0, Math.PI * 2); c.fill(); } } },
      pound: { name: '🥣 ตำพริก', col: '#8d6e63', draw: (c, t) => { c.fillStyle = '#4e342e'; c.fillRect(0, 0, W, H); c.fillStyle = '#a1887f'; c.beginPath(); c.ellipse(320, 260, 140, 60, 0, 0, Math.PI * 2); c.fill(); c.fillStyle = '#c62828'; c.beginPath(); c.ellipse(320, 245, 100, 30, 0, 0, Math.PI * 2); c.fill(); const y = 120 + Math.abs(Math.sin(t * 9)) * 90; c.fillStyle = '#d7ccc8'; MD.roundRect(c, 300, y - 120, 40, 160, 18); c.fill(); } },
      product: { name: '🫙 ภาพสินค้า', col: '#e53935', draw: (c, t) => { c.save(); const s = 1 + t * 0.08; c.translate(W / 2, H / 2); c.scale(s, s); c.translate(-W / 2, -H / 2); MD.drawProduct(c, W, H); c.restore(); } },
      eat: { name: '😋 ทานอาหาร', col: '#fb8c00', draw: (c, t) => { c.fillStyle = '#fff8e1'; c.fillRect(0, 0, W, H); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(320, 230, 120, 0, Math.PI * 2); c.fill(); c.fillStyle = '#f5f5f5'; c.beginPath(); c.arc(300, 230, 70, 0, Math.PI * 2); c.fill(); c.fillStyle = '#c62828'; c.beginPath(); c.arc(380, 210, 26, 0, Math.PI * 2); c.fill(); c.fillStyle = '#f1c27d'; c.beginPath(); c.arc(140 + t * 30, 90, 46, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#6d4c41'; c.lineWidth = 4; c.beginPath(); c.arc(140 + t * 30, 96, 20, 0.2, Math.PI - 0.2); c.stroke(); } },
      logo: { name: '🏷️ โลโก้ปิดท้าย', col: '#5e35b1', draw: (c, t) => { c.fillStyle = '#c8371f'; c.fillRect(0, 0, W, H); c.fillStyle = '#f2c14e'; c.beginPath(); c.arc(320, 150, 70 + Math.sin(t * 3) * 4, 0, Math.PI * 2); c.fill(); c.fillStyle = '#c8371f'; c.font = 'bold 30px "IBM Plex Sans Thai", sans-serif'; c.textAlign = 'center'; c.fillText('บ้านสวน', 320, 160); c.fillStyle = '#fff'; c.font = '24px "IBM Plex Sans Thai", sans-serif'; c.fillText('สั่งซื้อ: เพจน้ำพริกบ้านสวน', 320, 280); } }
    };
    let clips = [['farm', 3], ['pound', 2.5], ['product', 3], ['eat', 2.5], ['logo', 3]].map(([k, d], i) => ({ id: 'c' + i, k, dur: d, off: 0 }));
    let trans = 'cut', tdur = 0.6, grade = 'none', title = { text: 'น้ำพริกบ้านสวน', start: 3.5, end: 7.5, pos: 'lower', on: true }, safe = false, time = 0, sel = null, playing = false, raf = 0, last = 0;
    const cv = h('canvas', { width: W, height: H, class: 'md-canvas', 'aria-label': 'จอพรีวิว' });
    const track = h('div', { class: 'tl-track' }), ttrack = h('div', { class: 'tl-track tl-title' }), ruler = h('div', { class: 'tl-ruler' }), headEl = h('div', { class: 'tl-head' });
    const scrub = h('input', { type: 'range', min: 0, max: 1, step: 0.01, value: 0, class: 'kf-scrub', 'aria-label': 'ตำแหน่งเวลา' }), info = h('div', { class: 'md-tip' });
    const total = () => clips.reduce((s, c) => s + c.dur, 0);
    const FILTERS = { none: 'none', warm: 'sepia(.25) saturate(1.3) hue-rotate(-8deg)', cool: 'saturate(.9) hue-rotate(12deg) brightness(1.03)', bw: 'grayscale(1) contrast(1.15)', vintage: 'sepia(.55) contrast(.9) brightness(1.05)', punch: 'contrast(1.25) saturate(1.35)' };
    function clipAt(t) { let acc = 0; for (let i = 0; i < clips.length; i++) { if (t < acc + clips[i].dur || i === clips.length - 1) return [i, t - acc, acc]; acc += clips[i].dur; } return [0, 0, 0]; }
    const drawClip = (c, cl, lt) => scenes[cl.k].draw(c, clamp((lt + cl.off) / 3, 0, 1.5));
    const off = document.createElement('canvas'); off.width = W; off.height = H;
    function render() {
      const c = cv.getContext('2d'), T = total(), t = Math.min(time, T - 0.001);
      const [i, lt, start] = clipAt(t);
      c.filter = FILTERS[grade]; c.globalAlpha = 1;
      drawClip(c, clips[i], lt);
      const half = tdur / 2;
      if (trans !== 'cut') {
        let a = null, b = null, p = 0;
        if (lt > clips[i].dur - half && i < clips.length - 1) { a = i; b = i + 1; p = (lt - (clips[i].dur - half)) / tdur; }
        else if (lt < half && i > 0) { a = i - 1; b = i; p = (lt + half) / tdur; }
        if (a !== null) {
          const oc = off.getContext('2d'); oc.filter = FILTERS[grade];
          const ta = a === i ? lt : clips[a].dur, tb = b === i ? lt : 0;
          drawClip(c, clips[a], ta); drawClip(oc, clips[b], tb);
          if (trans === 'dissolve') { c.globalAlpha = p; c.drawImage(off, 0, 0); c.globalAlpha = 1; }
          else if (trans === 'fade') { if (p < 0.5) { c.fillStyle = `rgba(0,0,0,${p * 2})`; c.fillRect(0, 0, W, H); } else { c.drawImage(off, 0, 0); c.fillStyle = `rgba(0,0,0,${(1 - p) * 2})`; c.fillRect(0, 0, W, H); } }
          else if (trans === 'wipe') { c.save(); c.beginPath(); c.rect(0, 0, W * p, H); c.clip(); c.drawImage(off, 0, 0); c.restore(); }
          else if (trans === 'slide') { c.drawImage(off, W * (1 - ezIO(p)), 0); }
        }
      }
      c.filter = 'none';
      if (title.on && t >= title.start && t <= title.end) {
        const fade = Math.min(1, (t - title.start) / 0.4, (title.end - t) / 0.4);
        c.globalAlpha = fade; const y = title.pos === 'top' ? 60 : title.pos === 'center' ? H / 2 : H - 56;
        c.font = 'bold 34px "IBM Plex Sans Thai", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        const w = c.measureText(title.text).width + 40; c.fillStyle = 'rgba(0,0,0,.55)'; MD.roundRect(c, W / 2 - w / 2, y - 26, w, 52, 10); c.fill();
        c.fillStyle = '#fff'; c.fillText(title.text, W / 2, y); c.globalAlpha = 1; c.textBaseline = 'alphabetic';
      }
      if (safe) { c.strokeStyle = 'rgba(0,255,255,.8)'; c.setLineDash([6, 4]); c.strokeRect(W * 0.05, H * 0.05, W * 0.9, H * 0.9); c.strokeStyle = 'rgba(255,255,0,.8)'; c.strokeRect(W * 0.1, H * 0.1, W * 0.8, H * 0.8); c.setLineDash([]); }
      info.textContent = `เวลา ${t.toFixed(1)} / ${T.toFixed(1)} วินาที · กำลังแสดงคลิปที่ ${i + 1} (${scenes[clips[i].k].name})`;
      headEl.style.left = `${t / T * 100}%`; scrub.max = T; scrub.value = t;
    }
    function drawTrack() {
      const T = total();
      track.innerHTML = ''; ttrack.innerHTML = ''; ruler.innerHTML = '';
      for (let s = 0; s <= T; s += 2) ruler.append(h('span', { style: `left:${s / T * 100}%` }, s + 's'));
      clips.forEach((cl, i) => {
        const el = h('button', { type: 'button', class: 'tl-clip' + (sel === cl ? ' on' : ''), style: `width:${cl.dur / T * 100}%;background:${scenes[cl.k].col}`, title: 'คลิกเพื่อเลือกคลิป' }, `${scenes[cl.k].name} ${cl.dur.toFixed(1)}s`);
        el.addEventListener('click', () => { sel = sel === cl ? null : cl; drawTrack(); });
        track.append(el);
        if (i < clips.length - 1 && trans !== 'cut') track.append(h('span', { class: 'tl-tr', title: 'Transition' }, '⧓'));
      });
      if (title.on) ttrack.append(h('div', { class: 'tl-tclip', style: `left:${title.start / T * 100}%;width:${(title.end - title.start) / T * 100}%` }, 'T  ' + title.text));
      track.append(headEl.cloneNode());
    }
    function razor() {
      const [i, lt] = clipAt(time); const cl = clips[i];
      if (lt < 0.3 || cl.dur - lt < 0.3) { info.textContent = '⚠️ ตำแหน่งตัดใกล้ขอบคลิปเกินไป'; return; }
      clips.splice(i, 1, { ...cl, id: cl.id + 'a', dur: lt }, { ...cl, id: cl.id + 'b', dur: cl.dur - lt, off: cl.off + lt });
      drawTrack(); render();
    }
    function del() { if (!sel || clips.length < 2) return; clips = clips.filter(c => c !== sel); sel = null; time = Math.min(time, total()); drawTrack(); render(); }
    function moveSel(d) { if (!sel) return; const i = clips.indexOf(sel), j = i + d; if (j < 0 || j >= clips.length) return; [clips[i], clips[j]] = [clips[j], clips[i]]; drawTrack(); render(); }
    function trim(d) { if (!sel) return; sel.dur = clamp(sel.dur + d, 0.5, 8); drawTrack(); render(); }
    scrub.addEventListener('input', () => { pause(); time = +scrub.value; render(); });
    const playBtn = ui.btn('▶ เล่น', () => (playing ? pause() : play()), 'primary');
    function play() { playing = true; playBtn.textContent = '⏸ หยุด'; if (time >= total() - 0.05) time = 0; last = performance.now(); const step = now => { if (!playing) return; time += (now - last) / 1000; last = now; if (time >= total()) { time = total(); pause(); } render(); if (playing) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step); }
    function pause() { playing = false; playBtn.textContent = '▶ เล่น'; cancelAnimationFrame(raf); }
    const trSel = ui.select([['cut', 'ตัดชน (Cut)'], ['dissolve', 'Cross Dissolve'], ['fade', 'Fade to Black'], ['wipe', 'Wipe'], ['slide', 'Slide']], v => { trans = v; drawTrack(); render(); }, trans);
    const grSel = ui.select([['none', 'ไม่ปรับสี'], ['warm', 'อบอุ่น'], ['cool', 'เย็น'], ['punch', 'สีสด คอนทราสต์สูง'], ['vintage', 'วินเทจ'], ['bw', 'ขาวดำ']], v => { grade = v; render(); }, grade);
    const tIn = h('input', { type: 'text', value: title.text, style: 'width:170px', 'aria-label': 'ข้อความหัวเรื่อง' }); tIn.addEventListener('input', () => { title.text = tIn.value; drawTrack(); render(); });
    const posSel = ui.select([['lower', 'Lower Third (ล่าง)'], ['center', 'กลางจอ'], ['top', 'บน']], v => { title.pos = v; render(); }, 'lower');
    const safeBox = h('input', { type: 'checkbox' }); safeBox.addEventListener('change', () => { safe = safeBox.checked; render(); });
    root.append(
      h('div', { class: 'md-grid' }, h('div', null, cv, info), h('div', { class: 'md-sliders' },
        h('div', { class: 'pg-label' }, '✂️ เครื่องมือตัดต่อ'), h('div', null, ui.btn('✂️ ตัดที่หัวอ่าน (Razor)', razor), ' ', ui.btn('🗑️ ลบคลิปที่เลือก', del, 'danger')),
        h('div', null, ui.btn('◀ ย้ายคลิป', () => moveSel(-1)), ' ', ui.btn('ย้ายคลิป ▶', () => moveSel(1)), ' ', ui.btn('− สั้นลง', () => trim(-0.5)), ' ', ui.btn('+ ยาวขึ้น', () => trim(0.5))),
        h('div', { class: 'pg-label' }, '🎞️ การเปลี่ยนฉาก (ทุกรอยต่อ)'), trSel,
        h('div', { class: 'pg-label' }, '🔤 ข้อความหัวเรื่อง'), tIn, posSel,
        h('div', { class: 'pg-label' }, '🎨 เกรดสี (Color Grading)'), grSel,
        h('label', { class: 'lbl', style: 'display:inline-flex;gap:6px;align-items:center' }, safeBox, 'แสดงกรอบ Safe Margins'))),
      h('div', { class: 'viz-controls' }, playBtn, ui.btn('⏮', () => { pause(); time = 0; render(); }), h('span', { class: 'md-tip' }, 'คลิกเลือกคลิปบน Timeline แล้วใช้เครื่องมือด้านบน · ลากแถบเวลาเพื่อเลื่อนหัวอ่าน (Playhead)')),
      h('div', { class: 'tl-wrap' }, ruler, h('div', { class: 'tl-row' }, h('span', { class: 'tl-lab' }, 'V2'), ttrack), h('div', { class: 'tl-row' }, h('span', { class: 'tl-lab' }, 'V1'), track), scrub));
    drawTrack(); render();
  });

  /* ---------------------------------------------------------
     6) Typography + Safe Margins (แนวนอน / แนวตั้ง)
     --------------------------------------------------------- */
  register('typo', root => {
    card(root, 'โต้ตอบได้', 'การวางข้อความบนวิดีโอ: Typography และพื้นที่ปลอดภัย (Safe Margins)');
    const S = { fmt: '16:9', size: 6, pos: 'lower', style: 'box', font: 'sans', text: 'น้ำพริกบ้านสวน อร่อยแบบบ้าน ๆ', safe: true, ui: true };
    const cv = h('canvas', { class: 'md-canvas', 'aria-label': 'ตัวอย่างข้อความบนวิดีโอ' }), msg = h('div', { class: 'md-info' });
    function draw() {
      const V = S.fmt === '9:16', W = V ? 360 : 640, H = V ? 640 : 360; cv.width = W; cv.height = H; cv.style.maxWidth = V ? '300px' : '100%';
      const c = cv.getContext('2d'); MD.drawProduct(c, W, H);
      const fs = Math.round(H * S.size / 100), fam = S.font === 'serif' ? 'serif' : S.font === 'hand' ? '"Comic Sans MS", cursive' : '"IBM Plex Sans Thai", sans-serif';
      c.font = `bold ${fs}px ${fam}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      const maxW = W * 0.82, words = S.text.split(' '), lines = []; let cur = '';
      words.forEach(w => { const t = cur ? cur + ' ' + w : w; if (c.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }); if (cur) lines.push(cur);
      const lh = fs * 1.3, blockH = lines.length * lh;
      let cy = S.pos === 'top' ? H * 0.12 + blockH / 2 : S.pos === 'center' ? H / 2 : H * (V ? 0.74 : 0.86) - blockH / 2;
      if (S.pos === 'edge') cy = H - blockH / 2 - 2;
      lines.forEach((l, i) => {
        const y = cy - blockH / 2 + lh * (i + 0.5), w = c.measureText(l).width;
        if (S.style === 'box') { c.fillStyle = 'rgba(0,0,0,.6)'; MD.roundRect(c, W / 2 - w / 2 - 12, y - lh / 2, w + 24, lh, 8); c.fill(); c.fillStyle = '#fff'; c.fillText(l, W / 2, y); }
        else if (S.style === 'outline') { c.lineWidth = Math.max(3, fs / 7); c.strokeStyle = '#000'; c.strokeText(l, W / 2, y); c.fillStyle = '#fff'; c.fillText(l, W / 2, y); }
        else if (S.style === 'shadow') { c.shadowColor = 'rgba(0,0,0,.8)'; c.shadowBlur = 8; c.shadowOffsetY = 2; c.fillStyle = '#fff'; c.fillText(l, W / 2, y); c.shadowColor = 'transparent'; }
        else { c.fillStyle = '#f2c14e'; c.fillText(l, W / 2, y); }
      });
      if (S.safe) { c.setLineDash([6, 4]); c.lineWidth = 1.5; c.strokeStyle = 'rgba(0,229,255,.9)'; c.strokeRect(W * 0.035, H * 0.035, W * 0.93, H * 0.93); c.strokeStyle = 'rgba(255,235,59,.95)'; c.strokeRect(W * 0.05, H * 0.05, W * 0.9, H * 0.9); c.setLineDash([]); }
      if (V && S.ui) {
        c.fillStyle = 'rgba(255,255,255,.75)'; [0.5, 0.6, 0.7, 0.8].forEach(p => { c.beginPath(); c.arc(W - 30, H * p, 16, 0, Math.PI * 2); c.fill(); });
        c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(0, H * 0.86, W, H * 0.14); c.fillStyle = '#fff'; c.font = '12px sans-serif'; c.textAlign = 'left'; c.fillText('@baansuan  คำอธิบายคลิป #น้ำพริก', 12, H * 0.9);
      }
      const tooSmall = fs < H * 0.04, edge = S.pos === 'edge', hidden = V && S.ui && cy + blockH / 2 > H * 0.86;
      msg.innerHTML = [`ขนาดตัวอักษร ${fs}px (≈${S.size}% ของความสูงจอ)`, tooSmall ? '<span class="no">✘ เล็กเกินไป อ่านบนมือถือไม่ได้ (ควร ≥ 4–5%)</span>' : '<span class="yes">✔ ขนาดอ่านได้</span>',
        edge ? '<span class="no">✘ ข้อความชิดขอบ อาจถูกตัดเมื่อแสดงบนบางอุปกรณ์ — ให้อยู่ในกรอบสีเหลือง (Title Safe)</span>' : '', hidden ? '<span class="no">✘ ข้อความถูกแถบคำอธิบาย/ปุ่มของแอปบัง</span>' : '',
        lines.length > 2 ? '<span style="color:var(--warn)">ข้อความยาวเกิน 2 บรรทัด ผู้ชมอ่านไม่ทัน</span>' : ''].filter(Boolean).join(' · ');
    }
    const set = (k, v) => { S[k] = v; draw(); };
    const tIn = h('input', { type: 'text', value: S.text, style: 'flex:1;min-width:200px', 'aria-label': 'ข้อความ' }); tIn.addEventListener('input', () => set('text', tIn.value));
    const sz = h('input', { type: 'range', min: 2, max: 12, step: 0.5, value: S.size, 'aria-label': 'ขนาดตัวอักษร' }); sz.addEventListener('input', () => set('size', +sz.value));
    const sb = h('input', { type: 'checkbox', checked: true }); sb.addEventListener('change', () => set('safe', sb.checked));
    const ub = h('input', { type: 'checkbox', checked: true }); ub.addEventListener('change', () => set('ui', ub.checked));
    root.append(h('div', { class: 'viz-controls' }, ui.group(ui.label('ข้อความ'), tIn)),
      h('div', { class: 'viz-controls' }, ui.select([['16:9', '🖥️ แนวนอน 16:9 (YouTube)'], ['9:16', '📱 แนวตั้ง 9:16 (TikTok/Reels)']], v => set('fmt', v), S.fmt),
        ui.select([['lower', 'ตำแหน่ง: ล่าง (Lower Third)'], ['center', 'ตำแหน่ง: กลาง'], ['top', 'ตำแหน่ง: บน'], ['edge', 'ตำแหน่ง: ชิดขอบล่าง (ผิด)']], v => set('pos', v), S.pos),
        ui.select([['box', 'สไตล์: กล่องพื้นหลัง'], ['outline', 'สไตล์: ขอบดำ'], ['shadow', 'สไตล์: เงา'], ['plain', 'สไตล์: ไม่มีพื้น (เสี่ยงอ่านยาก)']], v => set('style', v), S.style),
        ui.select([['sans', 'ฟอนต์ไม่มีหัว (อ่านง่าย)'], ['serif', 'ฟอนต์มีหัว'], ['hand', 'ฟอนต์ลายมือ']], v => set('font', v), S.font),
        ui.group(ui.label('ขนาด'), sz), h('label', { class: 'lbl', style: 'display:inline-flex;gap:6px;align-items:center' }, sb, 'Safe Margins'), h('label', { class: 'lbl', style: 'display:inline-flex;gap:6px;align-items:center' }, ub, 'ปุ่มของแอป (แนวตั้ง)')),
      h('div', { style: 'padding:8px 16px;display:flex;justify-content:center;background:var(--stage-bg)' }, cv), msg);
    draw();
  });

  /* ---------------------------------------------------------
     7) สร้างซับไตเติล (SRT)
     --------------------------------------------------------- */
  register('srt', root => {
    card(root, 'เครื่องมือ', 'สร้างไฟล์คำบรรยาย (Subtitle) รูปแบบ .srt');
    let L = [[0, 2.8, 'ทุกเช้าที่บ้านสวน'], [2.8, 6.2, 'เราเริ่มต้นจากพริกสด ๆ ที่เพิ่งเก็บจากต้น'], [6.4, 9.5, 'ตำด้วยมือตามสูตรดั้งเดิมกว่า 50 ปี'], [10, 13, 'น้ำพริกบ้านสวน หอม อร่อย ไม่ใส่สารกันบูด']];
    const tbl = h('div'), out = h('pre', { class: 'code', 'data-lang': 'text' });
    const ts = s => { const ms = Math.round(s * 1000), hh = Math.floor(ms / 3600000), mm = Math.floor(ms / 60000) % 60, ss = Math.floor(ms / 1000) % 60, r = ms % 1000; return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')},${String(r).padStart(3, '0')}`; };
    function draw() {
      tbl.innerHTML = '';
      const t = h('table', null, h('tr', null, h('th', null, '#'), h('th', null, 'เริ่ม (วินาที)'), h('th', null, 'จบ (วินาที)'), h('th', null, 'ข้อความ'), h('th', null, 'ตรวจสอบ'), h('th', null, '')));
      L.forEach((l, i) => {
        const num = (k, w = 70) => { const x = h('input', { type: 'number', step: 0.1, min: 0, value: l[k], style: `width:${w}px`, 'aria-label': k ? 'จบ' : 'เริ่ม' }); x.addEventListener('change', () => { l[k] = +x.value; draw(); }); return x; };
        const tx = h('input', { type: 'text', value: l[2], style: 'width:100%;min-width:180px', 'aria-label': 'ข้อความ' }); tx.addEventListener('change', () => { l[2] = tx.value; draw(); });
        const d = l[1] - l[0], cps = l[2].length / (d || 1), issues = [];
        if (d < 1) issues.push('สั้นเกิน 1 วินาที'); if (d > 7) issues.push('ยาวเกิน 7 วินาที'); if (l[2].length > 42) issues.push('ยาวเกิน 42 ตัวอักษร'); if (cps > 17) issues.push('อ่านไม่ทัน'); if (i && l[0] < L[i - 1][1]) issues.push('ทับคำบรรยายก่อนหน้า');
        t.append(h('tr', null, h('td', null, i + 1), h('td', null, num(0)), h('td', null, num(1)), h('td', null, tx), h('td', { class: issues.length ? 'no' : 'yes' }, issues.join(', ') || '✔'), h('td', null, ui.btn('✕', () => { L.splice(i, 1); draw(); }))));
      });
      tbl.append(h('div', { class: 'table-wrap' }, t));
      out.textContent = L.map((l, i) => `${i + 1}\n${ts(l[0])} --> ${ts(l[1])}\n${l[2]}\n`).join('\n');
    }
    const dl = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + out.textContent], { type: 'text/plain;charset=utf-8' })); a.download = 'subtitle.srt'; a.click(); };
    root.append(h('div', { class: 'viz-controls' }, ui.btn('➕ เพิ่มบรรทัด', () => { const e = L.length ? L[L.length - 1][1] + 0.2 : 0; L.push([+e.toFixed(1), +(e + 2.5).toFixed(1), '']); draw(); }, 'primary'), ui.btn('⬇️ ดาวน์โหลดไฟล์ .srt', dl), h('span', { class: 'md-tip' }, 'นำไฟล์ .srt ไปใส่ใน CapCut / YouTube ได้โดยตรง')),
      h('div', { class: 'xss-grid' }, tbl, h('div', null, h('div', { class: 'pg-label' }, 'เนื้อหาไฟล์ subtitle.srt'), out)));
    draw();
  });

  /* ---------------------------------------------------------
     8) คำนวณการส่งออก (Codec / Bitrate / ขนาดไฟล์)
     --------------------------------------------------------- */
  register('exportcalc', root => {
    card(root, 'เครื่องมือ', 'ตั้งค่าส่งออกวิดีโอ (Render) และคำนวณขนาดไฟล์');
    const P = {
      yt1080: ['YouTube 1080p', '1920×1080', '16:9', 30, 8, 'H.264', 'MP4', 'แนวนอน ดูบนคอม/ทีวี'],
      yt4k: ['YouTube 4K', '3840×2160', '16:9', 30, 40, 'H.264 / H.265', 'MP4', 'คุณภาพสูง ไฟล์ใหญ่'],
      fb: ['Facebook (โพสต์)', '1920×1080', '16:9 หรือ 1:1', 30, 6, 'H.264', 'MP4', 'แสดงในฟีด'],
      reels: ['TikTok / Reels / Shorts', '1080×1920', '9:16', 30, 6, 'H.264', 'MP4', 'แนวตั้ง เต็มจอมือถือ'],
      ig: ['Instagram (ฟีด)', '1080×1350', '4:5', 30, 5, 'H.264', 'MP4', 'กินพื้นที่จอมากกว่า 1:1'],
      line: ['ส่งทาง LINE / แชต', '1280×720', '16:9', 30, 2.5, 'H.264', 'MP4', 'ไฟล์เล็ก ส่งเร็ว']
    };
    let k = 'reels', dur = 60, vb = 6, ab = 128;
    const out = h('div', { class: 'md-info' }), bar = h('div', { class: 'ex-bar' });
    function draw() {
      const p = P[k], mb = (vb * 1000 + ab) * dur / 8 / 1024;
      const q = vb < p[4] * 0.5 ? ['ต่ำเกินไป — ภาพแตกเป็นบล็อก', 'no'] : vb > p[4] * 2.5 ? ['สูงเกินจำเป็น — ไฟล์ใหญ่ อัปโหลดนาน แพลตฟอร์มจะบีบอัดซ้ำอยู่ดี', 'warn'] : ['เหมาะสม ✔', 'yes'];
      out.innerHTML = `<div class="table-wrap" style="margin:0 0 8px"><table>
        <tr><th>แพลตฟอร์ม</th><td>${p[0]} — ${p[7]}</td></tr><tr><th>ความละเอียด / สัดส่วน</th><td>${p[1]} · ${p[2]}</td></tr>
        <tr><th>อัตราเฟรม (Frame Rate)</th><td>${p[3]} fps (ใช้ค่าเดียวกับตอนถ่าย)</td></tr><tr><th>Codec / Container</th><td>${p[5]} / .${p[6].toLowerCase()} · เสียง AAC ${ab} kbps 48 kHz</td></tr>
        <tr><th>Bitrate แนะนำ</th><td>${p[4]} Mbps</td></tr></table></div>
        ขนาดไฟล์โดยประมาณ = (Bitrate ภาพ + Bitrate เสียง) × ความยาว ÷ 8 = <b style="font-size:1.15rem">${mb.toFixed(1)} MB</b><br>คุณภาพที่ ${vb} Mbps: <b class="${q[1] === 'yes' ? 'yes' : q[1] === 'no' ? 'no' : ''}" style="${q[1] === 'warn' ? 'color:var(--warn)' : ''}">${q[0]}</b>`;
      bar.innerHTML = `<div style="width:${Math.min(100, mb / 3)}%"></div><span>${mb.toFixed(0)} MB</span>`;
    }
    const vbS = h('input', { type: 'range', min: 0.5, max: 50, step: 0.5, value: vb, 'aria-label': 'Bitrate ภาพ' }), vbL = h('b', null, vb + ' Mbps');
    vbS.addEventListener('input', () => { vb = +vbS.value; vbL.textContent = vb + ' Mbps'; draw(); });
    const dIn = h('input', { type: 'number', min: 5, max: 3600, value: dur, style: 'width:80px', 'aria-label': 'ความยาว (วินาที)' }); dIn.addEventListener('input', () => { dur = +dIn.value || 0; draw(); });
    const pSel = ui.select(Object.entries(P).map(([kk, v]) => [kk, v[0]]), v => { k = v; vb = P[v][4]; vbS.value = vb; vbL.textContent = vb + ' Mbps'; draw(); }, k);
    const aSel = ui.select([[96, '96 kbps'], [128, '128 kbps'], [192, '192 kbps'], [320, '320 kbps']], v => { ab = +v; draw(); }, 128);
    root.append(h('div', { class: 'viz-controls' }, ui.group(ui.label('แพลตฟอร์ม'), pSel), ui.group(ui.label('ความยาว (วินาที)'), dIn), ui.group(ui.label('Bitrate ภาพ'), vbS, vbL), ui.group(ui.label('เสียง'), aSel)), h('div', { style: 'padding:6px 16px 14px' }, out, bar));
    draw();
  });

  /* ---------------------------------------------------------
     9) ตรวจสอบ Video SEO
     --------------------------------------------------------- */
  register('seo', root => {
    card(root, 'เครื่องมือ', 'ตรวจสอบชื่อคลิป คำอธิบาย และแฮชแท็ก (Video SEO)');
    const S = { kw: 'น้ำพริก', title: 'น้ำพริกบ้านสวน สูตรคุณยาย 50 ปี ตำมือ ไม่ใส่สารกันบูด', desc: 'น้ำพริกบ้านสวน ทำจากพริกสดปลูกเองในชุมชน ตำด้วยมือตามสูตรดั้งเดิม หอม อร่อย ทานได้ทุกมื้อ\n\nสั่งซื้อได้ที่เพจ น้ำพริกบ้านสวน หรือ LINE @baansuan\n00:00 สวนพริกยามเช้า\n00:20 ขั้นตอนการทำ\n00:45 วิธีสั่งซื้อ', tags: '#น้ำพริก #ของดีชุมชน #OTOP #อาหารไทย #บ้านสวน' };
    const res = h('div'), prev = h('div', { class: 'seo-prev' });
    function draw() {
      const kw = S.kw.trim(), tl = [...S.title].length, first = S.desc.slice(0, 150), tags = (S.tags.match(/#[^\s#]+/g) || []);
      const C = [
        [tl >= 20 && tl <= 70, `ความยาวชื่อคลิป ${tl} ตัวอักษร (แนะนำ 20–70 ไม่ให้ถูกตัดในผลการค้นหา)`],
        [kw && S.title.slice(0, 30).includes(kw), `มีคำสำคัญ "${kw}" อยู่ช่วงต้นของชื่อคลิป`],
        [kw && first.includes(kw), 'มีคำสำคัญใน 150 ตัวอักษรแรกของคำอธิบาย (ส่วนที่แสดงก่อนกด "เพิ่มเติม")'],
        [/สั่ง|ติดต่อ|กดติดตาม|ซื้อ|LINE|เพจ/i.test(S.desc), 'มีคำกระตุ้นการตัดสินใจ (Call to Action) เช่น วิธีสั่งซื้อ ช่องทางติดต่อ'],
        [/\d{1,2}:\d{2}/.test(S.desc), 'มีไทม์สแตมป์แบ่งช่วง (Chapters) ช่วยให้ผู้ชมข้ามไปส่วนที่สนใจ'],
        [tags.length >= 3 && tags.length <= 8, `ใช้แฮชแท็ก ${tags.length} คำ (แนะนำ 3–8 คำที่เกี่ยวข้องจริง)`],
        [kw && tags.some(t => t.includes(kw)), 'แฮชแท็กมีคำสำคัญหลัก'],
        [!/(.)\1{4,}|!!!|คลิกด่วน|แจกฟรี100%/.test(S.title), 'ไม่ใช้ชื่อเกินจริงหรือหลอกให้คลิก (Clickbait)']
      ];
      const sc = Math.round(C.filter(c => c[0]).length / C.length * 100);
      res.innerHTML = `<div class="gl-dec ${sc >= 80 ? 'go' : sc >= 50 ? 'cond' : 'nogo'}"><b>คะแนน SEO ${sc}/100</b></div><ul class="jwt-res">${C.map(([ok, t]) => `<li>${ok ? '✅' : '❌'} ${esc(t)}</li>`).join('')}</ul>`;
      prev.innerHTML = `<div class="seo-yt"><div class="seo-thumb">▶</div><div><div class="seo-t">${esc(S.title.length > 70 ? S.title.slice(0, 68) + '…' : S.title)}</div><div class="seo-m">น้ำพริกบ้านสวน · การดู 1.2 พัน ครั้ง · 2 วันที่ผ่านมา</div><div class="seo-d">${esc(first.replace(/\n/g, ' ').slice(0, 120))}…</div></div></div>`;
    }
    const f = (k, lab, ta) => { const e = h(ta ? 'textarea' : 'input', { type: 'text', rows: ta || null, style: 'width:100%', 'aria-label': lab }); e.value = S[k]; e.addEventListener('input', () => { S[k] = e.value; draw(); }); return h('label', { class: 'seo-f' }, h('span', { class: 'pg-label', style: 'padding:4px 0' }, lab), e); };
    root.append(h('div', { class: 'xss-grid', style: 'padding-top:12px' }, h('div', null, f('kw', 'คำสำคัญหลัก (Keyword)'), f('title', 'ชื่อคลิป (Title)'), f('desc', 'คำอธิบาย (Description)', 6), f('tags', 'แฮชแท็ก (Hashtags)')), h('div', null, h('div', { class: 'pg-label' }, 'ตัวอย่างการแสดงในผลการค้นหา'), prev, res)));
    draw();
  });

  /* ---------------------------------------------------------
     10) ใบตรวจสอบคุณภาพสื่อตามมาตรฐานอาชีพ
     --------------------------------------------------------- */
  register('qacheck', root => {
    card(root, 'เครื่องมือ', 'ใบตรวจสอบคุณภาพสื่อมัลติมีเดียก่อนนำส่ง (อ้างอิง EoC 51301.04 · 51303.05 · 51304.03 · 51305.04)');
    const KEY = 'itc-qacheck';
    const G = [
      ['🖼️ ภาพนิ่ง/กราฟิก (EoC 51301.04)', ['ความละเอียดเหมาะกับการใช้งาน ไม่แตก ไม่เบลอ', 'สีถูกต้อง ไม่เพี้ยน ความสว่างพอดี', 'ไฟล์โปร่งใส (PNG) ไม่มีขอบสีพื้นหลังเดิมติด', 'ตั้งชื่อไฟล์และรูปแบบไฟล์ถูกต้อง']],
      ['🔊 เสียง (EoC 51303.05)', ['เสียงบรรยายชัด ไม่มีเสียงรบกวนหรือเสียงฮัม', 'ระดับเสียงสม่ำเสมอ ไม่แตก (ไม่เกิน -1 dBFS)', 'เพลงประกอบเบากว่าเสียงพูด ไม่กลบคำบรรยาย', 'ไฟล์นำส่ง WAV/MP3/AAC ตามที่กำหนด']],
      ['🎥 ฟุตเทจวิดีโอ (EoC 51304.03)', ['ภาพนิ่ง ไม่สั่น โฟกัสชัด', 'มุมกล้องและขนาดภาพตรงตาม Story Board', 'มีช่วงเผื่อหัว-ท้าย (Handle) ทุกช็อต', 'จัดเก็บและตั้งชื่อไฟล์อย่างเป็นระบบ']],
      ['🎬 วิดีโอตัดต่อ (EoC 51305.04)', ['ลำดับเรื่องตรงตาม Story Board และสคริปต์', 'ข้อความสะกดถูก อยู่ใน Safe Margins อ่านทัน', 'การเปลี่ยนฉากและเอฟเฟกต์เหมาะสม ไม่มากเกินไป', 'สีกลมกลืนทั้งเรื่อง', 'ส่งออกด้วย Codec/ความละเอียดตามแพลตฟอร์ม และเปิดเล่นได้ทุกอุปกรณ์']],
      ['©️ ลิขสิทธิ์', ['เพลงประกอบเป็นเพลงปลอดลิขสิทธิ์หรือได้รับอนุญาต', 'ภาพ/ฟอนต์/เสียงจากภายนอกมีสิทธิ์ใช้งานเชิงพาณิชย์', 'ได้รับความยินยอมจากบุคคลที่ปรากฏในวิดีโอ', 'ระบุเครดิตตามเงื่อนไขของเจ้าของผลงาน']]
    ];
    let st; try { st = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { st = {}; }
    const body = h('div', { class: 'qa-body' }), sum = h('div');
    function draw() {
      body.innerHTML = ''; let done = 0, all = 0;
      G.forEach(([g, items], gi) => {
        const box = h('div', { class: 'card qa-card' }, h('h4', { style: 'margin:0 0 6px' }, g));
        items.forEach((it, ii) => { const id = gi + '-' + ii; all++; if (st[id]) done++; const c = h('input', { type: 'checkbox' }); c.checked = !!st[id]; c.addEventListener('change', () => { st[id] = c.checked; try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } draw(); }); box.append(h('label', { class: 'qa-item' }, c, ' ' + it)); });
        body.append(box);
      });
      const p = Math.round(done / all * 100);
      sum.innerHTML = `<div class="gl-dec ${p === 100 ? 'go' : p >= 70 ? 'cond' : 'nogo'}"><b>ผ่าน ${done}/${all} รายการ (${p}%)</b><div>${p === 100 ? 'พร้อมนำส่งและเผยแพร่ ✅' : 'ยังมีรายการที่ต้องแก้ไขก่อนนำส่ง'}</div></div>`;
    }
    root.append(h('div', { class: 'viz-controls' }, ui.btn('↺ ล้างการตรวจ', () => { st = {}; try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ } draw(); })), h('div', { style: 'padding:0 16px 14px' }, sum, body));
    draw();
  });
})();
