/* =========================================================
   viz-web-state.js — สถานะผู้ใช้ และการทดสอบระบบ
   cookie | session | jwt | unittest | golive
   ========================================================= */
(function () {
  'use strict';
  const { Player, ui, h, register, esc } = DSA;
  const card = (root, badge, title) => {
    root.classList.add('viz');
    root.prepend(h('div', { class: 'viz-head' }, h('span', { class: 'viz-badge' }, badge), h('span', { class: 'viz-title' }, title)));
  };
  const B = [150, 170], S = [700, 170];
  const baseScene = (o) => {
    const n = [
      { id: 'br', x: B[0], y: B[1], w: 270, h: 280, shape: 'area', text: '🌐 เบราว์เซอร์', cls: o.act === 'br' ? 'act' : '' },
      { id: 'screen', x: B[0], y: 92, w: 240, h: 40, text: o.screen || '', cls: 'th sm ' + (o.screenCls || 'slot') },
      { id: 'jarT', x: B[0], y: 140, shape: 'label', text: '🍪 คุกกี้ที่เบราว์เซอร์เก็บไว้', cls: 'th' },
      { id: 'sv', x: S[0], y: S[1], w: 300, h: 280, shape: 'area', text: '🖥️ เซิร์ฟเวอร์ PHP', cls: o.act === 'sv' ? 'act' : '' }
    ];
    (o.jar || []).forEach((c, i) => n.push({ id: 'jar-' + c.k, x: B[0], y: 175 + i * 44, w: 240, h: 36, text: `${c.k} = ${c.v}`, sub: c.sub || '', cls: 'sm ' + (c.cls || 'done') }));
    if (!(o.jar || []).length) n.push({ id: 'jar-empty', x: B[0], y: 180, shape: 'label', text: '(ว่าง)', cls: 'th' });
    (o.server || []).forEach(s => n.push(s));
    if (o.pkt) n.push({ id: 'pkt', x: o.pkt, y: 300, w: 230, h: 34, text: o.pktText, cls: 'new th sm', enter: { x: o.from } });
    return { nodes: n, edges: [{ id: 'net', from: 'br', to: 'sv', dir: false, cls: 'thin dash' }] };
  };
  const httpSide = (req, res) => `<div class="cap">คำขอ (Request)</div><div class="term">${esc(req)}</div>` + (res ? `<div class="cap" style="margin-top:8px">คำตอบ (Response)</div><div class="term">${esc(res)}</div>` : '');

  /* ---------------------------------------------------------
     1) Cookies
     --------------------------------------------------------- */
  register('cookie', root => {
    const P = new Player(root, { w: 880, h: 330, title: 'คุกกี้ (Cookie) — ข้อมูลเล็ก ๆ ที่เซิร์ฟเวอร์ฝากไว้ในเบราว์เซอร์', stacked: true, side: true, sideTitle: 'ส่วนหัว HTTP', noVars: true, codeLang: 'php', codeTitle: 'index.php', legend: [['new', 'ข้อมูลที่ส่ง'], ['done', 'คุกกี้ที่เก็บอยู่'], ['err', 'หมดอายุ/ถูกลบ']] });
    const CODE = ['<?php', 'if (isset($_GET["theme"])) {', '    setcookie("theme", $_GET["theme"], [', '        "expires" => time() + 60 * 60 * 24 * 30,   // 30 วัน', '        "httponly" => true,                        // JavaScript อ่านไม่ได้', '        "samesite" => "Lax"', '    ]);', '}', '$theme = $_COOKIE["theme"] ?? "light";', 'echo "<body class=\'$theme\'>";'];
    P.setCode(CODE);
    let jar = [], day = 0;
    const server = (txt, cls) => [{ id: 'svbox', x: S[0], y: 170, w: 260, h: 60, text: txt, cls: 'th sm ' + (cls || 'slot') }];
    const page = () => { const c = jar.find(x => x.k === 'theme'); return c ? c.v : 'light'; };
    const cookieHdr = () => (jar.length ? '\nCookie: ' + jar.map(c => `${c.k}=${c.v}`).join('; ') : '');
    function visit(setTheme) {
      const F = [], url = setTheme ? `/index.php?theme=${setTheme}` : '/index.php';
      const req = `GET ${url} HTTP/1.1\nHost: shop.local${cookieHdr()}`;
      const rec = (o, msg, res, line, tone) => F.push(Object.assign(baseScene(Object.assign({ jar: jar.slice() }, o)), { msg, side: httpSide(req, res), line, tone }));
      rec({ act: 'br', screen: `กำลังเปิด ${url}` }, jar.length ? `เบราว์เซอร์ <b>แนบคุกกี้ไปกับคำขออัตโนมัติ</b> ทุกครั้งที่เข้าเว็บเดิม (ดูบรรทัด Cookie:)` : 'เข้าเว็บครั้งแรก — ยังไม่มีคุกกี้ จึงไม่มีบรรทัด Cookie: ในคำขอ', null);
      rec({ pkt: S[0], from: B[0], pktText: '📨 Request' + (jar.length ? ' + 🍪' : ''), server: server(jar.length ? `$_COOKIE["theme"] = "${page()}"` : '$_COOKIE = [ ]', jar.length ? 'done' : '') }, jar.length ? 'PHP อ่านค่าคุกกี้ได้จากตัวแปร <b>$_COOKIE</b>' : 'คำขอถึงเซิร์ฟเวอร์ — $_COOKIE ว่าง', null, 9);
      let setHdr = '';
      if (setTheme) {
        setHdr = `\nSet-Cookie: theme=${setTheme}; Expires=(อีก 30 วัน); HttpOnly; SameSite=Lax`;
        rec({ act: 'sv', server: server(`setcookie("theme", "${setTheme}")`, 'act') }, '<code>setcookie()</code> สั่งให้เบราว์เซอร์เก็บคุกกี้ — กำหนด <b>เวลาหมดอายุ</b>, <b>HttpOnly</b> (กัน JavaScript ขโมย) และ <b>SameSite</b> (กันการส่งข้ามเว็บ)', null, [2, 3, 4, 5, 6, 7]);
      }
      const theme = setTheme || page();
      const res = `HTTP/1.1 200 OK${setHdr}\nContent-Type: text/html\n\n<body class='${theme}'>...`;
      rec({ pkt: B[0], from: S[0], pktText: '📦 Response' + (setTheme ? ' + Set-Cookie' : ''), server: server(`$theme = "${theme}"`, 'done') }, setTheme ? 'คำตอบมีบรรทัด <b>Set-Cookie</b> แนบกลับมาด้วย' : 'ส่งหน้าเว็บกลับไป', res, [9, 10]);
      if (setTheme) { jar = jar.filter(c => c.k !== 'theme'); jar.push({ k: 'theme', v: setTheme, sub: `หมดอายุในอีก 30 วัน (วันที่ ${day + 30})`, exp: day + 30, cls: 'new' }); }
      rec({ act: 'br', screen: theme === 'dark' ? '🌙 หน้าเว็บธีมมืด' : '☀️ หน้าเว็บธีมสว่าง', screenCls: theme === 'dark' ? 'act' : 'done' }, setTheme ? 'เบราว์เซอร์ <b>บันทึกคุกกี้</b> ไว้ในเครื่อง — ครั้งหน้าเข้าเว็บจะจำธีมได้ แม้ปิดเบราว์เซอร์ไปแล้ว' : `แสดงผลด้วยธีม ${theme}`, res, null, 'ok');
      jar.forEach(c => c.cls = 'done');
      P.load(F);
    }
    function passTime() {
      day += 31;
      const before = jar.slice();
      jar.forEach(c => { if (c.exp <= day) c.cls = 'err'; });
      const F = [Object.assign(baseScene({ jar: jar.slice() }), { msg: `เวลาผ่านไป 31 วัน (ตอนนี้วันที่ ${day})${before.length ? ' — คุกกี้ที่เลยเวลาหมดอายุจะถูกเบราว์เซอร์ลบทิ้งเอง' : ''}`, side: '' })];
      jar = jar.filter(c => c.exp > day);
      F.push(Object.assign(baseScene({ jar: jar.slice() }), { msg: before.length !== jar.length ? 'คุกกี้หมดอายุและถูกลบแล้ว — เข้าเว็บครั้งหน้าจะกลับเป็นค่าเริ่มต้น' : 'ไม่มีคุกกี้ที่หมดอายุ', side: '', tone: 'ok' }));
      P.load(F);
    }
    function remove() {
      const req = `GET /logout-theme.php HTTP/1.1${cookieHdr()}`;
      const res = 'HTTP/1.1 200 OK\nSet-Cookie: theme=; Expires=Thu, 01 Jan 1970 00:00:00 GMT';
      P.setCode(['<?php', '// ลบคุกกี้ = ตั้งเวลาหมดอายุย้อนไปในอดีต', 'setcookie("theme", "", time() - 3600);', 'unset($_COOKIE["theme"]);']);
      const F = [Object.assign(baseScene({ jar: jar.map(c => ({ ...c, cls: 'err' })), act: 'sv', server: server('setcookie("theme", "", time() - 3600)', 'act') }), { msg: 'วิธีลบคุกกี้คือ <b>ตั้งเวลาหมดอายุเป็นอดีต</b> เบราว์เซอร์จะลบทิ้งทันที', side: httpSide(req, res), line: 3 })];
      jar = [];
      F.push(Object.assign(baseScene({ jar }), { msg: 'คุกกี้ถูกลบแล้ว', side: httpSide(req, res), tone: 'ok' }));
      P.load(F);
      setTimeout(() => P.setCode(CODE), 50);
    }
    P.controls.append(ui.btn('① เข้าเว็บ', () => visit(null)), ui.btn('② เลือกธีมมืด', () => visit('dark'), 'primary'), ui.btn('③ เข้าเว็บอีกครั้ง', () => visit(null)), ui.btn('⏰ ผ่านไป 31 วัน', passTime), ui.btn('🗑️ ลบคุกกี้', remove, 'danger'));
    P.still(Object.assign(baseScene({ jar }), { msg: 'กดปุ่ม ① → ② → ③ ตามลำดับ แล้วสังเกตส่วนหัว HTTP ด้านขวา', side: '' }));
  });

  /* ---------------------------------------------------------
     2) Session — ยืนยันตัวตนและหน้าสงวนสิทธิ์
     --------------------------------------------------------- */
  register('session', root => {
    const P = new Player(root, { w: 880, h: 330, title: 'เซสชัน (Session) — จำผู้ใช้ที่ล็อกอินแล้ว', stacked: true, side: true, sideTitle: 'ส่วนหัว HTTP', noVars: true, codeLang: 'php', legend: [['new', 'ข้อมูลที่ส่ง'], ['done', 'ข้อมูลที่เก็บอยู่'], ['err', 'ถูกปฏิเสธ/ลบ']] });
    const CODES = {
      login: ['<?php  // login.php', 'session_start();', '$user = findUser($_POST["username"]);', 'if ($user && password_verify($_POST["password"], $user["password"])) {', '    session_regenerate_id(true);', '    $_SESSION["user_id"] = $user["id"];', '    $_SESSION["name"] = $user["name"];', '    header("Location: member.php");', '} else {', '    $error = "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง";', '}'],
      member: ['<?php  // member.php (หน้าสงวนสิทธิ์)', 'session_start();', 'if (!isset($_SESSION["user_id"])) {', '    header("Location: login.php");', '    exit;', '}', 'echo "สวัสดี " . htmlspecialchars($_SESSION["name"]);'],
      logout: ['<?php  // logout.php', 'session_start();', '$_SESSION = [];', 'session_destroy();', 'setcookie(session_name(), "", time() - 3600);', 'header("Location: login.php");']
    };
    let sid = null, store = null;
    const jar = () => (sid ? [{ k: 'PHPSESSID', v: sid, sub: 'มีแค่รหัสเซสชัน ไม่มีข้อมูลผู้ใช้' }] : []);
    const server = (cls) => [
      { id: 'storeT', x: S[0], y: 112, shape: 'label', text: '🗄️ ที่เก็บเซสชัน (อยู่บนเซิร์ฟเวอร์)', cls: 'th' },
      { id: 'store', x: S[0], y: 175, w: 260, h: 70, text: store ? `sess_${sid}: user_id=${store.id}, name="${store.name}"` : '(ยังไม่มีเซสชัน)', cls: 'th sm ' + (cls || (store ? 'done' : 'slot')) }
    ];
    const ck = () => (sid ? `\nCookie: PHPSESSID=${sid}` : '');
    function member() {
      P.setCode(CODES.member);
      const req = `GET /member.php HTTP/1.1${ck()}`;
      const F = [];
      const rec = (o, msg, res, line, tone) => F.push(Object.assign(baseScene(Object.assign({ jar: jar(), server: server(o.sc) }, o)), { msg, side: httpSide(req, res), line, tone }));
      rec({ act: 'br', screen: 'เปิดหน้า member.php' }, sid ? 'เบราว์เซอร์แนบคุกกี้ PHPSESSID ไปด้วยอัตโนมัติ' : 'ยังไม่ได้ล็อกอิน — ไม่มีคุกกี้เซสชัน');
      rec({ pkt: S[0], from: B[0], pktText: '📨 Request' + (sid ? ' + PHPSESSID' : '') }, '<code>session_start()</code> ใช้รหัสจากคุกกี้ไปค้นหาข้อมูลเซสชันบนเซิร์ฟเวอร์', null, 2);
      if (store) {
        rec({ act: 'sv', sc: 'act' }, `พบเซสชัน → <code>$_SESSION["user_id"]</code> มีค่า แสดงว่าล็อกอินแล้ว อนุญาตให้เข้า`, null, [3, 7]);
        const res = `HTTP/1.1 200 OK\n\nสวัสดี ${store.name}`;
        rec({ pkt: B[0], from: S[0], pktText: '📦 หน้าสมาชิก' }, 'ส่งหน้าสมาชิกกลับไป', res, 7);
        rec({ act: 'br', screen: `👤 สวัสดี ${store.name} (หน้าสมาชิก)`, screenCls: 'done' }, 'เข้าหน้าสงวนสิทธิ์ได้ เพราะเซิร์ฟเวอร์ <b>จำได้</b> ว่าเราล็อกอินแล้ว', res, null, 'ok');
      } else {
        rec({ act: 'sv', sc: 'err' }, 'ไม่พบ <code>$_SESSION["user_id"]</code> → ยังไม่ได้ล็อกอิน', null, 3);
        const res = 'HTTP/1.1 302 Found\nLocation: login.php';
        rec({ pkt: B[0], from: S[0], pktText: '↩️ 302 ไปหน้า login' }, 'สั่งเปลี่ยนเส้นทางไปหน้า login.php แล้ว <code>exit</code> ทันที (ไม่ส่งเนื้อหาหน้าสมาชิกออกไปเลย)', res, [4, 5]);
        rec({ act: 'br', screen: '🔒 หน้าเข้าสู่ระบบ', screenCls: 'err' }, 'ถูกปฏิเสธ — ต้องล็อกอินก่อน', res, null, 'err');
      }
      P.load(F);
    }
    function login(ok) {
      P.setCode(CODES.login);
      const req = `POST /login.php HTTP/1.1${ck()}\n\nusername=somchai&password=${ok ? '••••' : 'ผิด'}`;
      const F = [];
      const rec = (o, msg, res, line, tone) => F.push(Object.assign(baseScene(Object.assign({ jar: jar(), server: server(o.sc) }, o)), { msg, side: httpSide(req, res), line, tone }));
      rec({ act: 'br', screen: '🔒 กรอก somchai / รหัสผ่าน' }, 'ผู้ใช้กรอกชื่อผู้ใช้และรหัสผ่านแล้วกดเข้าสู่ระบบ (ส่งด้วย POST)');
      rec({ pkt: S[0], from: B[0], pktText: '📨 POST login' }, 'ตรวจสอบรหัสผ่านด้วย <code>password_verify()</code> เทียบกับค่าที่เข้ารหัสไว้ในฐานข้อมูล', null, [2, 3, 4]);
      if (!ok) { const res = 'HTTP/1.1 200 OK\n\nชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง'; rec({ act: 'sv', sc: 'err' }, 'รหัสผ่านไม่ถูกต้อง — ไม่สร้างเซสชัน', res, [9, 10]); rec({ act: 'br', screen: '❌ รหัสผ่านไม่ถูกต้อง', screenCls: 'err' }, 'แจ้งข้อผิดพลาดแบบกลาง ๆ ไม่บอกว่าผิดที่ชื่อหรือรหัสผ่าน (กันการเดาข้อมูล)', res, null, 'err'); return P.load(F); }
      sid = Math.random().toString(36).slice(2, 10); store = { id: 7, name: 'สมชาย' };
      rec({ act: 'sv', sc: 'new' }, `รหัสผ่านถูกต้อง → สร้างรหัสเซสชันใหม่ <b>${sid}</b> และ <b>เก็บข้อมูลผู้ใช้ไว้บนเซิร์ฟเวอร์</b> ใน $_SESSION`, null, [5, 6, 7]);
      const res = `HTTP/1.1 302 Found\nSet-Cookie: PHPSESSID=${sid}; HttpOnly; SameSite=Lax\nLocation: member.php`;
      rec({ pkt: B[0], from: S[0], pktText: '📦 Set-Cookie: PHPSESSID' }, 'ส่ง <b>เฉพาะรหัสเซสชัน</b> ไปเก็บในคุกกี้ของเบราว์เซอร์ — ข้อมูลจริงยังอยู่บนเซิร์ฟเวอร์ ปลอดภัยกว่าเก็บในคุกกี้โดยตรง', res, 8);
      rec({ act: 'br', screen: '✅ ล็อกอินสำเร็จ', screenCls: 'done' }, 'ลองกด "เข้าหน้าสมาชิก" ดูอีกครั้ง', res, null, 'ok');
      P.load(F);
    }
    function logout() {
      P.setCode(CODES.logout);
      const req = `GET /logout.php HTTP/1.1${ck()}`, res = 'HTTP/1.1 302 Found\nSet-Cookie: PHPSESSID=; Expires=(อดีต)\nLocation: login.php';
      const F = [Object.assign(baseScene({ jar: jar().map(c => ({ ...c, cls: 'err' })), act: 'sv', server: server('err') }), { msg: 'ล้างข้อมูลใน $_SESSION, ทำลายเซสชันบนเซิร์ฟเวอร์ และลบคุกกี้ PHPSESSID', side: httpSide(req, res), line: [3, 4, 5] })];
      sid = null; store = null;
      F.push(Object.assign(baseScene({ jar: jar(), server: server(), screen: '🔒 หน้าเข้าสู่ระบบ' }), { msg: 'ออกจากระบบเรียบร้อย — ลองเข้าหน้าสมาชิกอีกครั้งจะถูกปฏิเสธ', side: httpSide(req, res), tone: 'ok', line: 6 }));
      P.load(F);
    }
    P.controls.append(ui.btn('เข้าหน้าสมาชิก', member), ui.btn('ล็อกอิน (รหัสผ่านถูก)', () => login(true), 'primary'), ui.btn('ล็อกอิน (รหัสผ่านผิด)', () => login(false)), ui.btn('ออกจากระบบ', logout, 'danger'));
    P.setCode(CODES.member);
    P.still(Object.assign(baseScene({ jar: jar(), server: server() }), { msg: 'ลองกด "เข้าหน้าสมาชิก" ก่อนล็อกอิน → แล้วล็อกอิน → เข้าหน้าสมาชิกอีกครั้ง → ออกจากระบบ', side: '' }));
  });

  /* ---------------------------------------------------------
     3) JWT — สร้าง/ตรวจสอบโทเค็นด้วย HMAC-SHA256 จริง
     --------------------------------------------------------- */
  const K = (() => { const k = [], isP = n => { for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; }; let n = 2; while (k.length < 64) { if (isP(n)) k.push((Math.cbrt(n) % 1) * 2 ** 32 >>> 0); n++; } return k; })();
  const H0 = (() => { const r = []; let n = 2; const isP = n => { for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; }; while (r.length < 8) { if (isP(n)) r.push((Math.sqrt(n) % 1) * 2 ** 32 >>> 0); n++; } return r; })();
  function sha256(msg) {
    const l = msg.length, bl = ((l + 9 + 63) >> 6) << 6, b = new Uint8Array(bl);
    b.set(msg); b[l] = 0x80;
    const dv = new DataView(b.buffer); dv.setUint32(bl - 4, l * 8); dv.setUint32(bl - 8, Math.floor(l / 0x20000000));
    const H = H0.slice(), w = new Uint32Array(64);
    for (let o = 0; o < bl; o += 64) {
      for (let i = 0; i < 16; i++) w[i] = dv.getUint32(o + i * 4);
      for (let i = 16; i < 64; i++) {
        const a = w[i - 15], c = w[i - 2];
        const s0 = ((a >>> 7) | (a << 25)) ^ ((a >>> 18) | (a << 14)) ^ (a >>> 3);
        const s1 = ((c >>> 17) | (c << 15)) ^ ((c >>> 19) | (c << 13)) ^ (c >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }
      let [A, Bv, C, D, E, Fv, G, Hh] = H;
      for (let i = 0; i < 64; i++) {
        const S1 = ((E >>> 6) | (E << 26)) ^ ((E >>> 11) | (E << 21)) ^ ((E >>> 25) | (E << 7));
        const t1 = (Hh + S1 + ((E & Fv) ^ (~E & G)) + K[i] + w[i]) >>> 0;
        const S0 = ((A >>> 2) | (A << 30)) ^ ((A >>> 13) | (A << 19)) ^ ((A >>> 22) | (A << 10));
        const t2 = (S0 + ((A & Bv) ^ (A & C) ^ (Bv & C))) >>> 0;
        Hh = G; G = Fv; Fv = E; E = (D + t1) >>> 0; D = C; C = Bv; Bv = A; A = (t1 + t2) >>> 0;
      }
      [A, Bv, C, D, E, Fv, G, Hh].forEach((v, i) => { H[i] = (H[i] + v) >>> 0; });
    }
    const out = new Uint8Array(32); const odv = new DataView(out.buffer); H.forEach((v, i) => odv.setUint32(i * 4, v));
    return out;
  }
  const enc = s => new TextEncoder().encode(s);
  function hmac(key, msg) {
    let k = enc(key); if (k.length > 64) k = sha256(k);
    const kp = new Uint8Array(64); kp.set(k);
    const ip = kp.map(x => x ^ 0x36), op = kp.map(x => x ^ 0x5c), m = enc(msg);
    const inner = new Uint8Array(64 + m.length); inner.set(ip); inner.set(m, 64);
    const ih = sha256(inner), outer = new Uint8Array(96); outer.set(op); outer.set(ih, 64);
    return sha256(outer);
  }
  const b64u = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const b64uStr = s => b64u(enc(s));
  const unb64u = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return new TextDecoder().decode(Uint8Array.from(atob(s), c => c.charCodeAt(0))); };
  DSA.jwtSign = (header, payload, secret) => { const a = b64uStr(header) + '.' + b64uStr(payload); return a + '.' + b64u(hmac(secret, a)); };

  register('jwt', root => {
    card(root, 'เข้ารหัสจริง', 'JSON Web Token (JWT) — สร้างและตรวจสอบโทเค็น');
    const now = Math.floor(Date.now() / 1000);
    const hd = h('textarea', { class: 'pg-editor jwt-ta', spellcheck: 'false', 'aria-label': 'Header' }), pl = h('textarea', { class: 'pg-editor jwt-ta', spellcheck: 'false', 'aria-label': 'Payload' });
    hd.value = JSON.stringify({ alg: 'HS256', typ: 'JWT' }, null, 2);
    pl.value = JSON.stringify({ sub: 7, name: 'สมชาย', role: 'student', iat: now, exp: now + 3600 }, null, 2);
    const secret = h('input', { type: 'text', value: 'kru-it-secret-2026', 'aria-label': 'Secret key', style: 'width:200px' });
    const tokenView = h('div', { class: 'jwt-token' });
    const vTok = h('textarea', { class: 'pg-editor', style: 'min-height:90px;font-size:.78rem;word-break:break-all', spellcheck: 'false', 'aria-label': 'โทเค็นที่ได้รับ' });
    const vSecret = h('input', { type: 'text', value: 'kru-it-secret-2026', 'aria-label': 'Secret ฝั่งเซิร์ฟเวอร์', style: 'width:200px' });
    const vOut = h('div');
    function sign() {
      let hj, pj;
      try { hj = JSON.stringify(JSON.parse(hd.value)); pj = JSON.stringify(JSON.parse(pl.value)); } catch (e) { tokenView.innerHTML = `<span style="color:var(--bad)">JSON ไม่ถูกต้อง: ${esc(e.message)}</span>`; return; }
      const t = DSA.jwtSign(hj, pj, secret.value);
      const [a, b, c] = t.split('.');
      tokenView.innerHTML = `<span class="j1">${a}</span>.<span class="j2">${b}</span>.<span class="j3">${c}</span>`;
      vTok.value = t; verify();
    }
    function verify() {
      const parts = vTok.value.trim().split('.');
      const R = [];
      let ok = true, payload = null;
      if (parts.length !== 3) { vOut.innerHTML = '<div class="viz-msg err"><span>รูปแบบโทเค็นไม่ถูกต้อง ต้องมี 3 ส่วนคั่นด้วยจุด</span></div>'; return; }
      try { payload = JSON.parse(unb64u(parts[1])); JSON.parse(unb64u(parts[0])); } catch (e) { vOut.innerHTML = '<div class="viz-msg err"><span>ถอดรหัส Base64URL ไม่ได้</span></div>'; return; }
      const expect = b64u(hmac(vSecret.value, parts[0] + '.' + parts[1]));
      if (expect === parts[2]) R.push(['✅', 'ลายเซ็นถูกต้อง — โทเค็นนี้สร้างโดยเซิร์ฟเวอร์ที่รู้ secret จริง และ <b>ไม่ถูกแก้ไข</b>']);
      else { ok = false; R.push(['❌', 'ลายเซ็นไม่ตรง (SignatureInvalidException) — <b>ข้อมูลถูกแก้ไข</b> หรือใช้ secret ผิด จึงต้องปฏิเสธ']); }
      const t = Math.floor(Date.now() / 1000);
      if (payload.exp != null) {
        if (payload.exp < t) { ok = false; R.push(['❌', `โทเค็นหมดอายุแล้ว (ExpiredException) เมื่อ ${new Date(payload.exp * 1000).toLocaleString('th-TH')}`]); }
        else R.push(['✅', `ยังไม่หมดอายุ (เหลืออีก ${Math.round((payload.exp - t) / 60)} นาที)`]);
      }
      vOut.innerHTML = `<div class="viz-msg ${ok ? 'ok' : 'err'}"><span><b>${ok ? 'อนุญาตให้เข้าถึง (200 OK)' : 'ปฏิเสธการเข้าถึง (401 Unauthorized)'}</b></span></div><ul class="jwt-res">${R.map(([i, t2]) => `<li>${i} ${t2}</li>`).join('')}</ul><div class="pg-label">ข้อมูลใน Payload (ใครก็ถอดอ่านได้ — ห้ามใส่รหัสผ่าน!)</div><div class="term">${esc(JSON.stringify(payload, null, 2))}</div>`;
    }
    function tamper() {
      const p = vTok.value.split('.');
      try { const o = JSON.parse(unb64u(p[1])); o.role = 'admin'; p[1] = b64uStr(JSON.stringify(o)); vTok.value = p.join('.'); verify(); } catch (e) { /* ignore */ }
    }
    [hd, pl, secret].forEach(x => x.addEventListener('input', sign));
    [vTok, vSecret].forEach(x => x.addEventListener('input', verify));
    const php = h('pre', { class: 'code', 'data-lang': 'php' });
    php.innerHTML = DSA.hlCode(`<?php\nuse Firebase\\JWT\\JWT;\nuse Firebase\\JWT\\Key;\n$key = getenv("JWT_SECRET");          // เก็บ secret นอกโค้ด\n\n// สร้างโทเค็นหลังล็อกอินสำเร็จ\n$payload = ["sub" => $user["id"], "role" => $user["role"],\n            "iat" => time(), "exp" => time() + 3600];\n$token = JWT::encode($payload, $key, "HS256");\n\n// ตรวจสอบโทเค็นที่ส่งมากับ Header: Authorization: Bearer <token>\ntry {\n    $data = JWT::decode($token, new Key($key, "HS256"));\n} catch (Exception $e) {\n    http_response_code(401);\n    echo json_encode(["error" => "โทเค็นไม่ถูกต้องหรือหมดอายุ"]);\n    exit;\n}`, 'php');
    root.append(
      h('div', { class: 'jwt-grid' },
        h('div', null, h('div', { class: 'pg-label' }, h('span', { class: 'j1' }, '■'), ' Header (ส่วนหัว: อัลกอริทึม)'), hd, h('div', { class: 'pg-label' }, h('span', { class: 'j2' }, '■'), ' Payload (ข้อมูล: แก้ไขได้)'), pl,
          h('div', { class: 'pg-label' }, h('span', { class: 'j3' }, '■'), ' Secret Key (รู้เฉพาะเซิร์ฟเวอร์)'), secret),
        h('div', null, h('div', { class: 'pg-label' }, 'โทเค็นที่ได้ (ส่งให้ผู้ใช้เก็บไว้)'), tokenView,
          h('p', { class: 'meta', style: 'font-size:.85rem' }, 'ส่วนที่ 1 และ 2 เป็นแค่ Base64URL (ถอดอ่านได้) ส่วนที่ 3 คือลายเซ็น HMAC-SHA256 ที่ต้องใช้ secret จึงสร้างได้'))),
      h('div', { class: 'viz-controls' }, h('b', null, '🔍 ฝั่งเซิร์ฟเวอร์ตรวจสอบโทเค็น'), ui.group(ui.label('Secret ของเซิร์ฟเวอร์'), vSecret),
        ui.btn('🕵️ แฮกเกอร์แก้ role เป็น admin', tamper, 'danger'),
        ui.btn('⏰ สร้างโทเค็นที่หมดอายุแล้ว', () => { const o = JSON.parse(pl.value); o.exp = Math.floor(Date.now() / 1000) - 60; pl.value = JSON.stringify(o, null, 2); sign(); }),
        ui.btn('↺ เริ่มใหม่', () => { const o = JSON.parse(pl.value); o.role = 'student'; o.exp = Math.floor(Date.now() / 1000) + 3600; pl.value = JSON.stringify(o, null, 2); vSecret.value = secret.value; sign(); })),
      h('div', { class: 'jwt-grid' }, h('div', null, h('div', { class: 'pg-label' }, 'โทเค็นที่เซิร์ฟเวอร์ได้รับ (แก้ไขดูได้)'), vTok, vOut), h('div', null, h('div', { class: 'pg-label' }, 'โค้ด PHP (ไลบรารี firebase/php-jwt)'), php)));
    sign();
  });

  /* ---------------------------------------------------------
     4) Unit Test — ทดสอบฟังก์ชันด้วยกรณีทดสอบ
     --------------------------------------------------------- */
  register('unittest', root => {
    card(root, 'ทดลอง', 'การทดสอบหน่วยย่อย (Unit Test) ของฟังก์ชัน calculateGrade()');
    let buggy = false;
    const grade = s => { if (!Number.isFinite(s) || s < 0 || s > 100) return 'invalid'; if (buggy ? s > 80 : s >= 80) return 'A'; if (s >= 70) return 'B'; if (s >= 60) return 'C'; if (s >= 50) return 'D'; return 'F'; };
    let cases = [['85', 'A', 'ค่าปกติ'], ['80', 'A', 'ขอบเขตเกรด A'], ['79', 'B', 'ต่ำกว่าขอบเขต 1'], ['60', 'C', 'ขอบเขตเกรด C'], ['49', 'F', 'ไม่ผ่าน'], ['0', 'F', 'ค่าต่ำสุด'], ['100', 'A', 'ค่าสูงสุด'], ['-5', 'invalid', 'ค่าผิดปกติ'], ['101', 'invalid', 'เกินช่วง'], ['abc', 'invalid', 'ไม่ใช่ตัวเลข']];
    const code = h('pre', { class: 'code', 'data-lang': 'php' }), tbl = h('div'), outp = h('div', { class: 'term' });
    const bugBox = h('input', { type: 'checkbox' });
    const inS = ui.input('คะแนน', 70), inE = ui.input('ผลที่คาดหวัง', 100), inD = ui.input('คำอธิบาย', 130);
    const drawCode = () => { code.innerHTML = DSA.hlCode(`function calculateGrade($score): string {\n    if (!is_numeric($score) || $score < 0 || $score > 100) {\n        return "invalid";\n    }\n    if ($score ${buggy ? '>' : '>='} 80) return "A";${buggy ? '   // ← บั๊ก! ควรเป็น >=' : ''}\n    if ($score >= 70) return "B";\n    if ($score >= 60) return "C";\n    if ($score >= 50) return "D";\n    return "F";\n}`, 'php'); };
    function run() {
      let pass = 0;
      const t = h('table', null, h('tr', null, h('th', null, 'รหัส'), h('th', null, 'ข้อมูลทดสอบ'), h('th', null, 'คำอธิบาย'), h('th', null, 'ผลที่คาดหวัง'), h('th', null, 'ผลจริง'), h('th', null, 'สถานะ'), h('th', null, '')));
      cases.forEach((c, i) => {
        const actual = grade(c[0].trim() === '' || isNaN(Number(c[0])) ? NaN : Number(c[0]));
        const ok = actual === c[1]; if (ok) pass++;
        t.append(h('tr', { class: ok ? '' : 'row-del' }, h('td', null, `TC-${String(i + 1).padStart(2, '0')}`), h('td', null, h('code', null, c[0])), h('td', null, c[2]), h('td', null, c[1]), h('td', null, actual), h('td', { class: ok ? 'yes' : 'no' }, ok ? '✔ ผ่าน' : '✘ ไม่ผ่าน'), h('td', null, ui.btn('ลบ', () => { cases.splice(i, 1); run(); }))));
      });
      tbl.innerHTML = ''; tbl.append(h('div', { class: 'table-wrap' }, t));
      const fail = cases.length - pass;
      outp.textContent = `$ ./vendor/bin/phpunit tests/GradeTest.php\n\n${cases.map((c, i) => (grade(isNaN(Number(c[0])) || c[0].trim() === '' ? NaN : Number(c[0])) === c[1] ? '.' : 'F')).join('')}   ${cases.length} / ${cases.length} (100%)\n\n` +
        (fail ? `FAILURES!\nTests: ${cases.length}, Assertions: ${cases.length}, Failures: ${fail}.\n` + cases.map((c, i) => { const a = grade(isNaN(Number(c[0])) || c[0].trim() === '' ? NaN : Number(c[0])); return a === c[1] ? '' : `\n✘ TC-${String(i + 1).padStart(2, '0')}: calculateGrade(${c[0]}) คาดหวัง "${c[1]}" แต่ได้ "${a}"`; }).join('') : `OK (${cases.length} tests, ${cases.length} assertions)`);
    }
    bugBox.addEventListener('change', () => { buggy = bugBox.checked; drawCode(); run(); });
    root.append(
      h('div', { class: 'viz-controls' }, h('label', { class: 'lbl', style: 'display:inline-flex;gap:6px;align-items:center' }, bugBox, '🐞 ใส่บั๊กในฟังก์ชัน (จำลองโปรแกรมเมอร์เขียนผิด)'), ui.btn('▶ รันชุดทดสอบ', run, 'primary')),
      h('div', { class: 'viz-controls' }, h('span', { class: 'lbl' }, 'เพิ่มกรณีทดสอบ:'), inS, inE, inD, ui.btn('➕ เพิ่ม', () => { if (inE.value.trim()) { cases.push([inS.value, inE.value.trim(), inD.value || '-']); inS.value = inE.value = inD.value = ''; run(); } })),
      h('div', { class: 'xss-grid' }, h('div', null, h('div', { class: 'pg-label' }, 'ฟังก์ชันที่ทดสอบ'), code, h('div', { class: 'pg-label' }, 'ผลการรันเครื่องมือทดสอบ'), outp), h('div', null, h('div', { class: 'pg-label' }, 'ตารางกรณีทดสอบ (Test Case)'), tbl)));
    drawCode(); run();
  });

  /* ---------------------------------------------------------
     5) ตัดสินใจ Go Live / No Go Live
     --------------------------------------------------------- */
  register('golive', root => {
    card(root, 'เครื่องมือ', 'วิเคราะห์ผลการทดสอบเพื่อตัดสินใจเปิดให้บริการจริง (Go Live / No Go Live)');
    const num = (label, val, max) => { const i = h('input', { type: 'number', min: 0, max, value: val, style: 'width:80px', 'aria-label': label }); return [i, h('label', { class: 'gl-f' }, h('span', null, label), i)]; };
    const [tot, totL] = num('กรณีทดสอบทั้งหมด', 120), [pas, pasL] = num('ผ่าน', 116);
    const [cri, criL] = num('บั๊กร้ายแรงมาก (Critical) ที่ยังค้าง', 0), [hig, higL] = num('บั๊กร้ายแรง (High) ที่ยังค้าง', 1), [med, medL] = num('บั๊กปานกลาง/เล็กน้อย', 4);
    const CHK = [['sec', 'ทดสอบความปลอดภัย (SQL Injection, XSS, รหัสผ่าน) ผ่าน', true], ['bak', 'สำรองข้อมูลและมีแผนย้อนกลับ (Rollback)', true], ['uat', 'ผู้ใช้ทดลองใช้และยอมรับ (UAT) แล้ว', true], ['perf', 'ความเร็วตอบสนองตามเป้าหมาย (< 2 วินาที)', true], ['doc', 'คู่มือผู้ใช้และคู่มือผู้ดูแลพร้อม', false]];
    const boxes = {}; const chkWrap = h('div', { class: 'gl-chk' });
    CHK.forEach(([k, l, v]) => { const c = h('input', { type: 'checkbox' }); c.checked = v; boxes[k] = c; chkWrap.append(h('label', null, c, ' ' + l)); });
    const out = h('div');
    function draw() {
      const T = +tot.value || 0, Pn = Math.min(+pas.value || 0, T), rate = T ? Pn / T * 100 : 0, C = +cri.value || 0, H = +hig.value || 0, M = +med.value || 0;
      const reasons = []; let block = false, cond = false;
      const add = (ok, txt, hard) => { reasons.push([ok, txt]); if (!ok) { if (hard) block = true; else cond = true; } };
      add(rate >= 95, `อัตราการผ่านการทดสอบ ${rate.toFixed(1)}% (เกณฑ์ ≥ 95%)`, rate < 90);
      add(C === 0, `บั๊ก Critical ค้าง ${C} รายการ (เกณฑ์ = 0)`, true);
      add(H <= 2, `บั๊ก High ค้าง ${H} รายการ (เกณฑ์ ≤ 2 และต้องมีวิธีแก้ชั่วคราว)`, H > 5);
      add(true, `บั๊กปานกลาง/เล็กน้อย ${M} รายการ (บันทึกไว้แก้ในรอบถัดไป)`, false);
      CHK.forEach(([k, l]) => add(boxes[k].checked, l, k === 'sec' || k === 'bak'));
      const d = block ? ['nogo', '⛔ NO GO LIVE — ยังไม่เปิดให้บริการ', 'พบปัญหาที่ยอมรับไม่ได้ ต้องแก้ไขแล้วทดสอบซ้ำ (Regression Test) ก่อนพิจารณาใหม่'] : cond ? ['cond', '⚠️ GO LIVE แบบมีเงื่อนไข', 'เปิดให้บริการได้ แต่ต้องมีแผนแก้ไขประเด็นที่ยังไม่ผ่านพร้อมกำหนดเวลา และเฝ้าระวังอย่างใกล้ชิด'] : ['go', '✅ GO LIVE — พร้อมเปิดให้บริการจริง', 'ผ่านเกณฑ์การยอมรับทุกข้อ'];
      const memo = `บันทึกผลการตัดสินใจเปิดให้บริการระบบ\nวันที่: ${new Date().toLocaleDateString('th-TH')}\nผลการทดสอบ: ผ่าน ${Pn}/${T} กรณี (${rate.toFixed(1)}%)\nข้อผิดพลาดค้าง: Critical ${C}, High ${H}, อื่น ๆ ${M}\nผลการตัดสินใจ: ${d[1].replace(/^[^\s]+\s/, '')}\nเหตุผล: ${d[2]}\nประเด็นที่ต้องดำเนินการ:\n${reasons.filter(r => !r[0]).map(r => '- ' + r[1]).join('\n') || '- ไม่มี'}\nผู้อนุมัติ: ..........................`;
      out.innerHTML = `<div class="gl-dec ${d[0]}"><b>${d[1]}</b><div>${d[2]}</div></div><ul class="jwt-res">${reasons.map(([ok, t]) => `<li>${ok ? '✅' : '❌'} ${t}</li>`).join('')}</ul><div class="pg-label">ร่างบันทึกผลการตัดสินใจ (นำไปใช้ในรายงานได้)</div><div class="term">${esc(memo)}</div>`;
    }
    root.addEventListener('input', draw); root.addEventListener('change', draw);
    root.append(h('div', { class: 'xss-grid', style: 'padding:14px 16px' }, h('div', null, h('div', { class: 'pg-label' }, 'ผลการทดสอบ'), totL, pasL, criL, higL, medL, h('div', { class: 'pg-label' }, 'ความพร้อมด้านอื่น ๆ'), chkWrap), out));
    draw();
  });
})();
