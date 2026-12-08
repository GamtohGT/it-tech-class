/* =========================================================
   web-langs.js — ไฮไลต์โค้ดและแปลเป็นภาษาไทย สำหรับภาษาเว็บ
   php | html | css | sql | js
   ต้องโหลดหลัง engine.js
   ========================================================= */
(function () {
  'use strict';
  const { esc, splitTop, addLang } = DSA;

  /* ---------- ตัวช่วยสร้างตัวไฮไลต์จาก regex ---------- */
  function makeHL(re, classes) {
    return src => esc(src).replace(re, (...m) => {
      for (let i = 0; i < classes.length; i++) if (m[i + 1] != null) return classes[i] ? `<span class="${classes[i]}">${m[i + 1]}</span>` : m[i + 1];
      return m[0];
    });
  }
  const STR = `"(?:[^"\\\\]|\\\\.)*"|'(?:[^'\\\\]|\\\\.)*'`;

  const PHP_KW = 'if|else|elseif|while|for|foreach|as|function|return|echo|print|require|require_once|include|include_once|isset|empty|null|true|false|new|class|public|private|protected|array|and|or|try|catch|throw|global|static|const|break|continue|switch|case|default|match|fn|use|exit|die|unset|NULL|TRUE|FALSE';
  const hlPHP = makeHL(new RegExp(`(\\/\\/.*$|#.*$|\\/\\*.*?\\*\\/)|(${STR})|(&lt;\\?php|&lt;\\?=|\\?&gt;)|(\\$[A-Za-z_]\\w*)|\\b(\\d+(?:\\.\\d+)?)\\b|\\b(${PHP_KW})\\b|(&lt;\\/?[a-zA-Z][\\w-]*|\\/?&gt;)|\\b([A-Za-z_]\\w*)(?=\\s*\\()`, 'gm'),
    ['tk-c', 'tk-s', 'tk-k', 'tk-v', 'tk-n', 'tk-k', 'tk-t', 'tk-f']);
  const hlHTML = makeHL(/(&lt;!--.*?--&gt;)|("[^"]*"|'[^']*')|(&lt;\/?[a-zA-Z][\w-]*|\/?&gt;|&lt;!DOCTYPE[^&]*&gt;)|\b([a-zA-Z-:@]+)(?==)/gm, ['tk-c', 'tk-s', 'tk-t', 'tk-b']);
  const hlCSS = makeHL(/(\/\*.*?\*\/)|("[^"]*"|'[^']*')|(@[a-z-]+)|([a-z-]+)(?=\s*:)|(#[0-9a-fA-F]{3,8}\b)|\b(\d+(?:\.\d+)?(?:px|rem|em|%|vh|vw|fr|s|ms)?)\b/gm, ['tk-c', 'tk-s', 'tk-k', 'tk-b', 'tk-n', 'tk-n']);
  const SQL_KW = 'SELECT|FROM|WHERE|INSERT|INTO|VALUES|UPDATE|SET|DELETE|CREATE|TABLE|DATABASE|PRIMARY|KEY|FOREIGN|REFERENCES|INT|INTEGER|VARCHAR|TEXT|DATE|DATETIME|TIMESTAMP|DECIMAL|AUTO_INCREMENT|AUTOINCREMENT|NOT|NULL|DEFAULT|ORDER|BY|GROUP|JOIN|INNER|LEFT|RIGHT|ON|AS|AND|OR|LIKE|LIMIT|DROP|ALTER|ADD|COLUMN|UNIQUE|INDEX|DESC|ASC|COUNT|SUM|AVG|MAX|MIN|IN|IS|USE|CHARSET|COLLATE|ENGINE|CURRENT_TIMESTAMP|IF|EXISTS|HAVING|DISTINCT|ENUM|BOOLEAN|CASCADE';
  const hlSQL = makeHL(new RegExp(`(--.*$)|(${STR})|\\b(${SQL_KW})\\b|\\b(\\d+(?:\\.\\d+)?)\\b|(\\?|:[a-z_]\\w*)`, 'gmi'), ['tk-c', 'tk-s', 'tk-k', 'tk-n', 'tk-v']);
  const JS_KW = 'const|let|var|function|return|if|else|for|while|of|in|new|true|false|null|undefined|this|typeof|async|await|try|catch|throw|break|continue';
  const hlJS = makeHL(new RegExp(`(\\/\\/.*$|\\/\\*.*?\\*\\/)|(${STR}|\`[^\`]*\`)|\\b(${JS_KW})\\b|\\b(\\d+(?:\\.\\d+)?)\\b|\\b(document|window|console|event|e)\\b|\\b([A-Za-z_]\\w*)(?=\\s*\\()`, 'gm'), ['tk-c', 'tk-s', 'tk-k', 'tk-n', 'tk-b', 'tk-f']);

  /* ---------- ตัวช่วยตัดคอมเมนต์ ---------- */
  function cut(line, marks) {
    let q = null;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (q) { if (c === q && line[i - 1] !== '\\') q = null; continue; }
      if (c === '"' || c === "'" || c === '`') { q = c; continue; }
      for (const m of marks) if (line.startsWith(m, i) && !(m === '//' && line[i - 1] === ':')) return [line.slice(0, i).trimEnd(), line.slice(i + m.length).replace(/\*\/\s*$/, '').trim()];
    }
    return [line, ''];
  }
  const wrap = fn => line => {
    const indent = (line.match(/^\s*/) || [''])[0];
    const r = fn(line.trim());
    if (r == null) return '';
    return indent + r;
  };

  /* ---------- HTML ---------- */
  const TAGS = {
    html: 'เริ่มเอกสาร HTML', head: 'ส่วนหัวของเอกสาร (ไม่แสดงบนหน้าเว็บ)', body: 'ส่วนเนื้อหาที่แสดงบนหน้าเว็บ', title: 'ชื่อที่แสดงบนแท็บเบราว์เซอร์',
    meta: 'ข้อมูลกำกับเอกสาร', link: 'เชื่อมไฟล์ภายนอก (เช่น CSS)', script: 'โค้ด JavaScript', style: 'โค้ด CSS ภายในหน้า',
    h1: 'หัวข้อใหญ่ที่สุด', h2: 'หัวข้อระดับ 2', h3: 'หัวข้อระดับ 3', p: 'ย่อหน้า', a: 'ลิงก์', img: 'รูปภาพ', br: 'ขึ้นบรรทัดใหม่', hr: 'เส้นคั่น',
    div: 'กล่องจัดกลุ่มเนื้อหา', span: 'กลุ่มข้อความในบรรทัด', ul: 'รายการแบบจุด', ol: 'รายการแบบตัวเลข', li: 'รายการหนึ่งข้อ',
    table: 'ตาราง', thead: 'ส่วนหัวตาราง', tbody: 'ส่วนเนื้อหาตาราง', tr: 'แถวของตาราง', th: 'ช่องหัวตาราง', td: 'ช่องข้อมูลในตาราง',
    form: 'ฟอร์มรับข้อมูล', input: 'ช่องกรอกข้อมูล', label: 'ป้ายชื่อของช่องกรอก', button: 'ปุ่ม', select: 'รายการให้เลือก', option: 'ตัวเลือก', textarea: 'ช่องกรอกข้อความหลายบรรทัด',
    nav: 'แถบเมนู', header: 'ส่วนหัวของหน้า', footer: 'ส่วนท้ายของหน้า', main: 'เนื้อหาหลัก', section: 'ส่วนของเนื้อหา', video: 'วิดีโอ', audio: 'เสียง', strong: 'ข้อความตัวหนา', b: 'ข้อความตัวหนา', i: 'ข้อความตัวเอียง'
  };
  function thaiHTMLLine(t) {
    if (/^<!--/.test(t)) return '— ' + t.replace(/<!--|-->/g, '').trim();
    if (/^<!DOCTYPE/i.test(t)) return 'ประกาศว่าเป็นเอกสาร HTML5';
    let m;
    if ((m = t.match(/^<\/([a-zA-Z0-9]+)>$/))) return `ปิดแท็ก ${m[1]}`;
    if ((m = t.match(/^<([a-zA-Z0-9]+)([^>]*)>(.*)$/))) {
      const tag = m[1].toLowerCase(), attrs = m[2], rest = m[3].replace(new RegExp(`</${tag}>$`), '');
      let d = TAGS[tag] ? `${TAGS[tag]} <${tag}>` : `แท็ก <${tag}>`;
      const at = {};
      attrs.replace(/([a-zA-Z-]+)(?:="([^"]*)")?/g, (x, k, v) => { at[k] = v ?? true; });
      if (tag === 'input') d = `ช่องกรอกข้อมูลชนิด ${at.type || 'text'}` + (at.name ? ` ชื่อ "${at.name}"` : '');
      if (tag === 'form') d = `ฟอร์มรับข้อมูล ส่งไปที่ ${at.action || 'หน้าเดิม'} ด้วยวิธี ${(at.method || 'get').toUpperCase()}`;
      if (tag === 'a' && at.href) d = `ลิงก์ไปยัง ${at.href}`;
      if (tag === 'img' && at.src) d = `รูปภาพจากไฟล์ ${at.src}`;
      if (tag === 'link' && at.href) d = `เชื่อมไฟล์ ${at.href}`;
      if (tag === 'script' && at.src) d = `โหลดไฟล์ JavaScript ${at.src}`;
      const extra = [];
      if (at.required) extra.push('บังคับกรอก');
      if (at.class && tag !== 'html') extra.push(`class="${at.class}"`);
      if (at.id) extra.push(`id="${at.id}"`);
      if (at.pattern) extra.push(`ต้องตรงรูปแบบ ${at.pattern}`);
      const txt = rest && !rest.includes('<?') ? ` ข้อความ "${rest.replace(/<[^>]+>/g, '').trim()}"` : rest.includes('<?') ? ' (มีโค้ด PHP แทรกอยู่)' : '';
      return d + (extra.length ? ` (${extra.join(', ')})` : '') + txt;
    }
    return null;
  }

  /* ---------- PHP ---------- */
  function trPHP(e) {
    const strs = [];
    e = String(e).replace(new RegExp(STR, 'g'), m => { strs.push(m); return `\u0001${strs.length - 1}\u0001`; });
    e = e.replace(/\$_POST\[\u0001(\d+)\u0001\]/g, (m, i) => `ค่า ${strs[+i]} ที่ส่งมาจากฟอร์ม (POST)`)
      .replace(/\$_GET\[\u0001(\d+)\u0001\]/g, (m, i) => `ค่า ${strs[+i]} จาก URL (GET)`)
      .replace(/\$_SESSION\[\u0001(\d+)\u0001\]/g, (m, i) => `ค่า ${strs[+i]} ในเซสชัน`)
      .replace(/\$_COOKIE\[\u0001(\d+)\u0001\]/g, (m, i) => `คุกกี้ ${strs[+i]}`)
      .replace(/\$_FILES\[\u0001(\d+)\u0001\]/g, (m, i) => `ไฟล์อัปโหลด ${strs[+i]}`)
      .replace(/\bisset\(([^()]*)\)/g, '$1 มีค่า').replace(/!\s*empty\(([^()]*)\)/g, '$1 ไม่ว่าง').replace(/\bempty\(([^()]*)\)/g, '$1 ว่าง')
      .replace(/\bcount\(([^()]*)\)/g, 'จำนวนข้อมูลใน $1').replace(/\bstrlen\(([^()]*)\)/g, 'ความยาวของ $1').replace(/\bmb_strlen\(([^()]*)\)/g, 'ความยาวของ $1')
      .replace(/\btrim\(([^()]*)\)/g, '$1 (ตัดช่องว่างหัวท้าย)').replace(/\bhtmlspecialchars\(([^()]*)\)/g, '$1 (แปลงอักขระพิเศษให้ปลอดภัย)')
      .replace(/ \?\? /g, ' ถ้าไม่มีให้ใช้ ').replace(/===/g, ' เท่ากับ ').replace(/!==/g, ' ไม่เท่ากับ ').replace(/==/g, ' เท่ากับ ').replace(/!=/g, ' ไม่เท่ากับ ')
      .replace(/&&/g, ' และ ').replace(/\|\|/g, ' หรือ ').replace(/!(?!=)/g, 'ไม่ ').replace(/<=/g, ' ≤ ').replace(/>=/g, ' ≥ ')
      .replace(/ \. /g, ' ต่อกับ ').replace(/\btrue\b/gi, 'จริง').replace(/\bfalse\b/gi, 'เท็จ').replace(/\s+/g, ' ');
    return e.replace(/\u0001(\d+)\u0001/g, (m, i) => strs[+i]).trim();
  }
  function stmtPHP(t) {
    t = t.replace(/;\s*$/, '').trim();
    if (!t) return null;
    let m;
    if (t === '<?php') return 'เริ่มส่วนโค้ด PHP (ทำงานที่เซิร์ฟเวอร์)';
    if (t === '?>') return 'จบส่วนโค้ด PHP';
    if ((m = t.match(/^<\?(?:=|php\s+echo)\s*(.+?);?\s*\?>$/))) return `แทรกค่า ${trPHP(m[1])} ลงในหน้าเว็บ`;
    if (/^<\?php\s+(.+?)\s*\?>$/.test(t)) return stmtPHP(t.replace(/^<\?php\s+|\s*\?>$/g, ''));
    if (t.startsWith('<') && !t.startsWith('<?')) return thaiHTMLLine(t);
    if (t === '}' || t === '};') return 'จบบล็อก';
    if ((m = t.match(/^\}?\s*else\s*\{?$/))) return 'มิฉะนั้น';
    if ((m = t.match(/^\}?\s*else\s*if\s*\((.+)\)\s*\{?$/)) || (m = t.match(/^\}?\s*elseif\s*\((.+)\)\s*\{?$/))) return `หรือถ้า ${trPHP(m[1])} แล้ว`;
    if ((m = t.match(/^if\s*\((.+)\)\s*\{?$/))) return `ถ้า ${trPHP(m[1])} แล้ว`;
    if ((m = t.match(/^if\s*\((.+?)\)\s*(.+)$/))) return `ถ้า ${trPHP(m[1])} แล้ว → ${stmtPHP(m[2]) || m[2]}`;
    if ((m = t.match(/^while\s*\((.+)\)\s*\{?$/))) return `ทำซ้ำขณะที่ ${trPHP(m[1])}`;
    if ((m = t.match(/^for\s*\((.+?);(.+?);(.+?)\)\s*\{?$/))) return `ทำซ้ำโดยเริ่ม ${trPHP(m[1])} ขณะที่ ${trPHP(m[2])} แล้ว ${m[3].trim().replace(/(\$\w+)\+\+/, 'เพิ่ม $1 ทีละ 1')}`;
    if ((m = t.match(/^foreach\s*\((.+?)\s+as\s+(\$\w+)\s*=>\s*(\$\w+)\)\s*\{?$/))) return `ทำซ้ำกับข้อมูลทีละตัวใน ${trPHP(m[1])} (คีย์ → ${m[2]}, ค่า → ${m[3]})`;
    if ((m = t.match(/^foreach\s*\((.+?)\s+as\s+(\$\w+)\)\s*\{?$/))) return `ทำซ้ำกับข้อมูลทีละตัวใน ${trPHP(m[1])} โดยเก็บไว้ใน ${m[2]}`;
    if ((m = t.match(/^function\s+(\w+)\s*\((.*)\)\s*(?::\s*(\??\w+))?\s*\{?$/))) return `สร้างฟังก์ชัน ${m[1]}${m[2].trim() ? ' รับค่า ' + m[2].trim() : ' (ไม่รับค่า)'}${m[3] ? ` คืนค่าชนิด ${m[3]}` : ''}`;
    if ((m = t.match(/^return\s*(.*)$/))) return m[1] ? `ส่งค่า ${trPHP(m[1])} กลับไปให้ผู้เรียก` : 'จบการทำงานของฟังก์ชัน';
    if ((m = t.match(/^(?:echo|print)\s+(.+)$/))) return `แสดงผล ${trPHP(m[1])}`;
    if ((m = t.match(/^(require_once|require|include_once|include)\s*\(?\s*(.+?)\s*\)?$/))) return `นำไฟล์ ${m[2]} เข้ามาใช้${m[1].endsWith('_once') ? ' (เพียงครั้งเดียว)' : ''}`;
    if (t === 'session_start()') return 'เริ่มใช้งานเซสชัน (ต้องอยู่บนสุดก่อนแสดงผล)';
    if (t === 'session_destroy()') return 'ลบเซสชันทั้งหมด (ออกจากระบบ)';
    if (t === 'session_regenerate_id(true)') return 'สร้างรหัสเซสชันใหม่ ป้องกันการขโมยเซสชัน';
    if ((m = t.match(/^setcookie\((.+)\)$/))) { const a = splitTop(m[1], ','); return a[1] === '""' || a[1] === "''" ? `ลบคุกกี้ ${a[0]} (ตั้งเวลาหมดอายุย้อนหลัง)` : `สร้างคุกกี้ชื่อ ${a[0]} เก็บค่า ${trPHP(a[1] || '')}${a[2] ? ' หมดอายุ ' + trPHP(a[2]) : ''}`; }
    if ((m = t.match(/^header\(\s*["']Location:\s*([^"']+)["']\s*\)$/))) return `ส่งผู้ใช้ไปยังหน้า ${m[1]}`;
    if ((m = t.match(/^header\((.+)\)$/))) return `ส่งส่วนหัว HTTP ${m[1]}`;
    if (/^(exit|die)\b/.test(t)) return 'หยุดการทำงานของสคริปต์ทันที';
    if ((m = t.match(/^unset\((.+)\)$/))) return `ลบ ${trPHP(m[1])} ทิ้ง`;
    if ((m = t.match(/^move_uploaded_file\((.+)\)$/))) { const a = splitTop(m[1], ','); return `ย้ายไฟล์ที่อัปโหลดไปเก็บที่ ${a[1]}`; }
    if ((m = t.match(/^(\$\w+)->execute\((.*)\)$/))) return `สั่งให้คำสั่ง SQL ทำงาน${m[2] ? ' โดยส่งค่า ' + m[2] + ' แทนเครื่องหมาย ?' : ''}`;
    if ((m = t.match(/^(\$\w+)->bind_param\((.+)\)$/))) return `ผูกค่า ${splitTop(m[2], ',').slice(1).join(', ')} เข้ากับเครื่องหมาย ? ในคำสั่ง SQL`;
    if ((m = t.match(/^try\s*\{?$/))) return 'ลองทำคำสั่งต่อไปนี้ (ถ้าผิดพลาดจะไปที่ catch)';
    if ((m = t.match(/^\}?\s*catch\s*\((\w+)\s+(\$\w+)\)\s*\{?$/))) return `ถ้าเกิดข้อผิดพลาดชนิด ${m[1]} ให้ทำส่วนนี้`;
    if ((m = t.match(/^(\$\w+)\s*(\+\+|--)$/))) return m[2] === '++' ? `เพิ่มค่า ${m[1]} ขึ้น 1` : `ลดค่า ${m[1]} ลง 1`;
    if ((m = t.match(/^(\$[\w\[\]'"$>-]+)\s*(\+=|-=|\.=)\s*(.+)$/))) return m[2] === '.=' ? `ต่อข้อความ ${trPHP(m[3])} ท้าย ${m[1]}` : m[2] === '+=' ? `เพิ่มค่า ${m[1]} ขึ้น ${trPHP(m[3])}` : `ลดค่า ${m[1]} ลง ${trPHP(m[3])}`;
    if ((m = t.match(/^(\$\w+)\[\]\s*=\s*(.+)$/))) return `เพิ่ม ${trPHP(m[2])} ต่อท้ายอาร์เรย์ ${m[1]}`;
    if ((m = t.match(/^\$_SESSION\[(.+?)\]\s*=\s*(.+)$/))) return `บันทึก ${trPHP(m[2])} ลงเซสชันชื่อ ${m[1]}`;
    if ((m = t.match(/^(\$[\w\[\]'"$>-]+)\s*=\s*(.+)$/))) {
      const L = m[1], R = m[2].trim();
      let k;
      if (/^\$_POST\[/.test(R)) return `${L} ← ${trPHP(R)}`;
      if (/^\[\s*\]$/.test(R)) return `สร้างอาร์เรย์ว่างชื่อ ${L}`;
      if (/^\[.*\]$/.test(R)) return `สร้างอาร์เรย์ ${L} = ${R}`;
      if (/^new\s+mysqli\(/.test(R) || /^mysqli_connect\(/.test(R)) return `เชื่อมต่อฐานข้อมูล MySQL แล้วเก็บการเชื่อมต่อไว้ใน ${L}`;
      if (/^new\s+PDO\(/.test(R)) return `เชื่อมต่อฐานข้อมูลด้วย PDO แล้วเก็บไว้ใน ${L}`;
      if ((k = R.match(/->prepare\((.+)\)$/))) return `เตรียมคำสั่ง SQL ${k[1]} เก็บไว้ใน ${L}`;
      if (/->query\(/.test(R)) return `สั่งคำสั่ง SQL ทำงาน แล้วเก็บผลลัพธ์ไว้ใน ${L}`;
      if (/->fetchAll\(/.test(R) || /->fetch_all\(/.test(R)) return `ดึงผลลัพธ์ทุกแถวมาเก็บไว้ใน ${L}`;
      if (/->fetch\(/.test(R) || /->fetch_assoc\(/.test(R)) return `ดึงผลลัพธ์ 1 แถวมาเก็บไว้ใน ${L}`;
      if (/->get_result\(/.test(R)) return `รับผลลัพธ์ของคำสั่ง SQL เก็บไว้ใน ${L}`;
      if (/^password_hash\(/.test(R)) return `เข้ารหัสรหัสผ่านแบบทางเดียว (hash) เก็บไว้ใน ${L}`;
      if (/^password_verify\(/.test(R)) return `ตรวจสอบว่ารหัสผ่านตรงกับค่าที่เข้ารหัสไว้หรือไม่ เก็บผลใน ${L}`;
      if (/^JWT::encode\(/.test(R)) return `สร้างโทเค็น JWT เก็บไว้ใน ${L}`;
      if (/^JWT::decode\(/.test(R)) return `ถอดรหัสและตรวจสอบลายเซ็นของโทเค็น เก็บข้อมูลไว้ใน ${L}`;
      if (/^uniqid\(/.test(R) || /^bin2hex\(random_bytes/.test(R)) return `สร้างชื่อ/รหัสแบบสุ่มไม่ซ้ำ เก็บไว้ใน ${L}`;
      if (/^pathinfo\(.+PATHINFO_EXTENSION\)/.test(R)) return `ดึงนามสกุลไฟล์ เก็บไว้ใน ${L}`;
      if (/^time\(\)/.test(R)) return `${L} ← เวลาปัจจุบัน${R.replace(/^time\(\)/, '')}`;
      if (/^preg_match\(/.test(R)) return `ตรวจว่าข้อมูลตรงกับรูปแบบ (Regex) หรือไม่ เก็บผลใน ${L}`;
      if (/^filter_var\(/.test(R)) return `ตรวจสอบรูปแบบข้อมูลด้วย filter_var เก็บผลใน ${L}`;
      return `${L} ← ${trPHP(R)}`;
    }
    if ((m = t.match(/^(\w+)\((.*)\)$/))) return `เรียกใช้ฟังก์ชัน ${m[1]}(${m[2]})`;
    return trPHP(t);
  }
  const thaiPHP = wrap(t => {
    const [code, comment] = cut(t, ['//', '#', '/*']);
    if (!code) return comment ? '— ' + comment : null;
    const r = stmtPHP(code) || code;
    return r + (comment ? `   (${comment})` : '');
  });

  /* ---------- SQL ---------- */
  const TYPES = { INT: 'จำนวนเต็ม', INTEGER: 'จำนวนเต็ม', VARCHAR: 'ข้อความ', TEXT: 'ข้อความยาว', DATE: 'วันที่', DATETIME: 'วันที่และเวลา', TIMESTAMP: 'วันเวลา', DECIMAL: 'ทศนิยม', BOOLEAN: 'จริง/เท็จ', ENUM: 'ค่าจากรายการที่กำหนด' };
  function stmtSQL(t) {
    t = t.replace(/;\s*$/, '').trim();
    if (!t) return null;
    let m;
    const U = t.toUpperCase();
    if ((m = t.match(/^CREATE\s+DATABASE\s+(?:IF NOT EXISTS\s+)?(\w+)/i))) return `สร้างฐานข้อมูลชื่อ ${m[1]}`;
    if ((m = t.match(/^USE\s+(\w+)/i))) return `เลือกใช้ฐานข้อมูล ${m[1]}`;
    if ((m = t.match(/^CREATE\s+TABLE\s+(?:IF NOT EXISTS\s+)?(\w+)/i))) return `สร้างตารางชื่อ ${m[1]}`;
    if ((m = t.match(/^DROP\s+TABLE\s+(?:IF EXISTS\s+)?(\w+)/i))) return `ลบตาราง ${m[1]} ทิ้งทั้งตาราง`;
    if ((m = t.match(/^ALTER\s+TABLE\s+(\w+)\s+ADD\s+(?:COLUMN\s+)?(\w+)/i))) return `เพิ่มคอลัมน์ ${m[2]} ในตาราง ${m[1]}`;
    if ((m = t.match(/^SELECT\s+(.+?)\s+FROM\s+(\w+)(.*)$/i))) return `ดึงข้อมูล ${m[1] === '*' ? 'ทุกคอลัมน์' : m[1]} จากตาราง ${m[2]}${m[3] ? ' ' + stmtSQL(m[3]) : ''}`;
    if ((m = t.match(/^SELECT\s+(.+)$/i))) return `ดึงข้อมูล ${m[1] === '*' ? 'ทุกคอลัมน์' : m[1]}`;
    if ((m = t.match(/^FROM\s+(\w+)(.*)$/i))) return `จากตาราง ${m[1]}${m[2] ? ' ' + stmtSQL(m[2]) : ''}`;
    if ((m = t.match(/^INSERT\s+INTO\s+(\w+)\s*(\(.*?\))?\s*(VALUES\s*(.*))?$/i))) return `เพิ่มข้อมูลใหม่ลงในตาราง ${m[1]}${m[2] ? ' คอลัมน์ ' + m[2] : ''}${m[4] ? ' ค่า ' + m[4] : ''}`;
    if ((m = t.match(/^VALUES\s*(.+)$/i))) return `ด้วยค่า ${m[1]}`;
    if ((m = t.match(/^UPDATE\s+(\w+)\s*(?:SET\s+(.+?))?(\s+WHERE.*)?$/i))) return `แก้ไขข้อมูลในตาราง ${m[1]}${m[2] ? ' กำหนด ' + m[2] : ''}${m[3] ? ' ' + stmtSQL(m[3].trim()) : ''}`;
    if ((m = t.match(/^SET\s+(.+)$/i))) return `กำหนดค่า ${m[1]}`;
    if ((m = t.match(/^DELETE\s+FROM\s+(\w+)(.*)$/i))) return `ลบข้อมูลจากตาราง ${m[1]}${m[2].trim() ? ' ' + stmtSQL(m[2].trim()) : ' (ทุกแถว! ระวัง)'}`;
    if ((m = t.match(/^WHERE\s+(.+?)(\s+(?:ORDER|LIMIT|GROUP).*)?$/i))) return `เฉพาะแถวที่ ${m[1].replace(/\bAND\b/gi, 'และ').replace(/\bOR\b/gi, 'หรือ').replace(/\bLIKE\b/gi, 'คล้ายกับ')}${m[2] ? ' ' + stmtSQL(m[2].trim()) : ''}`;
    if ((m = t.match(/^ORDER\s+BY\s+(\w+)\s*(DESC|ASC)?(.*)$/i))) return `เรียงตาม ${m[1]} ${m[2] && m[2].toUpperCase() === 'DESC' ? 'จากมากไปน้อย' : 'จากน้อยไปมาก'}${m[3].trim() ? ' ' + stmtSQL(m[3].trim()) : ''}`;
    if ((m = t.match(/^LIMIT\s+(\d+)/i))) return `เอาเฉพาะ ${m[1]} แถวแรก`;
    if ((m = t.match(/^(?:INNER\s+|LEFT\s+)?JOIN\s+(\w+)(?:\s+\w+)?\s+ON\s+(.+)$/i))) return `เชื่อมกับตาราง ${m[1]} โดยจับคู่ ${m[2]}`;
    if ((m = t.match(/^GROUP\s+BY\s+(.+)$/i))) return `จัดกลุ่มตาม ${m[1]}`;
    if ((m = t.match(/^PRIMARY\s+KEY\s*\((.+)\)/i))) return `กำหนด ${m[1]} เป็นคีย์หลัก`;
    if ((m = t.match(/^FOREIGN\s+KEY\s*\((\w+)\)\s*REFERENCES\s+(\w+)\s*\((\w+)\)/i))) return `${m[1]} เป็นคีย์นอก อ้างอิงคอลัมน์ ${m[3]} ของตาราง ${m[2]}`;
    if (t === ')' || /^\)\s*(ENGINE|DEFAULT|CHARSET)?/i.test(t)) return 'จบการกำหนดโครงสร้างตาราง';
    if ((m = t.replace(/,$/, '').match(/^(\w+)\s+(INT|INTEGER|VARCHAR|TEXT|DATE|DATETIME|TIMESTAMP|DECIMAL|BOOLEAN|ENUM)\b(\([^)]*\))?(.*)$/i))) {
      const ty = m[2].toUpperCase(), rest = m[4].toUpperCase(), p = [];
      if (/AUTO_?INCREMENT/.test(rest)) p.push('เพิ่มค่าอัตโนมัติ');
      if (/PRIMARY KEY/.test(rest)) p.push('เป็นคีย์หลัก');
      if (/NOT NULL/.test(rest)) p.push('ห้ามว่าง');
      if (/UNIQUE/.test(rest)) p.push('ห้ามซ้ำ');
      if (/DEFAULT/.test(rest)) p.push('มีค่าเริ่มต้น');
      return `คอลัมน์ ${m[1]} ชนิด${TYPES[ty] || ty}${m[3] && ty === 'VARCHAR' ? ` ยาวไม่เกิน ${m[3].replace(/[()]/g, '')} ตัวอักษร` : ''}${p.length ? ' (' + p.join(', ') + ')' : ''}`;
    }
    if (U.startsWith('AND ') || U.startsWith('OR ')) return t.replace(/^AND/i, 'และ').replace(/^OR/i, 'หรือ');
    return t;
  }
  const thaiSQL = wrap(t => { const [code, comment] = cut(t, ['--']); if (!code) return comment ? '— ' + comment : null; return (stmtSQL(code) || code) + (comment ? `   (${comment})` : ''); });

  /* ---------- JavaScript ---------- */
  function trJS(e) {
    return String(e).replace(/document\.getElementById\((['"])(.+?)\1\)/g, 'องค์ประกอบ id="$2"').replace(/document\.querySelector\((['"])(.+?)\1\)/g, 'องค์ประกอบ "$2"')
      .replace(/\.value\.trim\(\)/g, ' (ค่าที่กรอก ตัดช่องว่าง)').replace(/\.value/g, ' (ค่าที่กรอก)').replace(/\.length/g, ' (ความยาว)')
      .replace(/===/g, ' เท่ากับ ').replace(/!==/g, ' ไม่เท่ากับ ').replace(/&&/g, ' และ ').replace(/\|\|/g, ' หรือ ').replace(/!(?!=)/g, 'ไม่ ')
      .replace(/\.test\((.+?)\)/g, ' ตรงรูปแบบ $1').replace(/\s+/g, ' ').trim();
  }
  function stmtJS(t) {
    t = t.replace(/;\s*$/, '').trim();
    if (!t) return null;
    let m;
    if (t.startsWith('<')) return thaiHTMLLine(t);
    if (/^\}\s*\)?;?$/.test(t) || t === '});') return 'จบบล็อก';
    if ((m = t.match(/^\}?\s*else\s*\{?$/))) return 'มิฉะนั้น';
    if ((m = t.match(/^\}?\s*else if\s*\((.+)\)\s*\{?$/))) return `หรือถ้า ${trJS(m[1])} แล้ว`;
    if ((m = t.match(/^if\s*\((.+)\)\s*\{?$/))) return `ถ้า ${trJS(m[1])} แล้ว`;
    if ((m = t.match(/^if\s*\((.+?)\)\s*(.+)$/))) return `ถ้า ${trJS(m[1])} แล้ว → ${stmtJS(m[2])}`;
    if ((m = t.match(/^(.+?)\.addEventListener\((['"])(\w+)\2,\s*(?:function\s*\((\w*)\)|\((\w*)\)\s*=>)\s*\{?$/))) return `เมื่อเกิดเหตุการณ์ "${m[3]}" ที่ ${trJS(m[1])} ให้ทำคำสั่งต่อไปนี้`;
    if ((m = t.match(/^function\s+(\w+)\s*\((.*)\)\s*\{?$/))) return `สร้างฟังก์ชัน ${m[1]}${m[2] ? ' รับค่า ' + m[2] : ''}`;
    if ((m = t.match(/^return\s*(.*)$/))) return m[1] ? `ส่งค่า ${trJS(m[1])} กลับ` : 'จบฟังก์ชัน';
    if ((m = t.match(/^(\w+)\.preventDefault\(\)$/))) return 'ยกเลิกการทำงานปกติ (ไม่ส่งฟอร์ม)';
    if ((m = t.match(/^alert\((.+)\)$/))) return `แสดงกล่องข้อความ ${m[1]}`;
    if ((m = t.match(/^console\.log\((.+)\)$/))) return `แสดงค่า ${m[1]} ในคอนโซล (สำหรับตรวจสอบ)`;
    if ((m = t.match(/^(.+?)\.textContent\s*=\s*(.+)$/))) return `เปลี่ยนข้อความใน ${trJS(m[1])} เป็น ${m[2]}`;
    if ((m = t.match(/^(.+?)\.classList\.(add|remove|toggle)\((.+)\)$/))) return `${m[2] === 'add' ? 'เพิ่ม' : m[2] === 'remove' ? 'ลบ' : 'สลับ'} class ${m[3]} ที่ ${trJS(m[1])}`;
    if ((m = t.match(/^(?:const|let|var)\s+(\w+)\s*=\s*(.+)$/))) {
      if (/^\/.+\/[gimsuy]*$/.test(m[2])) return `สร้างรูปแบบ (Regex) ${m[2]} ชื่อ ${m[1]}`;
      if (/^document\./.test(m[2])) return `ให้ ${m[1]} อ้างถึง ${trJS(m[2])} บนหน้าเว็บ`;
      return `สร้างตัวแปร ${m[1]} ← ${trJS(m[2])}`;
    }
    if ((m = t.match(/^(\w+)\s*=\s*(.+)$/))) return `${m[1]} ← ${trJS(m[2])}`;
    return trJS(t);
  }
  const thaiJS = wrap(t => { const [code, comment] = cut(t, ['//', '/*']); if (!code) return comment ? '— ' + comment : null; return (stmtJS(code) || code) + (comment ? `   (${comment})` : ''); });

  /* ---------- CSS ---------- */
  const PROPS = {
    color: 'สีตัวอักษร', background: 'พื้นหลัง', 'background-color': 'สีพื้นหลัง', 'font-size': 'ขนาดตัวอักษร', 'font-family': 'แบบอักษร', 'font-weight': 'ความหนาตัวอักษร',
    margin: 'ระยะห่างภายนอก (margin)', padding: 'ระยะห่างภายใน (padding)', border: 'เส้นขอบ', 'border-radius': 'ความโค้งของมุม', width: 'ความกว้าง', height: 'ความสูง',
    'max-width': 'ความกว้างสูงสุด', display: 'รูปแบบการแสดงผล', 'text-align': 'การจัดแนวข้อความ', gap: 'ระยะห่างระหว่างช่อง', 'grid-template-columns': 'การแบ่งคอลัมน์',
    'justify-content': 'การจัดเรียงแนวนอน', 'align-items': 'การจัดเรียงแนวตั้ง', 'flex-direction': 'ทิศทางการเรียง', 'line-height': 'ระยะห่างบรรทัด', 'box-shadow': 'เงา', cursor: 'รูปเคอร์เซอร์', 'flex-wrap': 'การขึ้นบรรทัดใหม่ของกล่อง'
  };
  const thaiCSS = wrap(t => {
    const [code, comment] = cut(t, ['/*']);
    if (!code) return comment ? '— ' + comment : null;
    let m, r;
    if (code === '}') r = 'จบการกำหนดรูปแบบ';
    else if ((m = code.match(/^@media\s*\(max-width:\s*([^)]+)\)\s*\{?$/))) r = `เมื่อหน้าจอกว้างไม่เกิน ${m[1]} (เช่น มือถือ) ให้ใช้รูปแบบต่อไปนี้`;
    else if ((m = code.match(/^@media\s*\(min-width:\s*([^)]+)\)\s*\{?$/))) r = `เมื่อหน้าจอกว้างตั้งแต่ ${m[1]} ขึ้นไป ให้ใช้รูปแบบต่อไปนี้`;
    else if ((m = code.match(/^(.+?)\s*\{$/))) r = `กำหนดรูปแบบให้ ${m[1].replace(/^\./, 'class ').replace(/^#/, 'id ')}`;
    else if ((m = code.match(/^([a-z-]+)\s*:\s*(.+?);?$/))) r = `${PROPS[m[1]] || m[1]} = ${m[2]}`;
    else r = code;
    return r + (comment ? `   (${comment})` : '');
  });

  const thaiHTML = wrap(t => thaiHTMLLine(t) || (t.startsWith('<?') ? stmtPHP(t) : t));

  const stmt = fn => s => { const r = fn(s); return r ? r.trim() : ''; };
  addLang('php', { hl: hlPHP, thai: thaiPHP, stmt: stmt(thaiPHP) });
  addLang('html', { hl: s => (/<\?/.test(s) ? hlPHP(s) : hlHTML(s)), thai: thaiHTML, stmt: stmt(thaiHTML) });
  addLang('css', { hl: hlCSS, thai: thaiCSS, stmt: stmt(thaiCSS) });
  addLang('sql', { hl: hlSQL, thai: thaiSQL, stmt: stmt(thaiSQL) });
  addLang('js', { hl: hlJS, thai: thaiJS, stmt: stmt(thaiJS) });
  addLang('bash', { hl: makeHL(/(#.*$)|("[^"]*"|'[^']*')|^(\s*\$?\s*\w[\w-]*)/gm, ['tk-c', 'tk-s', 'tk-f']) });
  addLang('text', {});
})();
