/* =========================================================
   lock.js — ล็อกรายวิชาและหน่วยการเรียนด้วยรหัส
   หน้าเว็บที่เผยแพร่ถูกเข้ารหัส (AES-GCM, กุญแจจาก PBKDF2-SHA256) โดย tools/build_site.py
   - หน้าที่ยังล็อก: แสดงช่องกรอกรหัส แล้วถอดรหัสเป็นหน้าเว็บจริง
   - หน้าที่เปิดแล้ว: ถอดรหัสไฟล์ PDF ตอนดาวน์โหลด แสดงสถานะ 🔒 และปุ่มล็อกเครื่อง
   ========================================================= */
(function () {
  'use strict';
  var ITER = 150000;
  var enc = new TextEncoder();
  var norm = function (s) { return String(s || '').toUpperCase().replace(/[\s-]/g, ''); };
  var b64 = function (s) { var bin = atob(s), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; };

  // รหัสจำไว้ใน sessionStorage (หายเมื่อปิดเบราว์เซอร์) หรือ localStorage ถ้าเลือก "จำรหัสในเครื่องนี้"
  var codes = {
    key: function (course, unit) { return 'itc-code:' + course + (unit != null ? ':' + unit : ''); },
    get: function (course, unit) {
      var k = this.key(course, unit);
      try { return sessionStorage.getItem(k) || localStorage.getItem(k) || ''; } catch (e) { return ''; }
    },
    set: function (course, unit, v, remember) {
      var k = this.key(course, unit);
      try { sessionStorage.setItem(k, v); if (remember) localStorage.setItem(k, v); } catch (e) { /* ignore */ }
    },
    clearCourse: function (course) {
      [sessionStorage, localStorage].forEach(function (st) {
        try { Object.keys(st).forEach(function (k) { if (k === 'itc-code:' + course || k.indexOf('itc-code:' + course + ':') === 0) st.removeItem(k); }); } catch (e) { /* ignore */ }
      });
    }
  };

  function deriveKey(password, salt) {
    return crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']).then(function (base) {
      return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt, iterations: ITER, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    });
  }
  function decrypt(password, salt, iv, data) {
    return deriveKey(password, salt).then(function (key) { return crypto.subtle.decrypt({ name: 'AES-GCM', iv: iv }, key, data); });
  }
  function decryptBlob(password, blob) { return decrypt(password, b64(blob.s), b64(blob.i), b64(blob.d)); }
  var unitPass = function (cc, uc) { return norm(cc) + ':' + norm(uc); };

  try { var th = localStorage.getItem('itc-theme'); if (th) document.documentElement.dataset.theme = th; } catch (e) { /* ignore */ }

  var payloadEl = document.getElementById('itc-payload');
  if (payloadEl) lockScreen(JSON.parse(payloadEl.textContent));
  else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', unlockedPage);
  else unlockedPage();

  /* ---------------- หน้าที่ยังล็อก ---------------- */
  function lockScreen(P) {
    var box = document.getElementById('itc-lock');
    var form = box.querySelector('form');
    var isUnit = P.kind === 'unit';

    function open(html) {
      document.open();
      document.write(new TextDecoder().decode(html));
      document.close();
    }

    function tryCodes(cc, uc) {
      return decryptBlob(isUnit ? unitPass(cc, uc) : norm(cc), P.enc);
    }

    // เคยกรอกรหัสไว้แล้ว: เปิดให้อัตโนมัติ
    var cc0 = codes.get(P.course), uc0 = isUnit ? codes.get(P.course, P.unit) : '';
    if (cc0 && (!isUnit || uc0)) {
      box.classList.add('busy');
      tryCodes(cc0, uc0).then(open).catch(function () { box.classList.remove('busy'); build(); });
    } else build();

    function build() {
      var needCourse = !cc0 || !isUnit;
      var html = '';
      if (needCourse) html += '<label>รหัสรายวิชา<input name="cc" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="รหัสจากอาจารย์ประจำวิชา"></label>';
      if (isUnit) html += '<label>รหัสหน่วยที่ ' + P.unit + '<input name="uc" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="อาจารย์จะบอกเมื่อถึงหน่วยนี้"></label>';
      html += '<label class="lock-remember"><input type="checkbox" name="rem"><span>จำรหัสในเครื่องนี้<small>เลือกเฉพาะเครื่องส่วนตัว ห้ามเลือกในห้องคอมพิวเตอร์</small></span></label>'
        + '<p class="lock-err" role="alert"></p><button class="btn primary" type="submit">🔓 เปิดเนื้อหา</button>';
      form.innerHTML = html;
      var first = form.querySelector('input');
      if (first) first.focus();
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var err = form.querySelector('.lock-err');
      var ccIn = form.querySelector('[name=cc]'), ucIn = form.querySelector('[name=uc]');
      var cc = ccIn ? norm(ccIn.value) : cc0, uc = ucIn ? norm(ucIn.value) : '';
      var rem = form.querySelector('[name=rem]').checked;
      if (!cc || (isUnit && !uc)) { err.textContent = 'กรุณากรอกรหัสให้ครบ'; return; }
      err.textContent = ''; box.classList.add('busy');
      // ตรวจรหัสรายวิชาก่อน เพื่อบอกได้ว่ารหัสไหนผิด
      var check = isUnit ? decryptBlob(cc, P.check).then(function () { return true; }, function () { return false; }) : Promise.resolve(true);
      check.then(function (courseOk) {
        if (!courseOk) throw new Error('course');
        return tryCodes(cc, uc).catch(function () { throw new Error(isUnit ? 'unit' : 'course'); });
      }).then(function (html) {
        codes.set(P.course, null, cc, rem);
        if (isUnit) codes.set(P.course, P.unit, uc, rem);
        open(html);
      }).catch(function (ex) {
        box.classList.remove('busy');
        if (ex.message === 'course') { err.textContent = '❌ รหัสรายวิชาไม่ถูกต้อง'; if (!ccIn) { cc0 = ''; build(); form.querySelector('.lock-err').textContent = '❌ รหัสรายวิชาที่จำไว้ใช้ไม่ได้แล้ว กรุณากรอกใหม่'; } }
        else if (ex.message === 'unit') err.textContent = '❌ รหัสหน่วยไม่ถูกต้อง หรืออาจารย์ยังไม่เปิดหน่วยนี้';
        else err.textContent = '❌ เบราว์เซอร์นี้ถอดรหัสไม่ได้ ลองใช้ Chrome, Edge หรือ Safari รุ่นใหม่';
      });
    });
  }

  /* ---------------- หน้าที่เปิดแล้ว ---------------- */
  function unlockedPage() {
    var m = location.pathname.match(/courses\/([^/]+)\//);
    if (!m) return;
    var course = decodeURIComponent(m[1]);

    // ปุ่มล็อกเครื่อง (สำหรับเครื่องที่ใช้ร่วมกัน)
    var actions = document.querySelector('.top-actions');
    if (actions && !document.getElementById('btn-lock')) {
      var lb = document.createElement('button');
      lb.className = 'icon-btn'; lb.id = 'btn-lock'; lb.type = 'button';
      lb.title = 'ล็อกรายวิชานี้ในเครื่องนี้ (ลบรหัสที่จำไว้)'; lb.textContent = '🔒';
      lb.addEventListener('click', function () {
        if (!confirm('ล็อกรายวิชานี้และลบรหัสที่จำไว้ในเครื่องนี้?\nครั้งต่อไปต้องกรอกรหัสใหม่')) return;
        codes.clearCourse(course);
        location.href = location.pathname.replace(/[^/]*$/, 'index.html');
      });
      actions.prepend(lb);
    }

    // แสดง 🔒 ที่ลิงก์ของหน่วยที่ยังไม่ได้กรอกรหัสในเครื่องนี้
    document.querySelectorAll('a[href]').forEach(function (a) {
      var h = a.getAttribute('href'), u = h.match(/^(?:unit|quiz)-(\w+)\.html$/) || h.match(/-unit-(\w+)\.pdf$/);
      if (u && !codes.get(course, u[1]) && !a.querySelector('.lock-badge')) {
        var s = document.createElement('span'); s.className = 'lock-badge'; s.textContent = '🔒'; s.title = 'ต้องใช้รหัสหน่วยจากอาจารย์';
        a.append(s);
      }
    });

    // ดาวน์โหลด PDF: ไฟล์บนเว็บเป็น .pdf.enc ต้องถอดรหัสก่อน
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href$=".pdf"]');
      if (!a || !/(^|\/)docs\//.test(a.getAttribute('href'))) return;
      e.preventDefault();
      var href = a.getAttribute('href');
      var u = href.match(/-unit-(\w+)\.pdf$/);
      var cc = codes.get(course), uc = u ? codes.get(course, u[1]) : '';
      if (!cc || (u && !uc)) { alert('ต้องปลดล็อกหน่วยที่ ' + u[1] + ' ด้วยรหัสจากอาจารย์ก่อน จึงจะดาวน์โหลดเอกสารของหน่วยนี้ได้'); return; }
      if (a.dataset.busy) return;
      a.dataset.busy = '1';
      var old = a.style.opacity; a.style.opacity = '.6';
      fetch(href + '.enc').then(function (r) { if (!r.ok) throw new Error('fetch'); return r.arrayBuffer(); }).then(function (buf) {
        var b = new Uint8Array(buf);
        return decrypt(u ? unitPass(cc, uc) : norm(cc), b.slice(0, 16), b.slice(16, 28), b.slice(28));
      }).then(function (pdf) {
        var url = URL.createObjectURL(new Blob([pdf], { type: 'application/pdf' }));
        var d = document.createElement('a');
        d.href = url; d.download = a.getAttribute('download') || href.split('/').pop();
        document.body.append(d); d.click(); d.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
      }).catch(function () {
        alert('ดาวน์โหลดเอกสารไม่สำเร็จ ลองใหม่อีกครั้ง (ต้องเปิดผ่านเว็บไซต์และเชื่อมต่ออินเทอร์เน็ต)');
      }).then(function () { delete a.dataset.busy; a.style.opacity = old; });
    });
  }
})();
