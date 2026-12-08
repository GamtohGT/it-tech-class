/* =========================================================
   viz-media-a.js — วิชาโปรแกรมมัลติมีเดีย (หน่วยที่ 1–3)
   moodtone | scripttimer | shotsize | storyboard | exposure | light3
   vecras | layers | imageadj | cutout | audiolab | mixer
   ========================================================= */
(function () {
  'use strict';
  const { ui, h, register, esc } = DSA;
  const card = (root, badge, title) => {
    root.classList.add('viz');
    root.prepend(h('div', { class: 'viz-head' }, h('span', { class: 'viz-badge' }, badge), h('span', { class: 'viz-title' }, title)));
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const slider = (label, min, max, val, step, onInput, fmt = v => v) => {
    const out = h('b', null, fmt(val));
    const r = h('input', { type: 'range', min, max, step: step || 1, value: val, 'aria-label': label });
    r.addEventListener('input', () => { out.textContent = fmt(+r.value); onInput(+r.value); });
    const wrap = h('label', { class: 'md-sl' }, h('span', null, label, ' ', out), r);
    wrap.set = v => { r.value = v; out.textContent = fmt(v); };
    return wrap;
  };
  const MD = DSA.media = {};

  /* ---------- ภาพสินค้าตัวอย่าง (วาดเอง ไม่ติดลิขสิทธิ์) ---------- */
  MD.drawProduct = (ctx, W, H, opt = {}) => {
    const bg = opt.bg || 'scene';
    if (bg === 'green') { ctx.fillStyle = '#19b34a'; ctx.fillRect(0, 0, W, H); }
    else if (bg === 'none') { /* วาดเฉพาะสินค้า ทับพื้นหลังเดิม */ }
    else {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#f6d9b8'); g.addColorStop(0.62, '#e9b98a'); g.addColorStop(0.62, '#8a5a3c'); g.addColorStop(1, '#5e3b26');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(W * 0.06, H * 0.08, W * 0.22, H * 0.36);
      ctx.fillStyle = '#4f7a3a';
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(W * 0.82 + i * 6, H * 0.5 - i * 18, 26, 9, -0.6 + i * 0.3, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = '#7a4a2a'; ctx.fillRect(W * 0.8, H * 0.5, 10, H * 0.12);
    }
    const cx = W * 0.5, base = H * 0.78, jw = W * 0.2, jh = H * 0.44;
    if (bg !== 'green' && bg !== 'none') { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(cx + 10, base, jw * 0.62, 12, 0, 0, Math.PI * 2); ctx.fill(); }
    const jg = ctx.createLinearGradient(cx - jw / 2, 0, cx + jw / 2, 0);
    jg.addColorStop(0, '#7a1d12'); jg.addColorStop(0.35, '#c8371f'); jg.addColorStop(0.6, '#e2563a'); jg.addColorStop(1, '#6d170e');
    ctx.fillStyle = jg; roundRect(ctx, cx - jw / 2, base - jh, jw, jh, 18); ctx.fill();
    ctx.fillStyle = '#f2c14e'; roundRect(ctx, cx - jw * 0.56, base - jh - 26, jw * 1.12, 30, 8); ctx.fill();
    ctx.fillStyle = '#fff8e6'; roundRect(ctx, cx - jw * 0.42, base - jh * 0.68, jw * 0.84, jh * 0.4, 8); ctx.fill();
    ctx.fillStyle = '#7a1d12'; ctx.font = `bold ${Math.round(W * 0.034)}px "IBM Plex Sans Thai", sans-serif`; ctx.textAlign = 'center';
    ctx.fillText('น้ำพริก', cx, base - jh * 0.5); ctx.font = `${Math.round(W * 0.022)}px "IBM Plex Sans Thai", sans-serif`; ctx.fillText('บ้านสวน', cx, base - jh * 0.38);
    ctx.fillStyle = 'rgba(255,255,255,.35)'; roundRect(ctx, cx - jw * 0.38, base - jh + 10, 10, jh - 30, 5); ctx.fill();
  };
  function roundRect(ctx, x, y, w, hh, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + hh, r); ctx.arcTo(x + w, y + hh, x, y + hh, r); ctx.arcTo(x, y + hh, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  MD.roundRect = roundRect;
  MD.checker = (ctx, W, H, s = 12) => { for (let y = 0; y < H; y += s) for (let x = 0; x < W; x += s) { ctx.fillStyle = ((x / s + y / s) & 1) ? '#d9dde5' : '#f4f6fa'; ctx.fillRect(x, y, s, s); } };
  const download = (canvas, name) => { const a = document.createElement('a'); a.href = canvas.toDataURL('image/png'); a.download = name; a.click(); };
  const loadUserImage = (input, cb) => input.addEventListener('change', () => {
    const f = input.files[0]; if (!f) return;
    const img = new Image(); img.onload = () => cb(img); img.src = URL.createObjectURL(f);
  });

  /* ---------------------------------------------------------
     1) Mood & Tone
     --------------------------------------------------------- */
  register('moodtone', root => {
    card(root, 'โต้ตอบได้', 'เลือก Mood & Tone ให้ตรงกับแบรนด์และกลุ่มเป้าหมาย');
    const P = {
      'สดใส ร่าเริง': { c: ['#ffb703', '#fb8500', '#8ecae6', '#023047'], font: 'ตัวอักษรกลม หนา อ่านง่าย', music: 'ป๊อป จังหวะเร็ว 120–130 BPM', edit: 'ตัดเร็ว 1–2 วินาทีต่อช็อต ใช้ Transition เด้ง ๆ', who: 'วัยรุ่น นักเรียน นักศึกษา' },
      'หรูหรา พรีเมียม': { c: ['#111111', '#c9a227', '#3a3a3a', '#f4ead0'], font: 'ตัวอักษรมีหัว (Serif) บาง สง่างาม', music: 'ออร์เคสตรา/แจ๊สนุ่ม 70–90 BPM', edit: 'ช็อตยาว เคลื่อนกล้องช้า ภาพโทนมืดคอนทราสต์สูง', who: 'วัยทำงาน รายได้สูง' },
      'อบอุ่น ธรรมชาติ': { c: ['#606c38', '#dda15e', '#fefae0', '#283618'], font: 'ตัวอักษรลายมือหรือเรียบง่าย', music: 'อะคูสติก กีตาร์ 90–100 BPM', edit: 'จังหวะปานกลาง โทนสีอุ่น แสงธรรมชาติ', who: 'ครอบครัว ผู้รักสุขภาพ' },
      'เทคโนโลยี ทันสมัย': { c: ['#0f172a', '#38bdf8', '#a78bfa', '#e2e8f0'], font: 'ตัวอักษรไม่มีหัว (Sans-serif) เหลี่ยม คม', music: 'อิเล็กทรอนิกส์ 110–128 BPM', edit: 'Motion Graphic เยอะ ตัดตามจังหวะเพลง', who: 'คนรุ่นใหม่ สายไอที' },
      'สุขภาพ สะอาด': { c: ['#e0f2f1', '#26a69a', '#ffffff', '#00695c'], font: 'ตัวอักษรบาง โปร่ง สบายตา', music: 'เพลงเบา ๆ เปียโน 80–95 BPM', edit: 'ภาพสว่าง พื้นที่ว่างเยอะ ตัดนุ่มนวล', who: 'ผู้รักสุขภาพ ผู้สูงอายุ' }
    };
    let cur = Object.keys(P)[0], pal = P[cur].c.slice();
    const cv = h('canvas', { width: 640, height: 360, class: 'md-canvas', 'aria-label': 'ตัวอย่างภาพตาม Mood & Tone' });
    const sw = h('div', { class: 'md-swatches' }), info = h('div', { class: 'md-info' });
    const lum = hex => { const v = [1, 3, 5].map(i => parseInt(hex.substr(i, 2), 16) / 255).map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
    const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
    function draw() {
      const c = cv.getContext('2d'), W = cv.width, H = cv.height;
      const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, pal[0]); g.addColorStop(1, pal[2]); c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.fillStyle = pal[1]; c.beginPath(); c.arc(W * 0.8, H * 0.3, 90, 0, Math.PI * 2); c.fill();
      c.globalAlpha = 0.9; MD.drawProduct(c, W, H, { bg: 'none' }); c.globalAlpha = 1;
      c.fillStyle = pal[3]; c.font = 'bold 40px "IBM Plex Sans Thai", sans-serif'; c.textAlign = 'left';
      c.fillText('น้ำพริกบ้านสวน', 30, 64); c.font = '22px "IBM Plex Sans Thai", sans-serif'; c.fillText('อร่อยแบบบ้าน ๆ ส่งตรงจากชุมชน', 30, 98);
      sw.innerHTML = '';
      pal.forEach((col, i) => {
        const inp = h('input', { type: 'color', value: col, 'aria-label': `สีที่ ${i + 1}` });
        inp.addEventListener('input', () => { pal[i] = inp.value; draw(); });
        sw.append(h('label', { class: 'md-sw' }, inp, h('small', null, ['สีหลัก', 'สีเน้น', 'สีรอง', 'สีตัวอักษร'][i]), h('code', null, col)));
      });
      const cr = contrast(pal[3], pal[0]);
      const p = P[cur];
      info.innerHTML = `<div><b>กลุ่มเป้าหมายที่เหมาะ:</b> ${p.who}</div><div><b>ตัวอักษร:</b> ${p.font}</div><div><b>ดนตรี:</b> ${p.music}</div><div><b>การตัดต่อ:</b> ${p.edit}</div>
        <div style="margin-top:6px">ความต่างของสีตัวอักษรกับพื้น = <b>${cr.toFixed(1)} : 1</b> ${cr >= 4.5 ? '<span class="yes">✔ อ่านง่าย</span>' : cr >= 3 ? '<span style="color:var(--warn)">พอใช้ (ใช้ได้กับตัวอักษรใหญ่)</span>' : '<span class="no">✘ อ่านยาก ควรเปลี่ยนสี</span>'}</div>`;
    }
    root.append(h('div', { class: 'viz-controls' }, ...Object.keys(P).map(k => ui.btn(k, () => { cur = k; pal = P[k].c.slice(); draw(); }))),
      h('div', { class: 'md-grid' }, h('div', null, cv), h('div', null, h('div', { class: 'pg-label' }, 'ชุดสี (คลิกเพื่อเปลี่ยนสีเองได้)'), sw, info)));
    draw();
  });

  /* ---------------------------------------------------------
     2) คำนวณเวลาจากสคริปต์
     --------------------------------------------------------- */
  register('scripttimer', root => {
    card(root, 'เครื่องมือ', 'ประมาณการจังหวะเวลาจากบทบรรยาย (Script Timing)');
    const seg = (typeof Intl !== 'undefined' && Intl.Segmenter) ? new Intl.Segmenter('th', { granularity: 'word' }) : null;
    const countWords = t => (seg ? [...seg.segment(t)].filter(s => s.isWordLike).length : t.trim().split(/\s+/).filter(Boolean).length);
    let wpm = 150, target = 30;
    let scenes = [
      { v: 'ภาพมุมกว้างสวนผักยามเช้า', n: 'ทุกเช้าที่บ้านสวน เราเริ่มต้นจากพริกสด ๆ ที่เพิ่งเก็บจากต้น', extra: 1 },
      { v: 'มือคุณยายตำพริกในครกดินเผา', n: 'ตำด้วยมือแบบดั้งเดิม ตามสูตรที่สืบทอดกันมากว่าห้าสิบปี', extra: 0 },
      { v: 'ภาพสินค้าหมุน 360 องศา', n: 'น้ำพริกบ้านสวน หอม อร่อย ไม่ใส่สารกันบูด', extra: 1 },
      { v: 'คนกินข้าวกับน้ำพริก ยิ้ม', n: 'อร่อยแบบบ้าน ๆ ให้ทุกมื้อของคุณ', extra: 0.5 },
      { v: 'โลโก้ + ช่องทางสั่งซื้อ', n: 'สั่งเลยวันนี้ ทางเพจน้ำพริกบ้านสวน', extra: 1.5 }
    ];
    const tbl = h('div'), sum = h('div', { class: 'md-info' }), bars = h('div', { class: 'md-bars' });
    function draw() {
      tbl.innerHTML = '';
      const t = h('table', null, h('tr', null, h('th', null, 'ฉาก'), h('th', null, 'ภาพ'), h('th', null, 'คำบรรยาย (แก้ไขได้)'), h('th', { class: 'num' }, 'คำ'), h('th', { class: 'num' }, 'เวลาพูด'), h('th', { class: 'num' }, '+ภาพเปล่า (วินาที)'), h('th', { class: 'num' }, 'รวม')));
      let total = 0;
      const durs = scenes.map((s, i) => {
        const w = countWords(s.n), speak = w / wpm * 60, d = speak + (+s.extra || 0);
        total += d;
        const ta = h('textarea', { rows: 2, style: 'width:100%;min-width:200px', 'aria-label': `คำบรรยายฉาก ${i + 1}` }); ta.value = s.n;
        ta.addEventListener('change', () => { s.n = ta.value; draw(); });
        const vi = h('input', { type: 'text', value: s.v, style: 'width:100%;min-width:140px', 'aria-label': `ภาพฉาก ${i + 1}` }); vi.addEventListener('change', () => { s.v = vi.value; });
        const ex = h('input', { type: 'number', min: 0, step: 0.5, value: s.extra, style: 'width:64px', 'aria-label': 'เวลาภาพเปล่า' }); ex.addEventListener('change', () => { s.extra = +ex.value; draw(); });
        t.append(h('tr', null, h('td', null, i + 1), h('td', null, vi), h('td', null, ta), h('td', { class: 'num' }, w), h('td', { class: 'num' }, speak.toFixed(1)), h('td', { class: 'num' }, ex), h('td', { class: 'num' }, h('b', null, d.toFixed(1)))));
        return d;
      });
      tbl.append(h('div', { class: 'table-wrap' }, t));
      const diff = total - target;
      sum.innerHTML = `รวมทั้งหมด <b>${total.toFixed(1)} วินาที</b> จากเป้าหมาย ${target} วินาที — ${Math.abs(diff) <= 2 ? '<span class="yes">✔ พอดี</span>' : diff > 0 ? `<span class="no">ยาวเกิน ${diff.toFixed(1)} วินาที ควรตัดคำบรรยายให้กระชับ</span>` : `<span style="color:var(--warn)">สั้นกว่าเป้า ${(-diff).toFixed(1)} วินาที เพิ่มภาพหรือคำบรรยายได้</span>`}<br><small>คำนวณจากความเร็วพูด ${wpm} คำ/นาที (นับคำภาษาไทยอัตโนมัติ) — ผลจริงควรจับเวลาตอนซ้อมอ่าน</small>`;
      bars.innerHTML = durs.map((d, i) => `<div style="flex:${d}" title="ฉาก ${i + 1}: ${d.toFixed(1)} วินาที"><span>${i + 1}</span></div>`).join('');
    }
    const wpmS = slider('ความเร็วพูด (คำ/นาที)', 100, 220, wpm, 5, v => { wpm = v; draw(); });
    const tg = ui.select([[15, 'โฆษณาสั้น 15 วินาที'], [30, 'คลิป 30 วินาที'], [60, 'คลิป 60 วินาที'], [90, 'คลิป 90 วินาที']], v => { target = +v; draw(); }, 30);
    root.append(h('div', { class: 'viz-controls' }, wpmS, ui.group(ui.label('ความยาวเป้าหมาย'), tg), ui.btn('➕ เพิ่มฉาก', () => { scenes.push({ v: '', n: '', extra: 1 }); draw(); }), ui.btn('➖ ลบฉากสุดท้าย', () => { scenes.pop(); draw(); })),
      h('div', { style: 'padding:0 16px 14px' }, bars, sum, tbl));
    draw();
  });

  /* ---------------------------------------------------------
     3) ขนาดภาพ (Shot Size) และมุมกล้อง (Camera Angle)
     --------------------------------------------------------- */
  const PERSON_SVG = (extra = '') => `
    <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9ed4f5"/><stop offset="1" stop-color="#e7f4fb"/></linearGradient></defs>
    <rect width="1600" height="900" fill="url(#sky)"/>
    <circle cx="1350" cy="150" r="60" fill="#ffd34d"/>
    <path d="M0 560 Q 300 470 600 540 T 1200 520 T 1600 540 V900 H0Z" fill="#9ccc65"/>
    <rect x="160" y="380" width="180" height="220" fill="#c97b4a"/><polygon points="140,390 250,300 360,390" fill="#8d3b2a"/><rect x="225" y="500" width="50" height="100" fill="#6d4c41"/>
    <rect x="1120" y="330" width="40" height="260" fill="#6d4c41"/><circle cx="1140" cy="320" r="110" fill="#558b2f"/>
    <rect y="760" width="1600" height="140" fill="#7cb342"/>
    <g id="person">
      <rect x="760" y="640" width="30" height="120" rx="10" fill="#37474f"/><rect x="810" y="640" width="30" height="120" rx="10" fill="#37474f"/>
      <rect x="745" y="400" width="110" height="250" rx="34" fill="#e65100"/>
      <rect x="712" y="410" width="34" height="170" rx="16" fill="#e65100"/><rect x="854" y="410" width="34" height="170" rx="16" fill="#e65100"/>
      <rect x="785" y="345" width="30" height="40" fill="#f1c27d"/>
      <circle cx="800" cy="300" r="52" fill="#f1c27d"/>
      <path d="M748 290 Q 760 236 800 236 Q 846 236 852 292 Q 830 262 800 262 Q 770 262 748 290Z" fill="#3e2723"/>
      <circle cx="782" cy="298" r="5" fill="#212121"/><circle cx="818" cy="298" r="5" fill="#212121"/>
      <path d="M786 322 Q 800 333 814 322" stroke="#8d4a2a" stroke-width="4" fill="none" stroke-linecap="round"/>
      <rect x="770" y="470" width="60" height="42" rx="6" fill="#fff3e0"/><text x="800" y="498" font-size="18" text-anchor="middle" fill="#bf360c" font-family="sans-serif">SHOP</text>
    </g>${extra}`;
  register('shotsize', root => {
    card(root, 'คลิกดู', 'ขนาดภาพ (Shot Size) และมุมกล้อง (Camera Angle)');
    const SH = [
      ['ELS', 'Extreme Long Shot', 'ภาพไกลมาก เห็นสถานที่ทั้งหมด คนตัวเล็ก ใช้เปิดเรื่องบอกสถานที่', 800, 450, 1600],
      ['LS', 'Long Shot', 'เห็นทั้งตัวตั้งแต่หัวจรดเท้า และสภาพแวดล้อมรอบตัว', 800, 505, 1070],
      ['MLS', 'Medium Long Shot', 'ตั้งแต่ศีรษะถึงเข่า เห็นท่าทางชัดเจน', 800, 460, 780],
      ['MS', 'Medium Shot', 'ตั้งแต่ศีรษะถึงเอว นิยมใช้ตอนพูดคุย/รีวิวสินค้า', 800, 395, 540],
      ['MCU', 'Medium Close-up', 'ตั้งแต่ศีรษะถึงหน้าอก เน้นสีหน้าแต่ยังเห็นท่าทาง', 800, 348, 370],
      ['CU', 'Close-up', 'ใบหน้าเต็มเฟรม แสดงอารมณ์ความรู้สึกชัดเจน', 800, 312, 240],
      ['ECU', 'Extreme Close-up', 'เฉพาะส่วน เช่น ดวงตา หรือรายละเอียดสินค้า สร้างความน่าสนใจ', 800, 300, 120]
    ];
    const AN = [
      ['eye', 'Eye Level (ระดับสายตา)', 'มุมปกติ เป็นกลาง รู้สึกเท่าเทียม ใช้บ่อยที่สุด', 0, 0],
      ['high', 'High Angle (มุมสูง)', 'กล้องอยู่สูงกว่าแบบ มองลง ทำให้ดูเล็ก อ่อนแอ หรือเห็นภาพรวม', -70, 0],
      ['low', 'Low Angle (มุมต่ำ)', 'กล้องอยู่ต่ำกว่าแบบ มองขึ้น ทำให้ดูยิ่งใหญ่ มีพลัง น่าเชื่อถือ', 70, 0],
      ['bird', "Bird's Eye View (มุมสูงมาก)", 'มองลงจากด้านบนตรง ๆ เห็นการจัดวาง เหมาะกับภาพอาหาร/Flat lay', -140, 0],
      ['dutch', 'Dutch Angle (มุมเอียง)', 'เอียงกล้อง สร้างความรู้สึกไม่มั่นคง ตื่นเต้น ลุ้นระทึก', 0, 12]
    ];
    const main = h('div', { class: 'md-frame' });
    main.innerHTML = `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" class="md-shot">${PERSON_SVG()}<g class="thirds" style="display:none" stroke="#fff" stroke-width="3" opacity=".9"></g></svg>`;
    const svgEl = main.querySelector('svg'), thirds = main.querySelector('.thirds');
    const side = h('div', { class: 'md-side' });
    const msg = h('div', { class: 'viz-msg' });
    let vb = [0, 0, 1600, 900], anim = 0, rot = 0;
    function goShot(s) {
      const [, , , cx, cy, w] = s, hh = w * 9 / 16, to = [cx - w / 2, cy - hh / 2, w, hh], from = vb.slice(), t0 = performance.now();
      cancelAnimationFrame(anim);
      const step = now => { const k = Math.min(1, (now - t0) / 600), e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2; vb = from.map((v, i) => v + (to[i] - v) * e); svgEl.setAttribute('viewBox', vb.join(' ')); drawThirds(); if (k < 1) anim = requestAnimationFrame(step); };
      anim = requestAnimationFrame(step);
      msg.innerHTML = `<span><b>${s[0]} — ${s[1]}</b>: ${s[2]}</span>`;
    }
    function drawThirds() {
      const [x, y, w, hh] = vb;
      thirds.innerHTML = [1, 2].map(i => `<line x1="${x + w * i / 3}" y1="${y}" x2="${x + w * i / 3}" y2="${y + hh}" stroke-width="${w / 400}"/><line x1="${x}" y1="${y + hh * i / 3}" x2="${x + w}" y2="${y + hh * i / 3}" stroke-width="${w / 400}"/>`).join('');
    }
    function goAngle(a) {
      rot = a[4];
      svgEl.style.transform = `rotate(${rot}deg) scale(${rot ? 1.18 : 1})`;
      const cy = 110 + a[3] * 0.6;
      side.innerHTML = `<svg viewBox="0 0 300 220" class="md-angle"><rect width="300" height="220" fill="var(--stage-bg)"/><line x1="0" y1="200" x2="300" y2="200" stroke="var(--n-stroke)"/>
        <circle cx="220" cy="80" r="16" fill="#f1c27d"/><rect x="205" y="96" width="30" height="70" rx="10" fill="#e65100"/><rect x="208" y="166" width="10" height="34" fill="#37474f"/><rect x="222" y="166" width="10" height="34" fill="#37474f"/>
        <g transform="translate(60 ${a[0] === 'bird' ? 30 : cy}) rotate(${a[0] === 'bird' ? 60 : Math.atan2(110 - cy, 160) * 57.3} 0 0)"><rect x="-22" y="-14" width="40" height="28" rx="5" fill="var(--primary)"/><polygon points="18,-8 34,-14 34,14 18,8" fill="var(--primary)"/></g>
        <line x1="60" y1="${a[0] === 'bird' ? 30 : cy}" x2="215" y2="110" stroke="var(--accent)" stroke-dasharray="5 5" stroke-width="2"/>
        <text x="150" y="215" text-anchor="middle" font-size="12" fill="var(--muted)">มุมมองด้านข้าง: ตำแหน่งกล้อง</text></svg>`;
      msg.innerHTML = `<span><b>${a[1]}</b>: ${a[2]}</span>`;
    }
    const thirdsBox = h('input', { type: 'checkbox' });
    thirdsBox.addEventListener('change', () => { thirds.style.display = thirdsBox.checked ? '' : 'none'; drawThirds(); });
    root.append(h('div', { class: 'viz-controls' }, h('span', { class: 'lbl' }, 'ขนาดภาพ:'), ...SH.map(s => ui.btn(s[0], () => goShot(s)))),
      h('div', { class: 'viz-controls' }, h('span', { class: 'lbl' }, 'มุมกล้อง:'), ...AN.map(a => ui.btn(a[1].split(' (')[0], () => goAngle(a))),
        h('label', { class: 'lbl', style: 'display:inline-flex;gap:6px;align-items:center;margin-left:8px' }, thirdsBox, 'เส้นกฎสามส่วน (Rule of Thirds)')),
      h('div', { class: 'md-grid' }, main, side), msg);
    goAngle(AN[0]); goShot(SH[3]);
  });
  MD.PERSON_SVG = PERSON_SVG;

  /* ---------------------------------------------------------
     4) เครื่องมือสร้าง Story Board
     --------------------------------------------------------- */
  register('storyboard', root => {
    card(root, 'เครื่องมือ', 'สร้าง Story Board ของตัวเอง (วาดภาพร่างได้ บันทึกอัตโนมัติในเครื่อง)');
    const KEY = 'itc-storyboard';
    const SHOTS = ['ELS', 'LS', 'MLS', 'MS', 'MCU', 'CU', 'ECU'], ANG = ['Eye Level', 'High', 'Low', "Bird's Eye", 'Dutch'], MOVE = ['นิ่ง (Static)', 'Pan', 'Tilt', 'Zoom In/Out', 'Dolly', 'Tracking'];
    let data;
    try { data = JSON.parse(localStorage.getItem(KEY)); } catch (e) { data = null; }
    if (!data || !data.frames) data = { title: 'โฆษณาน้ำพริกบ้านสวน', frames: [0, 1, 2, 3].map(i => ({ shot: ['ELS', 'CU', 'MS', 'ECU'][i], ang: 'Eye Level', move: ['Pan', 'นิ่ง (Static)', 'Dolly', 'Zoom In/Out'][i], dur: [4, 3, 5, 3][i], vis: ['สวนผักยามเช้า แสงแดดอ่อน', 'มือคุณยายตำพริก', 'คุณยายยิ้ม ยื่นกระปุกน้ำพริกให้กล้อง', 'โลโก้บนฝากระปุก'][i], aud: ['เสียงนก + เพลงอะคูสติกเบา ๆ', 'เสียงตำครก "ทุกเช้าที่บ้านสวน..."', '"น้ำพริกบ้านสวน หอม อร่อย"', 'เสียง "ติ๊ง" + "สั่งเลยวันนี้"'][i], fx: ['', '', 'ข้อความ: ไม่ใส่สารกันบูด', 'ข้อความ: ช่องทางสั่งซื้อ'][i], img: null })) };
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* เต็มหรือถูกปิด */ } };
    const grid = h('div', { class: 'sb-grid' });
    const titleIn = h('input', { type: 'text', value: data.title, style: 'min-width:240px', 'aria-label': 'ชื่อเรื่อง' });
    titleIn.addEventListener('input', () => { data.title = titleIn.value; save(); });
    const total = h('span', { class: 'lbl' });
    function sel(opts, val, on) { const s = h('select', null, opts.map(o => h('option', { selected: o === val }, o))); s.addEventListener('change', () => on(s.value)); return s; }
    function draw() {
      grid.innerHTML = '';
      data.frames.forEach((f, i) => {
        const cv = h('canvas', { width: 320, height: 180, class: 'sb-canvas', 'aria-label': `ภาพร่างฉาก ${i + 1}` });
        const c = cv.getContext('2d');
        const paintBg = () => { c.fillStyle = '#fff'; c.fillRect(0, 0, 320, 180); c.strokeStyle = '#e3e7ef'; c.setLineDash([4, 4]); c.strokeRect(320 / 3, 0, 0.1, 180); c.strokeRect(640 / 3, 0, 0.1, 180); c.strokeRect(0, 60, 320, 0.1); c.strokeRect(0, 120, 320, 0.1); c.setLineDash([]); };
        paintBg();
        if (f.img) { const im = new Image(); im.onload = () => c.drawImage(im, 0, 0); im.src = f.img; }
        let drawing = false;
        const pos = e => { const r = cv.getBoundingClientRect(); const p = e.touches ? e.touches[0] : e; return [(p.clientX - r.left) * 320 / r.width, (p.clientY - r.top) * 180 / r.height]; };
        const start = e => { drawing = true; const [x, y] = pos(e); c.beginPath(); c.moveTo(x, y); e.preventDefault(); };
        const move = e => { if (!drawing) return; const [x, y] = pos(e); c.lineTo(x, y); c.strokeStyle = '#222'; c.lineWidth = 2.2; c.lineCap = 'round'; c.stroke(); e.preventDefault(); };
        const end = () => { if (drawing) { drawing = false; f.img = cv.toDataURL('image/png'); save(); } };
        cv.addEventListener('mousedown', start); cv.addEventListener('mousemove', move); window.addEventListener('mouseup', end);
        cv.addEventListener('touchstart', start, { passive: false }); cv.addEventListener('touchmove', move, { passive: false }); cv.addEventListener('touchend', end);
        const ta = (v, ph, key) => { const t = h('textarea', { rows: 2, placeholder: ph, 'aria-label': ph }); t.value = v; t.addEventListener('input', () => { f[key] = t.value; save(); }); return t; };
        const dur = h('input', { type: 'number', min: 0.5, step: 0.5, value: f.dur, style: 'width:58px', 'aria-label': 'วินาที' });
        dur.addEventListener('input', () => { f.dur = +dur.value; save(); sum(); });
        grid.append(h('div', { class: 'sb-card' },
          h('div', { class: 'sb-head' }, h('b', null, `ฉากที่ ${i + 1}`), h('span', null, dur, ' วินาที')),
          cv,
          h('div', { class: 'sb-tools' }, ui.btn('ล้างภาพ', () => { paintBg(); f.img = null; save(); }), ui.btn('✕ ลบฉาก', () => { data.frames.splice(i, 1); save(); draw(); }, 'danger')),
          h('div', { class: 'sb-row' }, sel(SHOTS, f.shot, v => { f.shot = v; save(); }), sel(ANG, f.ang, v => { f.ang = v; save(); }), sel(MOVE, f.move, v => { f.move = v; save(); })),
          ta(f.vis, '🎬 ภาพ / การกระทำ', 'vis'), ta(f.aud, '🔊 เสียง / คำบรรยาย', 'aud'), ta(f.fx, '✨ ข้อความ / เอฟเฟกต์ / Transition', 'fx')));
      });
      sum();
    }
    const sum = () => { total.textContent = `รวม ${data.frames.length} ฉาก · ${data.frames.reduce((s, f) => s + (+f.dur || 0), 0)} วินาที`; };
    function printSheet() {
      const w = window.open('', '_blank');
      if (!w) return alert('เบราว์เซอร์บล็อกหน้าต่างใหม่ กรุณาอนุญาตป๊อปอัป');
      w.document.write(`<!DOCTYPE html><html lang="th"><head><meta charset="UTF-8"><title>${esc(data.title)}</title><style>body{font-family:"IBM Plex Sans Thai",Tahoma,sans-serif;margin:16px}h1{font-size:20px}.g{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.c{border:1px solid #999;padding:6px;font-size:12px;break-inside:avoid}.c img,.c .ph{width:100%;aspect-ratio:16/9;border:1px solid #ccc;display:block;background:#fff}.c b{font-size:13px}@page{size:A4 landscape;margin:10mm}</style></head><body><h1>Story Board: ${esc(data.title)}</h1><div class="g">${data.frames.map((f, i) => `<div class="c"><b>ฉากที่ ${i + 1}</b> · ${f.dur} วินาที · ${esc(f.shot)} · ${esc(f.ang)} · ${esc(f.move)}${f.img ? `<img src="${f.img}">` : '<div class="ph"></div>'}<div>🎬 ${esc(f.vis)}</div><div>🔊 ${esc(f.aud)}</div><div>✨ ${esc(f.fx)}</div></div>`).join('')}</div><script>setTimeout(()=>print(),400)<\/script></body></html>`);
      w.document.close();
    }
    root.append(h('div', { class: 'viz-controls' }, ui.group(ui.label('ชื่อเรื่อง'), titleIn), ui.btn('➕ เพิ่มฉาก', () => { data.frames.push({ shot: 'MS', ang: 'Eye Level', move: 'นิ่ง (Static)', dur: 3, vis: '', aud: '', fx: '', img: null }); save(); draw(); }, 'primary'),
      ui.btn('🖨️ พิมพ์ / บันทึกเป็น PDF', printSheet), ui.btn('↺ เริ่มใหม่', () => { if (confirm('ลบ Story Board ทั้งหมดแล้วเริ่มใหม่?')) { try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ } location.reload(); } }, 'danger'), total), grid);
    draw();
  });

  /* ---------------------------------------------------------
     5) จำลองโหมด Pro ของกล้องมือถือ (ISO / Shutter / EV / WB)
     --------------------------------------------------------- */
  register('exposure', root => {
    card(root, 'จำลองกล้อง', 'จำลองโหมด Pro ของกล้องสมาร์ตโฟน');
    const S = { iso: 100, sh: 125, ev: 0, wb: 5500, light: 1 };
    const cv = h('canvas', { width: 640, height: 360, class: 'md-canvas', 'aria-label': 'ภาพจำลองจากกล้อง' });
    const base = h('canvas', { width: 640, height: 360 });
    MD.drawProduct(base.getContext('2d'), 640, 360);
    const meter = h('div', { class: 'md-info' });
    const SH = [15, 30, 60, 125, 250, 500, 1000];
    function draw() {
      const c = cv.getContext('2d', { willReadFrequently: true }), W = 640, H = 360;
      c.clearRect(0, 0, W, H);
      const t = 1 / S.sh;
      const blur = Math.min(40, t * 1400);
      const n = Math.max(1, Math.round(blur / 3));
      c.globalAlpha = 1; c.drawImage(base, 0, 0);
      // ผีเสื้อที่บินผ่าน (วัตถุเคลื่อนที่) เพื่อดูผลของ Shutter
      for (let i = 0; i < n; i++) {
        c.globalAlpha = 1 / n + 0.02;
        const x = 470 + (i / n) * blur;
        c.fillStyle = '#7e57c2'; c.beginPath(); c.ellipse(x, 120, 16, 24, -0.5, 0, Math.PI * 2); c.ellipse(x + 22, 120, 16, 24, 0.5, 0, Math.PI * 2); c.fill();
      }
      c.globalAlpha = 1;
      const expo = (S.iso / 100) * (t / (1 / 125)) * Math.pow(2, S.ev) * S.light;
      const k = (S.wb - 5500) / 3500;
      const id = c.getImageData(0, 0, W, H), d = id.data;
      const noise = Math.max(0, (S.iso - 100) / 3200) * 70;
      const rg = 1 + k * 0.35, bg = 1 - k * 0.35;
      for (let i = 0; i < d.length; i += 4) {
        const nz = noise ? (Math.random() - 0.5) * noise : 0;
        d[i] = clamp(d[i] * expo * rg + nz, 0, 255); d[i + 1] = clamp(d[i + 1] * expo + nz, 0, 255); d[i + 2] = clamp(d[i + 2] * expo * bg + nz, 0, 255);
      }
      c.putImageData(id, 0, 0);
      const stops = Math.log2(expo);
      meter.innerHTML = `ค่าแสง: <b>${stops > 0.4 ? 'สว่างเกิน (Overexposed) — รายละเอียดในที่สว่างหาย' : stops < -0.6 ? 'มืดเกิน (Underexposed)' : 'พอดี ✔'}</b> (${stops >= 0 ? '+' : ''}${stops.toFixed(1)} สต็อป)<br>
        ${S.iso >= 1600 ? '⚠️ ISO สูง ภาพมีเม็ดสัญญาณรบกวน (Noise) มาก · ' : ''}${S.sh <= 30 ? '⚠️ Shutter ช้า วัตถุเคลื่อนไหวเบลอ ควรใช้ขาตั้งกล้อง · ' : ''}${Math.abs(S.wb - 5500) > 1500 ? `⚠️ สีเพี้ยนไปทาง${S.wb > 5500 ? 'ส้ม/อุ่น' : 'ฟ้า/เย็น'} ควรตั้ง WB ให้ตรงกับแสง` : ''}`;
    }
    const lightSel = ui.select([['1', '☀️ แสงกลางวัน (ปกติ)'], ['0.35', '🏠 ในอาคาร'], ['0.12', '🌙 กลางคืน'], ['3', '🔆 แดดจ้า']], v => { S.light = +v; draw(); }, '1');
    root.append(h('div', { class: 'viz-controls' }, ui.group(ui.label('สภาพแสง'), lightSel), ui.btn('↺ ค่าเริ่มต้น', () => { Object.assign(S, { iso: 100, sh: 125, ev: 0, wb: 5500 }); ctrls.forEach(c => c.reset()); draw(); })),
      h('div', { class: 'md-grid' }, h('div', null, cv, meter), h('div', { class: 'md-sliders' })));
    const box = root.querySelector('.md-sliders');
    const mk = (lab, min, max, key, step, fmt, tip, map) => { const s = slider(lab, min, max, map ? map.in(S[key]) : S[key], step, v => { S[key] = map ? map.out(v) : v; draw(); }, fmt); s.reset = () => s.set(map ? map.in(S[key]) : S[key]); box.append(s, h('small', { class: 'md-tip' }, tip)); return s; };
    const ctrls = [
      mk('ISO (ความไวแสง)', 50, 3200, 'iso', 50, v => v, 'สูง = สว่างขึ้นแต่มีเม็ด Noise · ใช้ต่ำที่สุดที่ภาพยังสว่างพอ'),
      mk('Shutter Speed', 0, 6, 'sh', 1, v => `1/${SH[v]} วินาที`, 'เร็ว = หยุดการเคลื่อนไหว แต่ภาพมืดลง · ช้า = สว่างแต่เบลอ', { in: s => SH.indexOf(s), out: v => SH[v] }),
      mk('EV (ชดเชยแสง)', -2, 2, 'ev', 0.5, v => (v > 0 ? '+' : '') + v, 'ปรับให้สว่าง/มืดลงจากที่กล้องวัดได้'),
      mk('White Balance (K)', 2500, 9000, 'wb', 100, v => v + 'K', 'ตั้งให้ตรงกับแสง: หลอดไส้ ~3200K, กลางวัน ~5500K, ร่ม ~7000K')
    ];
    draw();
  });

  /* ---------------------------------------------------------
     6) จัดแสง 3 จุด (Three-point Lighting)
     --------------------------------------------------------- */
  register('light3', root => {
    card(root, 'จำลองแสง', 'การจัดแสง 3 จุด (Key / Fill / Back Light)');
    const L = { key: 0.9, fill: 0.35, back: 0.6, keyAng: 45, amb: 0.08 };
    const cv = h('canvas', { width: 360, height: 300, class: 'md-canvas', 'aria-label': 'ผลการจัดแสง' });
    const plan = h('div', { class: 'md-plan' }), msg = h('div', { class: 'md-info' });
    function draw() {
      const c = cv.getContext('2d'), W = 360, H = 300, id = c.createImageData(W, H), d = id.data;
      const ka = L.keyAng * Math.PI / 180;
      const lights = [
        { v: norm([-Math.sin(ka), 0.45, Math.cos(ka)]), i: L.key, col: [1, 0.96, 0.88] },
        { v: norm([Math.sin(0.9), 0.1, Math.cos(0.9)]), i: L.fill, col: [0.9, 0.95, 1] },
        { v: norm([0.25, 0.7, -0.75]), i: L.back, col: [1, 1, 1], rim: true }
      ];
      const cx = 180, cy = 150, R = 105;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const p = (y * W + x) * 4, dx = (x - cx) / R, dy = -(y - cy) / R, r2 = dx * dx + dy * dy;
        if (r2 > 1) { const g = 18 + L.back * 30 + (y / H) * 20; d[p] = g; d[p + 1] = g + 2; d[p + 2] = g + 8; d[p + 3] = 255; continue; }
        const nz = Math.sqrt(1 - r2), n = [dx, dy, nz];
        let rgb = [L.amb, L.amb, L.amb];
        for (const l of lights) {
          let s = n[0] * l.v[0] + n[1] * l.v[1] + n[2] * l.v[2];
          if (l.rim) s = Math.pow(Math.max(0, s + 0.35) * (1 - nz), 1.4) * 2.2;
          s = Math.max(0, s) * l.i;
          rgb = rgb.map((v, k) => v + s * l.col[k]);
        }
        const base = [0.86, 0.32, 0.2];
        d[p] = clamp(rgb[0] * base[0] * 255, 0, 255); d[p + 1] = clamp(rgb[1] * base[1] * 255 + 10, 0, 255); d[p + 2] = clamp(rgb[2] * base[2] * 255 + 6, 0, 255); d[p + 3] = 255;
      }
      c.putImageData(id, 0, 0);
      c.fillStyle = 'rgba(255,255,255,.85)'; c.font = 'bold 18px "IBM Plex Sans Thai", sans-serif'; c.textAlign = 'center'; c.fillText('สินค้า/แบบ', cx, cy + 6);
      const ratio = (L.key + L.amb) / (L.fill + L.amb);
      const kx = 150 - Math.sin(ka) * 110, ky = 150 - Math.cos(ka) * 110;
      plan.innerHTML = `<svg viewBox="0 0 300 300" class="md-angle"><rect width="300" height="300" fill="var(--stage-bg)"/>
        <circle cx="150" cy="150" r="26" fill="#d9522f"/><text x="150" y="155" text-anchor="middle" font-size="11" fill="#fff">แบบ</text>
        <rect x="135" y="262" width="30" height="20" rx="4" fill="var(--primary)"/><text x="150" y="296" text-anchor="middle" font-size="11" fill="var(--muted)">กล้อง</text>
        ${lamp(kx, ky, 'Key', L.key)}${lamp(150 + Math.sin(0.9) * 110, 150 - Math.cos(0.9) * 110 + 30, 'Fill', L.fill)}${lamp(190, 40, 'Back', L.back)}</svg>`;
      msg.innerHTML = `อัตราส่วนแสง Key : Fill ≈ <b>${ratio.toFixed(1)} : 1</b> — ${ratio > 4 ? 'เงาเข้ม ดราม่า (Low Key)' : ratio < 1.6 ? 'แสงเรียบ เงาน้อย (High Key) เหมาะกับสินค้า/ความงาม' : 'มีมิติพอดี เหมาะกับงานรีวิวและสัมภาษณ์'}${L.back < 0.15 ? ' · ไม่มี Back Light ขอบวัตถุจมไปกับพื้นหลัง' : ''}`;
    }
    function lamp(x, y, t, i) { return `<g><circle cx="${x}" cy="${y}" r="${10 + i * 8}" fill="#ffd54f" opacity="${0.25 + i * 0.6}"/><circle cx="${x}" cy="${y}" r="7" fill="#ffb300"/><line x1="${x}" y1="${y}" x2="150" y2="150" stroke="#ffb300" stroke-dasharray="4 4" opacity=".7"/><text x="${x}" y="${y - 16}" text-anchor="middle" font-size="12" fill="var(--text)">${t}</text></g>`; }
    function norm(v) { const l = Math.hypot(...v); return v.map(x => x / l); }
    const sls = h('div', { class: 'md-sliders' });
    [['Key Light (ไฟหลัก)', 'key', 'ไฟดวงหลัก สว่างที่สุด กำหนดทิศทางเงา'], ['Fill Light (ไฟเสริม)', 'fill', 'ลดความเข้มของเงาด้านตรงข้าม (ใช้แผ่นสะท้อนแสงแทนได้)'], ['Back Light (ไฟหลัง)', 'back', 'ส่องจากด้านหลัง สร้างเส้นขอบแยกวัตถุออกจากพื้นหลัง']].forEach(([lab, k, tip]) => {
      sls.append(slider(lab, 0, 1.2, L[k], 0.05, v => { L[k] = v; draw(); }, v => Math.round(v * 100) + '%'), h('small', { class: 'md-tip' }, tip));
    });
    sls.append(slider('มุมของ Key Light', 0, 90, L.keyAng, 5, v => { L.keyAng = v; draw(); }, v => v + '°'), h('small', { class: 'md-tip' }, 'มาตรฐานคือประมาณ 45° จากแนวกล้อง'));
    root.append(h('div', { class: 'viz-controls' }, ui.btn('สูตรมาตรฐาน', () => { Object.assign(L, { key: 0.9, fill: 0.35, back: 0.6, keyAng: 45 }); rebuild(); }), ui.btn('ภาพสินค้า (High Key)', () => { Object.assign(L, { key: 0.8, fill: 0.7, back: 0.5, keyAng: 30 }); rebuild(); }), ui.btn('ดราม่า (Low Key)', () => { Object.assign(L, { key: 1, fill: 0.05, back: 0.8, keyAng: 80 }); rebuild(); }), ui.btn('ไฟดวงเดียว', () => { Object.assign(L, { key: 1, fill: 0, back: 0, keyAng: 45 }); rebuild(); })),
      h('div', { class: 'md-grid3' }, h('div', null, cv), plan, sls), msg);
    function rebuild() { sls.querySelectorAll('input[type=range]').forEach((r, i) => { const k = ['key', 'fill', 'back', 'keyAng'][i]; r.value = L[k]; r.dispatchEvent(new Event('input')); }); draw(); }
    draw();
  });

  /* ---------------------------------------------------------
     7) ภาพเวกเตอร์ vs แรสเตอร์
     --------------------------------------------------------- */
  register('vecras', root => {
    card(root, 'เปรียบเทียบ', 'ภาพเวกเตอร์ (Vector) กับแรสเตอร์ (Raster) เมื่อขยายภาพ');
    const LOGO = `<circle cx="50" cy="50" r="46" fill="#c8371f"/><circle cx="50" cy="50" r="38" fill="#f2c14e"/><path d="M50 22 C 62 34 66 46 50 78 C 34 46 38 34 50 22Z" fill="#c8371f"/><path d="M50 22 q 6 -10 14 -10" stroke="#2e7d32" stroke-width="5" fill="none" stroke-linecap="round"/><text x="50" y="94" font-size="9" text-anchor="middle" fill="#fff" font-family="sans-serif" font-weight="bold">BAANSUAN</text>`;
    const vec = h('div', { class: 'vr-box' }), ras = h('div', { class: 'vr-box' });
    const small = h('canvas', { width: 48, height: 48 }), big = h('canvas', { width: 300, height: 300, class: 'vr-canvas' });
    const img = new Image();
    img.onload = () => { small.getContext('2d').drawImage(img, 0, 0, 48, 48); draw(); };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${LOGO}</svg>`);
    let z = 1, smooth = false;
    function draw() {
      const s = 300 * z, off = (300 - s) / 2;
      vec.innerHTML = `<svg viewBox="0 0 300 300" width="100%"><g transform="translate(${off} ${off}) scale(${s / 100})">${LOGO}</g></svg>`;
      const c = big.getContext('2d'); c.clearRect(0, 0, 300, 300); c.imageSmoothingEnabled = smooth; c.drawImage(small, off, off, s, s);
    }
    const zs = slider('ขยายภาพ', 1, 8, 1, 0.25, v => { z = v; draw(); }, v => `${Math.round(v * 100)}%`);
    const sm = h('input', { type: 'checkbox' }); sm.addEventListener('change', () => { smooth = sm.checked; draw(); });
    ras.append(big);
    root.append(h('div', { class: 'viz-controls' }, zs, h('label', { class: 'lbl', style: 'display:inline-flex;gap:6px;align-items:center' }, sm, 'ให้โปรแกรมเกลี่ยภาพ (Smoothing)')),
      h('div', { class: 'md-grid vr-grid' }, h('div', null, h('div', { class: 'pg-label' }, '📐 เวกเตอร์ (SVG/AI) — เก็บเป็นสูตรคณิตศาสตร์'), vec, h('p', { class: 'md-tip' }, 'ขยายเท่าไรก็คมชัด ไฟล์เล็ก เหมาะกับโลโก้ ไอคอน ตัวอักษร')),
        h('div', null, h('div', { class: 'pg-label' }, '🧱 แรสเตอร์ (JPG/PNG) ขนาด 48×48 พิกเซล — เก็บเป็นจุดสี'), ras, h('p', { class: 'md-tip' }, 'ขยายแล้วเห็นเป็นเหลี่ยม (แตก) หรือเบลอ เหมาะกับภาพถ่ายที่มีรายละเอียดสีมาก'))));
  });

  /* ---------------------------------------------------------
     8) เลเยอร์และความโปร่งใส (Alpha Channel)
     --------------------------------------------------------- */
  register('layers', root => {
    card(root, 'โต้ตอบได้', 'เลเยอร์ (Layers) และพื้นที่โปร่งใส (Alpha Channel)');
    const W = 640, H = 360;
    const mk = fn => { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; fn(cv.getContext('2d')); return cv; };
    const L = [
      { name: '🔤 ข้อความ', on: true, op: 1, cv: mk(c => { c.fillStyle = '#fff'; c.font = 'bold 44px "IBM Plex Sans Thai", sans-serif'; c.textAlign = 'left'; c.shadowColor = 'rgba(0,0,0,.4)'; c.shadowBlur = 8; c.fillText('ลด 20%', 30, 70); c.font = '24px "IBM Plex Sans Thai", sans-serif'; c.fillText('วันนี้เท่านั้น!', 32, 106); }) },
      { name: '🏷️ โลโก้ (PNG โปร่งใส)', on: true, op: 1, cv: mk(c => { c.fillStyle = '#c8371f'; c.beginPath(); c.arc(570, 290, 52, 0, Math.PI * 2); c.fill(); c.fillStyle = '#f2c14e'; c.beginPath(); c.arc(570, 290, 42, 0, Math.PI * 2); c.fill(); c.fillStyle = '#c8371f'; c.font = 'bold 18px sans-serif'; c.textAlign = 'center'; c.fillText('บ้านสวน', 570, 296); }) },
      { name: '🫙 สินค้า (ไดคัทแล้ว)', on: true, op: 1, cv: mk(c => MD.drawProduct(c, W, H, { bg: 'none' })) },
      { name: '🌅 พื้นหลัง', on: true, op: 1, cv: mk(c => { const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#ff9a3c'); g.addColorStop(1, '#ffd166'); c.fillStyle = g; c.fillRect(0, 0, W, H); }) }
    ];
    const out = h('canvas', { width: W, height: H, class: 'md-canvas', 'aria-label': 'ผลการซ้อนเลเยอร์' });
    const panel = h('div', { class: 'ly-panel' });
    function draw() {
      const c = out.getContext('2d'); MD.checker(c, W, H, 16);
      for (let i = L.length - 1; i >= 0; i--) if (L[i].on) { c.globalAlpha = L[i].op; c.drawImage(L[i].cv, 0, 0); }
      c.globalAlpha = 1;
      panel.innerHTML = '';
      L.forEach((l, i) => {
        const vis = h('input', { type: 'checkbox', 'aria-label': 'แสดงเลเยอร์' }); vis.checked = l.on; vis.addEventListener('change', () => { l.on = vis.checked; draw(); });
        const op = h('input', { type: 'range', min: 0, max: 1, step: 0.05, value: l.op, 'aria-label': 'ความทึบ' }); op.addEventListener('input', () => { l.op = +op.value; draw(); });
        panel.append(h('div', { class: 'ly-row' }, vis, h('span', { class: 'ly-name' }, l.name), op,
          ui.btn('▲', () => { if (i > 0) { [L[i - 1], L[i]] = [L[i], L[i - 1]]; draw(); } }), ui.btn('▼', () => { if (i < L.length - 1) { [L[i + 1], L[i]] = [L[i], L[i + 1]]; draw(); } })));
      });
    }
    root.append(h('div', { class: 'viz-controls' }, ui.btn('⬇️ ส่งออก PNG (เก็บความโปร่งใส)', () => download(out, 'layers.png'), 'primary'), h('span', { class: 'md-tip' }, 'ลองปิดเลเยอร์พื้นหลัง จะเห็นลายตารางหมากรุก = พื้นที่โปร่งใส')),
      h('div', { class: 'md-grid' }, out, h('div', null, h('div', { class: 'pg-label' }, 'แผงเลเยอร์ (บนสุด = อยู่หน้าสุด)'), panel)));
    draw();
  });

  /* ---------------------------------------------------------
     9) ปรับแต่งสีภาพ RGB + Histogram
     --------------------------------------------------------- */
  register('imageadj', root => {
    card(root, 'ปรับภาพจริง', 'ปรับแต่งความสว่าง คอนทราสต์ และสี RGB พร้อมดู Histogram');
    const W = 560, H = 315;
    const src = h('canvas', { width: W, height: H }), out = h('canvas', { width: W, height: H, class: 'md-canvas', 'aria-label': 'ภาพที่ปรับแต่ง' }), hist = h('canvas', { width: 280, height: 110, class: 'md-hist' });
    const resetSrc = () => { const c = src.getContext('2d', { willReadFrequently: true }); MD.drawProduct(c, W, H); const id = c.getImageData(0, 0, W, H), d = id.data; for (let i = 0; i < d.length; i += 4) { d[i] = d[i] * 0.8 + 20; d[i + 1] = d[i + 1] * 0.82 + 22; d[i + 2] = d[i + 2] * 0.95 + 30; } c.putImageData(id, 0, 0); };
    resetSrc();
    const A = { bri: 0, con: 0, sat: 0, temp: 0, r: 0, g: 0, b: 0 };
    let split = false;
    function draw() {
      const c = out.getContext('2d'), sd = src.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H), d = sd.data;
      const cf = (259 * (A.con + 255)) / (255 * (259 - A.con)), hr = new Uint32Array(256), hg = new Uint32Array(256), hb = new Uint32Array(256);
      for (let i = 0; i < d.length; i += 4) {
        if (split && ((i / 4) % W) < W / 2) { hr[d[i]]++; hg[d[i + 1]]++; hb[d[i + 2]]++; continue; }
        let r = d[i] + A.bri + A.r + A.temp, g = d[i + 1] + A.bri + A.g, b = d[i + 2] + A.bri + A.b - A.temp;
        r = cf * (r - 128) + 128; g = cf * (g - 128) + 128; b = cf * (b - 128) + 128;
        const l = 0.299 * r + 0.587 * g + 0.114 * b, s = 1 + A.sat / 100;
        r = l + (r - l) * s; g = l + (g - l) * s; b = l + (b - l) * s;
        d[i] = clamp(r, 0, 255); d[i + 1] = clamp(g, 0, 255); d[i + 2] = clamp(b, 0, 255);
        hr[d[i]]++; hg[d[i + 1]]++; hb[d[i + 2]]++;
      }
      c.putImageData(sd, 0, 0);
      if (split) { c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(W / 2, 0); c.lineTo(W / 2, H); c.stroke(); c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(8, 8, 60, 22); c.fillRect(W - 68, 8, 60, 22); c.fillStyle = '#fff'; c.font = '13px sans-serif'; c.textAlign = 'center'; c.fillText('ก่อน', 38, 24); c.fillText('หลัง', W - 38, 24); }
      const hc = hist.getContext('2d'), mx = Math.max(...hr, ...hg, ...hb) || 1;
      hc.clearRect(0, 0, 280, 110); hc.globalCompositeOperation = 'lighter';
      [[hr, 'rgba(255,60,60,.7)'], [hg, 'rgba(60,200,60,.7)'], [hb, 'rgba(70,110,255,.7)']].forEach(([a, col]) => { hc.fillStyle = col; for (let x = 0; x < 256; x++) { const v = Math.sqrt(a[x] / mx) * 105; hc.fillRect(x * 280 / 256, 110 - v, 1.2, v); } });
      hc.globalCompositeOperation = 'source-over';
    }
    const sl = h('div', { class: 'md-sliders' });
    const defs = [['ความสว่าง (Brightness)', 'bri', -100, 100], ['คอนทราสต์ (Contrast)', 'con', -100, 100], ['ความอิ่มสี (Saturation)', 'sat', -100, 100], ['อุณหภูมิสี (เย็น ↔ อุ่น)', 'temp', -50, 50], ['🔴 R (แดง)', 'r', -60, 60], ['🟢 G (เขียว)', 'g', -60, 60], ['🔵 B (น้ำเงิน)', 'b', -60, 60]];
    const ctrls = defs.map(([lab, k, mn, mx]) => { const s = slider(lab, mn, mx, 0, 1, v => { A[k] = v; draw(); }); sl.append(s); return [k, s]; });
    const setAll = o => { Object.assign(A, { bri: 0, con: 0, sat: 0, temp: 0, r: 0, g: 0, b: 0 }, o); ctrls.forEach(([k, s]) => s.set(A[k])); draw(); };
    const file = h('input', { type: 'file', accept: 'image/*', 'aria-label': 'เลือกภาพของตัวเอง' });
    loadUserImage(file, img => { const c = src.getContext('2d', { willReadFrequently: true }); const r = Math.max(W / img.width, H / img.height); c.drawImage(img, (W - img.width * r) / 2, (H - img.height * r) / 2, img.width * r, img.height * r); setAll({}); });
    const sp = h('input', { type: 'checkbox' }); sp.addEventListener('change', () => { split = sp.checked; draw(); });
    root.append(h('div', { class: 'viz-controls' }, ui.btn('✨ แก้ภาพหม่น (อัตโนมัติ)', () => setAll({ bri: 6, con: 28, sat: 22, temp: 8 }), 'primary'), ui.btn('🍂 โทนอบอุ่น', () => setAll({ temp: 28, sat: 15, con: 10 })), ui.btn('❄️ โทนเย็น', () => setAll({ temp: -28, b: 10 })), ui.btn('⚫ ขาวดำ', () => setAll({ sat: -100, con: 20 })), ui.btn('↺ รีเซ็ต', () => setAll({})),
      h('label', { class: 'lbl', style: 'display:inline-flex;gap:6px;align-items:center' }, sp, 'เทียบก่อน/หลัง'), h('label', { class: 'lbl' }, '📁 ใช้ภาพของตัวเอง: ', file)),
      h('div', { class: 'md-grid' }, out, h('div', null, sl, h('div', { class: 'pg-label' }, 'Histogram (การกระจายความสว่างของแต่ละสี)'), hist, ui.btn('⬇️ บันทึกภาพ PNG', () => download(out, 'adjusted.png')))));
    draw();
  });

  /* ---------------------------------------------------------
     10) ไดคัทพื้นหลัง (Chroma Key / Magic Wand)
     --------------------------------------------------------- */
  register('cutout', root => {
    card(root, 'ไดคัทจริง', 'ไดคัทพื้นหลังด้วยการเลือกสี (หลักการเดียวกับ Magic Wand / Chroma Key)');
    const W = 560, H = 315;
    const src = h('canvas', { width: W, height: H, class: 'md-canvas', style: 'cursor:crosshair', 'aria-label': 'ภาพต้นฉบับ คลิกเพื่อเลือกสีพื้นหลัง' }), out = h('canvas', { width: W, height: H, class: 'md-canvas', 'aria-label': 'ผลการไดคัท' });
    MD.drawProduct(src.getContext('2d', { willReadFrequently: true }), W, H, { bg: 'green' });
    let key = [25, 179, 74], tol = 60, feather = 25;
    const info = h('div', { class: 'md-info' });
    function draw() {
      const sd = src.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H), d = sd.data;
      let removed = 0;
      for (let i = 0; i < d.length; i += 4) {
        const dist = Math.hypot(d[i] - key[0], d[i + 1] - key[1], d[i + 2] - key[2]);
        const a = dist <= tol ? 0 : dist >= tol + feather ? 1 : (dist - tol) / feather;
        d[i + 3] = Math.round(a * 255); if (a < 0.5) removed++;
        if (a > 0 && a < 1 && key[1] > key[0] && key[1] > key[2]) d[i + 1] = Math.min(d[i + 1], (d[i] + d[i + 2]) / 2 + 30);
      }
      const c = out.getContext('2d'); MD.checker(c, W, H, 14);
      const tmp = document.createElement('canvas'); tmp.width = W; tmp.height = H; tmp.getContext('2d').putImageData(sd, 0, 0);
      c.drawImage(tmp, 0, 0); out._clean = tmp;
      info.innerHTML = `สีที่เลือกเป็นพื้นหลัง: <span style="display:inline-block;width:18px;height:18px;border-radius:4px;vertical-align:middle;background:rgb(${key})"></span> rgb(${key.join(', ')}) · ลบออก ${Math.round(removed / (W * H) * 100)}% ของภาพ`;
    }
    src.addEventListener('click', e => {
      const r = src.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) * W / r.width), y = Math.floor((e.clientY - r.top) * H / r.height);
      key = [...src.getContext('2d', { willReadFrequently: true }).getImageData(x, y, 1, 1).data.slice(0, 3)]; draw();
    });
    const file = h('input', { type: 'file', accept: 'image/*', 'aria-label': 'เลือกภาพของตัวเอง' });
    loadUserImage(file, img => { const c = src.getContext('2d', { willReadFrequently: true }); c.clearRect(0, 0, W, H); const r = Math.min(W / img.width, H / img.height); c.drawImage(img, (W - img.width * r) / 2, (H - img.height * r) / 2, img.width * r, img.height * r); key = [...c.getImageData(2, 2, 1, 1).data.slice(0, 3)]; draw(); });
    root.append(h('div', { class: 'viz-controls' }, slider('ค่าความคลาดเคลื่อนสี (Tolerance)', 0, 200, tol, 1, v => { tol = v; draw(); }), slider('ขอบนุ่ม (Feather)', 0, 80, feather, 1, v => { feather = v; draw(); }),
      ui.btn('⬇️ ดาวน์โหลด PNG โปร่งใส', () => download(out._clean, 'cutout.png'), 'primary'), h('label', { class: 'lbl' }, '📁 ภาพของตัวเอง: ', file)),
      h('div', { class: 'md-grid' }, h('div', null, h('div', { class: 'pg-label' }, 'ต้นฉบับ (คลิกที่พื้นหลังเพื่อเลือกสีที่จะลบ)'), src), h('div', null, h('div', { class: 'pg-label' }, 'ผลลัพธ์ (ลายตาราง = โปร่งใส)'), out)), info);
    draw();
  });

  /* ---------------------------------------------------------
     เสียง: ตัวช่วยสังเคราะห์และวาดคลื่นเสียง
     --------------------------------------------------------- */
  let actx = null;
  const AC = () => (actx = actx || new (window.AudioContext || window.webkitAudioContext)());
  MD.AC = AC;
  function synthVoice(sr, sec, opt = {}) {
    const n = Math.floor(sr * sec), d = new Float32Array(n);
    const syl = [[0.4, 1.1], [1.25, 1.9], [2.1, 2.6], [3.4, 4.2], [4.35, 5.0], [5.2, 5.9]];
    let ph = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      let env = 0;
      for (const [a, b] of syl) if (t >= a && t <= b) { const k = (t - a) / (b - a); env = Math.sin(Math.PI * k) * (0.55 + 0.45 * Math.sin(2 * Math.PI * 5 * t) ** 2); }
      const f0 = 150 + 30 * Math.sin(2 * Math.PI * 0.6 * t) + 15 * Math.sin(2 * Math.PI * 3 * t);
      ph += 2 * Math.PI * f0 / sr;
      let v = 0;
      for (let k = 1; k <= 12; k++) { const fk = f0 * k, form = Math.exp(-((fk - 700) ** 2) / 90000) + 0.6 * Math.exp(-((fk - 1200) ** 2) / 120000) + 0.3 * Math.exp(-((fk - 2600) ** 2) / 300000); v += Math.sin(ph * k) * form / k * 1.6; }
      d[i] = v * env * (opt.gain || 0.35) * (t > 3 ? 0.55 : 1);
      if (opt.noise) d[i] += (Math.random() * 2 - 1) * opt.noise + Math.sin(2 * Math.PI * 50 * t) * opt.noise * 0.8;
    }
    return d;
  }
  MD.synthVoice = synthVoice;
  function drawWave(cv, data, col = '#2a62d6', marks) {
    const c = cv.getContext('2d'), W = cv.width, H = cv.height;
    c.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--stage-bg') || '#fbfcfe'; c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(128,128,128,.35)'; c.beginPath(); c.moveTo(0, H / 2); c.lineTo(W, H / 2); c.stroke();
    [0.5, -0.5].forEach(v => { c.strokeStyle = 'rgba(128,128,128,.15)'; c.beginPath(); c.moveTo(0, H / 2 - v * H / 2); c.lineTo(W, H / 2 - v * H / 2); c.stroke(); });
    if (marks) marks.forEach(([a, b, fill]) => { c.fillStyle = fill; c.fillRect(a * W, 0, (b - a) * W, H); });
    const step = data.length / W;
    c.fillStyle = col;
    for (let x = 0; x < W; x++) {
      let mn = 1, mx = -1;
      for (let i = Math.floor(x * step); i < Math.floor((x + 1) * step); i++) { const v = data[i]; if (v < mn) mn = v; if (v > mx) mx = v; }
      c.fillRect(x, H / 2 - mx * H / 2, 1, Math.max(1, (mx - mn) * H / 2));
    }
  }
  MD.drawWave = drawWave;
  const peak = d => d.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  const dbfs = v => (v > 0 ? 20 * Math.log10(v) : -Infinity);
  function playBuf(data, sr) { const ctx = AC(); const b = ctx.createBuffer(1, data.length, sr); b.copyToChannel(data, 0); const s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.start(); return s; }

  /* ---------------------------------------------------------
     11) ห้องทดลองเสียง: อัด / ลดเสียงรบกวน / ปรับระดับ / ตัดช่วงเงียบ
     --------------------------------------------------------- */
  register('audiolab', root => {
    card(root, 'เสียงจริง', 'ห้องทดลองแต่งเสียงบรรยาย — Noise Reduction, Normalize, ตัดช่วงเงียบ');
    const sr = 22050;
    let orig = synthVoice(sr, 6.2, { noise: 0.04 }), cur = orig.slice(), playing = null;
    const cvA = h('canvas', { width: 900, height: 130, class: 'md-wave', 'aria-label': 'คลื่นเสียงต้นฉบับ' }), cvB = h('canvas', { width: 900, height: 130, class: 'md-wave', 'aria-label': 'คลื่นเสียงหลังแต่ง' });
    const info = h('div', { class: 'md-info' }), log = h('div', { class: 'md-tip' });
    const steps = [];
    function draw() {
      drawWave(cvA, orig, '#8592aa'); drawWave(cvB, cur, '#2a62d6');
      info.innerHTML = `ต้นฉบับ: ยาว ${(orig.length / sr).toFixed(1)} วินาที · ระดับสูงสุด ${dbfs(peak(orig)).toFixed(1)} dBFS &nbsp;→&nbsp; หลังแต่ง: ยาว <b>${(cur.length / sr).toFixed(1)}</b> วินาที · ระดับสูงสุด <b>${dbfs(peak(cur)).toFixed(1)} dBFS</b>`;
      log.textContent = steps.length ? 'ขั้นตอนที่ทำแล้ว: ' + steps.join(' → ') : 'ยังไม่ได้แต่งเสียง ลองกดปุ่มตามลำดับ ① → ② → ③ → ④';
    }
    const stop = () => { if (playing) { try { playing.stop(); } catch (e) { /* ended */ } playing = null; } };
    async function process(fn, name) { stop(); cur = await fn(cur); steps.push(name); draw(); }
    const offline = async (data, build) => {
      const oc = new OfflineAudioContext(1, data.length, sr), b = oc.createBuffer(1, data.length, sr); b.copyToChannel(data, 0);
      const s = oc.createBufferSource(); s.buffer = b; const last = build(oc, s); last.connect(oc.destination); s.start();
      return (await oc.startRendering()).getChannelData(0).slice();
    };
    const hum = d => offline(d, (oc, s) => { const hp = oc.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 90; s.connect(hp); const n1 = oc.createBiquadFilter(); n1.type = 'notch'; n1.frequency.value = 50; n1.Q.value = 10; hp.connect(n1); return n1; });
    const gate = async d => {
      const win = Math.floor(sr * 0.02), out = d.slice(), noiseFloor = (() => { let m = 1; for (let i = 0; i + win < d.length; i += win) { let s = 0; for (let j = 0; j < win; j++) s += d[i + j] ** 2; m = Math.min(m, Math.sqrt(s / win)); } return m; })();
      const th = Math.max(noiseFloor * 3, 0.015); let g = 1;
      for (let i = 0; i < d.length; i += win) { let s = 0; for (let j = 0; j < win && i + j < d.length; j++) s += d[i + j] ** 2; const rms = Math.sqrt(s / win), target = rms < th ? 0.06 : 1; for (let j = 0; j < win && i + j < d.length; j++) { g += (target - g) * 0.02; out[i + j] = d[i + j] * g; } }
      return out;
    };
    const comp = d => offline(d, (oc, s) => { const c = oc.createDynamicsCompressor(); c.threshold.value = -24; c.ratio.value = 4; c.attack.value = 0.005; c.release.value = 0.15; s.connect(c); return c; });
    const normalize = async d => { const p = peak(d) || 1, k = Math.pow(10, -1 / 20) / p; return d.map(v => v * k); };
    const trim = async d => {
      const win = Math.floor(sr * 0.02), keep = []; let silent = 0;
      for (let i = 0; i < d.length; i += win) { let s = 0; for (let j = 0; j < win && i + j < d.length; j++) s += d[i + j] ** 2; const loud = Math.sqrt(s / win) > 0.02; silent = loud ? 0 : silent + 1; if (loud || silent <= 12) keep.push(i); }
      while (keep.length && (() => { let s = 0; const i = keep[0]; for (let j = 0; j < win && i + j < d.length; j++) s += d[i + j] ** 2; return Math.sqrt(s / win) <= 0.02; })()) keep.shift();
      const out = new Float32Array(keep.length * win); keep.forEach((i, k) => out.set(d.subarray(i, Math.min(i + win, d.length)), k * win)); return out;
    };
    const recBtn = ui.btn('🎙️ อัดเสียงของตัวเอง (5 วินาที)', async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const ctx = AC(); await ctx.resume();
        const srcN = ctx.createMediaStreamSource(stream), proc = ctx.createScriptProcessor(4096, 1, 1), chunks = [];
        proc.onaudioprocess = e => chunks.push(new Float32Array(e.inputBuffer.getChannelData(0)));
        srcN.connect(proc); proc.connect(ctx.destination);
        recBtn.disabled = true; recBtn.textContent = '🔴 กำลังอัด... พูดได้เลย';
        setTimeout(() => {
          proc.disconnect(); srcN.disconnect(); stream.getTracks().forEach(t => t.stop());
          const all = new Float32Array(chunks.reduce((s, c) => s + c.length, 0)); let o = 0; chunks.forEach(c => { all.set(c, o); o += c.length; });
          const ratio = ctx.sampleRate / sr, ds = new Float32Array(Math.floor(all.length / ratio)); for (let i = 0; i < ds.length; i++) ds[i] = all[Math.floor(i * ratio)];
          orig = ds; cur = ds.slice(); steps.length = 0; draw();
          recBtn.disabled = false; recBtn.textContent = '🎙️ อัดเสียงของตัวเอง (5 วินาที)';
        }, 5000);
      } catch (e) { info.innerHTML = `<span class="no">ใช้ไมโครโฟนไม่ได้ (${esc(e.message)}) — ต้องอนุญาตการใช้ไมโครโฟน และเปิดเว็บผ่าน https</span>`; }
    });
    root.append(h('div', { class: 'viz-controls' }, ui.btn('▶ ฟังต้นฉบับ', () => { stop(); playing = playBuf(orig, sr); }), ui.btn('▶ ฟังหลังแต่ง', () => { stop(); playing = playBuf(cur, sr); }, 'primary'), ui.btn('⏹ หยุด', stop), recBtn,
      ui.btn('↺ เริ่มใหม่', () => { stop(); cur = orig.slice(); steps.length = 0; draw(); })),
      h('div', { class: 'viz-controls' }, ui.btn('① ตัดเสียงฮัม (High-pass + Notch 50Hz)', () => process(hum, 'ตัดเสียงฮัม')), ui.btn('② ลดเสียงรบกวน (Noise Gate)', () => process(gate, 'ลดเสียงรบกวน')), ui.btn('③ ตัดช่วงเงียบยาว', () => process(trim, 'ตัดช่วงเงียบ')),
        ui.btn('④ ปรับความสม่ำเสมอ (Compressor)', () => process(comp, 'Compressor')), ui.btn('⑤ Normalize -1 dB', () => process(normalize, 'Normalize'))),
      h('div', { style: 'padding:6px 16px 14px' }, h('div', { class: 'pg-label' }, 'ต้นฉบับ (เสียงบรรยายจำลอง + เสียงซ่าและเสียงฮัมจากไฟฟ้า)'), cvA, h('div', { class: 'pg-label' }, 'หลังแต่งเสียง'), cvB, info, log));
    draw();
  });

  /* ---------------------------------------------------------
     12) มิกเซอร์เสียงหลายแทร็ก + Ducking
     --------------------------------------------------------- */
  register('mixer', root => {
    card(root, 'เสียงจริง', 'ผสมเสียง (Audio Mixing): เสียงบรรยาย + เพลงประกอบ + Sound Effect');
    const sr = 22050, LEN = 8;
    const music = (() => {
      const n = sr * LEN, d = new Float32Array(n), chords = [[261.6, 329.6, 392], [220, 261.6, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7]];
      for (let i = 0; i < n; i++) {
        const t = i / sr, ch = chords[Math.floor(t / 2) % 4], beat = (t * 2) % 1;
        let v = 0; ch.forEach(f => { v += Math.sin(2 * Math.PI * f * t) * 0.12 + Math.sin(2 * Math.PI * f * 2 * t) * 0.03; });
        v *= 0.7 + 0.3 * Math.exp(-beat * 4);
        v += Math.sin(2 * Math.PI * ch[0] / 2 * t) * 0.18 * Math.exp(-beat * 6);
        d[i] = v * 0.6;
      }
      return d;
    })();
    const voice = (() => { const v = synthVoice(sr, LEN, { gain: 0.5 }); const out = new Float32Array(sr * LEN); out.set(v.subarray(0, out.length)); return out; })();
    const sfx = (() => { const d = new Float32Array(sr * LEN); [0.15, 6.4].forEach(at => { const s = Math.floor(at * sr); for (let i = 0; i < sr * 0.6; i++) { const t = i / sr; d[s + i] = (Math.sin(2 * Math.PI * 1318 * t) + 0.5 * Math.sin(2 * Math.PI * 1975 * t)) * Math.exp(-t * 7) * 0.35; } }); return d; })();
    const T = [{ name: '🎤 เสียงบรรยาย', d: voice, vol: 0.9, col: '#2a62d6' }, { name: '🎵 เพลงประกอบ', d: music, vol: 0.8, col: '#eb6834' }, { name: '🔔 Sound Effect', d: sfx, vol: 0.7, col: '#1baf7a' }];
    T.forEach(t => { t.mute = false; t.solo = false; });
    let duck = false, nodes = null, raf = 0, t0 = 0;
    const meter = h('div', { class: 'mx-meter' }, h('div')), clipL = h('span', { class: 'mx-clip' }, 'CLIP');
    const lanes = h('div', { class: 'mx-lanes' }), head = h('div', { class: 'mx-head' });
    const envVoice = (() => { const w = Math.floor(sr * 0.05), e = []; for (let i = 0; i < voice.length; i += w) { let s = 0; for (let j = 0; j < w && i + j < voice.length; j++) s += voice[i + j] ** 2; e.push(Math.sqrt(s / w) > 0.02 ? 1 : 0); } return e; })();
    const active = t => !t.mute && (!T.some(x => x.solo) || t.solo);
    function drawLanes() {
      lanes.innerHTML = '';
      T.forEach((t, i) => {
        const cv = h('canvas', { width: 700, height: 60, class: 'md-wave' }); drawWave(cv, t.d.map(v => v * t.vol), active(t) ? t.col : '#c7ccd6');
        const vol = h('input', { type: 'range', min: 0, max: 1.5, step: 0.05, value: t.vol, 'aria-label': `ระดับเสียง ${t.name}` });
        vol.addEventListener('input', () => { t.vol = +vol.value; if (nodes) nodes.g[i].gain.value = active(t) ? t.vol : 0; db.textContent = (t.vol ? (20 * Math.log10(t.vol)).toFixed(1) : '-∞') + ' dB'; });
        vol.addEventListener('change', drawLanes);
        const db = h('small', null, (t.vol ? (20 * Math.log10(t.vol)).toFixed(1) : '-∞') + ' dB');
        const m = ui.btn('M', () => { t.mute = !t.mute; apply(); drawLanes(); }, t.mute ? 'danger' : ''), s = ui.btn('S', () => { t.solo = !t.solo; apply(); drawLanes(); }, t.solo ? 'primary' : '');
        m.title = 'ปิดเสียงแทร็กนี้ (Mute)'; s.title = 'ฟังแทร็กนี้อย่างเดียว (Solo)';
        lanes.append(h('div', { class: 'mx-lane' }, h('div', { class: 'mx-ctl' }, h('b', null, t.name), h('div', null, m, ' ', s, ' ', db), vol), cv));
      });
      lanes.append(head);
    }
    function apply() { if (!nodes) return; T.forEach((t, i) => { nodes.g[i].gain.value = active(t) ? t.vol : 0; }); }
    function play() {
      stop();
      const ctx = AC(); ctx.resume();
      const master = ctx.createGain(), an = ctx.createAnalyser(); an.fftSize = 1024; master.connect(an); an.connect(ctx.destination);
      const g = T.map(t => { const b = ctx.createBuffer(1, t.d.length, sr); b.copyToChannel(t.d, 0); const s = ctx.createBufferSource(); s.buffer = b; const gn = ctx.createGain(); s.connect(gn); gn.connect(master); s.start(); t.src = s; return gn; });
      nodes = { g, an, ctx }; apply(); t0 = ctx.currentTime;
      const buf = new Float32Array(an.fftSize);
      const tick = () => {
        const el = ctx.currentTime - t0; if (el > LEN) return stop();
        head.style.left = `calc(170px + (100% - 170px) * ${el / LEN})`;
        if (duck && active(T[1])) { const on = envVoice[Math.floor(el / 0.05)] && active(T[0]); const target = (on ? 0.25 : 1) * T[1].vol; g[1].gain.value += (target - g[1].gain.value) * 0.15; }
        an.getFloatTimeDomainData(buf); const pk = buf.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
        meter.firstChild.style.width = Math.min(100, pk * 100) + '%'; meter.firstChild.style.background = pk > 0.99 ? 'var(--bad)' : pk > 0.7 ? 'var(--warn)' : 'var(--ok)'; clipL.style.opacity = pk > 0.99 ? 1 : 0.15;
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }
    function stop() { cancelAnimationFrame(raf); if (nodes) { T.forEach(t => { try { t.src.stop(); } catch (e) { /* ended */ } }); nodes = null; } meter.firstChild.style.width = '0'; }
    const dk = h('input', { type: 'checkbox' }); dk.addEventListener('change', () => { duck = dk.checked; if (!duck) apply(); });
    root.append(h('div', { class: 'viz-controls' }, ui.btn('▶ เล่นมิกซ์', play, 'primary'), ui.btn('⏹ หยุด', stop),
      h('label', { class: 'lbl', style: 'display:inline-flex;gap:6px;align-items:center' }, dk, 'Ducking (ลดเพลงอัตโนมัติเมื่อมีเสียงพูด)'),
      ui.btn('สูตรแนะนำ', () => { T[0].vol = 1; T[1].vol = 0.35; T[2].vol = 0.6; dk.checked = duck = true; drawLanes(); apply(); })),
      h('div', { style: 'padding:6px 16px 12px' }, lanes, h('div', { class: 'mx-out' }, h('b', null, 'Master Output'), meter, clipL), h('p', { class: 'md-tip' }, 'หลักการ: เสียงบรรยายต้องชัดที่สุด (ประมาณ -6 dB) เพลงประกอบเบากว่าเสียงพูด 12–18 dB และ Master ต้องไม่แตะสีแดง (Clipping = เสียงแตก)')));
    drawLanes();
  });
})();
