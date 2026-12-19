"""產生口袋手冊 學生AI學習手冊.pdf（A5，可以印出來放書包）。

用法（在專案資料夾執行）：
    python tools/build_handbook.py                  # 產生 PDF（手冊的 HTML 也會留在 tools/_handbook.html 方便檢查）
    python tools/build_handbook.py --site-url URL   # 最後一頁加上網址與 QR Code
之後再跑 python tools/build.py，把 PDF 複製進 docs/。

內容來源：讀書方法、升學地圖、搬家清單讀 src/content.json；10 個教練讀 src/skills/skills.json（和網頁同一份）。
紅綠燈、約定、Notebook 提示詞是手冊專用的精簡版，網頁改了這幾段要一起看手冊要不要改（README 有寫）。
字型：Noto Sans TC（本機 C:/Windows/Fonts/NotoSansTC-VF.ttf）。
"""
import argparse
import base64
import html
import io
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "src"
OUT_PDF = ROOT / "學生AI學習手冊.pdf"
OUT_HTML = ROOT / "tools" / "_handbook.html"
E = html.escape


def qr_svg(url):
    import qrcode
    import qrcode.image.svg
    img = qrcode.make(url, image_factory=qrcode.image.svg.SvgPathImage, box_size=10, border=2)
    buf = io.BytesIO()
    img.save(buf)
    return "data:image/svg+xml;base64," + base64.b64encode(buf.getvalue()).decode()


def page(inner, cls=""):
    return f'<section class="page {cls}">{inner}<div class="pno"></div></section>'


def build_html(site_url):
    content = json.loads((SRC / "content.json").read_text(encoding="utf-8"))
    skills = json.loads((SRC / "skills" / "skills.json").read_text(encoding="utf-8"))["skills"]
    P = []
    P.append(page("""
      <div class="cover">
        <div class="eyebrow">國小畢業禮物｜帶到國中、高中都能用</div>
        <h1>我的<br>AI 學習夥伴</h1>
        <p class="sub">口袋手冊</p>
        <div class="cover-emoji">🧭 🚦 📒 🧑‍🏫 📚 🎒</div>
        <div class="owner">這本手冊屬於：<span></span></div>
        <p class="author">Jyun Han Chen</p>
      </div>""", "cover-page"))
    P.append(page("""
      <h2>我的三個約定</h2>
      <div class="promise"><b>1　AI 是教練，不是代筆。</b><p>用 AI 讓自己更懂；作業和作品要是自己做的。</p></div>
      <div class="promise"><b>2　AI 會說錯，要查證。</b><p>重要的事、數字、年份，要對照課本或可靠的網站。</p></div>
      <div class="promise"><b>3　不給 AI 個資。</b><p>真實姓名、電話、地址、身分證字號、密碼、照片裡的臉，都不要放進去。</p></div>
      <h3>老師說不能用 AI 的作業</h3><p>就不要用。規定永遠比方便重要。</p>
      <h3>心情不好、被欺負的時候</h3><p>先找爸媽、老師或輔導老師說。台灣 24 小時 <b>1925 安心專線</b>。</p>"""))
    P.append(page("""
      <h2>🚦 AI 使用紅綠燈</h2>
      <div class="lt g"><b>🟢 綠燈：放心用</b><ul><li>看不懂時，請 AI 換個說法、舉例子</li><li>請 AI 出題考自己、做學習卡</li><li>整理自己的筆記、排複習計畫</li><li>自己寫完後，請 AI 挑錯字、給建議</li></ul></div>
      <div class="lt y"><b>🟡 黃燈：小心用</b><ul><li>查資料：AI 可能說錯，要查證</li><li>請 AI 給點子：要自己選、自己改</li><li>翻譯：先自己試，再對照 AI 的</li><li>AI 整理的重點：要對照課本</li></ul></div>
      <div class="lt r"><b>🔴 紅燈：不可以</b><ul><li>叫 AI 寫作業、作文，直接交出去</li><li>考試、測驗時偷偷用 AI</li><li>把自己或別人的個資放進去</li><li>用 AI 做取笑、欺負別人的東西</li></ul></div>"""))
    P.append(page("""
      <h2>🔍 查證三步</h2>
      <ol><li><b>找來源：</b>問 AI「這是從哪裡來的？」，自己點開看。</li><li><b>比一比：</b>至少找兩個可靠的來源（課本、政府或學術網站）對照。</li><li><b>問大人：</b>還是不確定，就問老師或爸媽。</li></ol>
      <h2>🔒 這些不要放進 AI</h2>
      <ul><li>真實姓名、學號、班級座號</li><li>電話、地址、身分證字號</li><li>帳號密碼、驗證碼</li><li>有臉的照片、別人的照片</li><li>家人或同學的秘密</li></ul>
      <h2>✍️ 誠實說明我用了 AI</h2>
      <div class="box">本作業使用 Gemini 協助：發想題目、檢查錯字。內容與文字由我自己完成，資料已對照課本查證。</div>"""))
    P.append(page("""
      <h2>帳號與年齡：我可以用嗎？</h2>
      <table><tr><th></th><th>🏫 學校帳號</th><th>👨‍👩‍👧 個人帳號</th></tr>
      <tr><th>Gemini</th><td>學校開放後可以用</td><td>未滿 13 歲由家長用 Family Link 開啟</td></tr>
      <tr><th>Gemini Notebook</th><td>學校開放後可以用</td><td>滿 13 歲才可以用</td></tr>
      <tr><th>技能（@）</th><td>2026 年 10 月起陸續開放，看學校設定</td><td>可能要滿 18 歲；沒有就用開場提示詞</td></tr>
      <tr><th>畢業以後</th><td>可能被停用，<b>畢業前要搬家</b></td><td>一直跟著你</td></tr></table>
      <p class="note">2026 年 12 月查到的規定。Google 常常更新，以學校和 Google 當時的畫面為準。</p>"""))
    P.append(page("""
      <h2>📒 Gemini Notebook</h2>
      <p>以前叫 NotebookLM。它<b>只根據你放進去的資料</b>回答，還會標出處。</p>
      <ol><li><b>建立筆記本：</b>一科一本，例如「國一自然」。</li><li><b>加入來源：</b>課本 PDF、講義照片、Google 文件、網址、影片。</li><li><b>問問題：</b>點回答裡的數字看出處。</li><li><b>工作室：</b>一鍵做學習卡、測驗、心智圖、語音摘要。</li></ol>
      <table><tr><th>功能</th><th>讀書小技巧</th></tr>
      <tr><td>學習卡</td><td>翻牌前先自己說答案</td></tr><tr><td>測驗</td><td>錯的題目回課本找那一段</td></tr>
      <tr><td>心智圖</td><td>看完蓋起來，自己畫一次</td></tr><tr><td>語音摘要</td><td>可要求「國中生聽得懂、10 分鐘內」</td></tr>
      <tr><td>互動網頁</td><td>輸入「幫我生成網頁：」加描述</td></tr></table>
      <p class="note">網址：notebook.google.com</p>"""))
    P.append(page("""
      <h2>Notebook 常用提示詞</h2>
      <h3>📄 重點整理</h3><div class="box">我是國中一年級學生。請只根據來源，幫我整理「（單元）」的 5～8 個重點、必背名詞，以及 3 個容易搞混的地方，每個重點標出處。</div>
      <h3>📝 考考我</h3><div class="box">請根據來源出題考我「（單元）」，一次只出一題，等我回答後再告訴我對錯和理由。總共 5 題，最後告訴我哪些要加強。</div>
      <h3>🔎 檢查我的筆記</h3><div class="box">來源中有一份是我的筆記。請比對課本，告訴我漏掉什麼、寫錯什麼。不要幫我重寫，只要列出來。</div>
      <p class="note">網頁版有提示詞產生器，可以選年級、科目和更多用途。</p>"""))
    P.append(page("""
      <h2>🧑‍🏫 學習教練技能</h2>
      <p>技能是一份「教練說明書」，存進 Gemini 以後打 <b>@名字</b> 就能叫出來。10 個教練都會：<b>先問你、給提示、不直接給答案、提醒查證、保護個資</b>。</p>
      <h3>方法 A：有「技能」功能</h3><p>在 Gemini 網頁版進入「自訂」→「技能」→「建立」，選「上傳技能」，選技能包 .zip。新對話打 @名字 加上問題。</p>
      <h3>方法 B：沒有也能用</h3><p>在網頁上按「複製開場提示詞」，開新對話貼上送出。手機也可以。</p>
      <h3>迷你開場提示詞（沒帶網頁時）</h3>
      <div class="box">請當我的讀書教練：先問我幾年級；遇到題目不要直接給答案，一次給一個提示，我試兩次還不會再一步一步帶我；不確定就說不確定，提醒我查證；我打出個資要提醒我刪掉。</div>"""))
    cards = [f"""<div class="sk"><div class="sk-h"><span class="em">{s['emoji']}</span><div><b>{E(s['title'])}</b><div class="at">@{s['name']}</div></div><span class="stg">{'／'.join(s['stages'])}</span></div>
      <p>{E(s['summary'])}</p><p class="small">試試看：{E(s['test'])}</p></div>""" for s in skills]
    web_names = ("chapter-to-webpage", "quiz-site-maker")   # 做網頁的兩個教練另外一頁，附存檔步驟
    normal = [c for c, s in zip(cards, skills) if s["name"] not in web_names]
    web = [c for c, s in zip(cards, skills) if s["name"] in web_names]
    groups = [normal[i:i + 3] for i in range(0, len(normal), 3)]
    total = len(groups) + (1 if web else 0)
    for gi, g in enumerate(groups):
        P.append(page(f"<h2>{len(skills)} 個學習教練（{gi + 1}／{total}）</h2>" + "".join(g)))
    if web:
        P.append(page(f"<h2>🌐 把課本做成網頁（{total}／{total}）</h2>" + "".join(web) + """
      <h3>Gemini 給我一大段程式碼怎麼辦？</h3>
      <ol class="small"><li>按程式碼右上角「複製」</li><li>打開網頁版「學習教練技能」→「貼上程式碼變網頁」，貼上、預覽、下載</li><li>沒帶網頁時：記事本貼上 → 另存新檔 → 檔名「課名.html」、編碼 UTF-8</li></ol>
      <p class="note">先自己寫重點、先作答，再做網頁；做好後每個按鈕都點一次，內容對照課本。</p>"""))
    m = content["methods"]
    for i in range(0, len(m), 3):
        P.append(page(f"<h2>📚 讀書方法（{i // 3 + 1}／2）</h2>" + "".join(
            f'<div class="sk"><div class="sk-h"><span class="em">{x[0]}</span><b>{E(x[1])}</b></div><p>{E(x[2])}</p><div class="box small">{E(x[3])}</div></div>' for x in m[i:i + 3])))
    P.append(page("<h2>🗓️ 間隔複習</h2><p>學過的東西，隔 <b>1、3、7、14、30</b> 天各複習一次。</p><table class='sr'><tr><th>學了什麼</th><th>1 天</th><th>3 天</th><th>7 天</th><th>14 天</th><th>30 天</th></tr>" + "<tr><td></td><td></td><td></td><td></td><td></td><td></td></tr>" * 9 + "</table><p class='note'>每格寫日期，複習完打勾。網頁版可以自動算日期、存進行事曆。</p>"))
    P.append(page("<h2>🗺️ 升學地圖</h2>" + "".join(
        f'<div class="tl"><b>{E(t[1])}</b><ul>{"".join("<li>" + E(x) + "</li>" for x in t[2])}</ul></div>' for t in content["timeline"])))
    P.append(page("<h2>🏠 畢業搬家清單</h2><p>學校帳號畢業後可能被停用，<b>畢業前</b>做完：</p><ul class='check'>" + "".join(f"<li>{E(x)}</li>" for x in content["move"]) + "</ul>"))
    last = "<h2>💌 給未來的自己</h2><p>寫一句話給國中的自己：</p><div class='lines'>" + "<div></div>" * 6 + "</div>"
    if site_url:
        last += f"<div class='qr'><img src='{qr_svg(site_url)}' alt='網址 QR Code'><div><b>網頁版</b><br><span class='small'>{E(site_url)}</span><p class='small'>提示詞產生器、技能包下載、做自己的教練，都在網頁版。</p></div></div>"
    else:
        last += "<p class='note'>網頁版（學生技能學習助手.html）有提示詞產生器、技能包下載和做自己的教練，存在雲端硬碟就能帶著走。</p>"
    P.append(page(last))

    font = pathlib.Path("C:/Windows/Fonts/NotoSansTC-VF.ttf").as_uri()
    css = f"""
    @font-face {{ font-family: "HB"; src: url("{font}"); font-weight: 100 900; }}
    @page {{ size: 148mm 210mm; margin: 0; }}
    * {{ box-sizing: border-box; }}
    body {{ margin: 0; font-family: "HB", "Segoe UI Emoji", sans-serif; color: #1F2A2E; font-size: 12pt; line-height: 1.65; counter-reset: pg; }}
    .page {{ width: 148mm; height: 210mm; padding: 13mm 12mm 14mm; position: relative; page-break-after: always; overflow: hidden; counter-increment: pg; }}
    .page:last-child {{ page-break-after: auto; }}
    .pno::after {{ content: counter(pg); position: absolute; bottom: 7mm; left: 0; right: 0; text-align: center; font-size: 8pt; color: #8A9599; }}
    .cover-page .pno {{ display: none; }}
    h1 {{ font-size: 34pt; font-weight: 900; color: #1D5C63; line-height: 1.2; margin: 8mm 0 2mm; }}
    h2 {{ font-size: 15pt; font-weight: 900; color: #1D5C63; margin: 0 0 3mm; border-bottom: 2px solid #E8A33D; padding-bottom: 1mm; }}
    h2:not(:first-child) {{ margin-top: 5mm; }}
    h3 {{ font-size: 11pt; margin: 3.5mm 0 1mm; color: #C8553D; }}
    p {{ margin: 0 0 1.5mm; }} ul, ol {{ margin: 0 0 2mm; padding-left: 5mm; }} li {{ margin-bottom: 1mm; }}
    .cover-page {{ padding: 0; }} .cover {{ height: 210mm; display: flex; flex-direction: column; justify-content: center; background: #FBF7EF; padding: 16mm; border-left: 10mm solid #1D5C63; }}
    .eyebrow {{ color: #C8553D; font-weight: 700; font-size: 10pt; letter-spacing: .08em; }}
    .sub {{ font-size: 16pt; color: #5A666B; }}
    .cover-emoji {{ font-size: 20pt; margin: 10mm 0; letter-spacing: 3mm; }}
    .owner {{ font-size: 12pt; display: flex; gap: 2mm; align-items: flex-end; }} .owner span {{ flex: 1; border-bottom: 1px solid #1F2A2E; height: 8mm; }}
    .author {{ margin-top: 14mm; color: #8A9599; font-size: 9pt; }}
    .promise {{ background: #DCEEEC; border-radius: 3mm; padding: 4mm 5mm; margin-bottom: 4.5mm; }} .promise b {{ font-size: 12pt; color: #1D5C63; }}
    .lt {{ border-left: 3mm solid; border-radius: 2mm; padding: 2.5mm 4mm; margin-bottom: 3.5mm; background: #fff; box-shadow: 0 0 0 .3mm #E4DCCB; }}
    .lt b {{ font-size: 13pt; }} .lt {{ padding: 3.5mm 4.5mm; margin-bottom: 5mm; }} .lt.g {{ border-color: #2F7D4F; }} .lt.y {{ border-color: #E8A33D; }} .lt.r {{ border-color: #C8553D; }}
    .box {{ background: #1D3438; color: #F3EFE6; border-radius: 2.5mm; padding: 2.5mm 3.5mm; font-size: 10.5pt; margin-bottom: 2mm; }}
    table {{ border-collapse: collapse; width: 100%; font-size: 10.5pt; margin: 2mm 0; }}
    th, td {{ border-bottom: .3mm solid #E4DCCB; padding: 1.5mm 2mm; text-align: left; vertical-align: top; }} th {{ color: #1D5C63; }}
    table.sr td {{ height: 9mm; border: .3mm solid #C9C0AD; }} table.sr th {{ border: .3mm solid #C9C0AD; text-align: center; }}
    .note {{ font-size: 9.5pt; color: #5A666B; margin-top: 2mm; }} .small {{ font-size: 9.5pt; }}
    .sk {{ border: .3mm solid #E4DCCB; border-radius: 3mm; padding: 2.5mm 3.5mm; margin-bottom: 2.5mm; }}
    .sk-h {{ display: flex; gap: 2.5mm; align-items: center; margin-bottom: 1mm; }} .sk-h b {{ font-size: 11.5pt; }}
    .em {{ font-size: 16pt; line-height: 1; }} .at {{ font-family: Consolas, monospace; color: #C8553D; font-size: 9pt; }}
    .stg {{ margin-left: auto; font-size: 8pt; background: #DCEEEC; color: #1D5C63; border-radius: 9mm; padding: 0 2.5mm; }}
    .tl {{ border-left: 1mm solid #E8A33D; padding-left: 3mm; margin-bottom: 2mm; }} .tl b {{ color: #1D5C63; }} .tl ul {{ font-size: 10pt; margin: 0; line-height: 1.5; }} .tl li {{ margin-bottom: .5mm; }}
    ul.check {{ list-style: none; padding: 0; }} ul.check li {{ padding-left: 7mm; position: relative; margin-bottom: 3mm; }}
    ul.check li::before {{ content: ""; position: absolute; left: 0; top: 1mm; width: 4mm; height: 4mm; border: .4mm solid #1D5C63; border-radius: 1mm; }}
    .lines {{ margin: 3mm 0 8mm; }} .lines div {{ height: 11mm; border-bottom: .4mm solid #C9C0AD; }}
    .qr {{ display: flex; gap: 4mm; align-items: center; border: .3mm solid #E4DCCB; border-radius: 3mm; padding: 3mm; }} .qr img {{ width: 30mm; height: 30mm; }}
    """
    return f'<!doctype html><html lang="zh-Hant-TW"><head><meta charset="utf-8"><title>我的 AI 學習夥伴 口袋手冊</title><style>{css}</style></head><body>{"".join(P)}</body></html>', len(P)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--site-url", default="")
    a = ap.parse_args()
    doc, n = build_html(a.site_url)
    OUT_HTML.write_text(doc, encoding="utf-8")
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page()
        pg.goto(OUT_HTML.as_uri(), wait_until="load")
        pg.evaluate("document.fonts.ready")
        over = pg.evaluate("""[...document.querySelectorAll('.page')].map((p,i)=>p.scrollHeight>p.clientHeight+1?i+1:0).filter(Boolean)""")
        pg.pdf(path=str(OUT_PDF), prefer_css_page_size=True, print_background=True)
        b.close()
    if over:
        raise SystemExit(f"這幾頁內容超出版面：{over}（PDF 已產生，請調整內容）")
    print(f"已產生 {OUT_PDF.name}：{n} 頁（A5），{OUT_PDF.stat().st_size:,} bytes")


if __name__ == "__main__":
    main()
