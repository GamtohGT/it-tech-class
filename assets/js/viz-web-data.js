/* =========================================================
   viz-web-data.js — ฟอร์ม การตรวจสอบข้อมูล และฐานข้อมูล
   formsubmit | upload | xss | regex | sql | crud | sqli
   ========================================================= */
(function () {
  'use strict';
  const { Player, ui, h, register, esc } = DSA;
  const card = (root, badge, title) => {
    root.classList.add('viz');
    root.prepend(h('div', { class: 'viz-head' }, h('span', { class: 'viz-badge' }, badge), h('span', { class: 'viz-title' }, title)));
  };

  /* ---------------------------------------------------------
     1) การส่งข้อมูลจากฟอร์ม GET vs POST
     --------------------------------------------------------- */
  register('formsubmit', root => {
    const P = new Player(root, { w: 860, h: 300, title: 'การส่งข้อมูลจากฟอร์มด้วย GET และ POST', stacked: true, side: true, sideTitle: 'คำขอ HTTP และตัวแปรใน PHP', noVars: true, codeLang: 'php', codeTitle: 'save.php', legend: [['new', 'ข้อมูลที่ส่ง'], ['act', 'ส่วนที่กำลังทำงาน']] });
    const inName = ui.input('ชื่อ', 110, 'สมชาย'), inEmail = ui.input('อีเมล', 170, 'somchai@mail.com'), inPass = ui.input('รหัสผ่าน', 100, '1234');
    inPass.type = 'password';
    let method = 'get';
    const sel = ui.select([['get', 'method="get"'], ['post', 'method="post"']], v => { method = v; idle(); }, method);
    const scene = (o) => ({
      nodes: [
        { id: 'br', x: 170, y: 160, w: 300, h: 260, shape: 'area', text: '🌐 เบราว์เซอร์', cls: o.act === 'br' ? 'act' : '' },
        { id: 'url', x: 170, y: 82, w: 280, h: 30, text: o.url, cls: 'sm th ' + (o.urlCls || '') },
        { id: 'form', x: 170, y: 175, w: 240, h: 110, text: o.formText || '📝 ฟอร์มสมัครสมาชิก', cls: 'th ' + (o.formCls || '') },
        { id: 'sv', x: 680, y: 160, w: 300, h: 260, shape: 'area', text: '🖥️ เซิร์ฟเวอร์: save.php', cls: o.act === 'sv' ? 'act' : '' },
        { id: 'arr', x: 680, y: 175, w: 250, h: 110, text: o.arrText || (method === 'get' ? '$_GET = [ ]' : '$_POST = [ ]'), cls: 'th sm ' + (o.arrCls || 'slot') }
      ].concat(o.pkt ? [{ id: 'pkt', x: o.pkt, y: 268, w: 200, h: 34, text: o.pktText, cls: 'new th sm', enter: { x: o.from } }] : []),
      edges: [{ id: 'net', from: 'br', to: 'sv', dir: false, cls: 'thin dash' }]
    });
    const CODE = () => ['<?php', `$name = $_${method.toUpperCase()}["name"] ?? "";`, `$email = $_${method.toUpperCase()}["email"] ?? "";`, 'echo "<p>สวัสดี " . htmlspecialchars($name) . "</p>";'];
    const idle = () => { P.setCode(CODE()); P.still(Object.assign(scene({ url: 'site.local/register.html' }), { msg: 'กรอกข้อมูล เลือกวิธีส่ง (method) แล้วกด <b>ส่งฟอร์ม</b> — สังเกตแถบ URL และตำแหน่งของข้อมูล', side: '' })); };
    function run() {
      P.setCode(CODE());
      const d = { name: inName.value, email: inEmail.value, password: inPass.value };
      const qs = Object.entries(d).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
      const G = method === 'get', M = G ? '$_GET' : '$_POST';
      const arrText = `${M}["name"] = "${d.name}" …`;
      const req = G ? `GET /save.php?${qs} HTTP/1.1\nHost: site.local` : `POST /save.php HTTP/1.1\nHost: site.local\nContent-Type: application/x-www-form-urlencoded\n\n${qs}`;
      const side = (s2) => `<div class="cap">คำขอ (Request)</div><div class="term">${esc(req)}</div>` + (s2 ? `<div class="cap" style="margin-top:8px">ตัวแปร ${M} ใน PHP</div><table>${Object.entries(d).map(([k, v]) => `<tr><td>"${esc(k)}"</td><td>"${esc(v)}"</td></tr>`).join('')}</table>` : '');
      const short = t => (t.length > 34 ? t.slice(0, 33) + '…' : t);
      const url1 = 'site.local/register.html', url2 = short(G ? `save.php?${Object.entries(d).map(([k, v]) => `${k}=${v}`).join('&')}` : 'site.local/save.php');
      const F = [];
      F.push(Object.assign(scene({ url: url1, act: 'br', formCls: 'act', formText: `📝 ชื่อ: ${d.name}` }), { msg: 'ผู้ใช้กรอกข้อมูลแล้วกดปุ่ม <b>ส่ง (submit)</b>', side: '' }));
      F.push(Object.assign(scene({ url: url2, urlCls: G ? 'err' : '', act: 'br', pkt: 170, from: 170, pktText: G ? '📨 ข้อมูลอยู่ใน URL' : '📨 ข้อมูลอยู่ในเนื้อหาคำขอ' }), {
        msg: G ? '<b>GET</b>: ข้อมูลถูกนำไปต่อท้าย URL หลังเครื่องหมาย <code>?</code> — <b>มองเห็นได้ ติดอยู่ในประวัติ และรหัสผ่านก็โผล่ใน URL!</b>' : '<b>POST</b>: ข้อมูลถูกใส่ไว้ใน <b>เนื้อหา (body)</b> ของคำขอ — ไม่แสดงใน URL เหมาะกับข้อมูลส่วนตัวและข้อมูลจำนวนมาก',
        side: side(false), tone: G ? 'err' : undefined
      }));
      F.push(Object.assign(scene({ url: url2, urlCls: G ? 'err' : '', pkt: 680, from: 170, pktText: '📨 HTTP Request' }), { msg: 'คำขอเดินทางไปถึง save.php', side: side(false) }));
      F.push(Object.assign(scene({ url: url2, urlCls: G ? 'err' : '', act: 'sv', arrText, arrCls: 'done' }), { msg: `PHP แยกข้อมูลใส่ตัวแปรโกลบอล <b>${M}</b> ให้อัตโนมัติ (เป็นอาร์เรย์แบบมีคีย์ ชื่อคีย์ตรงกับ name ของช่องกรอก)`, side: side(true), line: [2, 3] }));
      F.push(Object.assign(scene({ url: url2, urlCls: G ? 'err' : '', act: 'sv', arrText, arrCls: 'done' }), { msg: 'นำค่าไปใช้งาน — ก่อนแสดงผลต้องผ่าน <code>htmlspecialchars()</code> เพื่อความปลอดภัย', side: side(true), line: 4, tone: 'ok' }));
      P.load(F);
    }
    P.controls.append(ui.group(ui.label('ชื่อ'), inName), ui.group(ui.label('อีเมล'), inEmail), ui.group(ui.label('รหัสผ่าน'), inPass), ui.sep(), sel, ui.btn('▶ ส่งฟอร์ม', run, 'primary'));
    idle();
  });

  /* ---------------------------------------------------------
     2) ตรวจสอบไฟล์อัปโหลด
     --------------------------------------------------------- */
  register('upload', root => {
    const P = new Player(root, { w: 860, h: 300, title: 'ขั้นตอนตรวจสอบไฟล์ที่อัปโหลดอย่างปลอดภัย', stacked: true, noVars: true, codeLang: 'php', codeTitle: 'upload.php', legend: [['act', 'กำลังตรวจสอบ'], ['done', 'ผ่าน'], ['err', 'ไม่ผ่าน']] });
    const FILES = [
      { name: 'รูปโปรไฟล์.jpg', size: 850, type: 'image/jpeg' },
      { name: 'ภาพวิว.png', size: 6400, type: 'image/png' },
      { name: 'รายงาน.pdf', size: 1200, type: 'application/pdf' },
      { name: 'shell.php', size: 3, type: 'application/x-php' },
      { name: 'cat.jpg.php', size: 4, type: 'application/x-php' },
      { name: 'ปลอม.jpg', size: 20, type: 'text/x-php' }
    ];
    const sel = ui.select(FILES.map((f, i) => [i, `${f.name} (${f.size >= 1000 ? (f.size / 1000).toFixed(1) + ' MB' : f.size + ' KB'})`]), null, 0);
    const CODE = ['<?php', '$file = $_FILES["photo"];', 'if ($file["error"] !== UPLOAD_ERR_OK) die("อัปโหลดไม่สำเร็จ");', 'if ($file["size"] > 2 * 1024 * 1024) die("ไฟล์ใหญ่เกิน 2 MB");', '$ext = strtolower(pathinfo($file["name"], PATHINFO_EXTENSION));', 'if (!in_array($ext, ["jpg", "jpeg", "png"])) die("นามสกุลไม่อนุญาต");', '$mime = mime_content_type($file["tmp_name"]);', 'if (!in_array($mime, ["image/jpeg", "image/png"])) die("ไม่ใช่ไฟล์รูปภาพจริง");', '$newName = uniqid("img_", true) . "." . $ext;', 'move_uploaded_file($file["tmp_name"], "uploads/" . $newName);', 'echo "อัปโหลดสำเร็จ";'];
    P.setCode(CODE);
    const ST = [['recv', 'รับไฟล์', 2], ['err', 'ไม่มี error?', 3], ['size', '≤ 2 MB?', 4], ['ext', 'นามสกุล?', [5, 6]], ['mime', 'รูปจริง?', [7, 8]], ['name', 'ชื่อใหม่', 9], ['save', 'บันทึก', [10, 11]]];
    const X = i => 70 + i * 120;
    const scene = (cls, extra = []) => ({
      nodes: ST.map(([id, t], i) => ({ id, x: X(i), y: 110, w: 108, h: i >= 1 && i <= 4 ? 64 : 48, shape: i >= 1 && i <= 4 ? 'diamond' : 'rect', text: t, cls: 'th sm ' + (cls[id] || '') })).concat(extra),
      edges: ST.slice(1).map(([id], i) => ({ from: ST[i][0], to: id, cls: cls[ST[i][0]] === 'done' ? 'done' : '' }))
    });
    function run() {
      const f = FILES[+sel.value];
      const ext = f.name.split('.').pop().toLowerCase();
      const F = [], cls = {};
      const fileNode = (i, c) => ({ id: 'file', x: X(i), y: 220, w: 170, h: 40, text: '📎 ' + f.name, cls: 'th sm ' + c });
      const step = (i, ok, msg) => {
        cls[ST[i][0]] = 'act'; F.push(Object.assign(scene({ ...cls }, [fileNode(i, 'new')]), { msg: `ตรวจ: ${msg}`, line: ST[i][2] }));
        cls[ST[i][0]] = ok ? 'done' : 'err';
        F.push(Object.assign(scene({ ...cls }, [fileNode(i, ok ? 'done' : 'err')]), { msg: (ok ? '✔ ผ่าน — ' : '✘ ไม่ผ่าน — ') + msg, line: ST[i][2], tone: ok ? undefined : 'err' }));
        return ok;
      };
      cls.recv = 'done'; F.push(Object.assign(scene({ ...cls }, [fileNode(0, 'new')]), { msg: `ได้รับไฟล์ <b>${esc(f.name)}</b> ชนิด ${f.type} ซึ่ง PHP เก็บไว้ในโฟลเดอร์ชั่วคราวก่อน`, line: 2 }));
      const ok = step(1, true, 'ไม่มีข้อผิดพลาดระหว่างอัปโหลด')
        && step(2, f.size <= 2048, `ขนาด ${f.size} KB ${f.size <= 2048 ? '≤' : '>'} 2,048 KB`)
        && step(3, ['jpg', 'jpeg', 'png'].includes(ext), `นามสกุลจริงคือ ".${ext}" (ดูจากจุดสุดท้ายของชื่อไฟล์)`)
        && step(4, ['image/jpeg', 'image/png'].includes(f.type), `ตรวจเนื้อในไฟล์ได้ชนิด ${f.type} — ป้องกันการเปลี่ยนนามสกุลหลอก`);
      if (ok) {
        const nn = 'img_' + Math.random().toString(16).slice(2, 10) + '.' + ext;
        cls.name = 'done'; F.push(Object.assign(scene({ ...cls }, [fileNode(5, 'done')]), { msg: `ตั้งชื่อใหม่เป็น <b>${nn}</b> ด้วย uniqid() — ป้องกันชื่อซ้ำทับไฟล์เดิม และไม่ใช้ชื่อภาษาไทย/อักขระแปลก ๆ จากผู้ใช้`, line: 9 }));
        cls.save = 'done'; F.push(Object.assign(scene({ ...cls }, [fileNode(6, 'done')]), { msg: `บันทึกไปที่ uploads/${nn} สำเร็จ ✅`, line: [10, 11], tone: 'ok' }));
      } else F[F.length - 1].msg += ' → <b>ปฏิเสธไฟล์และหยุดทำงาน (die)</b> ไฟล์อันตรายจะไม่ถูกบันทึกลงเซิร์ฟเวอร์';
      P.load(F);
    }
    P.controls.append(ui.group(ui.label('เลือกไฟล์ตัวอย่าง'), sel), ui.btn('▶ อัปโหลด', run, 'primary'));
    P.still(Object.assign(scene({}), { msg: 'เลือกไฟล์ตัวอย่างแล้วกดอัปโหลด — ลองไฟล์ <b>shell.php</b> และ <b>cat.jpg.php</b> ซึ่งเป็นไฟล์อันตรายที่แฮกเกอร์ชอบใช้' }));
  });

  /* ---------------------------------------------------------
     3) XSS กับ htmlspecialchars()
     --------------------------------------------------------- */
  register('xss', root => {
    card(root, 'ทดลอง', 'การโจมตี XSS และการป้องกันด้วย htmlspecialchars()');
    const PRE = ['สมชาย ใจดี', '<b>ตัวหนา</b> และ <i>ตัวเอียง</i>', '<script>alert("ถูกแฮก!")</script>', '<img src="x" onerror="alert(document.cookie)">', '<h1 style="color:red">เว็บนี้ถูกแฮกแล้ว</h1>'];
    const inp = h('input', { type: 'text', value: PRE[2], style: 'flex:1;min-width:220px', 'aria-label': 'ข้อความที่ผู้ใช้กรอก' });
    const safe = h('input', { type: 'checkbox' });
    const codeBox = h('pre', { class: 'code', 'data-lang': 'php' }), htmlBox = h('div', { class: 'term' }), frame = h('iframe', { sandbox: '', class: 'xss-frame', title: 'ผลลัพธ์' }), verdict = h('div', { class: 'viz-msg' });
    function draw() {
      const v = inp.value, s = safe.checked;
      const outV = s ? v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;') : v;
      const php = s ? '$comment = $_POST["comment"];\necho "<p>" . htmlspecialchars($comment) . "</p>";' : '$comment = $_POST["comment"];\necho "<p>" . $comment . "</p>";   // อันตราย!';
      codeBox.innerHTML = DSA.hlCode(php, 'php');
      htmlBox.textContent = `<p>${outV}</p>`;
      frame.srcdoc = `<body style="font:16px sans-serif;margin:10px"><p>${outV}</p></body>`;
      const danger = !s && /<\s*(script|img|iframe|svg|a|h1|b|i|style)|on\w+\s*=/i.test(v);
      verdict.className = 'viz-msg ' + (danger ? 'err' : 'ok');
      verdict.innerHTML = s ? '<span>อักขระ &lt; &gt; " ถูกแปลงเป็น <code>&amp;lt; &amp;gt; &amp;quot;</code> — เบราว์เซอร์จึง <b>แสดงเป็นตัวอักษรธรรมดา</b> ไม่ตีความเป็นคำสั่ง ปลอดภัย</span>'
        : danger ? '<span><b>อันตราย!</b> เบราว์เซอร์ตีความข้อความเป็นแท็ก HTML/สคริปต์ ถ้าเป็นเว็บจริง (เช่น กระดานแสดงความคิดเห็น) สคริปต์จะทำงานในเครื่องของ <b>ทุกคน</b> ที่เปิดหน้านี้ และขโมยคุกกี้/เซสชันได้ (กล่องผลลัพธ์นี้ปิดการทำงานของสคริปต์ไว้เพื่อความปลอดภัย)</span>'
          : '<span>ข้อความปกติ แสดงผลได้ตามปกติ</span>';
    }
    inp.addEventListener('input', draw); safe.addEventListener('change', draw);
    root.append(h('div', { class: 'viz-controls' }, h('label', { class: 'lbl' }, 'ผู้ใช้กรอกความคิดเห็น:'), inp,
      h('label', { class: 'lbl', style: 'display:inline-flex;gap:6px;align-items:center' }, safe, 'ใช้ htmlspecialchars()')),
      h('div', { class: 'viz-controls' }, h('span', { class: 'lbl' }, 'ตัวอย่าง:'), ...PRE.map(p => ui.btn(p.length > 26 ? p.slice(0, 24) + '…' : p, () => { inp.value = p; draw(); }))),
      h('div', { class: 'xss-grid' }, h('div', null, h('div', { class: 'pg-label' }, 'โค้ด PHP'), codeBox, h('div', { class: 'pg-label' }, 'HTML ที่ส่งไปให้เบราว์เซอร์'), htmlBox), h('div', null, h('div', { class: 'pg-label' }, 'สิ่งที่ผู้ใช้คนอื่นเห็น'), frame)), verdict);
    draw();
  });

  /* ---------------------------------------------------------
     4) ทดสอบ Regular Expression
     --------------------------------------------------------- */
  register('regex', root => {
    card(root, 'ทดลอง', 'ทดสอบรูปแบบข้อมูลด้วยนิพจน์ทั่วไป (Regular Expression)');
    const PRESETS = [
      ['เบอร์มือถือไทย', '^0[689]\\d{8}$', '0812345678\n081-234-5678\n0212345678\n09876543210\n0951112222'],
      ['อีเมล', '^[\\w.+-]+@[\\w-]+\\.[\\w.]+$', 'somchai@mail.com\nsom chai@mail.com\nsomchai@mail\nkru.it@college.ac.th'],
      ['รหัสนักศึกษา 11 หลัก', '^\\d{11}$', '66301010001\n6630101\n6630101000A\n66301010002'],
      ['รหัสไปรษณีย์', '^[1-9]\\d{4}$', '10200\n50000\n01234\n1020'],
      ['รหัสผ่านแข็งแรง (8 ตัว มีตัวพิมพ์ใหญ่ เล็ก ตัวเลข)', '^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).{8,}$', 'password\nPassword1\nP@ss1\nMySecret2026'],
      ['ชื่อผู้ใช้ (a-z 0-9 _ ยาว 4–16)', '^[a-z0-9_]{4,16}$', 'somchai_01\nSomchai\nab\nkru_it']
    ];
    const pat = h('input', { type: 'text', style: 'flex:1;min-width:220px;font-family:var(--mono)', 'aria-label': 'รูปแบบ Regex' });
    const tests = h('textarea', { class: 'pg-editor', style: 'min-height:150px', 'aria-label': 'ข้อมูลทดสอบ (บรรทัดละ 1 ค่า)' });
    const res = h('div', { class: 'rx-res' }), expl = h('div', { class: 'rx-expl' }), phpBox = h('pre', { class: 'code', 'data-lang': 'php' });
    const TOK = [[/^\^/, '^ = เริ่มต้นข้อความ'], [/^\$/, '$ = จบข้อความ'], [/^\\d/, '\\d = ตัวเลข 0–9'], [/^\\w/, '\\w = ตัวอักษรอังกฤษ ตัวเลข หรือ _'], [/^\\s/, '\\s = ช่องว่าง'], [/^\\./, '\\. = จุด (.) จริง ๆ'], [/^\./, '. = อักขระใดก็ได้'],
      [/^\[[^\]]+\]/, m => `${m} = อักขระหนึ่งตัวจากในวงเล็บ`], [/^\{(\d+)\}/, (m, a) => `{${a}} = ซ้ำ ${a} ครั้งพอดี`], [/^\{(\d+),(\d*)\}/, (m, a, b) => `{${a},${b}} = ซ้ำ ${a}${b ? '–' + b : ' ครั้งขึ้นไป'}`], [/^\+/, '+ = ซ้ำ 1 ครั้งขึ้นไป'], [/^\*/, '* = ซ้ำ 0 ครั้งขึ้นไป'], [/^\?/, '? = มีหรือไม่มีก็ได้'], [/^\(\?=[^)]*\)/, m => `${m} = ต้องมีส่วนนี้อยู่ที่ใดที่หนึ่ง`], [/^@/, '@ = เครื่องหมาย @']];
    function explain(p) {
      const out = []; let s = p, guard = 0;
      while (s && guard++ < 60) {
        let hit = false;
        for (const [re, d] of TOK) { const m = s.match(re); if (m) { out.push(typeof d === 'function' ? d(...m) : d); s = s.slice(m[0].length); hit = true; break; } }
        if (!hit) { out.push(`${s[0]} = ตัวอักษร "${s[0]}"`); s = s.slice(1); }
      }
      return [...new Set(out)];
    }
    function draw() {
      let re;
      try { re = new RegExp(pat.value); pat.style.borderColor = ''; } catch (e) { res.innerHTML = `<div class="viz-msg err"><span>รูปแบบไม่ถูกต้อง: ${esc(e.message)}</span></div>`; return; }
      res.innerHTML = tests.value.split('\n').filter(x => x.length).map(t => { const ok = re.test(t); return `<div class="rx-row ${ok ? 'ok' : 'bad'}"><span>${ok ? '✅ ผ่าน' : '❌ ไม่ผ่าน'}</span><code>${esc(t)}</code></div>`; }).join('');
      expl.innerHTML = '<b>อ่านรูปแบบนี้ว่า:</b><ul>' + explain(pat.value).map(x => `<li><code>${esc(x.split(' = ')[0])}</code> ${esc(x.split(' = ').slice(1).join(' = '))}</li>`).join('') + '</ul>';
      phpBox.innerHTML = DSA.hlCode(`if (preg_match('/${pat.value}/', $value)) {\n    echo "ข้อมูลถูกต้อง";\n} else {\n    $errors[] = "รูปแบบข้อมูลไม่ถูกต้อง";\n}`, 'php');
    }
    const load = i => { pat.value = PRESETS[i][1]; tests.value = PRESETS[i][2]; draw(); };
    pat.addEventListener('input', draw); tests.addEventListener('input', draw);
    root.append(h('div', { class: 'viz-controls' }, h('span', { class: 'lbl' }, 'ตัวอย่าง:'), ...PRESETS.map((p, i) => ui.btn(p[0], () => load(i)))),
      h('div', { class: 'viz-controls' }, h('label', { class: 'lbl' }, 'รูปแบบ /'), pat, h('span', { class: 'lbl' }, '/')),
      h('div', { class: 'xss-grid' }, h('div', null, h('div', { class: 'pg-label' }, 'ข้อมูลทดสอบ (บรรทัดละ 1 ค่า — แก้ไขได้)'), tests, expl), h('div', null, h('div', { class: 'pg-label' }, 'ผลการตรวจสอบ'), res, h('div', { class: 'pg-label' }, 'นำไปใช้ใน PHP'), phpBox)));
    load(0);
  });

  /* ---------------------------------------------------------
     5) SQL Playground (SQLite ในเบราว์เซอร์ผ่าน sql.js)
     --------------------------------------------------------- */
  let sqlReady = null;
  function getSQL() {
    if (sqlReady) return sqlReady;
    if (!window.initSqlJs || !window.SQL_WASM_B64) return (sqlReady = Promise.reject(new Error('ไม่พบไลบรารี sql.js')));
    const bin = Uint8Array.from(atob(window.SQL_WASM_B64), c => c.charCodeAt(0));
    sqlReady = window.initSqlJs({ wasmBinary: bin });
    return sqlReady;
  }
  const SEED = `CREATE TABLE departments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name VARCHAR(100) NOT NULL
);
CREATE TABLE students (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_code VARCHAR(11) UNIQUE NOT NULL,
  first_name VARCHAR(50) NOT NULL,
  last_name VARCHAR(50) NOT NULL,
  gpa DECIMAL(3,2),
  dept_id INTEGER,
  FOREIGN KEY (dept_id) REFERENCES departments(id)
);
CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username VARCHAR(50) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  role VARCHAR(20) DEFAULT 'member'
);
INSERT INTO departments (name) VALUES ('เทคโนโลยีสารสนเทศ'), ('การบัญชี'), ('ช่างยนต์');
INSERT INTO students (student_code, first_name, last_name, gpa, dept_id) VALUES
 ('66301010001', 'สมชาย', 'ใจดี', 3.25, 1),
 ('66301010002', 'สมหญิง', 'รักเรียน', 3.80, 1),
 ('66301010003', 'มานะ', 'อดทน', 2.75, 2),
 ('66301010004', 'ปิติ', 'ยินดี', 3.10, 3),
 ('66301010005', 'ชูใจ', 'ใฝ่รู้', 3.95, 1);
INSERT INTO users (username, password, role) VALUES ('admin', 'S3cret!', 'admin'), ('somchai', 'abc123', 'member');`;
  function tableHTML(r) {
    if (!r) return '';
    return `<div class="table-wrap" style="margin:6px 0"><table><tr>${r.columns.map(c => `<th>${esc(c)}</th>`).join('')}</tr>${r.values.map(row => `<tr>${row.map(v => `<td>${v === null ? '<i style="color:var(--muted)">NULL</i>' : esc(v)}</td>`).join('')}</tr>`).join('')}</table></div>`;
  }
  register('sql', root => {
    card(root, 'ฐานข้อมูลจริง', root.dataset.title || 'ห้องทดลองคำสั่ง SQL');
    const PRESETS = [
      ['ดูข้อมูลทั้งหมด', 'SELECT * FROM students;'],
      ['เลือกคอลัมน์ + เงื่อนไข', "SELECT first_name, gpa\nFROM students\nWHERE gpa >= 3.5;"],
      ['เรียงลำดับ', 'SELECT first_name, gpa FROM students\nORDER BY gpa DESC;'],
      ['ค้นหาด้วย LIKE', "SELECT * FROM students\nWHERE first_name LIKE 'สม%';"],
      ['เชื่อมตาราง (JOIN)', 'SELECT s.first_name, d.name AS department\nFROM students s\nJOIN departments d ON s.dept_id = d.id;'],
      ['นับจำนวนตามแผนก', 'SELECT d.name, COUNT(*) AS total\nFROM students s\nJOIN departments d ON s.dept_id = d.id\nGROUP BY d.name;'],
      ['เพิ่มข้อมูล (INSERT)', "INSERT INTO students (student_code, first_name, last_name, gpa, dept_id)\nVALUES ('66301010006', 'วีระ', 'กล้าหาญ', 3.00, 1);\nSELECT * FROM students;"],
      ['แก้ไขข้อมูล (UPDATE)', 'UPDATE students SET gpa = 3.50\nWHERE id = 3;\nSELECT * FROM students WHERE id = 3;'],
      ['ลบข้อมูล (DELETE)', 'DELETE FROM students WHERE id = 4;\nSELECT * FROM students;']
    ];
    const ed = h('textarea', { class: 'pg-editor', spellcheck: 'false', style: 'min-height:140px', 'aria-label': 'คำสั่ง SQL' });
    const out = h('div', { class: 'sql-out' }), schema = h('div', { class: 'sql-schema' });
    let SQL, db;
    const reset = () => { db = new SQL.Database(); db.run(SEED); drawSchema(); };
    function drawSchema() {
      const r = db.exec("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'");
      schema.innerHTML = '<div class="pg-label">ตารางในฐานข้อมูล</div>' + (r[0] ? r[0].values.map(([t]) => {
        const cols = db.exec(`PRAGMA table_info(${t})`)[0].values.map(c => `<li>${c[5] ? '🔑 ' : ''}${esc(c[1])} <small>${esc(c[2])}</small></li>`).join('');
        const n = db.exec(`SELECT COUNT(*) FROM ${t}`)[0].values[0][0];
        return `<div class="sql-tbl"><b>📋 ${esc(t)}</b> <small>(${n} แถว)</small><ul>${cols}</ul></div>`;
      }).join('') : '');
    }
    function run() {
      if (!db) return;
      try {
        const res = db.exec(ed.value);
        const changed = db.getRowsModified();
        out.innerHTML = (res.length ? res.map(tableHTML).join('') : '') + `<div class="viz-msg ok"><span>ทำงานสำเร็จ${res.length ? ` — ได้ผลลัพธ์ ${res[res.length - 1].values.length} แถว` : ''}${changed ? ` · มีข้อมูลถูกเปลี่ยนแปลง ${changed} แถว` : ''}</span></div>`;
      } catch (e) {
        out.innerHTML = `<div class="viz-msg err"><span>คำสั่ง SQL ผิดพลาด: <code>${esc(e.message)}</code></span></div>`;
      }
      drawSchema();
    }
    ed.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); } });
    root.append(h('div', { class: 'viz-controls' }, ...PRESETS.map(([l, q]) => ui.btn(l, () => { ed.value = q; run(); }))),
      h('div', { class: 'viz-controls' }, ui.btn('▶ รันคำสั่ง (Ctrl+Enter)', run, 'primary'), ui.btn('↺ คืนค่าฐานข้อมูลเริ่มต้น', () => { reset(); out.innerHTML = '<div class="viz-msg ok"><span>คืนค่าฐานข้อมูลแล้ว</span></div>'; }), h('span', { class: 'meta', style: 'font-size:.8rem;color:var(--muted)' }, 'ใช้ SQLite ในเบราว์เซอร์ คำสั่งพื้นฐานเหมือน MySQL')),
      h('div', { class: 'sql-body' }, h('div', null, ed, out), schema));
    ed.value = PRESETS[0][1];
    out.innerHTML = '<div class="viz-msg"><span>กำลังโหลดฐานข้อมูล...</span></div>';
    getSQL().then(S => { SQL = S; reset(); run(); }).catch(e => { out.innerHTML = `<div class="viz-msg err"><span>โหลดฐานข้อมูลไม่สำเร็จ (${esc(e.message)})</span></div>`; });
  });

  /* ---------------------------------------------------------
     6) CRUD — เพิ่ม/ดู/แก้ไข/ลบ พร้อมโค้ด PHP + SQL ที่ทำงาน
     --------------------------------------------------------- */
  register('crud', root => {
    card(root, 'จำลองระบบ', 'ระบบจัดการข้อมูลสินค้า (CRUD) — ดูว่าแต่ละปุ่มสั่ง SQL อะไร');
    let rows = [{ id: 1, name: 'ข้าวมันไก่', price: 45 }, { id: 2, name: 'ชาเย็น', price: 25 }, { id: 3, name: 'ขนมปังสังขยา', price: 15 }], next = 4, editing = null, hl = null, hlCls = '';
    const name = h('input', { type: 'text', placeholder: 'ชื่อสินค้า', 'aria-label': 'ชื่อสินค้า' }), price = h('input', { type: 'number', placeholder: 'ราคา', style: 'width:90px', 'aria-label': 'ราคา' });
    const saveBtn = ui.btn('➕ เพิ่มสินค้า', save, 'primary'), cancel = ui.btn('ยกเลิก', () => { editing = null; name.value = ''; price.value = ''; drawForm(); });
    const tbl = h('div'), log = h('pre', { class: 'code', 'data-lang': 'php' }), msg = h('div', { class: 'viz-msg' }), dlg = h('div', { class: 'crud-dlg', style: 'display:none' });
    const show = (code, m, tone) => { log.innerHTML = DSA.hlCode(code, 'php'); msg.className = 'viz-msg ' + (tone || ''); msg.innerHTML = `<span>${m}</span>`; };
    function drawForm() { saveBtn.textContent = editing ? '💾 บันทึกการแก้ไข' : '➕ เพิ่มสินค้า'; cancel.style.display = editing ? '' : 'none'; }
    function draw() {
      tbl.innerHTML = '';
      const t = h('table', null, h('tr', null, h('th', null, 'id'), h('th', null, 'ชื่อสินค้า'), h('th', { class: 'num' }, 'ราคา'), h('th', null, 'จัดการ')));
      rows.forEach(r => t.append(h('tr', { class: hl === r.id ? 'row-' + hlCls : '' }, h('td', null, r.id), h('td', null, r.name), h('td', { class: 'num' }, r.price),
        h('td', null, ui.btn('✏️ แก้ไข', () => edit(r)), ' ', ui.btn('🗑️ ลบ', () => askDel(r), 'danger')))));
      tbl.append(h('div', { class: 'table-wrap' }, t));
    }
    function save() {
      const n = name.value.trim(), p = parseFloat(price.value);
      if (!n || !(p >= 0)) return show('// ตรวจสอบข้อมูลก่อนบันทึก\nif ($name === "" || !is_numeric($price)) {\n    $errors[] = "กรุณากรอกชื่อและราคาให้ถูกต้อง";\n}', 'กรุณากรอกชื่อและราคาให้ถูกต้อง — ต้องตรวจสอบข้อมูล (Validate) ก่อนส่งลงฐานข้อมูลเสมอ', 'err');
      if (editing) {
        const r = rows.find(x => x.id === editing); r.name = n; r.price = p; hl = r.id; hlCls = 'upd';
        show(`// U = Update (แก้ไข) — update.php\n$stmt = $conn->prepare("UPDATE products SET name = ?, price = ? WHERE id = ?");\n$stmt->execute(["${n}", ${p}, ${r.id}]);`, `แก้ไขสินค้า id = ${r.id} — <b>ต้องมี WHERE id = ?</b> เสมอ ไม่อย่างนั้นข้อมูลทุกแถวจะถูกแก้!`, 'ok');
        editing = null;
      } else {
        const r = { id: next++, name: n, price: p }; rows.push(r); hl = r.id; hlCls = 'new';
        show(`// C = Create (เพิ่ม) — insert.php\n$name = trim($_POST["name"]);\n$price = $_POST["price"];\n$stmt = $conn->prepare("INSERT INTO products (name, price) VALUES (?, ?)");\n$stmt->execute(["${n}", ${p}]);\n$newId = $conn->lastInsertId();   // ได้ ${r.id}`, `เพิ่มสินค้าใหม่ — ฐานข้อมูลกำหนด id = ${r.id} ให้อัตโนมัติ (AUTO_INCREMENT)`, 'ok');
      }
      name.value = ''; price.value = ''; drawForm(); draw();
    }
    function edit(r) {
      editing = r.id; name.value = r.name; price.value = r.price; hl = r.id; hlCls = 'upd'; drawForm(); draw();
      show(`// ดึงข้อมูลเดิมมาใส่ฟอร์มก่อนแก้ไข — edit.php?id=${r.id}\n$id = (int) $_GET["id"];\n$stmt = $conn->prepare("SELECT * FROM products WHERE id = ?");\n$stmt->execute([$id]);\n$product = $stmt->fetch();`, `เลือกแก้ไข id = ${r.id}: ดึงข้อมูลเดิมมาแสดงในฟอร์ม แก้แล้วกด "บันทึกการแก้ไข"`);
      name.focus();
    }
    function askDel(r) {
      dlg.innerHTML = ''; dlg.style.display = '';
      dlg.append(h('div', { class: 'crud-box' }, h('p', null, h('b', null, '⚠️ ยืนยันการลบ'), h('br'), `ต้องการลบ "${r.name}" ใช่หรือไม่? ลบแล้วกู้คืนไม่ได้`),
        ui.btn('ลบเลย', () => { dlg.style.display = 'none'; rows = rows.filter(x => x.id !== r.id); hl = null; draw();
          show(`// D = Delete (ลบ) — delete.php?id=${r.id}\n// หน้าเว็บถามยืนยันก่อน: onclick="return confirm('ต้องการลบหรือไม่?')"\n$stmt = $conn->prepare("DELETE FROM products WHERE id = ?");\n$stmt->execute([${r.id}]);\nheader("Location: index.php");`, `ลบสินค้า id = ${r.id} แล้ว — ระบบถามยืนยันก่อนเสมอ เพราะการลบกู้คืนไม่ได้`, 'ok'); }, 'danger'),
        ' ', ui.btn('ยกเลิก', () => { dlg.style.display = 'none'; show('// ผู้ใช้กดยกเลิก — ไม่ส่งคำสั่ง DELETE', 'ยกเลิกการลบ ข้อมูลยังอยู่ครบ'); })));
    }
    root.append(h('div', { class: 'viz-controls' }, name, price, saveBtn, cancel, ui.btn('🔄 ดูข้อมูลทั้งหมด (Read)', () => { hl = null; draw(); show('// R = Read (อ่าน) — index.php\n$rows = $conn->query("SELECT * FROM products ORDER BY id")->fetchAll();\nforeach ($rows as $r) {\n    echo "<tr><td>{$r[\'id\']}</td><td>" . htmlspecialchars($r["name"]) . "</td></tr>";\n}', `ดึงข้อมูลทั้งหมด ${rows.length} แถวมาแสดงเป็นตาราง`); })),
      h('div', { class: 'xss-grid', style: 'position:relative' }, h('div', null, h('div', { class: 'pg-label' }, '🖥️ หน้าเว็บที่ผู้ใช้เห็น'), tbl, dlg), h('div', null, h('div', { class: 'pg-label' }, '⚙️ โค้ด PHP + SQL ที่ทำงานเบื้องหลัง'), log)), msg);
    drawForm(); draw();
    show('// เลือกทำรายการด้านซ้าย แล้วดูโค้ดที่ทำงานตรงนี้', 'ลองเพิ่ม แก้ไข และลบสินค้า — <b>C</b>reate · <b>R</b>ead · <b>U</b>pdate · <b>D</b>elete คือการจัดการข้อมูลพื้นฐาน 4 อย่าง');
  });

  /* ---------------------------------------------------------
     7) SQL Injection — ต่อสตริง vs Prepared Statement
     --------------------------------------------------------- */
  register('sqli', root => {
    card(root, 'ทดลองโจมตี', 'SQL Injection — ทำไมต้องใช้ Prepared Statement');
    const user = h('input', { type: 'text', value: "admin' --", style: 'width:170px', 'aria-label': 'ชื่อผู้ใช้' }), pass = h('input', { type: 'text', value: 'อะไรก็ได้', style: 'width:130px', 'aria-label': 'รหัสผ่าน' });
    let mode = 'concat';
    const sel = ui.select([['concat', '❌ ต่อสตริงตรง ๆ (อันตราย)'], ['prep', '✅ Prepared Statement (ปลอดภัย)']], v => { mode = v; run(); }, mode);
    const code = h('pre', { class: 'code', 'data-lang': 'php' }), sqlBox = h('div', { class: 'term' }), result = h('div'), msg = h('div', { class: 'viz-msg' });
    let db = null;
    function run() {
      const u = user.value, p = pass.value;
      if (mode === 'concat') {
        code.innerHTML = DSA.hlCode('$sql = "SELECT * FROM users WHERE username = \'" . $user .\n       "\' AND password = \'" . $pass . "\'";\n$result = $conn->query($sql);', 'php');
        const q = `SELECT * FROM users WHERE username = '${u}' AND password = '${p}'`;
        sqlBox.textContent = q;
        exec(q, []);
      } else {
        code.innerHTML = DSA.hlCode('$stmt = $conn->prepare("SELECT * FROM users WHERE username = ? AND password = ?");\n$stmt->execute([$user, $pass]);', 'php');
        sqlBox.textContent = `SELECT * FROM users WHERE username = ? AND password = ?\n-- ค่าที่ส่งแยก (ไม่ถูกตีความเป็นคำสั่ง):\n-- ? ตัวที่ 1 = "${u}"\n-- ? ตัวที่ 2 = "${p}"`;
        exec('SELECT * FROM users WHERE username = ? AND password = ?', [u, p]);
      }
    }
    function exec(q, params) {
      if (!db) { result.innerHTML = ''; return; }
      try {
        const st = db.prepare(q); st.bind(params);
        const rows = []; let cols = null;
        while (st.step()) { cols = st.getColumnNames(); rows.push(st.get()); }
        st.free();
        result.innerHTML = rows.length ? tableHTML({ columns: cols, values: rows }) : '<p style="color:var(--muted)">(ไม่พบข้อมูล)</p>';
        const hacked = rows.length && mode === 'concat' && /['"]|--|\bOR\b/i.test(user.value + pass.value);
        msg.className = 'viz-msg ' + (rows.length ? (hacked ? 'err' : 'ok') : '');
        msg.innerHTML = `<span>${rows.length ? (hacked ? `<b>ถูกเจาะระบบ!</b> เข้าสู่ระบบเป็น "${esc(rows[0][1])}" ได้โดยไม่รู้รหัสผ่าน — ข้อความที่ผู้ใช้กรอกไป <b>แทรกเป็นส่วนหนึ่งของคำสั่ง SQL</b> (<code>--</code> ทำให้ส่วนตรวจรหัสผ่านกลายเป็นคอมเมนต์)` : `เข้าสู่ระบบสำเร็จในชื่อ "${esc(rows[0][1])}"`) : (mode === 'prep' ? 'Prepared Statement ส่งข้อความที่กรอกเป็น <b>ข้อมูลล้วน ๆ</b> ไม่ใช่คำสั่ง จึงหาผู้ใช้ชื่อ <code>' + esc(user.value) + '</code> ตรง ๆ แล้วไม่พบ — การโจมตีล้มเหลว ✅' : 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง')}</span>`;
      } catch (e) { result.innerHTML = ''; msg.className = 'viz-msg err'; msg.innerHTML = `<span>คำสั่ง SQL พัง: <code>${esc(e.message)}</code> — แสดงว่าข้อความที่กรอกไปเปลี่ยนโครงสร้างคำสั่ง SQL ได้ (เสี่ยงถูกโจมตี)</span>`; }
    }
    const ATT = [["admin' --", 'อะไรก็ได้'], ["' OR '1'='1", "' OR '1'='1"], ['somchai', 'abc123'], ['somchai', 'ผิด']];
    user.addEventListener('input', run); pass.addEventListener('input', run);
    root.append(h('div', { class: 'viz-controls' }, ui.group(ui.label('ชื่อผู้ใช้'), user), ui.group(ui.label('รหัสผ่าน'), pass), sel),
      h('div', { class: 'viz-controls' }, h('span', { class: 'lbl' }, 'ลองกรอก:'), ...ATT.map(([a, b]) => ui.btn(`${a} / ${b}`, () => { user.value = a; pass.value = b; run(); }))),
      h('div', { class: 'xss-grid' }, h('div', null, h('div', { class: 'pg-label' }, 'โค้ด PHP'), code, h('div', { class: 'pg-label' }, 'คำสั่ง SQL ที่ส่งไปฐานข้อมูลจริง'), sqlBox), h('div', null, h('div', { class: 'pg-label' }, 'ผลลัพธ์จากตาราง users'), result)), msg);
    getSQL().then(S => { db = new S.Database(); db.run(SEED); run(); }).catch(() => { msg.innerHTML = '<span>โหลดฐานข้อมูลไม่สำเร็จ</span>'; });
  });
})();
