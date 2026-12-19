"""學生技能學習助手 Playwright 功能測試（離線：擋掉所有外部網路）。

用法（在專案資料夾執行）：python tools/test_web.py
測：兩版的分頁與版面、教師內容只在教師版、10 個技能包下載內容、貼上程式碼變網頁、開場提示詞、做自己的教練（名稱檢查、下載）、
    我的清單（存、匯出、清空後匯入）、Notebook 提示詞、情境判斷、間隔複習與 .ics、搬家清單、備份還原、docs/。
"""
import io
import json
import pathlib
import re
import sys
import zipfile

from playwright.sync_api import sync_playwright

sys.stdout.reconfigure(encoding="utf-8")
ROOT = pathlib.Path(__file__).resolve().parent.parent
SHOT = ROOT / "tools" / "_screenshots"
SHOT.mkdir(exist_ok=True)
results = []


def check(name, ok, detail=""):
    results.append(ok)
    print(("PASS " if ok else "FAIL ") + name + (f"：{detail}" if detail else ""))


def new_page(browser, fn, w=1280, dark=False):
    ctx = browser.new_context(viewport={"width": w, "height": 900}, accept_downloads=True, color_scheme="dark" if dark else "light",
                              permissions=["clipboard-read", "clipboard-write"])
    ctx.route("http*://**", lambda r: r.abort())
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.on("console", lambda m: errs.append(m.text) if m.type == "error" and "net::" not in m.text else None)
    pg.goto((ROOT / fn).as_uri(), wait_until="domcontentloaded")
    pg.wait_for_timeout(300)
    return ctx, pg, errs


def dl(pg, click):
    with pg.expect_download() as d:
        click()
    path = d.value.path()
    return d.value.suggested_filename, pathlib.Path(path).read_bytes()


def clip(pg):
    return pg.evaluate("navigator.clipboard.readText()")


def main():
    skills = json.loads((ROOT / "src/skills/skills.json").read_text(encoding="utf-8"))["skills"]
    with sync_playwright() as p:
        b = p.chromium.launch()

        # ---- 版面：兩版 × 三種畫面 ----
        for fn, w, dark in [("學生技能學習助手_教師版.html", 1280, False), ("學生技能學習助手.html", 1280, False),
                            ("學生技能學習助手.html", 390, False), ("學生技能學習助手.html", 1280, True)]:
            ctx, pg, errs = new_page(b, fn, w, dark)
            wide = []
            for v in ["start", "ai", "notebook", "skills", "study", "takeaway"]:
                pg.click(f"#views [data-view={v}]")
                pg.wait_for_timeout(80)
                visible = pg.evaluate("[...document.querySelectorAll('.view')].filter(s=>!s.hidden).map(s=>s.id)")
                if visible != ["view-" + v]:
                    wide.append(f"{v} 顯示 {visible}")
                sw = pg.evaluate("document.documentElement.scrollWidth")
                if sw > w:
                    wide.append(f"{v} 寬 {sw}")
                pg.screenshot(path=str(SHOT / f"{'teacher' if '教師' in fn else 'student'}_{w}{'_dark' if dark else ''}_{v}.png"), full_page=True)
            check(f"{fn} {w}{' 深色' if dark else ''}：6 個分頁切換、沒有橫向捲動、console 0", not wide and not errs, "; ".join(wide + errs))
            ctx.close()

        # ---- 教師內容 ----
        ctx, pg, errs = new_page(b, "學生技能學習助手_教師版.html")
        n_t = pg.locator(".card.teacher").count()
        rows = pg.locator("#plan-table tr").count()
        foot = pg.inner_text("footer")
        check("教師版：6 張教師卡、課程計畫 4 節", n_t == 6 and rows == 5, f"教師卡 {n_t}、表格列 {rows}")
        check("教師版頁尾標示", "教師版" in foot and "v1.1.0" in foot, foot.split("\n")[0])
        pg.click("#plan-table [data-goto=notebook]")
        check("課程計畫「前往」切到分頁", pg.evaluate("!document.getElementById('view-notebook').hidden"))
        ctx.close()
        ctx, pg, errs = new_page(b, "學生技能學習助手.html")
        txt = pg.content()
        check("學生版：沒有教師卡、課程計畫、教師提醒", pg.locator(".card.teacher").count() == 0 and 'id="plan-data"' not in txt and "教師提醒" not in txt)
        check("學生版頁尾標示", "學生版" in pg.inner_text("footer"))
        check("預設階段＝國小，教練篩選跟著變國小", pg.get_attribute("#stage-seg [data-stage=國小]", "aria-pressed") == "true"
              and pg.locator("#skill-cards .skill-card").count() == 7, f"國小教練 {pg.locator('#skill-cards .skill-card').count()} 個")

        # ---- 技能卡片與下載 ----
        pg.click("#views [data-view=skills]")
        pg.click("#skill-filter [data-f=全部]")
        check("10 張教練卡", pg.locator("#skill-cards .skill-card").count() == 10)
        pg.click("#skill-filter [data-f=高中]")
        check("篩選高中＝10 張（每個教練都有高中）", pg.locator("#skill-cards .skill-card").count() == 10)
        pg.click("#skill-filter [data-f=全部]")
        bad = []
        for s in skills:
            card = pg.locator(f"[data-skill={s['name']}]")
            name, data = dl(pg, lambda: card.locator("[data-act=zip]").click())
            z = zipfile.ZipFile(io.BytesIO(data))
            md = z.read("SKILL.md").decode()
            ref = zipfile.ZipFile(ROOT / "技能包" / f"{s['name']}.zip").read("SKILL.md").decode()
            if name != s["name"] + ".zip" or z.namelist() != ["SKILL.md"] or z.testzip() or md != ref:
                bad.append(s["name"])
            card.locator("[data-act=open]").click()
            op = clip(pg)
            if not (op.startswith("接下來這段對話") and f"「{s['title']}」" in op and "不要直接給最後答案" in op and "---" not in op.split("=== 說明開始 ===")[1][:5]):
                bad.append(s["name"] + " 開場提示詞")
            card.locator("[data-act=test]").click()
            if clip(pg) != s["test"]:
                bad.append(s["name"] + " 測試句")
        check("10 個技能：網頁下載的 zip 和 技能包/ 的 SKILL.md 逐字相同、開場提示詞、測試句", not bad, ", ".join(bad))
        name, data = dl(pg, lambda: pg.click("#dl-all-skills"))
        z = zipfile.ZipFile(io.BytesIO(data))
        check("一次下載 10 個：每個技能一個資料夾", sorted(z.namelist()) == sorted(s["name"] + "/SKILL.md" for s in skills) and z.testzip() is None, name)

        # ---- 貼上程式碼變網頁 ----
        sample = ("```html\n<!DOCTYPE html><html lang='zh-Hant'><head><meta charset='utf-8'><title>t</title></head><body>"
                  "<h1 id='h'>電磁作用翻牌卡</h1><button id='b' onclick=\"this.textContent='翻面了'\">翻牌</button></body></html>\n```")
        pg.fill("#ht-code", "這不是網頁")
        pg.click("#ht-preview")
        check("貼上程式碼：不是網頁時提示、不顯示預覽", "不是完整" in pg.inner_text("#ht-status") and pg.is_hidden("#ht-frame"), pg.inner_text("#ht-status"))
        pg.fill("#ht-code", sample)
        pg.fill("#ht-name", "電磁作用:翻牌卡")
        pg.click("#ht-preview")
        fr = pg.frame_locator("#ht-frame")
        fr.locator("#b").click()
        check("貼上程式碼：拿掉 ```html、預覽顯示並能點按鈕（腳本可執行）", fr.locator("#h").inner_text() == "電磁作用翻牌卡" and fr.locator("#b").inner_text() == "翻面了")
        iso = pg.evaluate("(() => { try { return !document.getElementById('ht-frame').contentDocument; } catch (e) { return true; } })()")
        check("預覽 iframe 與主頁隔離（讀不到學生資料）", iso)
        name, data = dl(pg, lambda: pg.click("#ht-dl"))
        html = data.decode("utf-8")
        check("下載 .html：檔名去掉不合法字元、內容沒有 ``` 、完整", name == "電磁作用翻牌卡.html" and html.startswith("<!DOCTYPE html>") and "```" not in html and html.rstrip().endswith("</html>"), name)
        pg.fill("#ht-code", "<html><body><script src='https://cdn.example.com/x.js'></script>")
        pg.click("#ht-preview")
        st = pg.inner_text("#ht-status")
        check("貼上程式碼：沒有 </html> 與外部網址會提醒", "沒有複製完整" in st and "外部網址" in st, st)
        pg.click("#ht-clear")
        check("清空", pg.input_value("#ht-code") == "" and pg.is_hidden("#ht-frame"))

        # ---- 範例：照技能規格做的網頁，貼進工具 → 下載 → 離線打開實際操作 ----
        got = {}
        for ex in ["示範_電磁作用_題庫", "示範_電磁作用_翻牌卡"]:
            pg.fill("#ht-code", "好的，這是你的網頁：\n```html\n" + (ROOT / "範例" / f"{ex}.html").read_text(encoding="utf-8") + "\n```\n記得對照課本喔！")
            pg.fill("#ht-name", ex)
            name, data = dl(pg, lambda: pg.click("#ht-dl"))
            f = SHOT / f"_dl_{ex}.html"
            f.write_bytes(data)
            got[ex] = (name, f)
        c2, q, e2 = new_page(b, str(got["示範_電磁作用_題庫"][1].relative_to(ROOT)), 390)
        n = q.evaluate("QUESTIONS.length")
        answers = q.evaluate("Object.fromEntries(QUESTIONS.map(x => [x.q, x.answer]))")
        wrong_q = []
        for i in range(n):
            text = q.inner_text("#question").split(". ", 1)[1]
            opts = q.locator("#options .opt")
            ans = answers[text]
            if i < 2:   # 前兩題故意答錯
                for k in range(opts.count()):
                    if opts.nth(k).inner_text() != ans:
                        opts.nth(k).click(); break
                wrong_q.append(text)
            else:
                q.locator("#options .opt", has_text=ans).first.click()
            if q.is_hidden("#feedback"):
                break
            q.click("#next")
        score = q.inner_text("#score")
        q.click("#copy")
        copied = clip(q)
        q.click("#redo")
        redo_n = q.inner_text("#progress-text")
        check("範例題庫（貼上含說明文字的回覆→下載→離線開）：作答、解說、分數、複製錯題、錯題重練",
              got["示範_電磁作用_題庫"][0] == "示範_電磁作用_題庫.html" and score == f"答對 {n - 2} 題／共 {n} 題"
              and all(w in copied for w in wrong_q) and redo_n == "第 1 題／共 2 題" and not e2, f"{score}；{redo_n}；{e2}")
        c2.close()
        c3, fc, e3 = new_page(b, str(got["示範_電磁作用_翻牌卡"][1].relative_to(ROOT)), 390)
        cards = fc.locator(".flip")
        for k in range(cards.count()):
            cards.nth(k).click()
        fc.wait_for_timeout(600)
        sw = fc.evaluate("document.documentElement.scrollWidth")
        check("範例翻牌卡（離線、手機寬）：每張都翻得過來、計數正確、沒有橫向捲動",
              fc.locator(".flip.on").count() == cards.count() and f"{cards.count()}／{cards.count()}" in fc.inner_text("#count") and sw <= 390 and not e3,
              f"翻開 {fc.locator('.flip.on').count()}；寬 {sw}；{e3}")
        fc.screenshot(path=str(SHOT / "example_flashcards_390.png"), full_page=True)
        c3.close()

        # ---- 做自己的教練 ----
        for val, ok, frag in [("My Coach", False, "小寫"), ("我的教練", False, "英文"), ("math_coach", False, "連字號"), ("-math", False, "開頭"),
                              ("a" * 65, False, "太長"), ("math-coach-2", True, "可以用")]:
            pg.fill("#b-name", val)
            msg = pg.inner_text("#b-name-check")
            dis = pg.is_disabled("#b-dl")
            if (frag not in msg) or (dis == ok):
                check(f"名稱檢查 {val[:12]}", False, msg)
                break
        else:
            check("名稱檢查 6 種（大寫、中文、底線、開頭 -、太長、正確）與下載鈕停用", True)
        pg.fill("#b-title", "我的數學教練")
        pg.select_option("#b-subject", "數學")
        pg.fill("#b-extra", "我容易粗心，每題提醒我檢查單位")
        pg.click("#b-mode [data-m=md]")
        md = pg.inner_text("#b-out")
        check("SKILL.md 預覽：frontmatter、共用規則、特別要求", md.startswith("---\nname: math-coach-2\ndescription: 我的數學教練（數學學習教練）。使用時機：")
              and "1925" in md and "檢查單位" in md and "## 教練的風格" in md)
        name, data = dl(pg, lambda: pg.click("#b-dl"))
        zmd = zipfile.ZipFile(io.BytesIO(data)).read("SKILL.md").decode()
        check("下載自己的技能包", name == "math-coach-2.zip" and zmd.rstrip("\n") == md.rstrip("\n"), name)
        pg.click("#b-save")
        pg.fill("#b-name", "english-chat")
        pg.fill("#b-title", "英文聊天")
        pg.click("#b-save")
        pg.fill("#b-name", "english-chat")
        pg.click("#b-save")
        check("存進清單：同名更新不重複", pg.locator("#mylist .item").count() == 2 and "更新" in pg.inner_text("#b-status"))
        pg.reload()
        pg.wait_for_timeout(200)
        check("重新整理後清單和草稿都在", pg.locator("#mylist .item").count() == 2 and pg.input_value("#b-name") == "english-chat")
        name, exported = dl(pg, lambda: pg.click("#my-export"))
        ez = zipfile.ZipFile(io.BytesIO(exported))
        check("匯出全部", sorted(ez.namelist()) == ["english-chat/SKILL.md", "math-coach-2/SKILL.md"], name)
        pg.locator("#mylist [data-my=del]").first.click()
        pg.locator("#mylist [data-my=del]").first.click()
        check("刪除到 0", pg.locator("#mylist .item").count() == 0)
        tmp = SHOT / "_export.zip"
        tmp.write_bytes(exported)
        pg.set_input_files("#my-import", str(tmp))
        pg.wait_for_timeout(400)
        st = pg.inner_text("#my-status")
        titles = pg.inner_text("#mylist")
        check("匯入匯出的 zip：2 個回來、中文小名讀回來", pg.locator("#mylist .item").count() == 2 and "新增 2" in st and "我的數學教練" in titles, st)
        # Windows 壓縮（deflate）的技能包＋單一 .md
        win = SHOT / "_deflate.zip"
        with zipfile.ZipFile(win, "w", zipfile.ZIP_DEFLATED) as zz:
            zz.writestr("quiz-me/SKILL.md", zipfile.ZipFile(ROOT / "技能包/quiz-me.zip").read("SKILL.md"))
        mdfile = SHOT / "SKILL.md"
        mdfile.write_text("---\nname: Bad Name\ndescription: x\n---\n# x\n", encoding="utf-8")
        pg.set_input_files("#my-import", [str(win), str(mdfile)])
        pg.wait_for_timeout(400)
        st = pg.inner_text("#my-status")
        check("匯入 deflate 壓縮 zip 成功、名稱不合規定的 .md 被擋下", pg.locator("#mylist .item").count() == 3 and "不符合規定" in st, st)
        pg.locator("#mylist [data-my=open]").first.click()
        check("清單：複製開場提示詞", clip(pg).startswith("接下來這段對話"))

        # ---- Notebook 提示詞 ----
        pg.click("#views [data-view=notebook]")
        pg.select_option("#nb-grade", "國中二年級")
        pg.select_option("#nb-subject", "自然")
        pg.fill("#nb-range", "4-2 光的折射")
        out = pg.inner_text("#nb-out")
        check("Notebook 重點整理提示詞", out.startswith("我是國中二年級學生。請依照來源") and "自然 4-2 光的折射" in out and "來源中沒有提到" in out, out[:40])
        pg.check("input[name=nbtask][value=site]")
        out = pg.inner_text("#nb-out")
        check("互動網頁提示詞以「幫我生成網頁：」開頭", out.startswith("幫我生成網頁："), out[:20])
        pg.uncheck("#nb-opts input[value=src]")
        check("取消「只根據來源」就拿掉那句", "來源中沒有提到" not in pg.inner_text("#nb-out"))
        pg.reload()
        pg.wait_for_timeout(200)
        check("Notebook 條件重新整理後還在", pg.input_value("#nb-range") == "4-2 光的折射" and pg.is_checked("input[name=nbtask][value=site]"))
        check("Notebook 連結", pg.get_attribute("#view-notebook [data-link=notebook]", "href") == "https://notebook.google.com/")

        # ---- 情境判斷 ----
        pg.click("#views [data-view=ai]")
        pg.click("[data-scn='0'][data-k='r']")
        pg.click("[data-scn='1'][data-k='r']")
        fb = pg.locator(".fb").all_inner_texts()
        check("情境判斷：答對與答錯的回饋", len(fb) == 2 and fb[0].startswith("✔") and "建議是 🟢 綠燈" in fb[1], " | ".join(f[:12] for f in fb))
        check("情境計分", "已作答 2／8，和建議相同 1 題" in pg.inner_text("#scn-score"))

        # ---- 間隔複習 ----
        pg.click("#views [data-view=study]")
        pg.fill("#sr-date", "2027-01-30")
        items = pg.locator("#sr-list li").all_inner_texts()
        check("間隔複習日期（跨月）", "2027-01-31" in items[0] and "2027-02-02" in items[1] and "2027-02-06" in items[2] and "2027-03-01" in items[4], items[4])
        pg.click("#sr-add")
        pg.fill("#sr-what", "今天學的")
        pg.fill("#sr-date", pg.evaluate("(()=>{const d=new Date();d.setDate(d.getDate()-3);return d.toISOString().slice(0,10)})()"))
        pg.click("#sr-add")
        check("複習表：今天該複習提醒", "今天該複習：今天學的" in pg.inner_text("#sr-mine"))
        pg.locator("#sr-mine [data-sr=done]").nth(1).click()
        check("完成一次複習打勾", "✅" in pg.locator("#sr-mine .item").nth(1).inner_text())
        name, ics = dl(pg, lambda: pg.click("#sr-ics"))
        t = ics.decode()
        check(".ics：10 個全天事件、CRLF", t.count("BEGIN:VEVENT") == 10 and "DTSTART;VALUE=DATE:20270131" in t and "\r\n" in t, name)
        check("讀書方法 6 個、升學地圖 5 段且標出目前階段", pg.locator("#methods .mini").count() == 6 and pg.locator("#timeline .tl").count() == 5 and pg.locator("#timeline .tl.now").count() == 1)
        pg.click("#stage-seg [data-stage=高中]")
        check("切到高中：地圖位置、Notebook 年級跟著變", "高中" in pg.inner_text("#timeline .tl.now") and pg.input_value("#nb-grade") == "高中")

        # ---- 帶著走 ----
        pg.click("#views [data-view=takeaway]")
        for i in range(7):
            pg.check(f"[data-mv='{i}']")
        check("搬家清單全部完成", "7／7" in pg.inner_text("#move-count") and "國中見" in pg.inner_text("#move-count"))
        pg.fill("#future-note", "先自己想 5 分鐘")
        name, bk = dl(pg, lambda: pg.click("#bk-export"))
        data = json.loads(bk)
        check("備份檔內容", data["app"] == "ai-study-buddy" and len(data["data"]["mine"]) == 3 and len(data["data"]["sr"]) == 2 and data["data"]["note"] == "先自己想 5 分鐘", name)
        check("手冊連結檔案存在", (ROOT / pg.get_attribute("a[href$='.pdf']", "href")).exists())
        ctx.close()

        ctx, pg, errs = new_page(b, "學生技能學習助手.html", 390)
        pg.evaluate("localStorage.clear()")
        pg.reload()
        pg.click("#views [data-view=takeaway]")
        bkf = SHOT / "_backup.json"
        bkf.write_bytes(bk)
        pg.set_input_files("#bk-import", str(bkf))
        pg.wait_for_timeout(1500)
        pg.click("#views [data-view=skills]")
        ok1 = pg.locator("#mylist .item").count() == 3
        pg.click("#views [data-view=takeaway]")
        check("清空後還原備份：清單、搬家、給未來的自己", ok1 and "7／7" in pg.inner_text("#move-count") and pg.input_value("#future-note") == "先自己想 5 分鐘")
        bad = SHOT / "_bad.json"
        bad.write_text('{"x":1}', encoding="utf-8")
        pg.set_input_files("#bk-import", str(bad))
        pg.wait_for_timeout(300)
        check("不是備份檔會被擋下", "無法還原" in pg.inner_text("#bk-status"))
        check("手機版 console 0", not errs, "; ".join(errs))
        ctx.close()

        # ---- 剪貼簿失敗時改成選取 ----
        ctx, pg, errs = new_page(b, "學生技能學習助手.html")
        pg.evaluate("() => { navigator.clipboard.writeText = () => Promise.reject(new Error('x')); }")
        pg.click("#views [data-view=ai]")
        pg.click("[data-copy=honest-text]")
        pg.wait_for_timeout(100)
        check("剪貼簿不能用：選取文字＋提示", "本作業使用 Gemini" in pg.evaluate("getSelection().toString()") and "Ctrl+C" in pg.inner_text(".toast"))
        ctx.close()
        b.close()

    docs = ROOT / "docs"
    stu = (ROOT / "學生技能學習助手.html").read_text(encoding="utf-8")
    check("docs/：index.html＝學生版、11 個技能包（10 個＋一包）、手冊、.nojekyll",
          (docs / "index.html").read_text(encoding="utf-8") == stu and len(list((docs / "技能包").glob("*.zip"))) == len(skills) + 1
          and (docs / "學生AI學習手冊.pdf").exists() and (docs / ".nojekyll").exists())
    for f in SHOT.glob("_*"):
        f.unlink()
    (SHOT / "SKILL.md").unlink(missing_ok=True)
    print(f"\n{sum(results)}/{len(results)} 通過")
    sys.exit(0 if all(results) else 1)


if __name__ == "__main__":
    main()
