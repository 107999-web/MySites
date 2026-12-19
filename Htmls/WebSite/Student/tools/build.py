"""產生學生技能學習助手的所有成品（改完 src/ 都要重跑）。

用法（在專案資料夾執行）：
    python tools/build.py                 # 產生網頁兩版＋技能包＋docs/
    python tools/build.py --site-url URL  # 同上，並把公開網址寫進網頁（GitHub Pages 發布後用）
    python tools/build.py --check         # 只檢查，不寫檔

輸入（正本）：
    src/app.html                    網頁模板（教師版，學生看不到的內容用 TEACHER-ONLY 標記包起來）
    src/content.json                網頁與口袋手冊共用的讀書方法、升學地圖、搬家清單
    src/skills/skills.json          10 個教練的卡片資料
    src/skills/_common.md           每個技能共用的「一定要遵守的規則」
    src/skills/<name>/SKILL.src.md  技能正本，<!-- COMMON --> 會換成 _common.md
輸出（不要直接改）：
    學生技能學習助手_教師版.html     有課程計畫與教師提醒
    學生技能學習助手.html            學生版（拿掉 TEACHER-ONLY 區塊）
    技能包/<name>.zip                SKILL.md 在 zip 最外層，可直接上傳 Gemini
    技能包/ai-study-coaches.zip      10 個一包（每個技能一個資料夾）
    docs/                            GitHub Pages 用：index.html（學生版）＋技能包＋手冊 PDF
"""
import argparse
import json
import pathlib
import re
import shutil
import sys
import zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "src"
SK = SRC / "skills"
NAME_RE = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")
FIXED_TIME = (2026, 12, 16, 0, 0, 0)  # zip 內檔案時間固定，重跑內容不變時 zip 也不變


def load_skills():
    meta = json.loads((SK / "skills.json").read_text(encoding="utf-8"))["skills"]
    common = (SK / "_common.md").read_text(encoding="utf-8").strip()
    errors = []
    for s in meta:
        src = (SK / s["name"] / "SKILL.src.md").read_text(encoding="utf-8").replace("\r\n", "\n")
        if src.count("<!-- COMMON -->") != 1:
            errors.append(f"{s['name']}：<!-- COMMON --> 要剛好一個")
        md = src.replace("<!-- COMMON -->", common).rstrip("\n") + "\n"
        m = re.match(r"^---\nname: (.+)\ndescription: (.+)\n---\n", md)
        if not m:
            errors.append(f"{s['name']}：frontmatter 格式不對")
            continue
        name, desc = m.group(1).strip(), m.group(2).strip()
        if name != s["name"] or not NAME_RE.match(name) or len(name) > 64:
            errors.append(f"{s['name']}：name 和資料夾不同或不合規定（{name}）")
        if "使用時機" not in desc or len(desc) > 1024:
            errors.append(f"{s['name']}：description 要寫使用時機、不超過 1024 字")
        if not s["test"].startswith("@" + name + " "):
            errors.append(f"{s['name']}：測試句要以 @{name} 開頭")
        for must in ("不要直接給最後答案", "1925", "查證", "身分證字號"):
            if must not in md:
                errors.append(f"{s['name']}：少了共用規則「{must}」")
        s["md"] = md
    if errors:
        sys.exit("技能檢查沒過：\n  " + "\n  ".join(errors))
    return meta, common


def zip_bytes(entries):
    import io
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as z:
        for name, text in entries:
            info = zipfile.ZipInfo(name, FIXED_TIME)
            info.compress_type = zipfile.ZIP_DEFLATED
            info.flag_bits |= 0x800  # UTF-8 檔名
            z.writestr(info, text.encode("utf-8"))
    return buf.getvalue()


def strip_teacher(html):
    blocks = re.findall(r"[ \t]*<!-- TEACHER-ONLY-START.*?<!-- TEACHER-ONLY-END -->[ \t]*\n?", html, flags=re.S)
    if not blocks:
        sys.exit("模板裡找不到 TEACHER-ONLY 標記")
    if html.count("TEACHER-ONLY-START") != len(blocks) or html.count("TEACHER-ONLY-END") != len(blocks):
        sys.exit("TEACHER-ONLY 標記沒有成對")
    out = html
    for b in blocks:
        out = out.replace(b, "", 1)
    out = out.replace('window.APP_EDITION = "教師版";', 'window.APP_EDITION = "學生版";')
    for leftover in ('id="plan-card"', 'id="plan-data"', 'class="card teacher"', "教師版：", "教師提醒", 'APP_EDITION = "教師版"'):
        if leftover in out:
            sys.exit("學生版還留著 " + leftover)
    return out, len(blocks)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true")
    ap.add_argument("--site-url", default=None)
    a = ap.parse_args()

    skills, common = load_skills()
    tpl = (SRC / "app.html").read_text(encoding="utf-8")
    if tpl.count("/*SKILLS-DATA*/") != 1 or tpl.count('window.APP_EDITION = "教師版";') != 1:
        sys.exit("模板缺少 /*SKILLS-DATA*/ 或 APP_EDITION")
    content = json.loads((SRC / "content.json").read_text(encoding="utf-8"))
    content.pop("_說明", None)
    data = {"common": common, "content": content, "skills": [{k: s[k] for k in ("name", "title", "emoji", "stages", "summary", "when", "test", "md")} for s in skills]}
    payload = json.dumps(data, ensure_ascii=False).replace("</", "<\\/")
    teacher = tpl.replace("/*SKILLS-DATA*/", payload)
    if a.site_url is not None:
        teacher = re.sub(r'window\.SITE_URL = "[^"]*";', 'window.SITE_URL = ' + json.dumps(a.site_url) + ';', teacher, count=1)
    student, nblocks = strip_teacher(teacher)

    zips = {f"{s['name']}.zip": zip_bytes([("SKILL.md", s["md"])]) for s in skills}
    zips["ai-study-coaches.zip"] = zip_bytes([(f"{s['name']}/SKILL.md", s["md"]) for s in skills])

    print(f"技能 {len(skills)} 個檢查通過；學生版拿掉 {nblocks} 段教師內容（{len(teacher) - len(student):,} 字元）")
    if a.check:
        return
    (ROOT / "學生技能學習助手_教師版.html").write_text(teacher, encoding="utf-8")
    (ROOT / "學生技能學習助手.html").write_text(student, encoding="utf-8")
    out = ROOT / "技能包"
    out.mkdir(exist_ok=True)
    for n, b in zips.items():
        (out / n).write_bytes(b)

    docs = ROOT / "docs"
    docs.mkdir(exist_ok=True)
    for p in docs.rglob("*"):  # 只刪檔案、保留資料夾（Windows 上剛建立的資料夾常被暫時鎖住，rmdir 會失敗）
        if p.is_file():
            p.unlink()
    (docs / "技能包").mkdir(exist_ok=True)
    (docs / "index.html").write_text(student, encoding="utf-8")
    (docs / ".nojekyll").write_text("", encoding="utf-8")
    for n, b in zips.items():
        (docs / "技能包" / n).write_bytes(b)
    pdf = ROOT / "學生AI學習手冊.pdf"
    if pdf.exists():
        shutil.copy2(pdf, docs / pdf.name)
    else:
        print("提醒：還沒有 學生AI學習手冊.pdf，先跑 tools/build_handbook.py 再重跑本程式")
    print(f"已產生：教師版 {len(teacher.encode()):,} bytes、學生版 {len(student.encode()):,} bytes、技能包 {len(zips)} 個、docs/")


if __name__ == "__main__":
    main()
