// Build "Gemini 技能教學簡報.pptx" — content and style follow Gemini技能教學助手.html
const path = require("path");
const pptxgen = require("pptxgenjs");
const React = require("react");
const ReactDOMServer = require("react-dom/server");
const sharp = require("sharp");
const fa = require("react-icons/fa6");
const { applyTheme } = require(process.env.PPTX_SKILL + "/scripts/apply_theme.js");

const OUT = process.argv[2] || path.join(__dirname, "Gemini技能教學簡報.pptx");

// 研習時間表：和網頁共用同一份資料（主程式裡的 <script id="plan-data">），改時間表只改網頁那裡
const fs = require("fs");
const PLAN_HTML = process.env.PLAN_HTML || path.join(__dirname, "..", "Gemini技能教學助手.html");
const planMatch = fs.readFileSync(PLAN_HTML, "utf8").match(/<script type="application\/json" id="plan-data">([\s\S]*?)<\/script>/);
if (!planMatch) throw new Error("找不到 plan-data：" + PLAN_HTML);
const PLANS = JSON.parse(planMatch[1]);

// Web palette (Gemini技能教學助手.html :root)
const HEX = {
  ink: "1E2B33", white: "FFFFFF", brand: "1F3A4D", bg: "F6F4EE",
  accent: "B5561F", ok: "2E6E5E", mark: "F2A65A", soft: "FBE8DA", line: "DDD8CC", muted: "56636B",
};
const THEME = {
  name: "Gemini 技能教學助手",
  headFontFace: "Microsoft JhengHei",
  bodyFontFace: "Microsoft JhengHei",
  colors: {
    dk1: HEX.ink, lt1: HEX.white, dk2: HEX.brand, lt2: HEX.bg,
    accent1: HEX.accent, accent2: HEX.ok, accent3: HEX.mark, accent4: HEX.soft,
    accent5: HEX.line, accent6: HEX.muted, hlink: HEX.accent, folHlink: HEX.ok,
  },
};

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.333 x 7.5
pres.title = "用 Gemini 技能，一鍵叫出你的教學助手";
pres.subject = "教師 AI 研習：Gemini 技能（Skill）";
pres.author = "Gemini 技能教學助手";
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = pres.SchemeColor;
const INK = C.text1, BRAND = C.text2, WHITE = C.background1, BG = C.background2;
const ACC = C.accent1, OK = C.accent2, MARK = C.accent3, SOFT = C.accent4, LINE = C.accent5, MUTED = C.accent6;
const LANG = "zh-TW";
const W = 13.333, M = 0.6, CW = W - 2 * M;

// ---------- layouts ----------
pres.defineSlideMaster({
  title: "TITLE_DARK",
  background: { color: BRAND },
  objects: [
    { placeholder: { options: { name: "kicker", type: "body", x: M, y: 1.0, w: 7.4, h: 0.45, fontSize: 16, bold: true, color: MARK, margin: 0, align: "left", valign: "bottom" }, text: "" } },
    { placeholder: { options: { name: "title", type: "title", x: M, y: 1.55, w: 7.4, h: 2.3, fontSize: 44, bold: true, color: BG, margin: 0, valign: "top", align: "left", lineSpacingMultiple: 1.05 }, text: "" } },
    { placeholder: { options: { name: "body", type: "body", x: M, y: 3.95, w: 6.9, h: 1.3, fontSize: 18, color: BG, margin: 0, align: "left", valign: "top", lineSpacingMultiple: 1.25 }, text: "" } },
  ],
});
pres.defineSlideMaster({
  title: "SECTION_DARK",
  background: { color: BRAND },
  objects: [
    { placeholder: { options: { name: "kicker", type: "body", x: M, y: 2.35, w: 6, h: 0.5, fontSize: 18, bold: true, color: MARK, margin: 0, align: "left" }, text: "" } },
    { placeholder: { options: { name: "title", type: "title", x: M, y: 2.9, w: 11.5, h: 1.2, fontSize: 40, bold: true, color: BG, margin: 0, valign: "top", align: "left" }, text: "" } },
    { placeholder: { options: { name: "body", type: "body", x: M, y: 4.2, w: 11, h: 0.9, fontSize: 20, color: BG, margin: 0, align: "left", valign: "top" }, text: "" } },
  ],
  slideNumber: { x: W - M - 0.8, y: 6.95, w: 0.8, h: 0.3, fontSize: 11, color: MARK, align: "right" },
});
pres.defineSlideMaster({
  title: "CONTENT",
  background: { color: BG },
  objects: [
    { text: { text: "Gemini 技能教學助手｜教師 AI 研習", options: { x: M, y: 6.95, w: 6, h: 0.3, fontSize: 10, color: MUTED, margin: 0, lang: LANG } } },
    { placeholder: { options: { name: "kicker", type: "body", x: M, y: 0.4, w: CW, h: 0.35, fontSize: 14, bold: true, color: ACC, margin: 0, align: "left", valign: "bottom" }, text: "" } },
    { placeholder: { options: { name: "title", type: "title", x: M, y: 0.78, w: CW, h: 0.8, fontSize: 34, bold: true, color: INK, margin: 0, valign: "top", align: "left" }, text: "" } },
  ],
  slideNumber: { x: W - M - 0.8, y: 6.95, w: 0.8, h: 0.3, fontSize: 10, color: MUTED, align: "right" },
});

// ---------- helpers ----------
const iconCache = {};
async function icon(name, hex, size = 256) {
  const key = name + hex;
  if (!iconCache[key]) {
    const svg = ReactDOMServer.renderToStaticMarkup(React.createElement(fa[name], { color: "#" + hex, size: String(size) }));
    const buf = await sharp(Buffer.from(svg)).resize(size, size).png().toBuffer();
    iconCache[key] = "image/png;base64," + buf.toString("base64");
  }
  return iconCache[key];
}
// rough width estimate (inches) for chip sizing: CJK ≈ 1em, ASCII ≈ 0.55em
function textW(s, pt) {
  let em = 0;
  for (const ch of s) em += /[⺀-￿]/.test(ch) ? 1 : 0.56;
  return (em * pt) / 72;
}
let objN = 0;
const nm = (p) => `${p}-${++objN}`;

function txt(slide, text, o) {
  slide.addText(text, Object.assign({ isTextBox: true, margin: 0, fontSize: 15, color: INK, valign: "top", lang: LANG, objectName: nm("text") }, o));
}
function card(slide, x, y, w, h, o = {}) {
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, {
    x, y, w, h, rectRadius: o.r ?? 0.14,
    fill: { color: o.fill ?? WHITE }, line: { color: o.line ?? LINE, width: o.lineW ?? 1.25 },
    objectName: nm(o.name || "card"),
  });
}
function chip(slide, x, y, text, o = {}) {
  const pt = o.pt ?? 13, h = o.h ?? 0.38;
  const w = o.w ?? textW(text, pt) + 0.42;
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, {
    x, y, w, h, rectRadius: h / 2,
    fill: { color: o.fill ?? WHITE }, line: { color: o.line ?? LINE, width: 1.25 }, objectName: nm("chip"),
  });
  txt(slide, text, { x, y, w, h, fontSize: pt, bold: o.bold ?? false, color: o.color ?? INK, align: "center", valign: "middle" });
  return w;
}
function chipRow(slide, x, y, items, o = {}) {
  let cx = x;
  for (const it of items) cx += chip(slide, cx, y, it.text ?? it, Object.assign({}, o, it.o || {})) + (o.gap ?? 0.12);
  return cx;
}
// navy "code" block like .prompt / .stack-demo pre; @tags in orange
function code(slide, x, y, w, h, text, o = {}) {
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.1, fill: { color: BRAND }, line: { color: BRAND, width: 1 }, objectName: nm("code") });
  const runs = [];
  const lines = text.split("\n");
  lines.forEach((ln, li) => {
    const parts = ln.split(/(@[a-z0-9-]+|\[ \])/g).filter((p) => p !== "");
    parts.forEach((p, pi) => {
      const isTag = /^@[a-z0-9-]+$/.test(p) || p === "[ ]";
      const r = { text: p, options: { color: isTag ? MARK : BG, bold: isTag } };
      if (pi === parts.length - 1 && li < lines.length - 1) r.options.breakLine = true;
      runs.push(r);
    });
    if (parts.length === 0 && li < lines.length - 1) runs.push({ text: "", options: { breakLine: true } });
  });
  txt(slide, runs, { x: x + 0.22, y: y + 0.14, w: w - 0.44, h: h - 0.28, fontSize: o.pt ?? 15, valign: o.valign ?? "middle", lineSpacingMultiple: 1.2 });
}
async function iconCircle(slide, x, y, d, iconName, o = {}) {
  slide.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: o.fill ?? SOFT }, line: { color: o.fill ?? SOFT, width: 0.5 }, objectName: nm("icon-bg") });
  const pad = d * 0.25;
  slide.addImage({ data: await icon(iconName, o.hex ?? HEX.accent), x: x + pad, y: y + pad, w: d - 2 * pad, h: d - 2 * pad, altText: o.alt ?? "", objectName: nm("icon") });
}
function numCircle(slide, x, y, d, n, o = {}) {
  slide.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: o.fill ?? ACC }, line: { color: o.fill ?? ACC, width: 0.5 }, objectName: nm("num") });
  txt(slide, String(n), { x, y, w: d, h: d, fontSize: o.pt ?? 18, bold: true, color: o.color ?? WHITE, align: "center", valign: "middle" });
}
function bullets(slide, items, o) {
  const arr = items.map((t, i) => ({
    text: t, options: { bullet: { indent: 16 }, breakLine: i < items.length - 1, paraSpaceAfter: o.gap ?? 6 },
  }));
  txt(slide, arr, Object.assign({ fontSize: 15, lineSpacingMultiple: 1.15 }, o));
}
function arrow(slide, x, y, w, h) {
  slide.addShape(pres.shapes.RIGHT_ARROW, { x, y, w, h, fill: { color: ACC }, line: { color: ACC, width: 0.5 }, objectName: nm("arrow") });
}
function content(section, kicker, title) {
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: section });
  s.addText(kicker, { placeholder: "kicker" });
  s.addText(title, { placeholder: "title" });
  return s;
}
function sectionSlide(section, kicker, title, body, notes) {
  pres.addSection({ title: section });
  const s = pres.addSlide({ masterName: "SECTION_DARK", sectionTitle: section });
  s.addText(kicker, { placeholder: "kicker" });
  s.addText(title, { placeholder: "title" });
  s.addText(body, { placeholder: "body" });
  s.addNotes(notes);
  return s;
}

(async () => {
  // ===================== 開場 =====================
  pres.addSection({ title: "開場" });
  {
    const s = pres.addSlide({ masterName: "TITLE_DARK", sectionTitle: "開場" });
    s.addText("教師 AI 研習", { placeholder: "kicker" });
    s.addText("用 Gemini 技能，\n一鍵叫出你的教學助手", { placeholder: "title" });
    s.addText("把常用的備課指令存成 Gemini 技能（Skill），之後輸入 @技能名稱，就能叫出專屬教學助手。", { placeholder: "body" });
    chipRow(s, M, 5.55, ["AI 入門教師研習講義", "依據 2026 Google 官方指南編製"], { fill: BRAND, line: MARK, color: MARK, pt: 13 });
    // mock Gemini input
    card(s, 8.45, 2.0, 4.3, 3.4, { fill: WHITE, line: WHITE, r: 0.2, name: "mock-chat" });
    txt(s, "Gemini", { x: 8.75, y: 2.25, w: 3.7, h: 0.4, fontSize: 16, bold: true, color: BRAND });
    card(s, 8.75, 2.8, 3.7, 1.75, { fill: BG, line: LINE, r: 0.12, name: "mock-input" });
    txt(s, [
      { text: "@design-class-worksheet", options: { color: ACC, bold: true, breakLine: true } },
      { text: "請幫我設計國小四年級自然科「水的三態變化」課堂學習單。", options: { color: INK } },
    ], { x: 8.95, y: 2.95, w: 3.3, h: 1.5, fontSize: 15, lineSpacingMultiple: 1.2 });
    txt(s, "一句話叫出整套備課規則", { x: 8.75, y: 4.7, w: 3.7, h: 0.4, fontSize: 13, color: MUTED });
    s.addNotes("開場：今天的主軸是 Gemini 技能（Skill）。學會之後，常做的備課工作只要輸入 @技能名稱 就能叫出來，不必每次重打一大段提示詞。右邊就是今天會親手做出來的第一個技能：@design-class-worksheet。");
  }
  {
    const s = content("開場", "今天的流程", "三個步驟：先懂、再做、再延伸");
    const items = [
      ["FaBookOpen", "Skill 重點講義", ["三階段載入原理", "Google 官方撰寫規範", "常見迷思與快速檢核"]],
      ["FaPenToSquare", "Skill 實作學習單", ["暖身：該不該建技能", "親手做出第一個技能", "防呆規則與多技能疊加"]],
      ["FaWandMagicSparkles", "提示詞產生器", ["11 種導師／科任工作情境", "勾選條件即時組好提示詞", "一鍵轉成 Skill 範本"]],
    ];
    const cw = 3.75, gap = 0.44, y = 2.05, h = 3.55;
    for (let i = 0; i < 3; i++) {
      const x = M + i * (cw + gap);
      card(s, x, y, cw, h);
      numCircle(s, x + 0.3, y + 0.3, 0.55, i + 1);
      await iconCircle(s, x + cw - 0.85, y + 0.3, 0.55, items[i][0]);
      txt(s, items[i][1], { x: x + 0.3, y: y + 1.05, w: cw - 0.6, h: 0.5, fontSize: 21, bold: true });
      bullets(s, items[i][2], { x: x + 0.3, y: y + 1.7, w: cw - 0.6, h: 1.6, fontSize: 15 });
      if (i < 2) arrow(s, x + cw + 0.09, y + h / 2 - 0.15, 0.26, 0.3);
    }
    txt(s, "對應網頁上方三個分頁：", { x: M, y: 5.95, w: 2.8, h: 0.4, fontSize: 14, color: MUTED, valign: "middle" });
    chipRow(s, M + 2.6, 5.96, [
      { text: "Skill 重點講義", o: { fill: BRAND, line: BRAND, color: BG, bold: true } },
      "Skill 實作學習單", "提示詞產生器",
    ], { pt: 13 });
    s.addNotes("今天照網頁上方三個分頁的順序走：講義先建立觀念，學習單動手做一個技能，最後介紹提示詞產生器。網頁檔案是「Gemini技能教學助手.html」，用瀏覽器直接開啟即可。");
  }
  // 研習時間表（2 小時版、3 小時版各一頁；現場用不到的那頁可以在 PowerPoint 隱藏）
  for (const key of ["2h", "3h"]) {
    const plan = PLANS[key];
    const s = content("開場", "研習時間表", "研習時間表：" + plan.label);
    const TYPE = { talk: ["講解", BRAND, BG], hands: ["動手做", SOFT, ACC], demo: ["示範", OK, WHITE] };
    const hm = (m) => Math.floor(m / 60) + ":" + String(m % 60).padStart(2, "0");
    let t = 0;
    const by = { talk: 0, hands: 0, demo: 0, break: 0 };
    plan.rows.forEach((r) => { by[r.type] += r.min; });
    const total = plan.rows.reduce((a, r) => a + r.min, 0);
    txt(s, `共 ${total} 分鐘：講解 ${by.talk} 分・動手做 ${by.hands} 分` + (by.demo ? `・示範 ${by.demo} 分` : "") + `・休息 ${by.break} 分`,
      { x: M, y: 1.62, w: CW, h: 0.32, fontSize: 14, color: MUTED });
    const n = plan.rows.length, y0 = 2.05, pitch = Math.min(0.46, 4.75 / n), rh = pitch - 0.05;
    plan.rows.forEach((r, i) => {
      const y = y0 + i * pitch, start = t;
      t += r.min;
      const isBreak = r.type === "break";
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
        x: M, y, w: CW, h: rh, rectRadius: 0.08, fill: { color: isBreak ? BG : WHITE },
        line: { color: LINE, width: 1.25, dashType: isBreak ? "dash" : "solid" }, objectName: nm("plan-row"),
      });
      const mid = { y, h: rh, valign: "middle" };
      txt(s, hm(start) + "–" + hm(t), Object.assign({ x: M + 0.2, w: 1.3, fontSize: 14, bold: true, color: BRAND }, mid));
      txt(s, r.min + " 分", Object.assign({ x: M + 1.5, w: 0.7, fontSize: 12, color: MUTED }, mid));
      txt(s, r.title, Object.assign({ x: M + 2.25, w: 2.95, fontSize: 14, bold: true, color: isBreak ? MUTED : INK }, mid));
      if (r.what) txt(s, r.what, Object.assign({ x: M + 5.25, w: 4.85, fontSize: 12, color: MUTED }, mid));
      if (!isBreak) {
        const [lab, fill, col] = TYPE[r.type];
        chip(s, M + 10.2, y + (rh - 0.3) / 2, lab, { fill, line: fill, color: col, bold: true, pt: 11, h: 0.3, w: 0.85 });
      }
      if (r.slides) txt(s, "簡報 " + r.slides, Object.assign({ x: M + 11.1, w: 0.95, fontSize: 11, color: MUTED, align: "right" }, mid));
    });
    s.addNotes(`這是${plan.label}的時間安排（共 ${total} 分鐘），和網頁講義最上方的「研習時間表」是同一份資料。` +
      "現場用不到的另一個版本，可以在 PowerPoint 對那一頁按右鍵選「隱藏投影片」。「簡報」欄是這份簡報的頁碼。");
  }
  {
    const s = content("開場", "為什麼現在要學", "Skills 正在取代 Gems");
    // left: before / after
    card(s, M, 1.95, 6.0, 2.05);
    txt(s, "以前", { x: M + 0.3, y: 2.15, w: 2, h: 0.4, fontSize: 15, bold: true, color: MUTED });
    txt(s, "每次備課都要重貼一大段提示詞，格式、語氣、注意事項一不小心就漏掉。", { x: M + 0.3, y: 2.6, w: 5.4, h: 1.2, fontSize: 16 });
    card(s, M, 4.25, 6.0, 2.4, { fill: SOFT, line: SOFT });
    txt(s, "現在", { x: M + 0.3, y: 4.45, w: 2, h: 0.4, fontSize: 15, bold: true, color: ACC });
    txt(s, "規則存成技能，一次設定、重複使用：", { x: M + 0.3, y: 4.9, w: 5.4, h: 0.45, fontSize: 16 });
    code(s, M + 0.3, 5.45, 5.4, 0.9, "@draft-parent-weekly-note 本週班級事項……", { pt: 15 });
    // right: timeline
    const tx = 7.25, tw = W - M - tx;
    card(s, tx, 1.95, tw, 4.7);
    txt(s, "時間軸", { x: tx + 0.35, y: 2.15, w: 3, h: 0.4, fontSize: 15, bold: true, color: MUTED });
    const tl = [
      ["2026/09/30", "Google 官方部落格宣布 Gemini Skills"],
      ["2026/11 起", "個人帳號的 Gems 逐步改為 Skills"],
      ["2027/06", "Workspace 教育版轉換，既有 Gems 自動遷移"],
    ];
    s.addShape(pres.shapes.LINE, { x: tx + 0.57, y: 2.95, w: 0, h: 2.8, line: { color: LINE, width: 2 }, objectName: nm("timeline") });
    tl.forEach(([d, t], i) => {
      const yy = 2.75 + i * 1.25;
      s.addShape(pres.shapes.OVAL, { x: tx + 0.4, y: yy + 0.07, w: 0.34, h: 0.34, fill: { color: i === 1 ? ACC : WHITE }, line: { color: ACC, width: 2 }, objectName: nm("dot") });
      txt(s, d, { x: tx + 0.95, y: yy, w: tw - 1.25, h: 0.45, fontSize: 18, bold: true, color: i === 1 ? ACC : INK, valign: "middle" });
      txt(s, t, { x: tx + 0.95, y: yy + 0.45, w: tw - 1.25, h: 0.6, fontSize: 15, color: MUTED });
    });
    s.addNotes("Google 已把 Skills（技能）全面推向 Gemini 對話。個人帳號 2026 年 11 月起逐步取代 Gems；Workspace 教育版預計 2027 年 6 月轉換，既有的 Gems 會自動遷移，不會白做工。學會建技能，以後輸入 @技能名稱 就能一秒呼叫備課助手。");
  }
  {
    const s = content("開場", "本單元學習目標", "上完這堂課，你可以……");
    const goals = [
      ["分辨", "說出 Skill 與單次提示詞的差異，並正確判斷哪些備課工作適合建立技能。"],
      ["撰寫", "依照 Google 官方命名與「第三人稱＋使用時機」規範，寫出能準確觸發的技能說明。"],
      ["完成", "運用輸出範本、檢查清單與防呆規則，親手完成第一個可重複使用的教學 Skill。"],
    ];
    goals.forEach(([k, t], i) => {
      const y = 2.0 + i * 1.5;
      card(s, M, y, CW, 1.2);
      numCircle(s, M + 0.35, y + 0.3, 0.6, i + 1, { pt: 20 });
      txt(s, k, { x: M + 1.2, y: y + 0.2, w: 1.3, h: 0.8, fontSize: 24, bold: true, color: ACC, valign: "middle" });
      txt(s, t, { x: M + 2.55, y: y + 0.2, w: CW - 2.9, h: 0.8, fontSize: 18, valign: "middle" });
    });
    s.addNotes("三個目標：分辨（什麼時候建技能）、撰寫（名稱與說明照官方規範）、完成（做出第一個技能並測試）。最後的實作學習單評量就是對照這三點。");
  }

  // ===================== 01 核心運作原理 =====================
  sectionSlide("核心運作原理", "PART 01", "核心運作原理", "為什麼技能要寫成「一覽表」，而不是長篇手冊？",
    "第一部分先講 Gemini 怎麼讀技能，理解之後就知道為什麼名稱和說明那麼重要。");
  {
    const s = content("核心運作原理", "三階段載入", "Gemini 不是一次讀完整個技能");
    const st = [
      ["FaTag", "階段 1", "確認技能是否相關", "只先掃描「技能名稱」與「說明」，快速判斷現在需不需要它。", "像檔案櫃的標籤：標籤寫「教學小幫手」太籠統，Gemini 就不知道何時該拉開這個抽屜。"],
      ["FaListCheck", "階段 2", "詳閱完整指令", "確定相關後，才載入完整步驟、格式範本與常見錯誤清單。", "找對抽屜後才拿出「一覽表」照做。指令精簡、有範本和檢查清單，執行最準確。"],
      ["FaPaperclip", "階段 3", "視需要開啟附加檔案", "附加的純文字、PDF 或圖片範本，只在需要的那一步才讀取。", "要對照校本課綱 PDF 或評分規準時才翻開附件，省時間也不佔記憶體。"],
    ];
    const cw = 3.75, gap = 0.44, y = 1.95, h = 4.7;
    for (let i = 0; i < 3; i++) {
      const x = M + i * (cw + gap);
      card(s, x, y, cw, h, { fill: i === 0 ? WHITE : WHITE, line: i === 0 ? ACC : LINE, lineW: i === 0 ? 2 : 1.25 });
      await iconCircle(s, x + 0.3, y + 0.3, 0.7, st[i][0]);
      txt(s, st[i][1], { x: x + 1.15, y: y + 0.3, w: 2.3, h: 0.32, fontSize: 13, bold: true, color: ACC });
      txt(s, st[i][2], { x: x + 1.15, y: y + 0.62, w: 2.45, h: 0.45, fontSize: 18, bold: true });
      txt(s, st[i][3], { x: x + 0.3, y: y + 1.3, w: cw - 0.6, h: 1.2, fontSize: 15 });
      card(s, x + 0.25, y + 2.6, cw - 0.5, 1.85, { fill: SOFT, line: SOFT, r: 0.1 });
      txt(s, [{ text: "白話比喻　", options: { bold: true, color: ACC } }, { text: st[i][4] }], { x: x + 0.45, y: y + 2.75, w: cw - 0.9, h: 1.6, fontSize: 14, lineSpacingMultiple: 1.15 });
      if (i < 2) arrow(s, x + cw + 0.09, y + 1.0, 0.26, 0.3);
    }
    s.addNotes("網頁上可以點三個階段切換說明。重點：階段 1 只看名稱與說明，所以這兩欄寫不好，技能根本不會被叫出來。長篇參考資料放附加檔案，Gemini 需要時才會打開；學習單第三部分可以直接附加參考檔，跟著技能包上傳（2026-11 實測可行）。");
  }

  // ===================== 02 官方撰寫規範 =====================
  sectionSlide("官方撰寫規範", "PART 02", "Google 官方撰寫規範", "命名與觸發、指令與防呆、使用與管理",
    "第二部分對應網頁的「核心概念一覽表」，共 7 個概念，分三類：命名與觸發、指令與防呆、使用與管理。網頁上可以用篩選按鈕只看某一類。");
  {
    const s = content("官方撰寫規範", "規範 1／3　命名與觸發", "名稱要精準，說明要寫「使用時機」");
    const cw = (CW - 0.44) / 2, y = 1.95, h = 4.7;
    // left: naming
    card(s, M, y, cw, h);
    txt(s, "精準命名格式", { x: M + 0.35, y: y + 0.3, w: cw - 0.7, h: 0.45, fontSize: 20, bold: true });
    bullets(s, ["全小寫英文字母，用連字號（-）分隔", "以動詞開頭，說清楚要做什麼", "避免小幫手、工具、資料等籠統詞"], { x: M + 0.35, y: y + 0.9, w: cw - 0.7, h: 1.35, fontSize: 15 });
    const ex = [["FaCircleCheck", HEX.ok, "draft-parent-weekly-note", OK], ["FaCircleXmark", HEX.accent, "teacher-helper", ACC], ["FaCircleXmark", HEX.accent, "My_New_Skill", ACC]];
    for (let i = 0; i < ex.length; i++) {
      const yy = y + 2.45 + i * 0.7;
      card(s, M + 0.35, yy, cw - 0.7, 0.55, { fill: BG, line: BG, r: 0.08 });
      s.addImage({ data: await icon(ex[i][0], ex[i][1]), x: M + 0.5, y: yy + 0.12, w: 0.31, h: 0.31, altText: i === 0 ? "正確" : "錯誤", objectName: nm("icon") });
      txt(s, ex[i][2], { x: M + 1.0, y: yy, w: cw - 1.5, h: 0.55, fontSize: 16, fontFace: "Consolas", color: ex[i][3], bold: i === 0, valign: "middle" });
    }
    // right: description
    const rx = M + cw + 0.44;
    card(s, rx, y, cw, h);
    txt(s, "第三人稱＋「使用時機：」", { x: rx + 0.35, y: y + 0.3, w: cw - 0.7, h: 0.45, fontSize: 20, bold: true });
    bullets(s, ["說明限 1,024 個半形字元內", "用第三人稱陳述功能，不用「我／你」", "加上「使用時機：」列出適用情境"], { x: rx + 0.35, y: y + 0.9, w: cw - 0.7, h: 1.35, fontSize: 15 });
    card(s, rx + 0.35, y + 2.45, cw - 0.7, 1.15, { fill: BG, line: OK, r: 0.08 });
    txt(s, [{ text: "✓ ", options: { color: OK, bold: true } }, { text: "整理單元重點並產出學習單。使用時機：教師提供課文或單元名稱需要備課時。" }], { x: rx + 0.5, y: y + 2.55, w: cw - 1.0, h: 0.95, fontSize: 14, valign: "middle" });
    card(s, rx + 0.35, y + 3.75, cw - 0.7, 0.75, { fill: BG, line: BG, r: 0.08 });
    txt(s, [{ text: "✗ ", options: { color: ACC, bold: true } }, { text: "我可以幫你出題，你隨時都可以用。" , options: { color: MUTED } }], { x: rx + 0.5, y: y + 3.75, w: cw - 1.0, h: 0.75, fontSize: 14, valign: "middle" });
    s.addNotes("名稱：draft-parent-weekly-note 比 teacher-helper 好，因為一看就知道是「草擬親師週報」。說明：第三人稱加「使用時機：」，Gemini 判斷何時觸發會更穩定。網頁的實作學習單會即時檢查這兩欄。");
  }
  {
    const s = content("官方撰寫規範", "規範 2／3　指令與防呆", "給對自由度，附上範本與防呆規則");
    const cw = (CW - 0.88) / 3, y = 1.95, h = 4.7;
    const cols = [
      ["FaSliders", "控制自由度", "創意發想給寬鬆指引；重視格式與準確度的任務寫清楚逐步指令。"],
      ["FaClipboardList", "內建範本與檢查清單", "直接貼上標題結構範例，複雜流程用 [ ] 步驟 1 幫助模型不漏項。"],
      ["FaShieldHalved", "常見錯誤與缺漏處理", "獨立列出禁區（如移除學生個資），缺資料時明講「先詢問，不要猜測」。"],
    ];
    for (let i = 0; i < 3; i++) {
      const x = M + i * (cw + 0.44);
      card(s, x, y, cw, h);
      await iconCircle(s, x + 0.3, y + 0.3, 0.65, cols[i][0]);
      txt(s, cols[i][1], { x: x + 1.1, y: y + 0.3, w: cw - 1.3, h: 0.65, fontSize: 18, bold: true, valign: "middle" });
      txt(s, cols[i][2], { x: x + 0.3, y: y + 1.15, w: cw - 0.6, h: 1.2, fontSize: 15 });
    }
    // examples
    const x0 = M, x1 = M + cw + 0.44, x2 = M + 2 * (cw + 0.44);
    const lv = [["高自由度", "班級破冰遊戲"], ["適度彈性", "一般教材、學習單"], ["低自由度", "固定欄位段考審題表"]];
    lv.forEach(([a, b], i) => {
      const yy = y + 2.5 + i * 0.68;
      card(s, x0 + 0.3, yy, cw - 0.6, 0.55, { fill: i === 1 ? SOFT : BG, line: i === 1 ? SOFT : BG, r: 0.08 });
      txt(s, [{ text: a + "　", options: { bold: true, color: ACC } }, { text: b }], { x: x0 + 0.45, y: yy, w: cw - 0.9, h: 0.55, fontSize: 14, valign: "middle" });
    });
    code(s, x1 + 0.3, y + 2.5, cw - 0.6, 1.9, "[ ] 步驟 1：確認年級與目標\n[ ] 步驟 2：暖身、實作、挑戰\n固定班級／姓名／座號欄位", { pt: 14, valign: "top" });
    card(s, x2 + 0.3, y + 2.5, cw - 0.6, 1.9, { fill: SOFT, line: SOFT, r: 0.1 });
    txt(s, "「若未提供年級，先詢問再出題；報告中不可出現學生全名與電話。」", { x: x2 + 0.5, y: y + 2.65, w: cw - 1.0, h: 1.6, fontSize: 15, valign: "middle" });
    s.addNotes("自由度：想活動點子可以放寬；審題表、行政報表這種要固定格式的，步驟要寫死。範本與檢查清單用 [ ] 寫法。常見錯誤區塊一定要寫：缺資料先問、不可輸出學生個資。");
  }
  {
    const s = content("官方撰寫規範", "規範 3／3　使用與管理", "重複又穩定的工作，才值得建技能");
    const cw = 3.85, y = 1.95, h = 4.7;
    // build vs skip
    const cols = [
      ["FaCircleCheck", HEX.ok, OK, "建立技能", ["重複使用的提示詞", "常常要調整成同一種格式", "跨應用程式的固定流程"], "每週要寫的親師週報"],
      ["FaCircleXmark", HEX.accent, ACC, "直接對話就好", ["一次性的任務", "規則常常改變的工作"], "一年只寫一次的校慶致詞"],
    ];
    for (let i = 0; i < 2; i++) {
      const x = M + i * (cw + 0.35);
      card(s, x, y, cw, h);
      s.addImage({ data: await icon(cols[i][0], cols[i][1]), x: x + 0.3, y: y + 0.32, w: 0.45, h: 0.45, altText: cols[i][3], objectName: nm("icon") });
      txt(s, cols[i][3], { x: x + 0.9, y: y + 0.3, w: cw - 1.2, h: 0.5, fontSize: 20, bold: true, color: cols[i][2], valign: "middle" });
      bullets(s, cols[i][4], { x: x + 0.3, y: y + 1.05, w: cw - 0.6, h: 1.9, fontSize: 15 });
      card(s, x + 0.3, y + 3.3, cw - 0.6, 1.05, { fill: BG, line: BG, r: 0.08 });
      txt(s, [{ text: "例：", options: { bold: true, color: MUTED } }, { text: cols[i][5] }], { x: x + 0.45, y: y + 3.3, w: cw - 0.9, h: 1.05, fontSize: 15, valign: "middle" });
    }
    // right: quick call
    const rx = M + 2 * (cw + 0.35), rw = W - M - rx;
    card(s, rx, y, rw, h, { fill: SOFT, line: SOFT });
    await iconCircle(s, rx + 0.3, y + 0.3, 0.6, "FaAt", { fill: WHITE });
    txt(s, "快速呼叫與疊加", { x: rx + 1.05, y: y + 0.3, w: rw - 1.3, h: 0.6, fontSize: 20, bold: true, valign: "middle" });
    txt(s, "在對話框輸入 @技能名稱 就能直接呼叫，也能同時疊加多個技能，再附上 PDF／圖片參考檔。", { x: rx + 0.3, y: y + 1.15, w: rw - 0.6, h: 1.3, fontSize: 15 });
    code(s, rx + 0.3, y + 2.65, rw - 0.6, 1.7, "@warm-teacher-tone\n@draft-parent-weekly-note\n＋ 附加：本週行事曆.pdf", { pt: 14 });
    s.addNotes("判斷核心是「是否重複、規則是否穩定」，不是「重要不重要」。呼叫技能用 @，不是 /。疊加的實例後面會再示範。");
  }
  {
    const s = content("官方撰寫規範", "避雷指南", "四個常見迷思");
    const myths = [
      ["指令寫越長、塞越多講義內容越好？", "技能是一覽表，不是手冊。保留核心步驟、格式與常見錯誤；長篇資料改用附加檔案。"],
      ["以前建好的 Gems 會全部消失嗎？", "不會。既有 Gems 會自動遷移成 Skills（個人帳號 2026/11 起、教育版 2027/06）。"],
      ["說明寫「你可以用這個幫我出題」可以嗎？", "改用第三人稱描述功能並加上「使用時機：」，觸發會更穩定。"],
      ["把班級名單或帳號密碼寫進技能比較省事？", "絕對不行。不可寫死密碼或 API Key，也要在常見錯誤區要求移除學生個資。"],
    ];
    const cw = (CW - 0.4) / 2, ch = 2.15;
    for (let i = 0; i < 4; i++) {
      const x = M + (i % 2) * (cw + 0.4), y = 1.95 + Math.floor(i / 2) * (ch + 0.4);
      card(s, x, y, cw, ch);
      chip(s, x + 0.3, y + 0.28, "迷思 " + (i + 1), { fill: SOFT, line: SOFT, color: ACC, bold: true, pt: 12, h: 0.34 });
      txt(s, myths[i][0], { x: x + 1.45, y: y + 0.22, w: cw - 1.75, h: 0.48, fontSize: 16, bold: true, valign: "middle" });
      txt(s, [{ text: "正解　", options: { bold: true, color: OK } }, { text: myths[i][1] }], { x: x + 0.3, y: y + 0.9, w: cw - 0.6, h: 1.05, fontSize: 15, lineSpacingMultiple: 1.15 });
    }
    s.addNotes("可以先唸迷思讓老師舉手猜，再公布正解。網頁上這四張卡片點開才看得到正解，適合互動。");
  }
  {
    const s = content("官方撰寫規範", "課後快速檢核", "測測看你掌握了幾個官方要訣");
    const qs = [
      ["基礎題", "哪一個「技能名稱」最合適？", ["teacher-helper-data", "create-reading-worksheet", "My_New_Skill"]],
      ["應用題", "哪種「說明」寫法最能讓 Gemini 準確觸發？", ["我可以幫你整理上課筆記，隨時都能用。", "將課文重點整理為表格與隨堂題。使用時機：教師提供單元課文，需要製作課堂筆記時。", "教學用技能，很好用。"]],
      ["思考題", "忘記輸入「目標年級」時，怎樣讓 Gemini 不亂猜難度？", ["把 1 到 12 年級課綱全文貼進指令", "寫出缺漏規則：未提供年級請先詢問", "改用 Gems 就不會有這個問題"]],
    ];
    const cw = (CW - 0.8) / 3, y = 1.95, h = 4.7;
    qs.forEach(([lv, q, opts], i) => {
      const x = M + i * (cw + 0.4);
      card(s, x, y, cw, h);
      chip(s, x + 0.3, y + 0.28, lv, { fill: SOFT, line: SOFT, color: ACC, bold: true, pt: 12, h: 0.34 });
      txt(s, q, { x: x + 0.3, y: y + 0.8, w: cw - 0.6, h: 0.95, fontSize: 16, bold: true });
      let oy = y + 1.75;
      opts.forEach((o, j) => {
        const lines = Math.ceil((textW(o, 14) * (/^[a-zA-Z_-]+$/.test(o) ? 1.1 : 1) + 0.3) / (cw - 0.95)); const oh = 0.26 * lines + 0.3;
        card(s, x + 0.3, oy, cw - 0.6, oh, { fill: BG, line: LINE, r: 0.08 });
        const mono = /^[a-zA-Z_-]+$/.test(o);
        txt(s, [{ text: "ABC"[j] + (mono ? "  " : "　"), options: { bold: true, color: ACC } }, { text: o }], { x: x + 0.45, y: oy, w: cw - 0.9, h: oh, fontSize: mono ? 13 : 14, valign: "middle", fontFace: mono ? "Consolas" : undefined });
        oy += oh + 0.12;
      });
    });
    s.addNotes("給老師 1 分鐘作答，下一頁公布答案。網頁講義也有同樣三題，點選後會即時顯示對錯與說明。");
  }
  {
    const s = content("官方撰寫規範", "課後快速檢核　解答", "三題答案都是 B");
    const ans = [
      ["基礎題", "create-reading-worksheet", "全小寫英文＋連字號、動詞開頭，避免 helper、data 等籠統字詞。"],
      ["應用題", "第三人稱＋「使用時機：」", "不用「我／你」，列出具體適用情境，控制在 1,024 半形字元內。"],
      ["思考題", "寫出缺漏資訊處理規則", "明講缺資料時「先詢問、不猜測」，避免產出不符年級的題目。"],
    ];
    ans.forEach(([lv, a, e], i) => {
      const y = 1.95 + i * 1.6;
      card(s, M, y, CW, 1.35);
      numCircle(s, M + 0.35, y + 0.35, 0.65, "B", { fill: OK, pt: 20 });
      txt(s, lv, { x: M + 1.25, y: y + 0.2, w: 1.4, h: 0.45, fontSize: 14, bold: true, color: MUTED });
      txt(s, a, { x: M + 1.25, y: y + 0.6, w: 3.8, h: 0.55, fontSize: 18, bold: true, fontFace: i === 0 ? "Consolas" : undefined });
      txt(s, e, { x: M + 5.3, y: y + 0.2, w: CW - 5.6, h: 0.95, fontSize: 16, valign: "middle" });
    });
    s.addNotes("三題都對的老師，代表名稱、說明、防呆三個核心觀念都掌握了，可以直接進入實作。");
  }
  {
    const s = content("官方撰寫規範", "進階亮點：像樂高一樣組合技能", "多技能疊加（Skill Stacking）");
    txt(s, "同一次對話可以同時呼叫多個 @技能名稱。把「語氣／風格」和「任務／格式」拆開建立，組合起來最省力。", { x: M, y: 1.8, w: CW, h: 0.5, fontSize: 16, color: MUTED });
    const demos = [
      ["導師組合", "個人語氣 ＋ 親師週報格式", "@warm-teacher-tone\n@draft-parent-weekly-note\n本週完成自然觀察實驗、下週三校外教學請帶雨具和水壺、請家長簽聯絡簿並於週一交回。", "週報、通知單、評語都能共用同一套溫暖語氣技能，不必每份指令重寫語氣要求。"],
      ["科任組合", "差異化改寫 ＋ 分層學習單", "@adapt-lesson-materials\n@design-class-worksheet\n請將國小四年級自然《水的三態變化》改寫成基礎扶助版與進階版，並直接產出可列印的分層課堂學習單。", "一次完成「文本難度調整 → 套入固定學習單格式」，大幅縮短跨程度備課時間。"],
    ];
    const cw = (CW - 0.44) / 2, y = 2.5, h = 4.15;
    demos.forEach(([k, t, c, g], i) => {
      const x = M + i * (cw + 0.44);
      card(s, x, y, cw, h);
      chip(s, x + 0.3, y + 0.28, k, { fill: BRAND, line: BRAND, color: BG, bold: true, pt: 12, h: 0.34 });
      txt(s, t, { x: x + 0.3 + textW(k, 12) + 0.6, y: y + 0.22, w: cw - 2.2, h: 0.46, fontSize: 17, bold: true, valign: "middle" });
      code(s, x + 0.3, y + 0.85, cw - 0.6, 2.0, c, { pt: 14, valign: "top" });
      txt(s, [{ text: "好處　", options: { bold: true, color: OK } }, { text: g }], { x: x + 0.3, y: y + 3.05, w: cw - 0.6, h: 0.95, fontSize: 15 });
    });
    s.addNotes("網頁講義底部有這兩組示範，按「複製示範」可直接貼進 Gemini。前提是兩個技能都已經建好。");
  }

  // ===================== 03 動手做 =====================
  sectionSlide("動手做", "PART 03", "動手做：Skill 實作學習單", "暖身判斷 → 核心實作 → 延伸挑戰 → 帶回學校",
    "切換到網頁的「Skill 實作學習單」分頁。服務學校、姓名、技能欄位都會自動存在這台電腦的瀏覽器，重新整理不會不見。");
  {
    const s = content("動手做", "一、暖身觀察", "這些情境，該不該建 Skill？");
    const sc = [
      ["A", "每週將班級事項轉成固定格式的親師週報"],
      ["B", "替下週五一次性的校外教學寫一段 50 字提醒"],
      ["C", "每次段考後把班級錯題整理成分析，並草擬家長信"],
    ];
    sc.forEach(([k, t], i) => {
      const y = 1.95 + i * 1.5;
      card(s, M, y, CW, 1.25);
      numCircle(s, M + 0.35, y + 0.3, 0.65, k, { fill: BRAND, pt: 20 });
      txt(s, "情境 " + k, { x: M + 1.3, y: y + 0.15, w: 2, h: 0.4, fontSize: 13, bold: true, color: MUTED });
      txt(s, t, { x: M + 1.3, y: y + 0.5, w: 7.7, h: 0.55, fontSize: 19, bold: true });
      chipRow(s, M + 9.25, y + 0.42, [
        { text: "建立 Skill" }, { text: "直接對話" },
      ], { pt: 13, h: 0.42 });
    });
    s.addNotes("請老師依「建立 vs. 略過」原則判斷，下一頁公布答案。");
  }
  {
    const s = content("動手做", "一、暖身觀察　解答", "判斷關鍵：是否重複、規則是否穩定");
    const sc = [
      ["A", "建立 Skill", OK, "重複性高＋固定格式"],
      ["B", "直接對話", ACC, "一次性工作，直接對話就好"],
      ["C", "建立 Skill", OK, "重複流程＋跨應用程式"],
    ];
    const cw = (CW - 0.88) / 3, y = 1.95, h = 2.4;
    sc.forEach(([k, a, col, why], i) => {
      const x = M + i * (cw + 0.44);
      card(s, x, y, cw, h);
      numCircle(s, x + 0.3, y + 0.3, 0.6, k, { fill: BRAND });
      txt(s, a, { x: x + 1.1, y: y + 0.3, w: cw - 1.4, h: 0.6, fontSize: 22, bold: true, color: col, valign: "middle" });
      txt(s, why, { x: x + 0.3, y: y + 1.2, w: cw - 0.6, h: 0.95, fontSize: 18 });
    });
    card(s, M, 4.75, CW, 1.6, { fill: SOFT, line: SOFT });
    await iconCircle(s, M + 0.35, 5.15, 0.8, "FaTriangleExclamation", { fill: WHITE });
    txt(s, [{ text: "常見誤答　", options: { bold: true, color: ACC } }, { text: "以為「只要重要就要建 Skill」。判斷核心是工作會不會一再重複、規則穩不穩定，不是重不重要。" }], { x: M + 1.45, y: 4.75, w: CW - 1.8, h: 1.6, fontSize: 18, valign: "middle" });
    s.addNotes("情境 A、C 建技能；B 略過。網頁學習單勾選「顯示講師參考解答與評量重點」可以看到同樣的解答。");
  }
  {
    const s = content("動手做", "二、核心實作", "四欄填好，打造第一個教學 Skill");
    const lw = 7.6, y = 1.95;
    card(s, M, y, lw, 4.7);
    const fields = [
      ["1. 技能名稱", "design-class-worksheet", true],
      ["2. 技能說明", "將單元主題或課文整理為分層課堂學習單與教師參考解答。使用時機：教師提供年級、學科與單元名稱，需要快速產出可直接列印的學習單時。", false],
      ["3. 任務自由度", "適度彈性（推薦用於一般教材與學習單）", false],
      ["4. 核心步驟與輸出範本", "[ ] 步驟 1：確認年級、學科與學習目標\n[ ] 步驟 2：產出暖身觀察、核心實作、延伸挑戰三層題目\n[ ] 步驟 3：附上教師用參考解答", false],
    ];
    const fh = [0.42, 0.8, 0.42, 0.95];
    let fy = y + 0.2;
    fields.forEach(([lab, val, mono], i) => {
      txt(s, lab, { x: M + 0.3, y: fy, w: lw - 0.6, h: 0.3, fontSize: 13, bold: true, color: MUTED });
      fy += 0.3;
      card(s, M + 0.3, fy, lw - 0.6, fh[i], { fill: BG, line: LINE, r: 0.06 });
      txt(s, val, { x: M + 0.45, y: fy + 0.03, w: lw - 0.9, h: fh[i] - 0.06, fontSize: 13, fontFace: mono ? "Consolas" : undefined, valign: "middle", lineSpacingMultiple: 1.05 });
      fy += fh[i] + 0.1;
    });
    // right: checker
    const rx = M + lw + 0.4, rw = W - M - rx;
    card(s, rx, y, rw, 2.75, { fill: SOFT, line: SOFT });
    txt(s, "檢查器即時告訴你", { x: rx + 0.3, y: y + 0.22, w: rw - 0.6, h: 0.45, fontSize: 18, bold: true });
    const checks = ["名稱格式符合官方規範", "說明含「使用時機：」", "第三人稱（無我／你）", "字元數 ≤ 1,024"];
    for (let i = 0; i < checks.length; i++) {
      const cy = y + 0.8 + i * 0.47;
      s.addImage({ data: await icon("FaCircleCheck", HEX.ok), x: rx + 0.3, y: cy + 0.06, w: 0.28, h: 0.28, altText: "通過", objectName: nm("icon") });
      txt(s, checks[i], { x: rx + 0.72, y: cy, w: rw - 1.0, h: 0.4, fontSize: 15, valign: "middle" });
    }
    card(s, rx, y + 2.95, rw, 1.75);
    txt(s, "沒靈感？先套範例再改", { x: rx + 0.3, y: y + 3.12, w: rw - 0.6, h: 0.4, fontSize: 15, bold: true });
    chipRow(s, rx + 0.3, y + 3.62, ["課堂學習單", "親師週報"], { pt: 12, h: 0.36, gap: 0.1 });
    chipRow(s, rx + 0.3, y + 4.08, ["親師溝通潤飾", "作文暖心批改"], { pt: 12, h: 0.36, gap: 0.1 });
    s.addNotes("示範用「範例：課堂學習單」帶入，再請老師改成自己的科目。名稱欄旁的徽章會從「待填寫」變成「符合官方規範」；說明欄下方三個檢查（使用時機、第三人稱、字元數）都要亮綠燈。");
  }
  {
    const s = content("動手做", "把技能放進 Gemini", "兩種建立方式，建完立刻測試");
    const cw = (CW - 0.44) / 2, y = 1.95, h = 2.95;
    // A upload
    card(s, M, y, cw, h, { line: ACC, lineW: 2 });
    chip(s, M + 0.3, y + 0.28, "最快", { fill: ACC, line: ACC, color: WHITE, bold: true, pt: 12, h: 0.34 });
    txt(s, "上傳技能包 .zip", { x: M + 1.15, y: y + 0.22, w: cw - 1.5, h: 0.46, fontSize: 19, bold: true, valign: "middle" });
    const stepsA = ["學習單按「下載技能包 (.zip)」", "Gemini：自訂 → 技能 → 建立 → 上傳技能", "拖曳 .zip 匯入（含 SKILL.md 與參考檔）"];
    stepsA.forEach((t, i) => {
      numCircle(s, M + 0.3, y + 0.95 + i * 0.62, 0.42, i + 1, { pt: 14 });
      txt(s, t, { x: M + 0.9, y: y + 0.95 + i * 0.62, w: cw - 1.2, h: 0.42, fontSize: 15, valign: "middle" });
    });
    // B manual
    const rx = M + cw + 0.44;
    card(s, rx, y, cw, h);
    chip(s, rx + 0.3, y + 0.28, "手動", { fill: BG, line: LINE, color: INK, bold: true, pt: 12, h: 0.34 });
    txt(s, "分欄貼上", { x: rx + 1.15, y: y + 0.22, w: cw - 1.5, h: 0.46, fontSize: 19, bold: true, valign: "middle" });
    const stepsB = ["Gemini 選「手動建立」", "用「複製名稱／說明／指示」分別貼入", "儲存後回到對話測試"];
    stepsB.forEach((t, i) => {
      numCircle(s, rx + 0.3, y + 0.95 + i * 0.62, 0.42, i + 1, { pt: 14, fill: BRAND });
      txt(s, t, { x: rx + 0.9, y: y + 0.95 + i * 0.62, w: cw - 1.2, h: 0.42, fontSize: 15, valign: "middle" });
    });
    // test
    txt(s, "建完立刻測試（貼進 Gemini 新對話）", { x: M, y: 5.12, w: 6, h: 0.4, fontSize: 15, bold: true, color: MUTED });
    code(s, M, 5.55, CW, 1.05, "@design-class-worksheet 請幫我設計國小四年級自然科「水的三態變化」課堂學習單。", { pt: 17 });
    s.addNotes("建議用上傳 .zip：下載後不用改檔名、不用建資料夾，直接拖進 Gemini。手動建立時，用分欄複製按鈕最不容易貼錯欄位。測試句在學習單「建完立刻測試」區，按「複製測試句」即可。");
  }
  {
    const s = content("動手做", "三、延伸挑戰", "加上防呆規則、疊加與參考檔");
    const lw = 7.4, y = 1.95;
    txt(s, "常見錯誤與缺漏資訊處理規則", { x: M, y, w: lw, h: 0.4, fontSize: 16, bold: true });
    code(s, M, y + 0.45, lw, 1.6, "1. 若未提供目標年級，先詢問再開始出題，不可自行猜測。\n2. 全文使用台灣繁體中文與在地教學用語。\n3. 切勿憑空編造科學數據或課綱條文。", { pt: 15 });
    const hw = (lw - 0.3) / 2, by = y + 2.75;
    txt(s, "多技能疊加發想（選填）", { x: M, y: y + 2.25, w: hw, h: 0.4, fontSize: 16, bold: true });
    card(s, M, by, hw, 1.95, { fill: WHITE });
    txt(s, "與「生活情境舉例技能」疊加，舉例更貼近學生生活。", { x: M + 0.25, y: by, w: hw - 0.5, h: 1.95, fontSize: 15, valign: "middle" });
    const ax = M + hw + 0.3;
    txt(s, "附加參考檔（選填）", { x: ax, y: y + 2.25, w: hw, h: 0.4, fontSize: 16, bold: true });
    card(s, ax, by, hw, 1.95, { fill: WHITE });
    txt(s, [
      { text: "references/評分規準.pdf", options: { fontFace: "Consolas", color: ACC, bold: true, breakLine: true } },
      { text: "批改時對照評分標準", options: { color: MUTED, breakLine: true } },
      { text: "PDF、文字檔、圖片都可以附，跟著 .zip 一起上傳", options: { fontSize: 13 } },
    ], { x: ax + 0.25, y: by, w: hw - 0.5, h: 1.95, fontSize: 14, valign: "middle", lineSpacingMultiple: 1.2 });
    // right: assessment
    const rx = M + lw + 0.4, rw = W - M - rx;
    card(s, rx, y, rw, 4.7, { fill: SOFT, line: SOFT });
    txt(s, "評量重點：通過 4 項檢查", { x: rx + 0.3, y: y + 0.25, w: rw - 0.6, h: 0.45, fontSize: 17, bold: true });
    const cks = ["名稱全小寫英文＋連字號、動詞開頭", "說明採第三人稱且含「使用時機：」", "說明未超過 1,024 個半形字元", "步驟含具體輸出結構或檢查清單"];
    cks.forEach((t, i) => {
      numCircle(s, rx + 0.3, y + 0.95 + i * 0.68, 0.42, i + 1, { pt: 14, fill: OK });
      txt(s, t, { x: rx + 0.9, y: y + 0.9 + i * 0.68, w: rw - 1.15, h: 0.55, fontSize: 14, valign: "middle" });
    });
    txt(s, "延伸挑戰：至少 1 項缺漏提問規則＋1 項隱私或用語禁區", { x: rx + 0.3, y: y + 3.75, w: rw - 0.6, h: 0.75, fontSize: 14, color: ACC, bold: true });
    s.addNotes("「附加參考檔」可以把評分規準、課綱 PDF、範例圖片放進技能包（每檔 10 MB、合計 20 MB 以內），SKILL.md 會自動列出每個檔案和什麼時候用。2026-11 實測 Gemini 讀得到包裡的 md、pdf、txt 和圖片。附檔只能用上傳 .zip 帶進去，手動建立沒辦法附檔。這些欄位填了會自動同步到上方的即時預覽。評量重點來自學習單的講師解答：第二題看 4 項檢查，第三題看能否寫出缺漏提問規則與隱私禁區，並提出合理的疊加或 PDF 參考檔應用（如校本課程綱要、雙向細目表）。");
  }
  {
    const s = content("動手做", "帶回學校持續使用", "我的技能清單：收藏、修改、一次匯出");
    const lw = 6.9, y = 1.95;
    const feats = [
      ["FaBookmark", "存入我的清單", "同名再存一次會更新，不會重複"],
      ["FaPenToSquare", "載入編輯", "隨時叫回來修改"],
      ["FaCopy", "複製測試句", "直接貼進 Gemini 驗證"],
      ["FaFileZipper", "匯出全部／匯入", "打包所有技能分享；換電腦再匯入接著用"],
    ];
    for (let i = 0; i < feats.length; i++) {
      const fy = y + i * 1.2;
      card(s, M, fy, lw, 1.0);
      await iconCircle(s, M + 0.25, fy + 0.2, 0.6, feats[i][0]);
      txt(s, feats[i][1], { x: M + 1.1, y: fy + 0.12, w: lw - 1.4, h: 0.4, fontSize: 17, bold: true });
      txt(s, feats[i][2], { x: M + 1.1, y: fy + 0.52, w: lw - 1.4, h: 0.38, fontSize: 14, color: MUTED });
    }
    const rx = M + lw + 0.4, rw = W - M - rx;
    txt(s, "匯出全部得到的檔案", { x: rx, y, w: rw, h: 0.4, fontSize: 15, bold: true, color: MUTED });
    code(s, rx, y + 0.45, rw, 2.0, "my-gemini-teaching-skills.zip\n├ design-class-worksheet/SKILL.md\n├ draft-parent-weekly-note/SKILL.md\n└ …", { pt: 15 });
    card(s, rx, y + 2.75, rw, 1.9, { fill: SOFT, line: SOFT });
    txt(s, [{ text: "注意　", options: { bold: true, color: ACC } }, { text: "清單存在這台電腦的瀏覽器裡。換電腦前先「匯出全部」，到新電腦按「匯入」選那個 .zip 就回來了。" }], { x: rx + 0.3, y: y + 2.75, w: rw - 0.6, h: 1.9, fontSize: 16, valign: "middle" });
    s.addNotes("研習結束前，請老師按「匯出全部 (.zip)」把今天做的技能帶走。每個技能是一個資料夾、裡面一份 SKILL.md。回學校後打開網頁，按「匯入 (.zip／.md)」選這個檔案，清單就回來了（網頁檔案換位置時也一樣）。");
  }

  // ===================== 04 提示詞產生器 =====================
  sectionSlide("提示詞產生器", "PART 04", "提示詞產生器", "11 種工作情境，勾選條件就組好提示詞，還能一鍵轉成技能",
    "提示詞產生器是建技能的第一步：先用產生器組出好用的提示詞，覺得常用，再轉成 Skill。");
  {
    const s = content("提示詞產生器", "11 種工作情境", "導師、科任的高頻工作都在這裡");
    const groups = [
      ["FaBook", "備課與命題", ["出考題", "協助審題", "差異化教材改寫", "課堂活動與雙語教案", "拍照批改與整理"]],
      ["FaComments", "親師與評語", ["親師溝通潤飾", "建立評語技能", "產出評語"]],
      ["FaShapes", "教具與素材", ["Gemini Canvas 互動教具", "Gemini Notebook 整理教材", "Canva 班級素材"]],
    ];
    const cw = (CW - 0.88) / 3, y = 1.95, h = 4.7;
    let n = 0;
    for (let i = 0; i < 3; i++) {
      const x = M + i * (cw + 0.44);
      card(s, x, y, cw, h);
      await iconCircle(s, x + 0.3, y + 0.3, 0.6, groups[i][0]);
      txt(s, groups[i][1], { x: x + 1.05, y: y + 0.3, w: cw - 1.3, h: 0.6, fontSize: 19, bold: true, valign: "middle" });
      chip(s, x + cw - 0.85, y + 0.42, String(groups[i][2].length), { fill: BRAND, line: BRAND, color: BG, bold: true, pt: 12, h: 0.34, w: 0.55 });
      groups[i][2].forEach((t, j) => {
        n++;
        const yy = y + 1.15 + j * 0.66;
        card(s, x + 0.3, yy, cw - 0.6, 0.52, { fill: BG, line: LINE, r: 0.26 });
        txt(s, [{ text: n + "  ", options: { color: MUTED, fontSize: 12 } }, { text: t }], { x: x + 0.45, y: yy, w: cw - 0.85, h: 0.52, fontSize: 14, valign: "middle" });
      });
    }
    s.addNotes("網頁上方有「全部／備課與命題／親師與評語／教具與素材」四顆篩選按鈕。每個情境都會依條件組出完整提示詞，並附上開啟對應工具（Gemini、Gemini Notebook、Canva）的按鈕。");
  }
  {
    const s = content("提示詞產生器", "使用流程", "左邊勾條件，右邊即時出提示詞");
    const steps = [
      ["FaListUl", "選情境", "上方 11 個分頁"],
      ["FaSquareCheck", "勾條件", "年級、科目、題型…"],
      ["FaWandMagicSparkles", "看提示詞", "右邊即時組好"],
      ["FaCopy", "複製／開啟工具", "貼進 Gemini 使用"],
      ["FaArrowRightToBracket", "轉成 Skill 範本", "常用就存成技能"],
    ];
    const sw = 2.05, gap = 0.47, y = 1.95;
    for (let i = 0; i < steps.length; i++) {
      const x = M + i * (sw + gap);
      card(s, x, y, sw, 2.3, { line: i === 4 ? ACC : LINE, lineW: i === 4 ? 2 : 1.25 });
      await iconCircle(s, x + (sw - 0.7) / 2, y + 0.25, 0.7, steps[i][0], i === 4 ? { fill: ACC, hex: HEX.white } : {});
      txt(s, steps[i][1], { x: x + 0.1, y: y + 1.08, w: sw - 0.2, h: 0.45, fontSize: 16, bold: true, align: "center" });
      txt(s, steps[i][2], { x: x + 0.15, y: y + 1.55, w: sw - 0.3, h: 0.6, fontSize: 13, color: MUTED, align: "center" });
      if (i < 4) arrow(s, x + sw + 0.1, y + 1.0, 0.27, 0.3);
    }
    txt(s, "研習現場好用的小功能", { x: M, y: 4.6, w: 6, h: 0.4, fontSize: 15, bold: true, color: MUTED });
    const tools = [
      ["研習示範素材", "8 科示範素材，免找檔案"],
      ["個資即時偵測", "個資出現就跳出提醒"],
      ["重設預設", "一鍵還原這個情境的預設"],
      ["字體：大字", "投影更清楚，會記住設定"],
    ];
    const tw = (CW - 0.6) / 4;
    tools.forEach(([a, b], i) => {
      const x = M + i * (tw + 0.2);
      card(s, x, 5.05, tw, 1.6, { fill: WHITE });
      txt(s, a, { x: x + 0.25, y: 5.2, w: tw - 0.5, h: 0.42, fontSize: 16, bold: true, color: ACC });
      txt(s, b, { x: x + 0.25, y: 5.65, w: tw - 0.5, h: 0.85, fontSize: 14 });
    });
    s.addNotes("出考題、協助審題、差異化教材改寫可勾「研習示範素材」，依科目自動帶入示範課文或含 3 處刻意錯誤的考題，現場不用準備檔案。「轉成 Skill 範本 →」會把目前條件帶進實作學習單，接著照前面的流程建立技能。");
  }
  {
    const s = content("提示詞產生器", "個資提醒", "學生資料不進提示詞，也不進技能");
    await iconCircle(s, M, 2.1, 1.5, "FaUserShield");
    const rules = [
      ["不要輸入", "學生全名、學號、家庭狀況或病史"],
      ["改用代號", "座號或「○○」代替，貼回成績系統時再填上名字"],
      ["技能裡不寫死", "班級名單、帳號密碼、API Key"],
      ["網頁會幫忙", "提示詞出現手機號碼、身分證字號、Email 時跳出提醒"],
    ];
    rules.forEach(([a, b], i) => {
      const y = 1.95 + i * 1.18;
      card(s, M + 2.0, y, CW - 2.0, 0.98);
      txt(s, a, { x: M + 2.3, y, w: 2.3, h: 0.98, fontSize: 18, bold: true, color: i === 3 ? OK : ACC, valign: "middle" });
      txt(s, b, { x: M + 4.6, y, w: CW - 4.9, h: 0.98, fontSize: 17, valign: "middle" });
    });
    s.addNotes("網頁每一頁上方都有這條個資提醒。產出評語、親師溝通這類情境特別要注意：用座號代替姓名。");
  }

  // ===================== 結語 =====================
  pres.addSection({ title: "結語" });
  {
    const s = pres.addSlide({ masterName: "TITLE_DARK", sectionTitle: "結語" });
    s.addText("回到學校之後", { placeholder: "kicker" });
    s.addText("從一件每週\n都要做的工作開始", { placeholder: "title" });
    s.addText("先挑一件重複又固定的備課工作，做成你的第一個技能。", { placeholder: "body" });
    const nx = 8.3, nw = W - M - nx;
    const next = ["挑一件每週都做的工作", "用提示詞產生器組出提示詞", "轉成 Skill，上傳 .zip 到 Gemini", "匯出技能清單，和學年夥伴分享"];
    next.forEach((t, i) => {
      const y = 1.4 + i * 0.95;
      card(s, nx, y, nw, 0.78, { fill: WHITE, line: WHITE });
      numCircle(s, nx + 0.2, y + 0.17, 0.44, i + 1, { pt: 14 });
      txt(s, t, { x: nx + 0.8, y, w: nw - 1.0, h: 0.78, fontSize: 15, valign: "middle" });
    });
    txt(s, [
      { text: "官方參考來源", options: { bold: true, color: MARK, breakLine: true } },
      { text: "Google 說明中心：為 Gemini 系列應用程式編寫高效技能", options: { hyperlink: { url: "https://support.google.com/gemini/answer/17102773?hl=zh-Hant" }, color: BG, breakLine: true } },
      { text: "Google 官方部落格：Let skills in Gemini tackle your most repetitive tasks", options: { hyperlink: { url: "https://blog.google/products-and-platforms/products/gemini/automate-tasks-with-skills/" }, color: BG, breakLine: true } },
      { text: "Gemini CLI 官方文件：Agent Skill Best Practices", options: { hyperlink: { url: "https://geminicli.com/docs/cli/skills-best-practices/" }, color: BG } },
    ], { x: M, y: 5.45, w: 12, h: 1.4, fontSize: 12, lineSpacingMultiple: 1.25 });
    s.addNotes("結語：不用一次建很多技能，先從每週都要做的那一件開始。官方來源的連結在網頁最下方，也可以直接點這頁的連結。");
  }

  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log("wrote", OUT);
})().catch((e) => { console.error(e); process.exit(1); });
