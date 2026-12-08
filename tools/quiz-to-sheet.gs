/**
 * รับผลแบบทดสอบท้ายหน่วยจากเว็บไซต์ IT Tech Class แล้วบันทึกลง Google Sheets
 *
 * วิธีติดตั้ง (ทำครั้งเดียว ประมาณ 5 นาที)
 *  1. เปิด https://sheets.new สร้าง Google Sheet ใหม่ ตั้งชื่อ เช่น "คะแนนแบบทดสอบ IT Tech Class"
 *  2. เมนู ส่วนขยาย (Extensions) → Apps Script
 *  3. ลบโค้ดเดิมทั้งหมด แล้ววางโค้ดในไฟล์นี้ → กดบันทึก (ไอคอนแผ่นดิสก์)
 *  4. กดปุ่ม ทำให้ใช้งานได้ (Deploy) → การทำให้ใช้งานได้รายการใหม่ (New deployment)
 *     - เลือกประเภท (รูปเฟือง) → เว็บแอป (Web app)
 *     - เรียกใช้งานในฐานะ (Execute as): ฉัน (Me)
 *     - ผู้ที่มีสิทธิ์เข้าถึง (Who has access): ทุกคน (Anyone)
 *     - กด ทำให้ใช้งานได้ → อนุญาตสิทธิ์ (Authorize access) ด้วยบัญชี Google ของครู
 *       (ถ้าขึ้นว่า "Google hasn't verified this app" ให้กด Advanced → Go to ... (unsafe) เพราะเป็นสคริปต์ของครูเอง)
 *  5. คัดลอก URL ของเว็บแอป (ลงท้ายด้วย /exec) ไปใส่ในค่า QUIZ_ENDPOINT ที่ด้านบนของ assets/js/site.js
 *
 * ผลที่ได้
 *  - แต่ละรายวิชาแยกเป็นแท็บของตัวเอง (ชื่อแท็บ = รหัสวิชา) หนึ่งแถวต่อการส่งหนึ่งครั้ง
 *  - คอลัมน์ "ครั้งที่ส่ง" มากกว่า 1 แปลว่านักเรียนคนเดิมส่งหน่วยเดิมซ้ำ (เช่น เปลี่ยนเครื่องหรือล้างข้อมูลเบราว์เซอร์)
 *  - เมนู "IT Tech Class → สร้างตารางสรุปคะแนน" รวมคะแนนครั้งแรกของนักเรียนแต่ละคนเป็นตาราง (แถว = นักเรียน, คอลัมน์ = หน่วย)
 */

const HEADERS = ['เวลาที่ส่ง', 'ชั้นเรียน', 'เลขที่', 'ชื่อ-นามสกุล', 'หน่วย', 'ชื่อหน่วย', 'คะแนน', 'เต็ม', 'ร้อยละ', 'ครั้งที่ส่ง', 'คำตอบ', 'เวลาในเครื่องนักเรียน'];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000); // นักเรียนส่งพร้อมกันทั้งห้อง ให้เขียนทีละคน
  try {
    const d = JSON.parse(e.postData.contents);
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const tab = clean_(d.course) || 'อื่น ๆ';
    let sh = ss.getSheetByName(tab);
    if (!sh) {
      sh = ss.insertSheet(tab);
      sh.appendRow(HEADERS);
      sh.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold').setBackground('#ede9fe');
      sh.setFrozenRows(1);
      sh.getRange('C:C').setNumberFormat('@'); // เก็บเลขที่เป็นข้อความ เพื่อไม่ให้ 045 กลายเป็น 45
      sh.getRange('L:L').setNumberFormat('@');
    }
    const name = clean_(d.name), no = clean_(d.no), cls = clean_(d.cls), unit = clean_(d.unit);
    const score = Number(d.score) || 0, total = Number(d.total) || 0;
    // นับว่าคนนี้เคยส่งหน่วยนี้มาแล้วกี่ครั้ง
    let attempt = 1;
    const last = sh.getLastRow();
    if (last > 1) {
      const rows = sh.getRange(2, 2, last - 1, 4).getValues(); // ชั้นเรียน, เลขที่, ชื่อ, หน่วย
      rows.forEach(r => { if (String(r[0]) === cls && String(r[1]) === no && String(r[2]) === name && String(r[3]) === unit) attempt++; });
    }
    sh.appendRow([new Date(), cls, no, name, unit, clean_(d.unitTitle), score, total,
      total ? Math.round(score / total * 100) : '', attempt, clean_(d.answerText), clean_(d.time)]);
    if (attempt > 1) sh.getRange(sh.getLastRow(), 1, 1, HEADERS.length).setBackground('#fef3c7');
    return out_({ ok: true, attempt: attempt });
  } catch (err) {
    return out_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

// เปิด URL ในเบราว์เซอร์เพื่อตรวจว่าติดตั้งสำเร็จ
function doGet() {
  return out_({ ok: true, message: 'IT Tech Class quiz receiver is running' });
}

function onOpen() {
  SpreadsheetApp.getUi().createMenu('IT Tech Class')
    .addItem('สร้างตารางสรุปคะแนน', 'buildSummary')
    .addToUi();
}

// รวมคะแนนครั้งแรกของนักเรียนแต่ละคน แยกแท็บตามรายวิชา (สรุป-<รหัสวิชา>)
function buildSummary() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ss.getSheets().forEach(sh => {
    const name = sh.getName();
    if (name.indexOf('สรุป-') === 0 || sh.getLastRow() < 2) return;
    if (sh.getRange(1, 1).getValue() !== HEADERS[0]) return;
    const rows = sh.getRange(2, 1, sh.getLastRow() - 1, HEADERS.length).getValues();
    const units = [], students = {}, order = [];
    rows.forEach(r => {
      const key = r[1] + '|' + r[2] + '|' + r[3], unit = String(r[4]);
      if (units.indexOf(unit) < 0) units.push(unit);
      if (!students[key]) { students[key] = { cls: r[1], no: r[2], name: r[3], s: {} }; order.push(key); }
      if (!(unit in students[key].s)) students[key].s[unit] = r[6]; // ใช้ครั้งแรกเท่านั้น
    });
    units.sort((a, b) => (parseInt(a.replace(/\D/g, ''), 10) || 0) - (parseInt(b.replace(/\D/g, ''), 10) || 0));
    order.sort((a, b) => {
      const x = students[a], y = students[b];
      return String(x.cls).localeCompare(String(y.cls), 'th') || (Number(x.no) - Number(y.no));
    });
    const out = [['ชั้นเรียน', 'เลขที่', 'ชื่อ-นามสกุล'].concat(units.map(u => u.replace('unit-', 'หน่วย '))).concat(['รวม'])];
    order.forEach(k => {
      const st = students[k], sc = units.map(u => (u in st.s ? st.s[u] : ''));
      out.push([st.cls, st.no, st.name].concat(sc).concat([sc.reduce((a, b) => a + (Number(b) || 0), 0)]));
    });
    const tn = 'สรุป-' + name;
    const sum = ss.getSheetByName(tn) || ss.insertSheet(tn);
    sum.clear();
    sum.getRange(1, 1, out.length, out[0].length).setValues(out);
    sum.getRange(1, 1, 1, out[0].length).setFontWeight('bold').setBackground('#dcfce7');
    sum.setFrozenRows(1);
    sum.autoResizeColumns(1, out[0].length);
  });
  SpreadsheetApp.getUi().alert('สร้างตารางสรุปคะแนนเรียบร้อยแล้ว (แท็บที่ขึ้นต้นด้วย "สรุป-")');
}

// ตัดความยาว และกันสูตร (ข้อความที่ขึ้นต้นด้วย = + - @ จะถูกตีความเป็นสูตรใน Sheets)
function clean_(v) {
  let s = String(v == null ? '' : v).slice(0, 200).trim();
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
