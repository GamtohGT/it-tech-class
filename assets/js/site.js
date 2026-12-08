/* =========================================================
   site.js — ส่วนควบคุมทั่วไปของเว็บไซต์
   ธีมมืด/สว่าง, ขนาดตัวอักษร, โหมดนำเสนอ, สารบัญ, แบบทดสอบ, โค้ด
   ========================================================= */
(function () {
  'use strict';
  const root = document.documentElement;
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ไม่เป็นไร */ } }
  };

  // ใช้ค่าที่ผู้ใช้เลือกไว้ก่อนหน้า
  const theme = store.get('itc-theme');
  if (theme) root.dataset.theme = theme;
  const fs = store.get('itc-fs');
  if (fs) root.classList.add(fs);

  /* ---------------------------------------------------------
     ตั้งค่าการส่งคะแนนแบบทดสอบ
     ใส่ URL ของ Google Apps Script Web App (ดูวิธีใน tools/quiz-to-sheet.gs)
     --------------------------------------------------------- */
  const QUIZ_ENDPOINT = 'https://script.google.com/macros/s/AKfycbxM7Sz5sexMJo70ZSOxxbr-gv7TIV2JL_58DnZaqFdRg_lBGUq9P4Uuqjfnom1u8fFhkg/exec';

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

  function sendQuiz(rec) {
    if (!QUIZ_ENDPOINT) return Promise.reject(new Error('no-endpoint'));
    // text/plain = simple request ไม่ต้องผ่าน CORS preflight; no-cors อ่านผลตอบกลับไม่ได้ แต่ข้อมูลถึงปลายทาง
    return fetch(QUIZ_ENDPOINT, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(rec) });
  }

  function initQuiz(quiz) {
    const qs = [...quiz.querySelectorAll('.q')];
    // ใช้รหัส unit-N ทั้งหน้าเนื้อหาและหน้าแบบทดสอบ (quiz-N.html) ให้ตรงกับผลที่เคยส่งไว้
    const m = location.pathname.match(/courses\/([^/]+)\/(?:unit|quiz)-([^/.]+)/);
    const course = m ? decodeURIComponent(m[1]) : '';
    const unitId = m ? 'unit-' + m[2] : location.pathname.split('/').pop().replace('.html', '');
    const unitTitle = ((document.querySelector('.hero h1') || document.querySelector('h1') || {}).textContent || document.title).trim();
    // ล็อก "ครั้งเดียวต่อนักเรียน" (ชั้นเรียน + เลขที่) เพื่อให้ห้องคอมพิวเตอร์ที่ใช้เครื่องร่วมกันทำได้ทุกคน
    const BASE = 'itc-quiz:' + course + '/' + unitId;
    const sKey = (no, cls) => BASE + ':' + String(cls).replace(/\s+/g, '').toLowerCase() + '#' + (parseInt(no, 10) || no);
    let KEY = BASE;
    let who = {};
    try { who = JSON.parse(sessionStorage.getItem('itc-student')) || {}; } catch (e) { who = {}; }

    // ----- ฟอร์มข้อมูลผู้ทำแบบทดสอบ -----
    const idBox = el('div', 'quiz-id no-print');
    idBox.innerHTML = `<h4>📝 กรอกข้อมูลก่อนเริ่มทำแบบทดสอบ</h4>
      <div class="quiz-id-grid">
        <label>ชื่อ-นามสกุล<input type="text" name="name" autocomplete="name" placeholder="เช่น สมชาย ใจดี"></label>
        <label>เลขที่ หรือ รหัส 3 ตัวท้าย<input type="text" name="no" inputmode="numeric" maxlength="3" placeholder="เช่น 7 หรือ 045"></label>
        <label>ชั้นเรียน<input type="text" name="cls" placeholder="เช่น ปวช.3/1 ทสท."></label>
      </div>
      <p class="quiz-err" role="alert"></p>
      <button type="button" class="btn primary quiz-start">▶ เริ่มทำแบบทดสอบ</button>
      <p class="quiz-note">⚠️ นักเรียนแต่ละคนทำแบบทดสอบได้ <b>ครั้งเดียว</b> เมื่อกดส่งคำตอบแล้วจะแก้ไขหรือทำใหม่ไม่ได้ ผลคะแนนจะส่งถึงอาจารย์โดยอัตโนมัติ</p>`;
    quiz.prepend(idBox);
    const inp = n => idBox.querySelector(`[name=${n}]`);
    inp('name').value = who.name || ''; inp('no').value = who.no || ''; inp('cls').value = who.cls || '';
    const err = idBox.querySelector('.quiz-err');

    // ----- ตัวเลือกของแต่ละข้อ (เลือกได้ เปลี่ยนได้จนกว่าจะส่ง) -----
    qs.forEach(q => {
      [...q.querySelectorAll('ol.opts > li')].forEach((li, i) => {
        const b = el('button', 'opt', `<span class="k">${'กขคง'[i] || i + 1}.</span><span>${li.innerHTML}</span>`);
        b.type = 'button';
        li.innerHTML = ''; li.append(b);
        b.addEventListener('click', () => {
          if (quiz.classList.contains('locked') || quiz.classList.contains('done')) return;
          q.querySelectorAll('.opt').forEach(o => o.classList.remove('sel'));
          b.classList.add('sel'); q.dataset.pick = i + 1;
          update();
        });
      });
    });

    const bar = el('div', 'quiz-score no-print');
    const txt = el('span');
    const submit = el('button', 'btn primary', '📨 ส่งคำตอบ');
    submit.type = 'button';
    bar.append(txt, submit);
    quiz.append(bar);
    const status = el('div', 'quiz-status no-print');
    quiz.append(status);

    function update() {
      if (quiz.classList.contains('done')) return;
      const n = qs.filter(q => q.dataset.pick).length;
      txt.textContent = quiz.classList.contains('locked') ? 'กรอกข้อมูลด้านบนแล้วกด "เริ่มทำแบบทดสอบ"' : `ตอบแล้ว ${n} / ${qs.length} ข้อ`;
      submit.disabled = quiz.classList.contains('locked') || n < qs.length;
    }

    function setStatus(rec) {
      status.className = 'quiz-status no-print ' + (rec.sent ? 'ok' : 'wait');
      status.textContent = rec.sent ? '✅ ส่งผลคะแนนถึงอาจารย์แล้ว'
        : QUIZ_ENDPOINT ? '⏳ ยังส่งผลคะแนนไม่สำเร็จ (อินเทอร์เน็ตขัดข้อง) — ระบบจะส่งให้อีกครั้งเมื่อเปิดหน้านี้ขณะออนไลน์'
          : '⏳ บันทึกผลไว้ในเครื่องแล้ว — รอระบบส่งคะแนนของอาจารย์ (จะส่งให้อัตโนมัติเมื่อเปิดหน้านี้อีกครั้ง)';
    }

    function showResult(rec) {
      quiz.classList.remove('locked'); quiz.classList.add('done');
      idBox.innerHTML = `<h4>👤 ผู้ทำแบบทดสอบ</h4><p class="quiz-who"><b>${esc(rec.name)}</b> · เลขที่ ${esc(rec.no)} · ${esc(rec.cls)}<br><small>ส่งเมื่อ ${esc(new Date(rec.time).toLocaleString('th-TH'))}</small></p>`;
      qs.forEach((q, k) => {
        const ans = +q.dataset.a, pick = rec.answers[k];
        q.classList.add('answered');
        q.querySelectorAll('.opt').forEach((o, i) => {
          o.disabled = true; o.classList.remove('sel');
          if (i + 1 === ans) o.classList.add('right');
          else if (i + 1 === pick) o.classList.add('wrong');
        });
      });
      const r = rec.score, t = rec.total;
      txt.textContent = `ได้ ${r} / ${t} คะแนน ${r === t ? '🏆 ยอดเยี่ยม!' : r >= t * 0.7 ? '👍 ดีมาก' : '📖 ทบทวนเนื้อหาอีกครั้งนะ'}`;
      submit.remove();
      setStatus(rec);
    }

    function deliver(rec) {
      if (rec.sent) return;
      sendQuiz(rec).then(() => { rec.sent = true; store.set(KEY, JSON.stringify(rec)); setStatus(rec); })
        .catch(() => setStatus(rec));
    }

    idBox.querySelector('.quiz-start').addEventListener('click', () => {
      const name = inp('name').value.trim().replace(/\s+/g, ' ');
      const no = inp('no').value.trim();
      const cls = inp('cls').value.trim().replace(/\s+/g, ' ');
      const bad = [];
      if (name.split(' ').length < 2) bad.push('ชื่อและนามสกุล (เว้นวรรคระหว่างชื่อกับนามสกุล)');
      if (!/^\d{1,3}$/.test(no)) bad.push('เลขที่หรือรหัส 3 ตัวท้าย (ตัวเลข 1–3 หลัก)');
      if (cls.length < 3) bad.push('ชั้นเรียน');
      if (bad.length) { err.textContent = 'กรุณากรอก ' + bad.join(', '); return; }
      err.textContent = '';
      who = { name, no, cls };
      try { sessionStorage.setItem('itc-student', JSON.stringify(who)); } catch (e) { /* ignore */ }
      KEY = sKey(no, cls);
      let saved = null;
      try { saved = JSON.parse(store.get(KEY)); } catch (e) { saved = null; }
      if (!saved) {   // ผลที่บันทึกแบบเดิม (หนึ่งผลต่อเครื่อง)
        try { const old = JSON.parse(store.get(BASE)); if (old && sKey(old.no, old.cls) === KEY) saved = old; } catch (e) { /* ignore */ }
      }
      if (saved && Array.isArray(saved.answers)) {   // คนนี้เคยส่งแล้ว: แสดงผลเดิม ห้ามทำซ้ำ
        store.set(KEY, JSON.stringify(saved));
        showResult(saved);
        deliver(saved);
        return;
      }
      idBox.querySelectorAll('input').forEach(i => { i.disabled = true; });
      idBox.querySelector('.quiz-start').remove();
      quiz.classList.remove('locked');
      update();
      qs[0].scrollIntoView({ behavior: 'smooth', block: 'center' });
    });

    submit.addEventListener('click', () => {
      if (!confirm('ยืนยันการส่งคำตอบ?\nเมื่อส่งแล้วจะแก้ไขหรือทำใหม่ไม่ได้')) return;
      const answers = qs.map(q => +q.dataset.pick || 0);
      const score = qs.filter((q, k) => answers[k] === +q.dataset.a).length;
      const rec = {
        course, unit: unitId, unitTitle, name: who.name, no: who.no, cls: who.cls,
        score, total: qs.length, answers, answerText: answers.map(a => 'กขคง'[a - 1] || '-').join(''),
        page: location.href.split('#')[0], time: new Date().toISOString(), sent: false
      };
      store.set(KEY, JSON.stringify(rec));
      showResult(rec);
      deliver(rec);
    });

    quiz.classList.add('locked');
    update();
    // ส่งผลที่ค้างอยู่ (เช่น อินเทอร์เน็ตหลุดตอนส่ง) ของทุกคนที่เคยทำหน่วยนี้ในเครื่องนี้
    try {
      Object.keys(localStorage).filter(k => k === BASE || k.indexOf(BASE + ':') === 0).forEach(k => {
        const r = JSON.parse(localStorage.getItem(k));
        if (r && Array.isArray(r.answers) && !r.sent) {
          sendQuiz(r).then(() => { r.sent = true; localStorage.setItem(k, JSON.stringify(r)); }).catch(() => { /* ลองใหม่ครั้งหน้า */ });
        }
      });
    } catch (e) { /* ignore */ }
  }

  document.addEventListener('DOMContentLoaded', () => {
    // ---------- ปุ่มบนแถบด้านบน ----------
    const $ = s => document.querySelector(s);
    const themeBtn = $('#btn-theme');
    const isDark = () => root.dataset.theme === 'dark' || (!root.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches);
    const syncTheme = () => { if (themeBtn) themeBtn.textContent = isDark() ? '☀️' : '🌙'; };
    syncTheme();
    themeBtn && themeBtn.addEventListener('click', () => {
      root.dataset.theme = isDark() ? 'light' : 'dark';
      store.set('itc-theme', root.dataset.theme);
      syncTheme();
    });
    const fsBtn = $('#btn-font');
    fsBtn && fsBtn.addEventListener('click', () => {
      const order = ['', 'fs-1', 'fs-2'];
      const cur = order.findIndex(c => c && root.classList.contains(c));
      const next = order[(Math.max(cur, 0) + (cur === -1 ? 1 : 1)) % order.length];
      order.forEach(c => c && root.classList.remove(c));
      if (next) root.classList.add(next);
      store.set('itc-fs', next);
    });
    const presentBtn = $('#btn-present');
    presentBtn && presentBtn.addEventListener('click', () => {
      root.classList.toggle('present');
      presentBtn.classList.toggle('on');
    });
    const menuBtn = $('#btn-menu');
    menuBtn && menuBtn.addEventListener('click', () => root.classList.toggle('toc-open'));

    // ---------- สร้างสารบัญอัตโนมัติจากหัวข้อ ----------
    const toc = $('#toc-list');
    const content = $('.content');
    if (toc && content) {
      const heads = content.querySelectorAll('h2, h3');
      let n = 0;
      heads.forEach(hd => {
        if (hd.closest('.viz, .quiz, .lab, .card')) return;
        if (!hd.id) hd.id = 'sec-' + (++n);
        const a = document.createElement('a');
        a.href = '#' + hd.id;
        a.textContent = hd.dataset.toc || hd.textContent;
        a.className = hd.tagName === 'H3' ? 'l3' : 'l2';
        a.addEventListener('click', () => root.classList.remove('toc-open'));
        toc.append(a);
      });
      const links = [...toc.querySelectorAll('a')];
      const map = new Map(links.map(a => [a.getAttribute('href').slice(1), a]));
      const obs = new IntersectionObserver(entries => {
        entries.forEach(e => {
          if (e.isIntersecting) {
            links.forEach(l => l.classList.remove('on'));
            const a = map.get(e.target.id);
            if (a) { a.classList.add('on'); a.scrollIntoView({ block: 'nearest' }); }
          }
        });
      }, { rootMargin: '-70px 0px -70% 0px' });
      heads.forEach(hd => map.has(hd.id) && obs.observe(hd));
    }

    // ---------- เขียนโค้ดตัวอย่างใน <textarea class="code-src" data-lang="..."> ได้โดยไม่ต้องแปลง < > ----------
    document.querySelectorAll('textarea.code-src').forEach(t => {
      const pre = document.createElement('pre');
      pre.className = 'code';
      pre.dataset.lang = t.dataset.lang || 'php';
      const c = document.createElement('code');
      c.textContent = t.value;
      pre.append(c);
      t.replaceWith(pre);
    });

    // ---------- ไฮไลต์โค้ดและปุ่มคัดลอก ----------
    document.querySelectorAll('pre.code').forEach(pre => {
      const code = pre.querySelector('code') || pre;
      const raw = code.textContent.replace(/^\n/, '').replace(/\s+$/, '');
      const lang = pre.dataset.lang || 'python';
      code.innerHTML = DSA.hlCode(raw, lang);
      const tag = document.createElement('span');
      tag.className = 'lang'; tag.textContent = lang;
      const btn = document.createElement('button');
      btn.className = 'copy'; btn.type = 'button'; btn.textContent = 'คัดลอก';
      btn.addEventListener('click', () => {
        const done = () => { btn.textContent = 'คัดลอกแล้ว ✓'; setTimeout(() => (btn.textContent = 'คัดลอก'), 1500); };
        if (navigator.clipboard) navigator.clipboard.writeText(raw).then(done, () => fallback(raw, done));
        else fallback(raw, done);
      });
      pre.append(tag, btn);
      const L = DSA.LANGS[lang];
      if (L && L.thai) {
        // ปุ่มแปลโค้ดเป็นภาษาไทย (แสดงคำอธิบายไทย พร้อมโค้ดเดิมตัวจาง ๆ ด้านล่าง)
        const tb = document.createElement('button');
        tb.className = 'thai-btn'; tb.type = 'button'; tb.textContent = '🇹🇭 แปลเป็นภาษาไทย';
        const pyHtml = code.innerHTML;
        const thaiHtml = raw.split('\n').map(l => {
          if (!l.trim()) return '<span class="tl"> </span>';
          return `<span class="tl">${DSA.esc(L.thai(l))}<span class="py">${DSA.esc(l)}</span></span>`;
        }).join('');
        tb.addEventListener('click', () => {
          const on = pre.classList.toggle('thai-on');
          code.innerHTML = on ? thaiHtml : pyHtml;
          tb.textContent = on ? '💻 ดูโค้ดจริง' : '🇹🇭 แปลเป็นภาษาไทย';
        });
        pre.classList.add('has-thai');
        pre.append(tb);
      }
    });
    function fallback(text, done) {
      const ta = document.createElement('textarea');
      ta.value = text; document.body.append(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { /* ignore */ }
      ta.remove();
    }

    // ---------- แบบทดสอบ (ส่งคะแนนให้อาจารย์ ทำได้ครั้งเดียว) ----------
    document.querySelectorAll('.quiz').forEach(quiz => initQuiz(quiz));

    // ---------- เริ่มแอนิเมชันทั้งหมดในหน้า ----------
    if (window.DSA) DSA.initAll();
  });
})();
