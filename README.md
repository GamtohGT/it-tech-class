# IT Tech Class — เว็บสื่อการสอนสาขาเทคโนโลยีสารสนเทศ (ปวช.)

เว็บไซต์แบบ Static (HTML/CSS/JavaScript ล้วน) ไม่ต้องติดตั้งโปรแกรมใด ๆ — ดับเบิลคลิก `index.html` เพื่อเปิดได้ทันที

## โครงสร้างไฟล์

```
index.html                       หน้าแรก (รายการวิชา)
courses/21900-1002/              วิชาโครงสร้างข้อมูลและอัลกอริทึมเบื้องต้น
  index.html                     หน้ารายวิชา (คำอธิบาย สมรรถนะ แผนการสอน)
  unit-0.html                    ปูพื้นฐาน Python สำหรับผู้ที่ยังไม่เคยเขียนโปรแกรม
  unit-1.html … unit-4.html      เนื้อหาหน่วยที่ 1–4 + ใบงาน + แบบทดสอบ
courses/21901-2003/              วิชาการพัฒนาเว็บแอปพลิเคชัน (PHP + MySQL) หน่วย 0–6
courses/21910-2015/              วิชาโปรแกรมมัลติมีเดีย (Canva/Photopea/Audacity/CapCut + สมาร์ตโฟน) หน่วย 1–7
  docs/                          เอกสารประกอบการเรียน PDF (หน่วยละไฟล์ + รวมเล่ม)
tools/build_handouts.py          สคริปต์สร้างเอกสาร PDF จากหน้าเว็บ
assets/css/style.css             สไตล์ทั้งหมด (รองรับธีมมืด/สว่าง)
assets/js/engine.js              เครื่องมือแอนิเมชันทีละขั้น (Stage + Player)
assets/js/viz-linear.js          แอนิเมชันหน่วย 1: array, memory, linkedlist, stack, queue, git
assets/js/viz-nonlinear.js       แอนิเมชันหน่วย 2: treeterms, bst, traversal, recursion, graphtypes, graphrep, graphsearch, bigo
assets/js/viz-sortsearch.js      แอนิเมชันหน่วย 3: sort, search, hash, bench
assets/js/viz-app.js             แอนิเมชันหน่วย 4: flowchart, undo
assets/js/viz-python.js          แอนิเมชันหน่วย 0: pytrace (data-ex = vars, ifelse, while, range, forlist, list, stack, func, class)
assets/js/web-langs.js           ไฮไลต์และแปลโค้ด PHP / HTML / CSS / SQL / JS เป็นภาษาไทย
assets/js/viz-web.js             วิชาเว็บ: playground, steps, clientserver, phptrace, boxmodel
assets/js/viz-web-data.js        วิชาเว็บ: formsubmit, upload, xss, regex, sql, crud, sqli
assets/js/viz-web-state.js       วิชาเว็บ: cookie, session, jwt, unittest, golive
assets/js/viz-media-a.js         วิชามัลติมีเดีย (DSA.media helpers): moodtone, scripttimer, shotsize, storyboard, exposure, light3, vecras, layers, imageadj, cutout, audiolab, mixer
assets/js/viz-media-b.js         วิชามัลติมีเดีย (โหลดหลัง media-a): cameramove, filename, easing, keyframe, timeline, typo, srt, exportcalc, seo, qacheck
assets/css/media.css             สไตล์ของห้องทดลองมัลติมีเดีย (ลิงก์ต่อจาก style.css เฉพาะหน้าวิชานี้)
assets/vendor/sqljs/             SQLite ในเบราว์เซอร์ (ใช้กับห้องทดลอง SQL ทำงานได้แม้ไม่มีอินเทอร์เน็ต)
assets/js/site.js                สารบัญอัตโนมัติ แบบทดสอบ ปุ่มคัดลอกโค้ด ธีม
```

## วางแอนิเมชันในหน้าเนื้อหา

ใส่ `div` ที่มี `data-viz` แล้วโหลดสคริปต์ของแอนิเมชันนั้นท้ายหน้า เช่น

```html
<div data-viz="sort" data-algo="quick"></div>
<div data-viz="search" data-algo="binary"></div>
<div data-viz="linkedlist" data-variant="double"></div>
<div data-viz="graphsearch" data-algo="dfs"></div>
```

## ตัวแปลโค้ด Python เป็นภาษาไทย

ทุกบล็อก `<pre class="code" data-lang="python">` และโค้ดในแอนิเมชันจะมีปุ่ม "🇹🇭 แปลเป็นภาษาไทย" อัตโนมัติ
(ตัวแปลอยู่ใน `engine.js` ฟังก์ชัน `toThai()` ใช้กฎจับรูปแบบคำสั่ง ถ้าเจอบรรทัดที่แปลไม่สวย ให้เพิ่มคอมเมนต์ `# คำอธิบาย` ท้ายบรรทัด ระบบจะแสดงคอมเมนต์ประกอบ)

## เขียนโค้ดตัวอย่างในหน้าเนื้อหา

ใช้ `<textarea class="code-src" data-lang="php">...</textarea>` เขียนโค้ดได้ตรง ๆ โดยไม่ต้องแปลง `<` `>`
ห้องทดลองโค้ดที่แก้ได้และเห็นผลทันที: `<div data-viz="playground" data-title="..."><textarea class="pg-src">...HTML...</textarea></div>`

## แบบทดสอบ

```html
<div class="quiz">
  <div class="q" data-a="2">          <!-- data-a = ข้อที่ถูก (เริ่มนับ 1) -->
    <p>คำถาม</p>
    <ol class="opts"><li>ตัวเลือก ก</li><li>ตัวเลือก ข</li><li>ตัวเลือก ค</li><li>ตัวเลือก ง</li></ol>
    <div class="explain">คำอธิบายเฉลย</div>
  </div>
</div>
```

แบบทดสอบท้ายหน่วยอยู่ **หน้าแยก** `courses/<วิชา>/quiz-N.html` (หน้าเนื้อหา unit-N.html มีเพียงปุ่ม "เริ่มทำแบบทดสอบ" ใน `.quiz-cta`) และหน้ารายวิชามีรายการลิงก์ในหัวข้อ `#quizzes` — เอกสาร PDF จึงไม่มีข้อสอบและเฉลย

site.js เพิ่มให้อัตโนมัติ:
- ฟอร์ม **ชื่อ-นามสกุล / เลขที่หรือรหัส 3 ตัวท้าย / ชั้นเรียน** ต้องกรอกก่อน จึงจะเลือกคำตอบได้
- เลือกและเปลี่ยนคำตอบได้จนกว่าจะกด **ส่งคำตอบ** ส่งได้ **ครั้งเดียว** (ไม่มีปุ่มทำใหม่) แล้วจึงแสดงคะแนนและเฉลย
- ผลที่ส่งแล้วถูกจำไว้ในเบราว์เซอร์ (`itc-quiz:<วิชา>/<หน่วย>`) เปิดหน้าซ้ำก็เห็นผลเดิม ถ้าส่งไม่สำเร็จจะลองส่งใหม่ทุกครั้งที่เปิดหน้านั้น

### ตั้งค่าการส่งคะแนนเข้า Google Sheets ของครู

1. ทำตามขั้นตอนที่ด้านบนของไฟล์ `tools/quiz-to-sheet.gs` (สร้าง Google Sheet → Apps Script → วางโค้ด → Deploy เป็น Web app แบบ Anyone)
2. นำ URL ที่ลงท้ายด้วย `/exec` ไปใส่ใน `const QUIZ_ENDPOINT = '...'` ที่ด้านบนของ `assets/js/site.js` แล้ว push ขึ้น GitHub
3. คะแนนจะเข้า Sheet แยกแท็บตามรหัสวิชา เมนู **IT Tech Class → สร้างตารางสรุปคะแนน** จะสร้างตารางนักเรียน × หน่วย (ใช้คะแนนครั้งแรก) แถวสีเหลือง = ส่งซ้ำ (เช่น เปลี่ยนเครื่องหรือล้างข้อมูลเบราว์เซอร์)

## สร้างเอกสารประกอบการเรียน (PDF) ใหม่

เมื่อแก้ไขเนื้อหาในหน้าเว็บ ให้สร้าง PDF ใหม่เพื่อให้เอกสารตรงกับเว็บ (ต้องมี Google Chrome หรือ Microsoft Edge)

```
pip install playwright pymupdf
python tools/build_handouts.py              # ทุกวิชา
python tools/build_handouts.py 21901-2003   # เฉพาะวิชาที่ระบุ
```
เพิ่มวิชาใหม่ในสคริปต์ได้ที่ตัวแปร `COURSES`

สคริปต์จะจัดแอนิเมชันแต่ละตัวไปยังขั้นที่เหมาะสมแล้วถ่ายภาพลงเอกสาร ใส่สารบัญหน้าปก เลขหน้า และเฉลยท้ายเล่ม
ปรับขั้นของแอนิเมชันที่จะถ่ายได้ที่ตัวแปร `VIZ_SETUP` ในสคริปต์ และซ่อนส่วนที่ไม่ต้องการพิมพ์ด้วย class `no-print`

## เพิ่มวิชาใหม่

1. สร้างโฟลเดอร์ `courses/<รหัสวิชา>/` แล้วคัดลอก `unit-1.html` ไปเป็นต้นแบบ
2. เพิ่มการ์ดวิชาใน `index.html`
3. ถ้าต้องการแอนิเมชันใหม่ ให้เขียนด้วย `DSA.register('ชื่อ', root => { ... })` โดยดูตัวอย่างจากไฟล์ `viz-*.js`

## เผยแพร่ออนไลน์ (เข้ารหัสเนื้อหา)

ที่เก็บนี้คือ **ต้นฉบับ** (ควรเป็น private) ส่วนเว็บที่นักเรียนเห็นคือที่เก็บ `GamtohGT/itc` → https://gamtohgt.github.io/itc/ ซึ่งมีเฉพาะไฟล์ที่เข้ารหัสแล้ว

1. แก้เนื้อหาในโฟลเดอร์นี้ → `python tools/build_handouts.py` (ถ้าแก้เนื้อหาที่อยู่ใน PDF)
2. `python tools/build_site.py` → เข้ารหัสทุกหน้าลง `_site/` (โฟลเดอร์นี้เป็น git ของที่เก็บ itc)
3. `cd _site && git add -A && git commit -m "update" && git push`

- หน้าแรกและ `assets/` ไม่เข้ารหัส · หน้ารายวิชาใช้ **รหัสรายวิชา** · unit-N / quiz-N / PDF ของหน่วยใช้ **รหัสรายวิชา + รหัสหน่วย** · PDF รวมเล่มใช้รหัสรายวิชา
- รหัสอยู่ใน `tools/codes.json` และสรุปสำหรับพิมพ์ที่ `teacher-codes.html` (ทั้งสองไฟล์อยู่ใน .gitignore ห้ามอัปโหลด)
- ห้องใหม่ / ภาคเรียนใหม่: `python tools/build_site.py --new-codes <รหัสวิชา>` · เปลี่ยนเฉพาะหน่วย: `--new-unit-code <รหัสวิชา> <หน่วย>` แล้ว push `_site/`
- รหัสจำไว้แค่ใน sessionStorage (หายเมื่อปิดเบราว์เซอร์) เว้นแต่นักเรียนติ๊ก "จำรหัสในเครื่องนี้" · ปุ่ม 🔒 บนแถบด้านบนล้างรหัสของรายวิชานั้น
