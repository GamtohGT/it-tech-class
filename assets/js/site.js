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

    // ---------- แบบทดสอบ ----------
    document.querySelectorAll('.quiz').forEach(quiz => {
      const qs = [...quiz.querySelectorAll('.q')];
      const score = document.createElement('div');
      score.className = 'quiz-score';
      const txt = document.createElement('span');
      const reset = document.createElement('button');
      reset.className = 'btn'; reset.type = 'button'; reset.textContent = 'ทำใหม่';
      score.append(txt, reset);
      quiz.append(score);
      const update = () => {
        const answered = qs.filter(q => q.classList.contains('answered')).length;
        const right = qs.filter(q => q.dataset.result === '1').length;
        txt.textContent = answered === qs.length
          ? `ทำครบแล้ว! ได้ ${right} / ${qs.length} คะแนน ${right === qs.length ? '🏆 ยอดเยี่ยม!' : right >= qs.length * 0.7 ? '👍 ดีมาก' : '📖 ลองทบทวนอีกครั้งนะ'}`
          : `ตอบแล้ว ${answered} / ${qs.length} ข้อ — ถูก ${right} ข้อ`;
      };
      qs.forEach(q => {
        const ans = +q.dataset.a;
        const items = [...q.querySelectorAll('ol.opts > li')];
        items.forEach((li, i) => {
          const b = document.createElement('button');
          b.type = 'button'; b.className = 'opt';
          b.innerHTML = `<span class="k">${'กขคง'[i] || i + 1}.</span><span>${li.innerHTML}</span>`;
          li.innerHTML = ''; li.append(b);
          b.addEventListener('click', () => {
            if (q.classList.contains('answered')) return;
            q.classList.add('answered');
            q.dataset.result = i + 1 === ans ? '1' : '0';
            q.querySelectorAll('.opt').forEach((o, k) => { o.disabled = true; if (k + 1 === ans) o.classList.add('right'); });
            if (i + 1 !== ans) b.classList.add('wrong');
            update();
          });
        });
      });
      reset.addEventListener('click', () => {
        qs.forEach(q => {
          q.classList.remove('answered'); delete q.dataset.result;
          q.querySelectorAll('.opt').forEach(o => { o.disabled = false; o.classList.remove('right', 'wrong'); });
        });
        update();
      });
      update();
    });

    // ---------- เริ่มแอนิเมชันทั้งหมดในหน้า ----------
    if (window.DSA) DSA.initAll();
  });
})();
