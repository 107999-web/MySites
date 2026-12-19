"""松山國小研習頁 Playwright 測試：python tools/test_songshan.py

開 file:// 網頁，逐頁操作並檢查；截圖放 tools/_screenshots_songshan/（不提交，用來看畫面）。
健檢與轉檔用 參考資料/ 裡主任的原版 .zip、評語_資料庫.zip 裡的 Big5 .txt 實際測。
"""
import io
import pathlib
import sys
import tempfile
import zipfile

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGE = (ROOT / "松山國小研習_評語與題庫.html").as_uri()
SHOT = ROOT / "tools" / "_screenshots_songshan"
SHOT.mkdir(exist_ok=True)
results = []


def ok(name, cond, detail=""):
    results.append((name, bool(cond), detail))
    print(("PASS " if cond else "FAIL ") + name + (("  " + str(detail)) if detail else ""))


def main():
    tmp = pathlib.Path(tempfile.mkdtemp())
    with zipfile.ZipFile(ROOT / "參考資料" / "評語_資料庫.zip") as z:
        big5 = tmp / "數學456.txt"
        big5.write_bytes(z.read("評語/各領域評語/數學領域評語表456年級.txt"))
    with zipfile.ZipFile(ROOT / "參考資料" / "題庫_資料庫.zip") as z:
        pdf_small = tmp / "03_國小社會6上期末考A卷.pdf"
        pdf_small.write_bytes(z.read("AI試卷/03_國小社會6上期末考A卷_第03單元至第04單元_(教).pdf"))
        pdf_big = tmp / "課本3-1.pdf"
        pdf_big.write_bytes(z.read("AI試卷/06_國小社會6上課本_3-1_(學).pdf"))
    docx = tmp / "說明.docx"
    docx.write_bytes(b"PK\x03\x04fake")

    with sync_playwright() as p:
        b = p.chromium.launch()
        for width, tag in ((1280, "desk"), (390, "phone")):
            ctx = b.new_context(viewport={"width": width, "height": 900}, accept_downloads=True)
            pg = ctx.new_page()
            errs = []
            pg.on("console", lambda m: m.type == "error" and errs.append(m.text))
            pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.goto(PAGE)
            pg.evaluate("localStorage.clear()")
            pg.reload()
            ok(tag + " 標題", "評語與題庫" in pg.title())
            ok(tag + " 只有 3 個分頁", pg.locator(".vtab").count() == 3)
            ok(tag + " 預設是動手做", pg.locator("#view-make").is_visible())
            body = pg.evaluate("document.body.innerText + document.querySelector('script:not([type])').textContent")
            ok(tag + " 頁面不出現 主任／原版／修正版", not any(w in body for w in ("主任", "原版", "修正版")))
            ok(tag + " 資料不含原版 SKILL", "origIssue" not in pg.evaluate("document.getElementById('ss-data').textContent"))
            sw = pg.evaluate("document.documentElement.scrollWidth")
            ok(tag + " 沒有橫向捲動", sw <= width, sw)
            pg.screenshot(path=str(SHOT / (tag + "_1_make.png")), full_page=True)
            hidden_vis = pg.evaluate("[...document.querySelectorAll('.view[hidden], .builder[hidden]')].filter(e => e.offsetHeight > 0).length")
            ok(tag + " 隱藏的分頁真的隱藏", hidden_vis == 0, hidden_vis)

            for view in ("mistakes", "advanced", "make"):
                pg.click('.vtab[data-view="%s"]' % view)
                ok(tag + " 分頁 " + view, pg.locator("#view-" + view).is_visible())
                sw = pg.evaluate("document.documentElement.scrollWidth")
                ok(tag + " " + view + " 沒有橫向捲動", sw <= width, sw)
                pg.screenshot(path=str(SHOT / ("%s_%s.png" % (tag, view))), full_page=True)
            if tag == "phone":
                ok("phone console 錯誤 0", not errs, errs)
                ctx.close()
                continue

            # 常見錯誤
            pg.click('.vtab[data-view="mistakes"]')
            ok("常見錯誤 12 張卡", pg.locator("#view-mistakes .issue").count() == 12)
            ok("檢查清單 0/10", "0 / 10" in pg.inner_text("#mk-count"))
            pg.locator("#mk-list input").nth(0).check()
            pg.locator("#mk-list input").nth(3).check()
            ok("檢查清單 2/10", "2 / 10" in pg.inner_text("#mk-count"))
            # 範例技能包下載
            pg.click('.vtab[data-view="make"]')
            links = pg.locator("#sample-dl a")
            ok("範例下載 2 個", links.count() == 2)
            ok("範例下載檔案存在", all((ROOT / links.nth(k).get_attribute("href")).exists() for k in range(2)))

            # 動手做：評語
            pg.click('.vtab[data-view="make"]')
            md = pg.inner_text("#c-out")
            ok("評語預設高年級", "高年級（五、六年級" in md)
            ok("評語引用 comments_db", "references/comments_db.md" in md)
            ok("評語檢查無紅字", pg.locator("#c-check li.bad").count() == 0)
            pg.select_option("#c-band", "low")
            ok("低年級領域含生活", "生活" in pg.inner_text("#c-subjects"))
            pg.fill("#c-mine", "上課專心，作業工整。\n熱心服務，人緣好。")
            md = pg.inner_text("#c-out")
            ok("自己範例寫進 SKILL", "## 老師的評語範例" in md and "> 上課專心" in md)
            pg.fill("#c-name", "我的評語")
            ok("中文名稱擋下", pg.locator("#c-check li.bad").count() >= 1)
            pg.fill("#c-name", "write-low-comments")
            with pg.expect_download() as d:
                pg.click("#c-dl")
            data = pathlib.Path(d.value.path()).read_bytes()
            z = zipfile.ZipFile(io.BytesIO(data))
            names = z.namelist()
            ok("評語 zip 內容", names == ["SKILL.md", "references/comments_db.md", "references/personality_comments.md"], names)
            ok("評語 zip CRC", z.testzip() is None)
            dbt = z.read("references/comments_db.md").decode("utf-8")
            ok("詞庫是低年級", "生活課程" in dbt and "5、6" not in dbt)
            ok("SKILL name", "name: write-low-comments" in z.read("SKILL.md").decode("utf-8"))

            # 動手做：命題
            pg.click('#make-pick [data-make="e"]')
            ok("命題預設警告沒附檔", "沒有附參考檔" in pg.inner_text("#e-check"))
            pg.set_input_files("#e-file", [str(pdf_small), str(big5), str(pdf_big), str(docx)])
            pg.wait_for_function("document.querySelectorAll('#e-atts .att-row').length === 2")
            sumt = pg.inner_text("#e-att-sum")
            ok("大檔被擋", "超過 10 MB" in sumt, sumt)
            ok("Word 被擋", "另存成 PDF" in sumt)
            atxt = pg.inner_text("#e-atts")
            ok("中文檔名改英文", "references/ref_01.pdf" in atxt and "references/ref_02.txt" in atxt, atxt)
            ok("Big5 自動轉", "Big5 已自動轉成 UTF-8" in atxt)
            pg.fill('[data-use="0"]', "期末考 A 卷")
            md = pg.inner_text("#e-out")
            ok("參考表有用途", "| `references/ref_01.pdf` | 期末考 A 卷 |" in md)
            pg.uncheck('#e-flows input[value="a"]')
            ok("取消命題分析", "命題分析" not in pg.inner_text("#e-out").split("## 工作流程")[1])
            with pg.expect_download() as d:
                pg.click("#e-dl")
            z = zipfile.ZipFile(io.BytesIO(pathlib.Path(d.value.path()).read_bytes()))
            ok("命題 zip 3 檔", z.namelist() == ["SKILL.md", "references/ref_01.pdf", "references/ref_02.txt"], z.namelist())
            ok("txt 轉成 UTF-8", "數學" in z.read("references/ref_02.txt").decode("utf-8"))
            ok("PDF 原封不動", z.read("references/ref_01.pdf") == pdf_small.read_bytes())

            # 進階：健檢
            pg.click('.vtab[data-view="advanced"]')
            pg.set_input_files("#hc-file", str(ROOT / "參考資料" / "評語.zip"))
            pg.wait_for_selector("#hc-out ul li")
            hc = pg.inner_text("#hc-out")
            ok("健檢原版評語抓到缺檔", "1 個不在技能包裡" in hc, hc[:300])
            ok("健檢中文名稱提醒", "不是英文小寫" in hc)
            ok("健檢原版 1118 沒有中文檔名提醒", "檔名有中文" not in hc)
            pg.set_input_files("#hc-file", str(ROOT / "松山國小研習" / "技能包" / "write-term-comments.zip"))
            pg.wait_for_function("document.querySelector('#hc-out').innerText.includes('write-term-comments.zip')")
            hc = pg.inner_text("#hc-out")
            ok("健檢範例技能包沒有問題", "沒有問題" in hc, hc[:300])
            pg.set_input_files("#hc-file", str(ROOT / "參考資料" / "題庫.zip"))
            pg.wait_for_function("document.querySelector('#hc-out').innerText.includes('題庫.zip')")
            ok("健檢原版題庫 10 個缺", "其中 10 個不在" in pg.inner_text("#hc-out"))
            pg.set_input_files("#hc-file", str(ROOT / "參考資料" / "評語_資料庫.zip"))
            pg.wait_for_function("document.querySelector('#hc-out').innerText.includes('評語_資料庫.zip')")
            hc = pg.inner_text("#hc-out")
            ok("資料庫 zip：沒有 SKILL、Big5、docx、中文檔名合併", "找不到 SKILL.md" in hc and "Big5" in hc and ".docx" in hc and "25 個檔名有中文" in hc, hc[-200:])
            pg.screenshot(path=str(SHOT / "desk_advanced_healthcheck.png"), full_page=True)
            # 進階：轉檔
            pg.set_input_files("#b5-file", str(big5))
            pg.wait_for_selector("#b5-out li")
            ok("轉檔偵測 Big5", "Big5 → 已轉成 UTF-8" in pg.inner_text("#b5-out"))
            with pg.expect_download() as d:
                pg.click("[data-b5='0']")
            t = pathlib.Path(d.value.path()).read_bytes().decode("utf-8")
            ok("轉檔內容正確", t.startswith("數學領域評語表"), t[:20])
            ok("四種叫法 5 張", pg.locator("#calls .test-box").count() == 5)
            ok("desk console 錯誤 0", not errs, errs)
            ctx.close()
        b.close()
    fails = [r for r in results if not r[1]]
    print("\n%d/%d 通過" % (len(results) - len(fails), len(results)))
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()
