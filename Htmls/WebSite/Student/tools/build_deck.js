// 產生老師上課用的簡報 AI學習夥伴_教學簡報.pptx（16:9，每頁有講者備忘稿）
// 用法（在 tools/ 執行）：npm install（第一次）→ node build_deck.js
// 資料來源：教師版網頁的 plan-data（課程計畫）、skills-data（10 個教練）、src/content.json（讀書方法、升學地圖、搬家清單）
// 先跑 python tools/build.py 產生教師版，再跑本程式。
const fs = require("fs");
const path = require("path");
const PptxGenJS = require("pptxgenjs");

const ROOT = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(ROOT, "學生技能學習助手_教師版.html"), "utf8");
const grab = (id) => JSON.parse(new RegExp(`<script type="application/json" id="${id}">([\\s\\S]*?)</script>`).exec(html)[1].replace(/<\\\//g, "</"));
const PLAN = grab("plan-data");
const DATA = grab("skills-data");
const SK = DATA.skills, CT = DATA.content;
const WEB = ["chapter-to-webpage", "quiz-site-maker"];   // 做網頁的兩個教練另外一頁

const C = { brand: "1D5C63", bg: "FBF7EF", ink: "1F2A2E", muted: "5A666B", sun: "E8A33D", sunSoft: "FCEFD6", coral: "C8553D", green: "2F7D4F", soft: "DCEEEC", line: "E4DCCB", white: "FFFFFF", code: "1D3438" };
const F = "Microsoft JhengHei";
const pptx = new PptxGenJS();
pptx.layout = "LAYOUT_WIDE"; // 13.333 x 7.5 in
pptx.title = "我的 AI 學習夥伴｜教學簡報";
pptx.author = "Jyun Han Chen";

function base(title, kicker) {
  const s = pptx.addSlide();
  s.background = { color: C.bg };
  if (kicker) s.addText(kicker, { x: 0.6, y: 0.3, w: 12, h: 0.35, fontFace: F, fontSize: 13, bold: true, color: C.coral, charSpacing: 2 });
  s.addText(title, { x: 0.6, y: 0.6, w: 12.1, h: 0.8, fontFace: F, fontSize: 30, bold: true, color: C.brand });
  s.addShape(pptx.ShapeType.rect, { x: 0.6, y: 1.42, w: 1.2, h: 0.07, fill: { color: C.sun }, line: { color: C.sun } });
  return s;
}
function section(no, title, sub) {
  const s = pptx.addSlide();
  s.background = { color: C.brand };
  s.addText(no, { x: 0.8, y: 2.0, w: 11, h: 0.6, fontFace: F, fontSize: 20, bold: true, color: C.sun });
  s.addText(title, { x: 0.8, y: 2.6, w: 11.5, h: 1.2, fontFace: F, fontSize: 46, bold: true, color: C.white });
  s.addText(sub, { x: 0.8, y: 3.9, w: 11.5, h: 1.0, fontFace: F, fontSize: 20, color: "D9ECEA" });
  return s;
}
function card(s, x, y, w, h, opt = {}) {
  s.addShape(pptx.ShapeType.roundRect, { x, y, w, h, rectRadius: 0.12, fill: { color: opt.fill || C.white }, line: { color: opt.line || C.line, width: opt.lineW || 1 } });
}
function bullets(arr, size = 16) {
  return arr.map((t) => ({ text: t, options: { bullet: { indent: 18 }, fontSize: size, paraSpaceAfter: 6, breakLine: true } }));
}
const T = (s, text, o) => s.addText(text, Object.assign({ fontFace: F, color: C.ink, valign: "top", margin: 0.08 }, o));

// 1 封面
{
  const s = pptx.addSlide();
  s.background = { color: C.brand };
  s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 0.35, h: 7.5, fill: { color: C.sun }, line: { color: C.sun } });
  T(s, "國小畢業禮物｜帶到國中、高中都能用", { x: 0.9, y: 1.6, w: 11, h: 0.5, fontSize: 18, bold: true, color: C.sun });
  T(s, "我的 AI 學習夥伴", { x: 0.9, y: 2.2, w: 11.5, h: 1.3, fontSize: 58, bold: true, color: C.white });
  T(s, "用 Gemini 和 Gemini Notebook 幫自己學習，而不是幫自己偷懶", { x: 0.9, y: 3.6, w: 11.5, h: 0.6, fontSize: 22, color: "D9ECEA" });
  T(s, "AI 好習慣 ・ Gemini Notebook ・ 10 個學習教練技能 ・ 讀書方法與升學地圖", { x: 0.9, y: 4.5, w: 11.5, h: 0.5, fontSize: 16, color: "D9ECEA" });
  T(s, "Jyun Han Chen", { x: 0.9, y: 6.4, w: 6, h: 0.4, fontSize: 14, color: "A9CFCC" });
  s.addNotes("開場：這是送給畢業生的禮物。今天之後，這份網頁、技能包和手冊都可以帶走，國中、高中都用得到。重點不是讓 AI 幫你寫功課，而是讓 AI 當你的教練。");
}

// 2 帶走的四樣東西
{
  const s = base("今天你會帶走四樣東西", "開場");
  const items = [["🌐", "學習夥伴網頁", "單一 .html 檔，離線也能開；也有公開網址"], ["📖", "口袋手冊", "A5 小冊子，約定、紅綠燈、提示詞、讀書方法"], ["🧑‍🏫", "10 個技能包", "上傳到 Gemini，打 @ 就叫出教練"], ["💾", "我的資料", "自己做的教練、複習表，備份成一個檔案"]];
  items.forEach((it, i) => {
    const x = 0.6 + i * 3.1;
    card(s, x, 2.0, 2.9, 3.6);
    T(s, it[0], { x: x + 0.2, y: 2.2, w: 2.5, h: 0.9, fontSize: 40 });
    T(s, it[1], { x: x + 0.2, y: 3.2, w: 2.6, h: 0.6, fontSize: 20, bold: true, color: C.brand });
    T(s, it[2], { x: x + 0.2, y: 3.9, w: 2.6, h: 1.5, fontSize: 15, color: C.muted });
  });
  T(s, "開啟網頁後，先在上方選「我現在是：國小」。", { x: 0.6, y: 6.1, w: 12, h: 0.5, fontSize: 18, bold: true, color: C.coral });
  s.addNotes("四樣東西都在「帶著走」分頁。網頁是單一檔案，請學生存到自己的雲端硬碟。選「我現在是」會讓教練清單和升學地圖跟著學生的階段變化。");
}

// 3 帳號與年齡
{
  const s = base("帳號與年齡：我可以用嗎？", "開場");
  const rows = [
    [{ text: "" }, { text: "🏫 學校的教育版帳號" }, { text: "👨‍👩‍👧 家長協助的個人帳號" }],
    ["Gemini", "學校開放後可以用", "未滿 13 歲由家長用 Family Link 開啟"],
    ["Gemini Notebook", "學校開放後可以用（不限年齡）", "滿 13 歲才可以用"],
    ["技能（@ 叫出教練）", "2026 年 10 月起陸續開放，看學校設定", "可能要滿 18 歲；沒有就用「開場提示詞」"],
    ["畢業以後", "帳號可能被停用 → 畢業前要搬家", "一直跟著你"]
  ].map((r, i) => r.map((c, j) => (typeof c === "string" ? { text: c } : c)).map((c, j) => ({ text: c.text, options: { fontFace: F, fontSize: 16, bold: i === 0 || j === 0, color: i === 0 || j === 0 ? C.brand : C.ink, fill: { color: i === 0 ? C.soft : C.white }, valign: "middle" } })));
  s.addTable(rows, { x: 0.6, y: 1.8, w: 12.1, colW: [2.6, 4.6, 4.9], rowH: 0.75, border: { type: "solid", color: C.line, pt: 1 } });
  T(s, "2026 年 12 月查到的規定；Google 常常更新，以學校和 Google 當時的畫面為準。", { x: 0.6, y: 6.0, w: 12, h: 0.5, fontSize: 14, color: C.muted });
  s.addNotes("上課前先到 Google 管理控制台確認學生機構單位已開啟 Gemini 與 Gemini Notebook。技能對未滿 18 歲是否開放，各方說法不一致；學生看不到「技能」時就全部改用「開場提示詞」，流程不變。");
}

// 4 課程總覽
{
  const s = base("課程總覽", "教師用");
  PLAN.forEach((p, i) => {
    const x = 0.6 + i * 3.1, total = p.steps.reduce((a, b) => a + Number(b[0]), 0);
    card(s, x, 1.8, 2.9, 4.9, { fill: i === 3 ? C.sunSoft : C.white });
    T(s, p.lesson + "　" + total + " 分", { x: x + 0.15, y: 1.95, w: 2.6, h: 0.4, fontSize: 14, bold: true, color: C.coral });
    T(s, p.title, { x: x + 0.15, y: 2.35, w: 2.6, h: 0.8, fontSize: 19, bold: true, color: C.brand });
    s.addText(p.steps.map((st) => ({ text: st[1] + "（" + st[0] + "）", options: { bullet: true, fontSize: 12, paraSpaceAfter: 5 } })), { x: x + 0.1, y: 3.15, w: 2.7, h: 3.4, fontFace: F, color: C.ink, valign: "top" });
  });
  s.addNotes("三節正課加一節選修，每節 40 分鐘。教師版網頁開始頁有同一份課程計畫，點「前往」可以直接切到該分頁。");
}

// 第 1 節
section("第 1 節", "AI 好習慣", "什麼可以讓 AI 幫、什麼不行；AI 也會說錯").addNotes("第 1 節對應網頁「AI 好習慣」分頁。");
{
  const s = base("🚦 AI 使用紅綠燈", "第 1 節");
  const cols = [["🟢 綠燈：放心用", C.green, ["看不懂時，請 AI 換個說法、舉例子", "請 AI 出題考自己、做學習卡", "整理自己的筆記、排複習計畫", "自己寫完後，請 AI 挑錯字、給建議"]],
    ["🟡 黃燈：小心用", C.sun, ["查資料：AI 可能說錯，要查證", "請 AI 給點子：要自己選、自己改", "翻譯：先自己試，再對照 AI 的", "AI 整理的重點：要對照課本"]],
    ["🔴 紅燈：不可以", C.coral, ["叫 AI 寫作業、作文，直接交出去", "考試、測驗時偷偷用 AI", "把自己或別人的個資放進去", "用 AI 做取笑、欺負別人的東西"]]];
  cols.forEach((c, i) => {
    const x = 0.6 + i * 4.1;
    card(s, x, 1.8, 3.9, 4.4);
    s.addShape(pptx.ShapeType.rect, { x, y: 1.8, w: 0.15, h: 4.4, fill: { color: c[1] }, line: { color: c[1] } });
    T(s, c[0], { x: x + 0.3, y: 1.95, w: 3.5, h: 0.6, fontSize: 21, bold: true });
    s.addText(bullets(c[2], 16), { x: x + 0.25, y: 2.65, w: 3.5, h: 3.4, fontFace: F, color: C.ink, valign: "top" });
  });
  T(s, "先看老師的規定：老師說這份作業不能用 AI，就不要用。", { x: 0.6, y: 6.45, w: 12, h: 0.5, fontSize: 17, bold: true, color: C.coral });
  s.addNotes("同一個 AI，用法不同結果就不同。請學生舉例：自己最想用 AI 做什麼？放在哪個燈？");
}
{
  const s = base("情境判斷：這樣用是什麼燈？", "第 1 節");
  const scn = ["把數學作業的題目拍給 AI，照抄它的答案交出去。", "段考前，請 AI 依照課本內容出 10 題考自己。", "自己寫完作文，再請 AI 挑錯字、給兩個修改建議，自己改。", "做社會報告，AI 說某條河長 500 公里，直接寫進報告。",
    "把同學的全名和班級告訴 AI，請它寫一篇取笑他的故事。", "看不懂自然課的「光合作用」，請 AI 用生活例子解釋。", "請 AI 寫一篇讀書心得，改幾個字就交出去。", "請 AI 整理社會課本的重點，只讀它的整理就去考試。"];
  s.addText(scn.map((t, i) => ({ text: (i + 1) + ".  " + t, options: { fontSize: 17, paraSpaceAfter: 9, breakLine: true } })), { x: 0.7, y: 1.75, w: 12, h: 4.9, fontFace: F, color: C.ink, valign: "top" });
  T(s, "學生在網頁上按燈號，馬上看到說明；第 3、4、8 題可以全班討論。", { x: 0.6, y: 6.6, w: 12, h: 0.45, fontSize: 14, color: C.muted });
  s.addNotes("建議答案：1 紅、2 綠、3 綠（老師允許時）、4 黃、5 紅、6 綠、7 紅、8 黃。第 3 題：如果老師規定不能用 AI，就變紅燈。第 4 題：要查證並寫來源。第 8 題：整理可能漏掉，要對照課本。");
}
{
  const s = base("AI 也會說錯：查證三步＋不給個資", "第 1 節");
  card(s, 0.6, 1.8, 6.0, 4.6);
  T(s, "🔍 查證三步", { x: 0.85, y: 1.95, w: 5.5, h: 0.6, fontSize: 22, bold: true, color: C.brand });
  s.addText([{ text: "找來源：", options: { bold: true } }, { text: "問 AI「這是從哪裡來的？」，自己點開看\n" }, { text: "比一比：", options: { bold: true } }, { text: "至少兩個可靠來源（課本、政府、學術網站）\n" }, { text: "問大人：", options: { bold: true } }, { text: "還是不確定，就問老師或爸媽" }],
    { x: 0.85, y: 2.65, w: 5.5, h: 3.5, fontFace: F, fontSize: 17, color: C.ink, valign: "top", paraSpaceAfter: 12 });
  card(s, 6.8, 1.8, 5.9, 4.6);
  T(s, "🔒 這些不要放進 AI", { x: 7.05, y: 1.95, w: 5.4, h: 0.6, fontSize: 22, bold: true, color: C.brand });
  s.addText(bullets(["真實姓名、學號、班級座號", "電話、地址、身分證字號", "帳號密碼、驗證碼", "有臉的照片、別人的照片", "家人或同學的秘密"], 17), { x: 7.0, y: 2.65, w: 5.4, h: 3.5, fontFace: F, color: C.ink, valign: "top" });
  s.addNotes("示範：問 Gemini「台灣最長的河流有多長？」或請它推薦三本關於石虎的中文童書並附作者，再請學生用課本或圖書館網站查證。AI 編出不存在的書（幻覺）很常見。");
}

// 第 2 節
section("第 2 節", "Gemini Notebook", "以前叫 NotebookLM：只讀你給它的資料，還會標出處").addNotes("第 2 節對應網頁「Gemini Notebook」分頁。請先準備好每位學生要用的課本 PDF。");
{
  const s = base("四個步驟把課本變成學習助手", "第 2 節");
  [["① 建立筆記本", "一科一本，例如「國一自然」"], ["② 加入來源", "課本 PDF、講義照片、Google 文件、網址、影片"], ["③ 問問題", "點回答裡的數字，看是哪一段說的"], ["④ 用工作室", "一鍵做學習卡、測驗、心智圖、語音摘要"]].forEach((it, i) => {
    const x = 0.6 + i * 3.1;
    card(s, x, 1.9, 2.9, 3.2, { fill: C.soft, line: C.soft });
    T(s, it[0], { x: x + 0.2, y: 2.1, w: 2.6, h: 0.6, fontSize: 21, bold: true, color: C.brand });
    T(s, it[1], { x: x + 0.2, y: 2.8, w: 2.6, h: 2.0, fontSize: 16 });
  });
  T(s, "試試看：問一個課本裡沒有的問題，Notebook 會說「來源中沒有提到」。", { x: 0.6, y: 5.5, w: 12, h: 0.6, fontSize: 18, bold: true, color: C.coral });
  T(s, "網址：notebook.google.com　｜　來源不要放含有同學個資的檔案", { x: 0.6, y: 6.2, w: 12, h: 0.5, fontSize: 14, color: C.muted });
  s.addNotes("這是 Notebook 和一般聊天 AI 最大的不同：只根據來源回答。課本 PDF 可以從研習教材下載站取得，超過大小上限時用站內分割工具。");
}
{
  const s = base("工作室功能怎麼用來讀書", "第 2 節");
  const rows = [["功能", "適合拿來", "小技巧"], ["學習卡", "背名詞、單字、公式", "翻牌前先自己說答案（主動回想）"], ["測驗", "段考前檢查自己", "錯的題目回課本找那一段"], ["心智圖", "看一整章的架構", "看完蓋起來，自己畫一次再對照"], ["語音摘要", "通勤、睡前複習", "可要求「國中生聽得懂、10 分鐘內」"], ["報告／學習指南", "整理重點、名詞解釋", "跟課本對照，把漏掉的補上"], ["互動網頁", "做一個複習小遊戲", "輸入「幫我生成網頁：」加上描述"]]
    .map((r, i) => r.map((c, j) => ({ text: c, options: { fontFace: F, fontSize: 16, bold: i === 0 || j === 0, color: i === 0 || j === 0 ? C.brand : C.ink, fill: { color: i === 0 ? C.soft : C.white }, valign: "middle" } })));
  s.addTable(rows, { x: 0.6, y: 1.8, w: 12.1, colW: [2.8, 3.6, 5.7], rowH: 0.64, border: { type: "solid", color: C.line, pt: 1 } });
  s.addNotes("功能名稱會隨 Google 改版而變，以當下畫面為準。請每位學生至少試一個工作室功能。");
}
{
  const s = base("提示詞產生器：選好條件，複製貼上", "第 2 節");
  card(s, 0.6, 1.8, 4.2, 4.7);
  s.addText(bullets(["年級：國小高年級～高中", "科目與範圍", "10 種用途：重點整理、名詞解釋、考考我、學習卡、心智圖、比較表、時間軸、檢查我的筆記、語音摘要、互動網頁", "加上要求：只根據來源並標出處、用我聽得懂的話…"], 15), { x: 0.75, y: 1.95, w: 3.9, h: 4.4, fontFace: F, color: C.ink, valign: "top" });
  s.addShape(pptx.ShapeType.roundRect, { x: 5.0, y: 1.8, w: 7.7, h: 4.7, rectRadius: 0.12, fill: { color: C.code }, line: { color: C.code } });
  T(s, "我是國中一年級學生。請依照來源，幫我整理「自然 2-1 細胞」的重點：\n1. 用 5～8 個條列寫出最重要的觀念，每點一兩句。\n2. 列出必背的名詞或公式，附簡單解釋。\n3. 最後寫出 3 個「考試常考、容易搞混」的地方。\n\n・只能根據我提供的來源回答，每個重點標出來源位置；來源裡沒有的內容，請直接說「來源中沒有提到」，不要自己補。\n・用國中一年級學生聽得懂的說法，句子短一點。\n・請用繁體中文回答。",
    { x: 5.25, y: 2.0, w: 7.3, h: 4.3, fontSize: 15, color: "F3EFE6" });
  s.addNotes("示範一次「重點整理」，再請學生自己換成「考考我」。提醒：整理完要和課本對照。");
}

// 第 3 節
section("第 3 節", "學習教練技能", "打 @ 叫出教練：先問你、給提示、不直接給答案").addNotes("第 3 節對應網頁「學習教練技能」分頁。");
{
  const s = base("技能是什麼？兩種用法", "第 3 節");
  T(s, "技能（Skill）像一份「教練說明書」：寫好它要怎麼幫你，存進 Gemini 以後，打 @名字 就能叫出這位教練。", { x: 0.6, y: 1.75, w: 12.1, h: 0.9, fontSize: 18 });
  card(s, 0.6, 2.8, 6.0, 3.6);
  T(s, "方法 A：有「技能」功能", { x: 0.85, y: 2.95, w: 5.6, h: 0.5, fontSize: 21, bold: true, color: C.brand });
  s.addText(bullets(["按教練卡片的「下載技能包」", "Gemini 網頁版：「自訂」→「技能」→「建立」→「上傳技能」", "新對話打 @名字 加上問題", "上傳要用電腦的網頁版"], 16), { x: 0.8, y: 3.5, w: 5.6, h: 2.8, fontFace: F, color: C.ink, valign: "top" });
  card(s, 6.8, 2.8, 5.9, 3.6, { fill: C.sunSoft, line: C.sunSoft });
  T(s, "方法 B：沒有「技能」也能用", { x: 7.05, y: 2.95, w: 5.5, h: 0.5, fontSize: 21, bold: true, color: C.brand });
  s.addText(bullets(["按「複製開場提示詞」", "開新對話，貼上送出", "Gemini 打招呼後，就照教練的方式陪你學", "每次新對話要重貼；手機也可以"], 16), { x: 7.0, y: 3.5, w: 5.5, h: 2.8, fontFace: F, color: C.ink, valign: "top" });
  s.addNotes("學生帳號如果看不到「技能」，就全部用方法 B，效果一樣。示範：同一題數學，用一般對話和用 @study-coach 各問一次，比較「直接給答案」和「引導思考」。");
}
{
  const s = base("10 個學習教練（1／2）：陪你讀書", "第 3 節");
  SK.filter((k) => !WEB.includes(k.name)).forEach((k, i) => {
    const x = 0.6 + (i % 4) * 3.1, y = 1.75 + Math.floor(i / 4) * 2.55;
    card(s, x, y, 2.95, 2.4);
    T(s, k.emoji + " " + k.title, { x: x + 0.12, y: y + 0.1, w: 2.75, h: 0.5, fontSize: 17, bold: true, color: C.brand });
    T(s, "@" + k.name, { x: x + 0.12, y: y + 0.55, w: 2.75, h: 0.35, fontSize: 12, fontFace: "Consolas", color: C.coral });
    T(s, k.summary, { x: x + 0.12, y: y + 0.9, w: 2.75, h: 1.45, fontSize: 13, color: C.muted });
  });
  s.addNotes("每個教練都內建同樣的規則：先問年級、不直接給答案（試兩次再一步步帶）、不確定就說、提醒查證、提醒刪除個資、遇到心情問題請學生找大人並提供 1925 安心專線。\n建議國小生先試 study-coach、quiz-me、explain-simply；國中以上再加 review-planner、mistake-notebook。");
}
{
  const s = base("10 個學習教練（2／2）：把課本做成網頁", "第 3 節");
  SK.filter((k) => WEB.includes(k.name)).forEach((k, i) => {
    const y = 1.75 + i * 2.4;
    card(s, 0.6, y, 5.6, 2.2);
    T(s, k.emoji + " " + k.title, { x: 0.75, y: y + 0.1, w: 5.3, h: 0.5, fontSize: 20, bold: true, color: C.brand });
    T(s, "@" + k.name, { x: 0.75, y: y + 0.6, w: 5.3, h: 0.35, fontSize: 13, fontFace: "Consolas", color: C.coral });
    T(s, k.summary, { x: 0.75, y: y + 0.98, w: 5.3, h: 1.15, fontSize: 14, color: C.muted });
  });
  T(s, "做網頁的五個步驟", { x: 6.7, y: 1.75, w: 6, h: 0.5, fontSize: 21, bold: true, color: C.brand });
  s.addText(bullets(["貼上課文或課本照片（只用自己給的資料）", "自己先寫 3 個重點／先把草稿題目作答", "看內容草稿，對照課本檢查", "用 Canvas 做網頁；只拿到程式碼就貼到「貼上程式碼變網頁」下載 .html", "每個按鈕點一次、找錯字，請 Gemini 只改那裡"], 17), { x: 6.65, y: 2.3, w: 6.1, h: 4.2, fontFace: F, color: C.ink, valign: "top" });
  s.addNotes("這兩個教練一定會先要學生自己寫重點或先作答，網頁只是成果。學生帳號如果沒有 Canvas，Gemini 會給一大段程式碼：示範按「複製」→ 學習夥伴網頁「貼上程式碼變網頁」→ 預覽 → 下載，連按兩下就能離線打開。提醒：網頁裡不要放姓名、學校、照片；題庫網頁的答案寫在程式碼裡，只適合自己練習。");
}
{
  const s = base("做一個自己的教練", "第 3 節");
  s.addText(bullets(["技能名稱用英文：小寫、數字、連字號，例如 my-math-coach（不合規定時下載鈕會停用）", "中文小名、什麼時候叫它、科目", "選教練風格：先問我怎麼想、一次一個提示、多用生活例子、最後出一題確認…", "寫下自己的特別要求：例如「我容易粗心，每題提醒我檢查單位」", "「一定要遵守的規則」自動加進去，不能拿掉", "存進「我的技能清單」→ 換電腦前按「匯出全部」"], 18), { x: 0.7, y: 1.8, w: 12, h: 4.6, fontFace: F, color: C.ink, valign: "top" });
  s.addNotes("讓學生想一想：自己學習時最需要教練幫什麼？把它寫進特別要求。做好後用「開場提示詞」實際試一次。");
}
{
  const s = base("帶著走：畢業前要「搬家」", "第 3 節");
  s.addText(CT.move.map((t) => ({ text: "☐  " + t, options: { fontSize: 17, paraSpaceAfter: 10, breakLine: true } })), { x: 0.7, y: 1.8, w: 12, h: 4.8, fontFace: F, color: C.ink, valign: "top" });
  s.addNotes("學校帳號畢業後可能停用，裡面的對話、筆記本、技能都會不見。網頁上的清單打勾會記住；備份檔可以帶到新電腦還原。");
}

// 選修
section("選修", "讀書方法與升學地圖", "六個科學證實有效的方法，每個都配一個 AI 用法").addNotes("選修對應網頁「讀書方法」分頁。");
{
  const s = base("六個讀書方法", "選修");
  CT.methods.forEach((m, i) => {
    const x = 0.6 + (i % 3) * 4.1, y = 1.75 + Math.floor(i / 3) * 2.55;
    card(s, x, y, 3.95, 2.4);
    T(s, m[0] + " " + m[1], { x: x + 0.15, y: y + 0.1, w: 3.7, h: 0.5, fontSize: 19, bold: true, color: C.brand });
    T(s, m[2], { x: x + 0.15, y: y + 0.65, w: 3.7, h: 1.6, fontSize: 14 });
  });
  s.addNotes("主動回想（提取練習）和間隔複習是學習科學研究證據最強的兩種方法。網頁上每個方法都有一段可以直接複製到 Gemini 的提示詞。間隔複習排程可以算出 1、3、7、14、30 天後的日期並下載成行事曆檔。");
}
{
  const s = base("升學地圖：從國小畢業到高中", "選修");
  CT.timeline.forEach((t, i) => {
    const x = 0.6 + (i % 3) * 4.1, y = 1.7 + Math.floor(i / 3) * 2.75;
    card(s, x, y, 3.95, 2.6);
    s.addShape(pptx.ShapeType.rect, { x, y, w: 0.12, h: 2.6, fill: { color: C.sun }, line: { color: C.sun } });
    T(s, t[1], { x: x + 0.25, y: y + 0.08, w: 3.6, h: 0.45, fontSize: 17, bold: true, color: C.brand });
    s.addText(bullets(t[2], 12.5), { x: x + 0.2, y: y + 0.55, w: 3.65, h: 2.0, fontFace: F, color: C.ink, valign: "top" });
  });
  s.addNotes("請學生在網頁上方選「我現在是」，地圖會標出現在的位置。國三會考在五月；高中的自主學習與學習歷程檔案都可以用 project-mentor 教練引導反思，但文字要是自己寫的。");
}
// 結語
{
  const s = pptx.addSlide();
  s.background = { color: C.brand };
  T(s, "AI 是教練，不是代筆", { x: 0.8, y: 2.1, w: 11.7, h: 1.1, fontSize: 44, bold: true, color: C.white });
  T(s, "AI 會說錯，要查證　・　不給 AI 個資　・　老師說不能用，就不用", { x: 0.8, y: 3.3, w: 11.7, h: 0.7, fontSize: 22, color: C.sun });
  T(s, "國中見！把網頁、手冊、技能包帶在身邊。", { x: 0.8, y: 4.6, w: 11.7, h: 0.6, fontSize: 20, color: "D9ECEA" });
  s.addNotes("最後請學生在「給未來的自己」寫一句話，並按「備份我的資料」。");
}

const out = process.argv[2] || path.join(ROOT, "AI學習夥伴_教學簡報.pptx");
pptx.writeFile({ fileName: out }).then(() => console.log("已產生 " + path.basename(out) + "：" + pptx.slides.length + " 頁"));
