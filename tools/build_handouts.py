"""
สร้างเอกสารประกอบการเรียน (PDF) จากหน้าเว็บของแต่ละหน่วย

วิธีใช้ (ต้องมี Python + Playwright และ Google Chrome หรือ Microsoft Edge):
    pip install playwright pymupdf
    python tools/build_handouts.py              # สร้างทุกวิชา
    python tools/build_handouts.py 21901-2003   # สร้างเฉพาะวิชาที่ระบุ

ผลลัพธ์จะอยู่ที่ courses/<รหัสวิชา>/docs/
เพิ่มวิชาใหม่: เพิ่มรายการใน COURSES ด้านล่าง
รันใหม่ทุกครั้งที่แก้ไขเนื้อหาในหน้าเว็บ เพื่อให้เอกสาร PDF ตรงกับเว็บเสมอ
"""
import pathlib
import sys

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
COURSES = {
    "21900-1002": {
        "name": "21900-1002 โครงสร้างข้อมูลและอัลกอริทึมเบื้องต้น",
        "units": {
            0: "พื้นฐานภาษา Python",
            1: "โครงสร้างข้อมูลแบบเชิงเส้น",
            2: "โครงสร้างข้อมูลแบบไม่เชิงเส้น",
            3: "อัลกอริทึมการจัดเรียงและค้นหาข้อมูล",
            4: "โปรแกรมประยุกต์แก้ปัญหาเป็นทีม",
        },
    },
    "21901-2003": {
        "name": "21901-2003 การพัฒนาเว็บแอปพลิเคชัน",
        "units": {
            0: "ทบทวน HTML และ CSS",
            1: "โครงสร้างและส่วนติดต่อผู้ใช้เว็บแอปพลิเคชัน",
            2: "โมดูลฟังก์ชันและประมวลผลข้อมูล",
            3: "ฟอร์มรับข้อมูลและตรวจสอบความถูกต้อง",
            4: "เชื่อมต่อและจัดการข้อมูลกับฐานข้อมูล",
            5: "จัดการสถานะด้วย Cookies, Session และ JWT",
            6: "ทดสอบและประเมินผลเพื่อเปิดใช้งานจริง",
        },
    },
    "21910-2015": {
        "name": "21910-2015 โปรแกรมมัลติมีเดีย",
        "units": {
            1: "ออกแบบ Story Board",
            2: "ภาพนิ่งและภาพกราฟิก",
            3: "บันทึกและตัดต่อผสมไฟล์เสียง",
            4: "ถ่ายทำวิดีโอ",
            5: "Motion Graphic",
            6: "ตัดต่อและใส่เทคนิคพิเศษ",
            7: "ตรวจสอบ เผยแพร่ และนำเสนอ",
        },
    },
}
BROWSERS = [
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
]

# วิธีจัดแอนิเมชันให้อยู่ในขั้นที่อธิบายได้ดีก่อนบันทึกลงเอกสาร
#   clicks : ข้อความบนปุ่มที่จะกดตามลำดับ (ไม่ระบุ = กดปุ่มหลักปุ่มแรก)
#   frac   : ตำแหน่งขั้นตอนที่จะหยุด (0 = ขั้นแรก, 1 = ขั้นสุดท้าย)
VIZ_SETUP = {
    "memory": {"clicks": ["Static", "Dynamic: สร้าง", "Dynamic: สร้าง", "Dynamic: สร้าง"], "frac": 1},
    "stack": {"clicks": ["Push", "Push", "Push"], "frac": 1},
    "queue": {"clicks": ["Enqueue", "Enqueue", "Enqueue", "Dequeue"], "frac": 1},
    "git": {"clicks": ["แก้ไขไฟล์", "แก้ไขไฟล์", "git add", "git commit", "แก้ไขไฟล์"], "frac": 1},
    "treeterms": {"clicks": ["Level / Height"], "frac": None},
    "graphtypes": {"clicks": ["B"], "frac": None},
    "hash": {"clicks": ["ใส่ตัวอย่างถัดไป"] * 4, "frac": 0.6},
    "undo": {"clicks": ["พิมพ์", "พิมพ์", "พิมพ์", "Undo"], "frac": 1},
    "linkedlist": {"frac": 0.7},
    "bigo": {"clicks": [], "frac": None},
    # วิชาการพัฒนาเว็บแอปพลิเคชัน
    "clientserver": {"clicks": ["Dynamic"], "frac": 0.6},
    "formsubmit": {"frac": 0.8},
    "upload": {"clicks": ["อัปโหลด"], "frac": 1},
    "cookie": {"clicks": ["เลือกธีมมืด"], "frac": 0.75},
    "session": {"clicks": ["ล็อกอิน (รหัสผ่านถูก)"], "frac": 0.8},
    "sql": {"clicks": ["เชื่อมตาราง (JOIN)"], "frac": None},
    "crud": {"clicks": ["ดูข้อมูลทั้งหมด"], "frac": None},
    "sqli": {"clicks": ["admin' --"], "frac": None},
    **{k: {"clicks": [], "frac": None} for k in ["playground", "steps", "boxmodel", "xss", "regex", "jwt", "unittest", "golive"]},
    # วิชาโปรแกรมมัลติมีเดีย (ห้องทดลองแบบโต้ตอบ ไม่มีแถบขั้นตอน)
    "light3": {"clicks": ["สูตรมาตรฐาน"], "frac": None},
    "audiolab": {"clicks": ["ตัดเสียงฮัม", "ลดเสียงรบกวน", "ตัดช่วงเงียบ", "Compressor", "Normalize"], "frac": None},
    "keyframe": {"clicks": ["เล่น"], "frac": None},
    **{k: {"clicks": [], "frac": None} for k in [
        "moodtone", "scripttimer", "shotsize", "storyboard", "exposure", "vecras", "layers", "imageadj", "cutout",
        "mixer", "cameramove", "filename", "easing", "timeline", "typo", "srt", "exportcalc", "seo", "qacheck"]},
}
SKIP_VIZ = {"bench"}  # ต้องวัดเวลาจริงบนเครื่อง จึงแสดงเป็นข้อความแนะนำแทน


def find_browser():
    for p in BROWSERS:
        if pathlib.Path(p).exists():
            return p
    return None


def prepare_viz(page, viz, kind):
    cfg = VIZ_SETUP.get(kind, {})
    clicks = cfg.get("clicks")
    if clicks is None:
        btn = viz.query_selector(".viz-controls button.primary")
        if btn:
            btn.click()
            page.wait_for_timeout(150)
    else:
        for text in clicks:
            clicked = viz.evaluate(
                "(el, t) => { const b = [...el.querySelectorAll('.viz-controls button')].find(x => x.textContent.includes(t) && x.offsetParent); if (b) b.click(); return !!b; }",
                text)
            if clicked:
                page.wait_for_timeout(250)
    frac = cfg.get("frac", 0.6)
    rng = viz.query_selector(".viz-play input[type=range]")
    if rng and frac is not None:
        mx = int(rng.get_attribute("max") or 0)
        rng.evaluate(f"(el) => {{ el.value = {round(mx * frac)}; el.dispatchEvent(new Event('input')); }}")
    page.wait_for_timeout(900)


ADD_EXTRAS_JS = r"""
(unit) => {
  // แบบทดสอบอยู่หน้าแยก (quiz-N.html) จึงไม่ใส่เฉลยแบบทดสอบในเอกสาร
  const hasKey = document.querySelectorAll('details.sol, .quiz .q').length > 0;
  // สารบัญบนหน้าปก
  const heads = [...document.querySelectorAll('.content > h2')].filter(h => !h.closest('.answer-key'));
  const toc = document.createElement('div');
  toc.className = 'cover-toc print-only';
  toc.innerHTML = '<h4>📑 สารบัญ</h4><ol>' + heads.map(h => `<li>${h.textContent.replace(/^\d+\.\s*/, '')}</li>`).join('') + (hasKey ? '<li>เฉลย</li>' : '') + '</ol>'
    + '<p class="tip-line">💡 ภาพประกอบในเอกสารนี้มาจากแอนิเมชันในเว็บไซต์ แนะนำให้อ่านเอกสารคู่กับการเปิดเว็บไซต์ เพื่อกดดูการทำงานทีละขั้น</p>';
  document.querySelector('.unit-box').append(toc);
  // คำอธิบายใต้ภาพแอนิเมชัน
  document.querySelectorAll('.viz').forEach(v => {
    const cap = document.createElement('div');
    cap.className = 'viz-cap print-only';
    cap.textContent = '▶ ภาพจากแอนิเมชัน — เปิดเว็บไซต์ IT Tech Class หน่วยที่ ' + unit + ' เพื่อกดเล่นทีละขั้นและทดลองเปลี่ยนข้อมูลเอง';
    v.append(cap);
  });
  // กล่องแก้โค้ด (textarea) พิมพ์ได้ไม่ครบ จึงแปลงเป็นข้อความธรรมดาก่อนพิมพ์
  document.querySelectorAll('textarea.pg-editor').forEach(t => {
    const pre = document.createElement('pre');
    pre.className = 'pg-editor pg-print';
    pre.textContent = t.value;
    t.replaceWith(pre);
  });
  if (!hasKey) return;
  // หน้าเฉลยท้ายเล่ม
  const key = document.createElement('section');
  key.className = 'answer-key print-only';
  let html = '<h2>เฉลย</h2>';
  const sols = [...document.querySelectorAll('details.sol')];
  if (sols.length) {
    html += '<h3>เฉลยแบบฝึกหัดเขียนโปรแกรม</h3>';
    sols.forEach((d, i) => {
      const pre = d.querySelector('pre');
      html += `<p><b>ข้อ ${i + 1}</b></p>` + (pre ? pre.outerHTML : '');
    });
  }
  const qs = [...document.querySelectorAll('.quiz .q')];
  if (qs.length) {
    html += '<h3>เฉลยแบบทดสอบท้ายหน่วย</h3><div class="table-wrap"><table><tr><th class="c">ข้อ</th><th class="c">คำตอบ</th><th>คำอธิบาย</th></tr>';
    qs.forEach((q, i) => {
      const a = +q.dataset.a;
      const ex = q.querySelector('.explain');
      html += `<tr><td class="c">${i + 1}</td><td class="c"><b>${'กขคง'[a - 1] || a}</b></td><td>${ex ? ex.innerHTML : ''}</td></tr>`;
    });
    html += '</table></div>';
  }
  key.innerHTML = html;
  key.querySelectorAll('.copy, .thai-btn, .lang').forEach(b => b.remove());
  const pager = document.querySelector('.pager');
  pager.parentNode.insertBefore(key, pager);
  // ทำให้แบบทดสอบเป็นแบบไม่มีเฉลยในเนื้อหา
  document.querySelectorAll('.quiz .opt').forEach(o => o.classList.remove('right', 'wrong'));
}
"""


def footer(course, unit):
    c = COURSES[course]
    return (
        '<div style="font-family:Tahoma,sans-serif;font-size:8px;color:#666;width:100%;padding:0 14mm;'
        'display:flex;justify-content:space-between">'
        f"<span>เอกสารประกอบการเรียน {c['name']} · หน่วยที่ {unit} {c['units'][unit]}</span>"
        '<span>หน้า <span class="pageNumber"></span> / <span class="totalPages"></span></span></div>'
    )


def main():
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass
    wanted = sys.argv[1:] or list(COURSES)
    exe = find_browser()
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=exe) if exe else p.chromium.launch()
        for code in wanted:
            build_course(browser, code)
        browser.close()
    for code in wanted:
        build_book(code)


def build_course(browser, code):
    course_dir = ROOT / "courses" / code
    out_dir = course_dir / "docs"
    out_dir.mkdir(exist_ok=True)
    print(f"== {COURSES[code]['name']} ==")
    for unit in COURSES[code]["units"]:
        src = course_dir / f"unit-{unit}.html"
        page = browser.new_page(viewport={"width": 1150, "height": 1400})
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.add_init_script("try { localStorage.clear(); } catch (e) {}")
        page.goto(src.as_uri())
        page.wait_for_load_state("networkidle")
        page.evaluate("document.fonts.ready")
        page.wait_for_timeout(800)
        for viz in page.query_selector_all("[data-viz]"):
            kind = viz.get_attribute("data-viz")
            if kind in SKIP_VIZ:
                viz.evaluate(
                    "(el) => { el.querySelectorAll('.viz-controls, .bench').forEach(x => x.remove());"
                    " const n = document.createElement('div'); n.style.padding = '14px 16px';"
                    " n.textContent = 'กิจกรรมนี้ใช้คอมพิวเตอร์วัดเวลาการทำงานจริง ให้เปิดเว็บไซต์แล้วกดปุ่ม “เริ่มทดสอบ” เพื่อดูผลบนเครื่องของนักเรียนเอง';"
                    " el.append(n); }"
                )
                continue
            viz.evaluate("(el) => el.scrollIntoView({ block: 'center' })")
            prepare_viz(page, viz, kind)
        page.evaluate(ADD_EXTRAS_JS, unit)
        page.wait_for_timeout(800)
        out = out_dir / f"{code}-unit-{unit}.pdf"
        page.pdf(
            path=str(out),
            format="A4",
            print_background=True,
            display_header_footer=True,
            header_template="<div></div>",
            footer_template=footer(code, unit),
            margin={"top": "14mm", "bottom": "16mm", "left": "14mm", "right": "14mm"},
        )
        size = out.stat().st_size / 1024
        print(f"หน่วยที่ {unit}: {out.name} ({size:,.0f} KB)" + (f"  ⚠ {errors}" if errors else ""))
        page.close()


def build_book(code):
    """รวมทุกหน่วยเป็นเล่มเดียว พร้อมที่คั่นหน้า (Bookmark) แยกตามหน่วย"""
    try:
        import pymupdf
    except ImportError:
        try:
            import fitz as pymupdf
        except ImportError:
            print("ข้ามการรวมเล่ม (ติดตั้งด้วย: pip install pymupdf)")
            return
    out_dir = ROOT / "courses" / code / "docs"
    book = pymupdf.open()
    toc = []
    for unit, name in COURSES[code]["units"].items():
        part = pymupdf.open(str(out_dir / f"{code}-unit-{unit}.pdf"))
        toc.append([1, f"หน่วยที่ {unit} {name}", book.page_count + 1])
        book.insert_pdf(part)
    book.set_toc(toc)
    out = out_dir / f"{code}-all-units.pdf"
    book.save(str(out), garbage=3, deflate=True)
    print(f"รวมเล่ม {code}: {out.name} ({book.page_count} หน้า, {out.stat().st_size / 1024:,.0f} KB)")


if __name__ == "__main__":
    sys.exit(main())
