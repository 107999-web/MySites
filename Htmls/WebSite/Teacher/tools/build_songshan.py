"""松山國小研習：從主任提供的原始資料產生「修正版技能包」，並把資料寫進研習網頁。

用法（在專案資料夾執行）：python tools/build_songshan.py
         只檢查不寫檔：python tools/build_songshan.py --check

讀取（不修改）：
  參考資料/評語.zip、題庫.zip                 主任的原版技能包（取 SKILL.md 做對照）
  參考資料/評語_資料庫.zip                     各領域評語 .txt（Big5）＋ 1118.pdf 等
  參考資料/題庫_資料庫.zip                     社會 6 上考卷、學習單、課本、教冊 PDF
  松山國小研習/src/<技能>/SKILL.md            修正版 SKILL.md（手寫正本）

產生：
  松山國小研習/技能包/write-term-comments.zip  評語範例技能包（SKILL.md＋高年級評語詞庫 .md＋1118.pdf）
  松山國小研習/技能包/make-social-exams.zip    命題範例技能包（SKILL.md＋13 份小型 PDF，英文檔名）
  松山國小研習_評語與題庫.html 裡 <script id="ss-data"> 的內容（評語詞庫、1118 範例、技能包檔案清單；2026-12-09 v1.1 起不再放主任原版 SKILL.md）

每次產生都會檢查：SKILL.md 提到的 references/ 檔案都在技能包裡、技能包裡的檔案都有被提到、
單檔 ≤ 10 MB、合計 ≤ 20 MB（和主程式「附加參考檔」的上限一致）。
"""
import io
import json
import os
import pathlib
import re
import shutil
import subprocess
import sys
import tempfile
import zipfile

from pypdf import PdfReader

ROOT = pathlib.Path(__file__).resolve().parent.parent
REF = ROOT / "參考資料"
SS = ROOT / "松山國小研習"
HTML = ROOT / "松山國小研習_評語與題庫.html"
MAX_FILE, MAX_TOTAL = 10 * 1024 * 1024, 20 * 1024 * 1024
CHECK_ONLY = "--check" in sys.argv

# 命題範例技能包：英文檔名（沿用主任 SKILL.md 的命名方式）← 題庫_資料庫.zip 裡的原始檔名
EXAM_FILES = [
    ("01_joint_exam_u3_u4_teacher.pdf", "02_國小社會6上共同命題_第03單元至第04單元_(教).pdf"),
    ("02_worksheet_u3_2_economic_dev_teacher.pdf", "03_國小社會6上素養學習單_3-2_臺灣經濟發展的過程(教).pdf"),
    ("03_final_exam_A_u3_u4_teacher.pdf", "03_國小社會6上期末考A卷_第03單元至第04單元_(教).pdf"),
    ("04_worksheet_u4_3_population_teacher.pdf", "04_國小社會6上素養學習單_4-3_都市與鄉村的人口移動(教).pdf"),
    ("05_final_exam_B_u3_u4_teacher.pdf", "04_國小社會6上期末考B卷_第03單元至第04單元_(教).pdf"),
    ("07_workbook_u3_1_student.pdf", "06_國小社會6上習作_3-1_(學).pdf"),
    ("09_charging_station_u3_1_hsuehshan_teacher.pdf", "06_國小社會6上課本社會充電站_3-1_雪山隧道－宜蘭的美麗與哀愁(教).pdf"),
    ("10_quiz_u3_1_no06_teacher.pdf", "06_國小社會6上隨堂練習單_3-1_第06回(教).pdf"),
    ("11_quiz_u3_2_no07_teacher.pdf", "07_國小社會6上隨堂練習單_3-2_第07回(教).pdf"),
    ("12_quiz_u4_1_no08_teacher.pdf", "08_國小社會6上隨堂練習單_4-1_第08回(教).pdf"),
    ("13_quiz_u4_2_no09_teacher.pdf", "09_國小社會6上隨堂練習單_4-2_第09回(教).pdf"),
    ("14_quiz_u4_3_no10_teacher.pdf", "10_國小社會6上隨堂練習單_4-3_第10回(教).pdf"),
    ("15_charging_station_u4_3_national_park_teacher.pdf", "07_國小社會6上課本社會充電站_4-3_國家公園和城鄉永續發展有什麼關係？(教).pdf"),
]
# 主任原版 SKILL.md 列了、但檔案太大沒放進修正版的（網頁說明用）
EXAM_TOO_BIG = [
    ("06_teacher_manual_u3_1.pdf", "06_國小社會6上教冊(教學篇)_3-1_(教).pdf"),
    ("08_textbook_u3_1_student.pdf", "06_國小社會6上課本_3-1_(學).pdf"),
]

errors = []


def zip_text(zp, name):
    with zipfile.ZipFile(zp) as z:
        return z.read(name).decode("utf-8")


def subject_of(fn):
    stem = fn.rsplit(".", 1)[0]
    for key in ("領域", "評語"):
        if key in stem:
            return stem.split(key)[0]
    return stem


def grades_of(fn):
    m = re.search(r"(\d+)年級", fn)
    return [int(c) for c in m.group(1)] if m else []


def load_comment_db():
    """各領域評語 .txt（Big5／CP950）→ [{file, subject, grades, title, items}]"""
    out = []
    with zipfile.ZipFile(REF / "評語_資料庫.zip") as z:
        for info in z.infolist():
            fn = info.filename
            if not (fn.startswith("評語/各領域評語/") and fn.endswith(".txt")):
                continue
            raw = z.read(info)
            try:
                raw.decode("utf-8")
                enc = "utf-8"
            except UnicodeDecodeError:
                enc = "cp950"
            text = raw.decode(enc).replace("\r\n", "\n")
            lines = [l.strip() for l in text.split("\n") if l.strip()]
            title, items = " ".join(lines[:2]), []
            for l in lines[2:]:
                m = re.match(r"^(\d+)\s+(.*)$", l)
                if m:
                    items.append(m.group(2).strip())
                elif items:
                    items[-1] += l
            base = fn.split("/")[-1]
            out.append({"file": base, "encoding": enc, "subject": subject_of(base),
                        "grades": grades_of(base), "title": title, "items": items})
    order = ["國語", "數學", "社會", "自然與生活科技", "生活課程", "藝術與人文", "健康與體育", "綜合活動"]
    out.sort(key=lambda d: (order.index(d["subject"]) if d["subject"] in order else 99, d["grades"]))
    return out


def find_pdftotext():
    p = shutil.which("pdftotext")
    if p:
        return p
    for c in (r"C:\Program Files\Git\mingw64\bin\pdftotext.exe",):
        if os.path.exists(c):
            return c
    return None


def load_1118():
    """1118.pdf → 一則一行的評語。

    用 pdftotext（Git for Windows 內附）：它把 PDF 裡自動換行的一則評語抽成同一行；
    pypdf 會在每個換行處切斷，一則評語變成兩、三段（2026-12-09 實測），所以只在找不到 pdftotext 時才用。
    """
    with zipfile.ZipFile(REF / "評語.zip") as z:
        data = z.read("references/1118.pdf")
    exe = find_pdftotext()
    if exe:
        with tempfile.TemporaryDirectory() as td:
            src = os.path.join(td, "1118.pdf")
            open(src, "wb").write(data)
            text = subprocess.run([exe, "-enc", "UTF-8", src, "-"], capture_output=True, check=True).stdout.decode("utf-8")
    else:
        print("（找不到 pdftotext，改用 pypdf，句子可能被切斷）")
        text = "\n".join(p.extract_text() or "" for p in PdfReader(io.BytesIO(data)).pages)
    items = []
    for l in text.split("\n"):
        l = re.sub(r"(?<=[^\x00-\x7f])\s+(?=[^\x00-\x7f])", "", l.strip())
        if len(l) >= 8:
            items.append(l)
    return data, items


def db_markdown(db, grades, title):
    L = ["# " + title, "",
         "來源：研習提供的「各領域評語」文字檔（原檔為 Big5 編碼，已轉成 UTF-8）。",
         "這些是**參考句型**，不是任何學生的事實；寫評語時只能用老師提供的學生特質。", ""]
    for d in db:
        if not set(d["grades"]) & set(grades):
            continue
        L.append("## %s（%s 年級）" % (d["subject"], "、".join(str(g) for g in d["grades"])))
        L.append("")
        L += ["%d. %s" % (i + 1, s) for i, s in enumerate(d["items"])]
        L.append("")
    return "\n".join(L).rstrip() + "\n"


def mentioned_refs(md):
    return sorted(set(re.findall(r"`((?:references|assets)/[^`*]+?)`", md)))


def check_package(label, md, files):
    names = {n for n, _ in files}
    refs = set(mentioned_refs(md))
    for r in sorted(refs - names):
        errors.append("%s：SKILL.md 提到 %s，但技能包裡沒有" % (label, r))
    for n in sorted(names - refs - {"SKILL.md"}):
        errors.append("%s：技能包裡有 %s，但 SKILL.md 沒提到" % (label, n))
    total = 0
    for n, b in files:
        total += len(b)
        if len(b) > MAX_FILE:
            errors.append("%s：%s 超過 10 MB（%.1f MB）" % (label, n, len(b) / 1048576))
    if total > MAX_TOTAL:
        errors.append("%s：合計超過 20 MB（%.1f MB）" % (label, total / 1048576))
    return total


def write_zip(path, files):
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as z:
        for n, b in files:
            zi = zipfile.ZipInfo(n, date_time=(2026, 12, 9, 0, 0, 0))
            zi.compress_type = zipfile.ZIP_DEFLATED
            z.writestr(zi, b)
    if not CHECK_ONLY:
        path.write_bytes(buf.getvalue())
    return len(buf.getvalue())


def main():
    fixed = {"comments": (SS / "src/write-term-comments/SKILL.md").read_text(encoding="utf-8"),
             "exam": (SS / "src/make-social-exams/SKILL.md").read_text(encoding="utf-8")}

    db = load_comment_db()
    pdf1118, items1118 = load_1118()
    senior_md = db_markdown(db, [5, 6], "國小評語資料庫（五、六年級各領域）")

    # 評語範例技能包
    cfiles = [("SKILL.md", fixed["comments"].encode("utf-8")),
              ("references/senior_elementary_comments_db.md", senior_md.encode("utf-8")),
              ("references/1118.pdf", pdf1118)]
    check_package("評語範例技能包", fixed["comments"], cfiles)
    csize = write_zip(SS / "技能包/write-term-comments.zip", cfiles)

    # 命題範例技能包
    efiles = [("SKILL.md", fixed["exam"].encode("utf-8"))]
    big = {}
    with zipfile.ZipFile(REF / "題庫_資料庫.zip") as z:
        byname = {i.filename.split("/")[-1]: i for i in z.infolist() if not i.is_dir()}
        for en, cn in EXAM_FILES:
            if cn not in byname:
                errors.append("題庫_資料庫.zip 裡找不到 " + cn)
                continue
            efiles.append(("references/" + en, z.read(byname[cn])))
        for en, cn in EXAM_TOO_BIG:
            big[en] = byname[cn].file_size if cn in byname else 0
        all_db = sorted(((n, i.file_size) for n, i in byname.items()), key=lambda t: t[0])
    check_package("命題範例技能包", fixed["exam"], efiles)
    esize = write_zip(SS / "技能包/make-social-exams.zip", efiles)

    big5 = [d["file"] for d in db if d["encoding"] != "utf-8"]

    data = {
        "commentDb": [{k: d[k] for k in ("file", "subject", "grades", "items")} for d in db],
        "personality": items1118,
        "big5Files": big5,
        "packages": {
            "comments": {"zip": "松山國小研習/技能包/write-term-comments.zip", "size": csize,
                         "files": [[n, len(b)] for n, b in cfiles]},
            "exam": {"zip": "松山國小研習/技能包/make-social-exams.zip", "size": esize,
                     "files": [[n, len(b)] for n, b in efiles],
                     "map": [[en, cn] for en, cn in EXAM_FILES],
                     "tooBig": [[en, cn, big[en]] for en, cn in EXAM_TOO_BIG]},
        },
        "examDb": [[n, s] for n, s in all_db],
        "commentDbFiles": len(db),
    }

    blob = json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    html = HTML.read_text(encoding="utf-8")
    pat = re.compile(r'(<script type="application/json" id="ss-data">)(.*?)(</script>)', re.S)
    if len(pat.findall(html)) != 1:
        errors.append("網頁裡找不到（或不只一個）<script id=\"ss-data\">")
    elif not CHECK_ONLY:
        HTML.write_text(pat.sub(lambda m: m.group(1) + blob + m.group(3), html), encoding="utf-8")

    print("評語詞庫：%d 個檔（Big5 %d 個），高年級詞庫 %d 字；1118.pdf %d 則" % (
        len(db), len(big5), len(senior_md), len(items1118)))
    print("評語範例技能包 zip %.2f MB：%s" % (csize / 1048576, ", ".join(n for n, _ in cfiles)))
    print("命題範例技能包 zip %.2f MB：%d 個檔" % (esize / 1048576, len(efiles)))
    print("網頁資料 %d KB%s" % (len(blob.encode("utf-8")) // 1024, "（只檢查，沒有寫檔）" if CHECK_ONLY else ""))
    if errors:
        print("\n錯誤：")
        for e in errors:
            print("  ✗ " + e)
        sys.exit(1)
    print("檢查通過：SKILL.md 提到的檔案都在技能包裡，大小在上限內")


if __name__ == "__main__":
    main()
