"""把標題字型「霞鶩文楷 TC（LXGW WenKai TC）」Bold 只取用到的字，內嵌進主程式，離線也能顯示。

用法（在專案資料夾執行）：
    python tools/embed_title_font.py            # 收集字 → 下載子集 → 寫回 Gemini技能教學助手.html
    python tools/embed_title_font.py --check    # 只檢查：列出標題用到、但內嵌字型還沒有的字，不寫檔

什麼時候要重跑：改了標題文字（h1、卡片標題、情境名稱…）之後。新字沒內嵌時不會壞，
只是那幾個字會改用備用字型（Noto Sans TC／微軟正黑體），所以 --check 有列出缺字再重跑即可。

做法：
1. 用 Playwright 打開網頁，切過三個分頁與 11 個情境，收集所有「用標題字型顯示」的字，
   另外固定加上 ASCII 與常用全形標點。
2. 向 Google Fonts 要 LXGW WenKai TC 700 的子集（css2 的 text= 參數），下載那一個 woff2。
3. 轉成 base64，取代主程式裡 /* EMBED-FONT-START */ 與 /* EMBED-FONT-END */ 之間的內容。
字型授權：SIL Open Font License 1.1（允許內嵌與再散布）。
需要：playwright（python）、fonttools、brotli、網路。
"""
import base64
import pathlib
import re
import sys
import urllib.parse
import urllib.request

from fontTools.ttLib import TTFont
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
HTML = ROOT / "Gemini技能教學助手.html"
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36"
START, END = "/* EMBED-FONT-START", "/* EMBED-FONT-END */"
EXTRA = "，。、：；！？（）「」『』《》〈〉—…・＋／～"

COLLECT_JS = """() => { const out = []; document.querySelectorAll('body *').forEach(el => {
  if (!el.offsetParent) return;
  if (!getComputedStyle(el).fontFamily.includes('LXGW')) return;
  for (const n of el.childNodes) if (n.nodeType === 3) out.push(n.textContent); }); return out; }"""


def collect_chars():
    chars = set()
    with sync_playwright() as pw:
        br = pw.chromium.launch()
        pg = br.new_page(viewport={"width": 1280, "height": 900})
        pg.goto(HTML.as_uri())
        pg.evaluate("localStorage.clear()")
        pg.reload()

        def grab():
            for t in pg.evaluate(COLLECT_JS):
                chars.update(t)

        for v in ("notes", "worksheet"):
            pg.click(f"#vt-{v}")
            pg.wait_for_timeout(100)
            grab()
        pg.click("#vt-prompt")
        for sid in pg.eval_on_selector_all("#tabs .tab", "els => els.map(e => e.dataset.id)"):
            pg.click(f'#tabs .tab[data-id="{sid}"]')
            pg.wait_for_timeout(60)
            grab()
        pg.evaluate("localStorage.clear()")
        br.close()
    chars |= {chr(c) for c in range(0x20, 0x7F)}
    chars |= set(EXTRA)
    chars -= {"\n", "\t", "\r"}
    return "".join(sorted(chars))


def embedded_cmap(html):
    m = re.search(r"base64,([A-Za-z0-9+/=]+)\)", html[html.find(START):html.find(END)])
    if not m:
        return set()
    import io
    return set(TTFont(io.BytesIO(base64.b64decode(m.group(1)))).getBestCmap())


def fetch_subset(chars):
    url = ("https://fonts.googleapis.com/css2?family=LXGW+WenKai+TC:wght@700&display=swap&text="
           + urllib.parse.quote(chars, safe=""))
    css = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=60).read().decode()
    srcs = re.findall(r"url\((https://[^)]+)\)\s*format\('woff2'\)", css)
    if len(srcs) != 1:
        sys.exit(f"Google Fonts 回傳 {len(srcs)} 個字型檔，預期 1 個：\n{css}")
    rng = re.search(r"unicode-range:\s*([^;]+);", css)
    data = urllib.request.urlopen(urllib.request.Request(srcs[0], headers={"User-Agent": UA}), timeout=60).read()
    return data, (rng.group(1).strip() if rng else None)


def main():
    html = HTML.read_text(encoding="utf-8")
    if START not in html or END not in html:
        sys.exit("主程式裡找不到 EMBED-FONT 標記")
    chars = collect_chars()
    have = embedded_cmap(html)
    missing = "".join(c for c in chars if c != " " and ord(c) not in have)
    print(f"標題用到 {len(chars)} 個字；內嵌字型缺 {len(missing)} 個：{missing}")
    if "--check" in sys.argv:
        return
    data, urange = fetch_subset(chars)
    font = TTFont(__import__("io").BytesIO(data))
    lost = "".join(c for c in chars if c != " " and ord(c) not in font.getBestCmap())
    if lost:
        print("注意：字型本身沒有這些字，會用備用字型顯示：", lost)
    b64 = base64.b64encode(data).decode()
    block = (START + "：標題字型「霞鶩文楷 TC」Bold 子集（只含標題用到的字），由 tools/embed_title_font.py 產生，不要手改 */\n"
             "@font-face { font-family: \"LXGW WenKai TC\"; font-style: normal; font-weight: 700; font-display: swap;\n"
             + (f"  unicode-range: {urange};\n" if urange else "")
             + f"  src: url(data:font/woff2;base64,{b64}) format(\"woff2\"); }}\n" + END)
    a = html.find(START)
    b = html.find(END) + len(END)
    html = html[:a] + block + html[b:]
    HTML.write_text(html, encoding="utf-8")
    print(f"已內嵌：woff2 {len(data):,} bytes（base64 {len(b64):,} 字元），{len(font.getBestCmap())} 個字")


if __name__ == "__main__":
    main()
