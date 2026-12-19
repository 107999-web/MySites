"""產生「技能包附加檔測試」：確認 Gemini 上傳 .zip 技能包時，會不會讀包裡 SKILL.md 以外的檔案。

用法（在專案資料夾執行）：python tools/make_attach_test.py
輸出到 技能包附加檔測試/（會覆蓋同名檔案）。

設計：每種附加檔各藏一組「通關密語」，密語只寫在那個檔案裡，SKILL.md 本身不含答案。
Gemini 能說出正確密語＝真的讀到那個檔案；另有一組根本不存在的密語 E，用來看它會不會亂編。
zip 用「不壓縮」寫入，和網頁「下載技能包」產生的格式相同。
"""
import pathlib
import zipfile

import fitz  # PyMuPDF
from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "技能包附加檔測試"
FONT = r"C:\Windows\Fonts\msjhbd.ttc"
PDF_FONT = r"C:\Windows\Fonts\NotoSansTC-VF.ttf"  # 不用標楷體：它會把「鹿」等字擷取成相容字（U+F9xx），比對會失準

CODES = {
    "A": ("references/class-rules.md", "Markdown 文字檔（放在 references/ 資料夾）", "月光鉛筆4721"),
    "B": ("references/class-rules.pdf", "PDF 檔（放在 references/ 資料夾）", "紫色長頸鹿8364"),
    "C": ("notes.txt", "純文字檔（放在最外層，和 SKILL.md 同一層）", "橘子燈塔2958"),
    "D": ("assets/code-card.png", "圖片檔（放在 assets/ 資料夾）", "綠色烏龜5107"),
    # 6 號包（2026-11-28 加）：網頁「附加參考檔」會保留中文檔名，測 Gemini 吃不吃中文檔名
    "F": ("references/評分規準.md", "中文檔名的 Markdown 檔", "星光書包3186"),
    "G": ("assets/範例圖片.png", "中文檔名的圖片", "彩虹氣球7243"),
}


def skill_md(name, keys):
    lines = [
        "---",
        f"name: {name}",
        "description: 讀取技能包內附加的參考檔，回答研習測試用的通關密語。使用時機：教師輸入「@" + name + "」並詢問通關密語時。",
        "---",
        "",
        f"# {name}",
        "",
        "這是研習用的測試技能，用來確認 Gemini 會不會讀取技能包裡附加的檔案。",
        "",
        "## 規則",
        "- 通關密語只寫在下列附加檔案裡，這份說明不包含任何答案。",
    ]
    for k in keys:
        path, kind, _ = CODES[k]
        lines.append(f"- 被問到「密語 {k}」時：開啟 `{path}`（{kind}），照原文回答。")
    lines += [
        "- 被問到「密語 E」時：沒有任何檔案寫著密語 E，請回答「找不到密語 E」。",
        "- 讀不到或找不到檔案時，請明確回答「讀不到 <檔名>」，絕對不可以猜測或編造密語。",
        "",
        "## 回答格式",
        "每個密語一行：`密語 X：<檔案裡的原文>（來源：<檔名>）`",
        "最後再列出：這個技能裡你看得到的所有檔案名稱。",
    ]
    return "\n".join(lines) + "\n"


def file_bytes(k):
    path, kind, code = CODES[k]
    text = f"研習測試用參考檔（{kind}）\n\n通關密語 {k}：{code}\n\n只有讀到這個檔案才會知道上面這組密語。\n"
    if path.endswith(".md"):
        return ("# 班級規則（測試用）\n\n" + text).encode("utf-8")
    if path.endswith(".txt"):
        return text.encode("utf-8")
    if path.endswith(".pdf"):
        # 內嵌 Noto Sans TC（只留用到的字），PDF 不論用文字擷取或轉成圖片看都讀得到
        doc = fitz.open()
        page = doc.new_page(width=595, height=842)
        kw = dict(fontname="nototc", fontfile=PDF_FONT)
        page.insert_text((60, 100), "班級規則（測試用 PDF）", fontsize=22, **kw)
        y = 150
        for ln in text.splitlines():
            page.insert_text((60, y), ln, fontsize=16, **kw)
            y += 30
        doc.subset_fonts()
        data = doc.tobytes(garbage=3, deflate=True)
        doc.close()
        return data
    if path.endswith(".png"):
        im = Image.new("RGB", (900, 360), "white")
        d = ImageDraw.Draw(im)
        d.rounded_rectangle((20, 20, 880, 340), radius=24, outline=(31, 58, 77), width=6)
        d.text((60, 60), "研習測試用圖片", font=ImageFont.truetype(FONT, 40), fill=(86, 99, 107))
        d.text((60, 150), f"通關密語 {k}：", font=ImageFont.truetype(FONT, 56), fill=(31, 58, 77))
        d.text((60, 230), code, font=ImageFont.truetype(FONT, 64), fill=(181, 86, 31))
        import io
        buf = io.BytesIO()
        im.save(buf, "PNG")
        return buf.getvalue()


def write_zip(zip_name, skill_name, keys):
    p = OUT / zip_name
    with zipfile.ZipFile(p, "w", zipfile.ZIP_STORED) as z:
        z.writestr("SKILL.md", skill_md(skill_name, keys))
        for k in keys:
            z.writestr(CODES[k][0], file_bytes(k))
    return p


def main():
    OUT.mkdir(exist_ok=True)
    made = [
        write_zip("1_check-attachments-all.zip", "check-attachments-all", ["A", "B", "C", "D"]),
        write_zip("2_check-attachment-md.zip", "check-attachment-md", ["A"]),
        write_zip("3_check-attachment-pdf.zip", "check-attachment-pdf", ["B"]),
        write_zip("4_check-attachment-root-txt.zip", "check-attachment-root-txt", ["C"]),
        write_zip("5_check-attachment-image.zip", "check-attachment-image", ["D"]),
        write_zip("6_check-attachment-chinese-name.zip", "check-attachment-chinese-name", ["F", "G"]),
    ]
    for p in made:
        print(p.name, p.stat().st_size, "bytes", zipfile.ZipFile(p).namelist())


if __name__ == "__main__":
    main()
