"""從講師版產生學員版：Gemini技能教學助手.html → Gemini技能教學助手_學員版.html

用法（在專案資料夾執行）：python tools/build_student.py
講師版改完都要重跑一次（學員版是產生出來的，不要直接改）。

拿掉的內容：主程式裡 <!-- TEACHER-ONLY-START ... --> 到 <!-- TEACHER-ONLY-END --> 之間（目前是「研習時間表」卡片與它的資料）。
要再藏別的區塊給學員版，就在講師版用同一組標記包起來，可以有好幾段。
另外把頁尾的版本標示從「講師版」改成「學員版」。
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "Gemini技能教學助手.html"
DST = ROOT / "Gemini技能教學助手_學員版.html"

html = SRC.read_text(encoding="utf-8")
blocks = re.findall(r"[ \t]*<!-- TEACHER-ONLY-START.*?<!-- TEACHER-ONLY-END -->[ \t]*\n?", html, flags=re.S)
if not blocks:
    sys.exit("講師版裡找不到 TEACHER-ONLY 標記")
if html.count("TEACHER-ONLY-START") != len(blocks) or html.count("TEACHER-ONLY-END") != len(blocks):
    sys.exit("TEACHER-ONLY 標記沒有成對")
out = html
for b in blocks:
    out = out.replace(b, "", 1)
edition = 'window.APP_EDITION = "講師版";'
if out.count(edition) != 1:
    sys.exit("找不到 APP_EDITION")
out = out.replace(edition, 'window.APP_EDITION = "學員版";')
for leftover in ('id="plan-card"', 'id="plan-data"', 'id="toggle-key"', 'id="key-panel"'):
    if leftover in out:
        sys.exit("學員版還留著 " + leftover)
DST.write_text(out, encoding="utf-8")
print(f"已產生 {DST.name}：拿掉 {len(blocks)} 段講師專用內容（{len(html) - len(out):,} 字元），{DST.stat().st_size:,} bytes")
