"""
สร้างเว็บไซต์ฉบับเผยแพร่ (เข้ารหัสเนื้อหา) ลงโฟลเดอร์ _site/

    python tools/build_site.py                      # สร้างใหม่ทั้งหมด (ใช้รหัสเดิมใน tools/codes.json)
    python tools/build_site.py --new-codes 21910-2015   # สุ่มรหัสใหม่ทั้งรายวิชา (เช่น เปิดภาคเรียนใหม่ / ห้องใหม่)
    python tools/build_site.py --new-unit-code 21910-2015 3   # สุ่มรหัสใหม่เฉพาะหน่วยที่ 3

- หน้ารายวิชา (index.html) เข้ารหัสด้วย "รหัสรายวิชา"
- หน้าเนื้อหา unit-N.html, หน้าแบบทดสอบ quiz-N.html และ PDF ของหน่วย เข้ารหัสด้วย "รหัสรายวิชา + รหัสหน่วย"
- PDF รวมเล่มเข้ารหัสด้วยรหัสรายวิชา
- หน้าแรกของเว็บ (index.html) และไฟล์ใน assets/ ไม่เข้ารหัส
- รหัสทั้งหมดอยู่ใน tools/codes.json และ teacher-codes.html (อยู่ในเครื่องครูเท่านั้น ไม่ถูกคัดลอกขึ้นเว็บ)

ต้องติดตั้ง: pip install cryptography
"""
import base64, html, json, os, re, secrets, shutil, sys, pathlib, hashlib
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

sys.stdout.reconfigure(encoding="utf-8")
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "_site"
CODES = ROOT / "tools" / "codes.json"
ITER = 150000  # ต้องตรงกับ assets/js/lock.js
ALPHA = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"  # ตัดตัวที่สับสนง่าย: 0 O 1 I L
COPY_TOP = ["index.html", ".nojekyll", "assets"]


def norm(s):
    return re.sub(r"[\s-]", "", str(s)).upper()


def gen(n):
    return "".join(secrets.choice(ALPHA) for _ in range(n))


def course_code():
    return gen(4) + "-" + gen(4)


def key(password, salt):
    return hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, ITER, 32)


def encrypt(password, data):
    salt, iv = secrets.token_bytes(16), secrets.token_bytes(12)
    return salt, iv, AESGCM(key(password, salt)).encrypt(iv, data, None)


def blob(password, data):
    s, i, d = encrypt(password, data)
    b = lambda x: base64.b64encode(x).decode()
    return {"s": b(s), "i": b(i), "d": b(d)}


def unit_pass(cc, uc):
    return norm(cc) + ":" + norm(uc)


SHELL = """<!DOCTYPE html>
<html lang="th">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>{title}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Thai:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../../assets/css/style.css">
</head>
<body>
<header class="topbar">
  <a class="brand" href="../../index.html"><span class="brand-logo">IT</span><span>IT Tech Class</span></a>
  <nav class="crumbs">› {crumbs}</nav>
</header>
<main class="lock-wrap">
  <div class="lock-card" id="itc-lock">
    <div class="lock-ic">🔒</div>
    <div class="kicker">{kicker}</div>
    <h1>{heading}</h1>
    <p class="meta">{hint}</p>
    <form autocomplete="off"></form>
    <div class="lock-spin">กำลังเปิดเนื้อหา…</div>
    <noscript><p class="lock-err">ต้องเปิดใช้งาน JavaScript จึงจะเปิดเนื้อหาได้</p></noscript>
  </div>
</main>
<script type="application/json" id="itc-payload">{payload}</script>
<script src="../../assets/js/lock.js"></script>
</body>
</html>
"""


def inject_lock(page):
    tag = '<script src="../../assets/js/lock.js"></script>\n'
    return page.replace("</body>", tag + "</body>", 1) if "lock.js" not in page else page


def shell(title, crumbs, kicker, heading, hint, payload):
    data = json.dumps(payload, ensure_ascii=False).replace("</", "<\\/")
    return SHELL.format(title=html.escape(title), crumbs=crumbs, kicker=html.escape(kicker),
                        heading=html.escape(heading), hint=hint, payload=data)


def text_of(page, pattern):
    m = re.search(pattern, page, re.S)
    return re.sub(r"<[^>]+>", "", m.group(1)).strip() if m else ""


def load_codes():
    return json.loads(CODES.read_text(encoding="utf-8")) if CODES.exists() else {}


def main():
    args = sys.argv[1:]
    codes = load_codes()
    courses = sorted(p.name for p in (ROOT / "courses").iterdir() if (p / "index.html").exists())
    for c in courses:
        units = sorted({re.match(r"(?:unit|quiz)-(\w+)\.html", p.name).group(1) for p in (ROOT / "courses" / c).glob("*-*.html")
                        if re.match(r"(?:unit|quiz)-\w+\.html", p.name)}, key=lambda x: (len(x), x))
        e = codes.setdefault(c, {"course": course_code(), "units": {}})
        if "--new-codes" in args and c in args:
            e["course"] = course_code(); e["units"] = {}
        if "--new-unit-code" in args and c in args:
            u = args[args.index(c) + 1]
            e["units"][u] = gen(6)
        for u in units:
            e["units"].setdefault(u, gen(6))
    CODES.write_text(json.dumps(codes, ensure_ascii=False, indent=2), encoding="utf-8")

    # เตรียมโฟลเดอร์ผลลัพธ์ (เก็บ .git ของที่เก็บเว็บไว้)
    OUT.mkdir(exist_ok=True)
    for p in OUT.iterdir():
        if p.name in (".git", "CNAME"):
            continue
        shutil.rmtree(p) if p.is_dir() else p.unlink()
    for name in COPY_TOP:
        src = ROOT / name
        if src.is_dir():
            shutil.copytree(src, OUT / name)
        elif src.exists():
            shutil.copy2(src, OUT / name)
    (OUT / ".nojekyll").touch()
    (OUT / "robots.txt").write_text("User-agent: *\nDisallow: /courses/\n", encoding="utf-8")
    (OUT / ".gitattributes").write_text("*.enc binary\n", encoding="utf-8")

    for c in courses:
        cdir, odir = ROOT / "courses" / c, OUT / "courses" / c
        odir.mkdir(parents=True, exist_ok=True)
        cc = codes[c]["course"]
        idx = (cdir / "index.html").read_text(encoding="utf-8")
        cname = text_of(idx, r'<nav class="crumbs">› <span>(.*?)</span>') or c
        check = blob(norm(cc), b"ok")
        n_files = 0
        for f in sorted(cdir.iterdir()):
            if f.suffix == ".html":
                page = inject_lock(f.read_text(encoding="utf-8"))
                title = text_of(page, r"<title>(.*?)</title>")
                m = re.match(r"(unit|quiz)-(\w+)\.html$", f.name)
                if f.name == "index.html":
                    payload = {"kind": "course", "course": c, "enc": blob(norm(cc), page.encode("utf-8"))}
                    out = shell(cname, f"<span>{html.escape(c)}</span>", "รายวิชา " + c, cname,
                                "กรอกรหัสรายวิชาที่ได้รับจากอาจารย์ประจำวิชา", payload)
                elif m:
                    u = m.group(2)
                    uc = codes[c]["units"][u]
                    payload = {"kind": "unit", "course": c, "unit": u, "check": check,
                               "enc": blob(unit_pass(cc, uc), page.encode("utf-8"))}
                    what = "แบบทดสอบท้ายหน่วยที่" if m.group(1) == "quiz" else "หน่วยที่"
                    out = shell(f"{what} {u}", f'<a href="index.html">{html.escape(c)}</a> › <span>{what} {u}</span>',
                                cname, f"{what} {u}",
                                "เนื้อหาหน่วยนี้ถูกล็อกไว้ อาจารย์จะบอกรหัสเมื่อถึงเวลาเรียนหน่วยนี้", payload)
                else:
                    print("  ข้ามไฟล์ที่ไม่รู้จัก:", f.name)
                    continue
                (odir / f.name).write_text(out, encoding="utf-8")
                n_files += 1
            elif f.is_dir() and f.name == "docs":
                (odir / "docs").mkdir(exist_ok=True)
                for pdf in sorted(f.glob("*.pdf")):
                    m = re.search(r"-unit-(\w+)\.pdf$", pdf.name)
                    pw = unit_pass(cc, codes[c]["units"][m.group(1)]) if m else norm(cc)
                    s, i, d = encrypt(pw, pdf.read_bytes())
                    (odir / "docs" / (pdf.name + ".enc")).write_bytes(s + i + d)
                    n_files += 1
            elif f.is_dir():
                shutil.copytree(f, odir / f.name)
            else:
                shutil.copy2(f, odir / f.name)
        print(f"{c}: เข้ารหัส {n_files} ไฟล์ · รหัสรายวิชา {cc}")

    write_teacher_sheet(codes, courses)
    print("เสร็จแล้ว → _site/  ·  รหัสทั้งหมด: teacher-codes.html")


def write_teacher_sheet(codes, courses):
    rows = []
    for c in courses:
        idx = (ROOT / "courses" / c / "index.html").read_text(encoding="utf-8")
        cname = text_of(idx, r'<nav class="crumbs">› <span>(.*?)</span>') or c
        units = codes[c]["units"]
        tr = "".join(
            f"<tr><td>หน่วยที่ {u}</td><td>{html.escape(text_of((ROOT / 'courses' / c / f'unit-{u}.html').read_text(encoding='utf-8'), r'<section class=\"hero\"[^>]*>.*?<h1>(.*?)</h1>')) if (ROOT / 'courses' / c / f'unit-{u}.html').exists() else ''}</td>"
            f"<td class='code'>{units[u]}</td><td></td></tr>"
            for u in sorted(units, key=lambda x: (len(x), x)))
        rows.append(f"<section><h2>{html.escape(cname)}</h2><p>รหัสรายวิชา (บอกนักเรียนตั้งแต่คาบแรก): <b class='code big'>{codes[c]['course']}</b></p>"
                    f"<table><tr><th>หน่วย</th><th>ชื่อหน่วย</th><th>รหัสหน่วย</th><th>วันที่เปิดให้นักเรียน</th></tr>{tr}</table></section>")
    page = f"""<!DOCTYPE html><html lang="th"><head><meta charset="UTF-8"><title>รหัสสำหรับครู</title>
<style>body{{font-family:"IBM Plex Sans Thai",Tahoma,sans-serif;max-width:900px;margin:24px auto;padding:0 16px;color:#172033}}
table{{border-collapse:collapse;width:100%;margin:8px 0 24px}}td,th{{border:1px solid #ccd;padding:6px 10px;text-align:left}}th{{background:#eef}}
.code{{font-family:Consolas,monospace;font-size:1.15rem;letter-spacing:2px;font-weight:700}}.big{{font-size:1.4rem}}section{{break-inside:avoid}}
.warn{{background:#fef3c7;padding:10px 14px;border-radius:8px}}</style></head><body>
<h1>🔑 รหัสเปิดเนื้อหา IT Tech Class (สำหรับครูเท่านั้น)</h1>
<p class="warn">ไฟล์นี้อยู่ในเครื่องครูเท่านั้น ไม่ได้อัปโหลดขึ้นเว็บ · ตัวอักษรเล็ก/ใหญ่และขีด (-) ไม่มีผล · ต้องการเปลี่ยนรหัส (ห้องใหม่/ภาคเรียนใหม่) ให้บอก Claude หรือรัน <code>python tools/build_site.py --new-codes รหัสวิชา</code> แล้วเผยแพร่ใหม่</p>
{''.join(rows)}</body></html>"""
    (ROOT / "teacher-codes.html").write_text(page, encoding="utf-8")


if __name__ == "__main__":
    main()
