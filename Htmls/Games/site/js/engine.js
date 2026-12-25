/* 著作權所有 © 2026 Jyun Han Chen
 * 離線引擎：取代老師電腦上的 app_core.py（出題、對答案、計分、存檔），全部在玩家自己的瀏覽器裡算。
 * ★ 出題函式是照 app_core.py 逐行移植的，抽亂數的順序也一樣；app_core.py 改了這裡要一起改，再跑 tools/test_parity.py（兩邊逐字比對）。
 * 資料（單字、句子、字典…）在 data.js，由 tools/build_web.py 從 app_core.py 匯出。 */
(function (root) {
  const KEEP = 7 * 86400, SAVE = 'ml_web1';                      // 沒玩完的一局保留 7 天
  function make(D, opt = {}) {
    const now = opt.now || (() => Date.now() / 1000), store = opt.store || null, rnd = opt.random || Math.random;
    const cfg = Object.assign({ hints: true, hint_max: 0, hint_ans: true, title: '午夜圖書館' }, opt.cfg);      // 自己在家玩：提示不限次數，第三段可以看答案（照樣扣分）
    /* ---------- 亂數（和測試用的 Python 版同一套算法） ---------- */
    const below = n => Math.floor(rnd() * n), choice = a => a[below(a.length)], randint = (a, b) => a + below(b - a + 1);
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = below(i + 1);[a[i], a[j]] = [a[j], a[i]]; } return a; };
    const sample = (p, k) => { const a = [...p]; for (let i = 0; i < k; i++) { const j = i + below(a.length - i);[a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, k); };
    const range = (a, b) => Array.from({ length: b - a }, (_, i) => a + i), clone = x => x === undefined ? x : JSON.parse(JSON.stringify(x));
    const num = n => n < 20 ? D.numw[n] : D.tens[n / 10 | 0] + (n % 10 ? '-' + D.numw[n % 10] : '');
    const fmt = (s, ...a) => s.replace(/\{(\d)\}/g, (_, i) => a[i]);

    /* ---------- 順序推理：挑出剛好只有一種答案的句子 ---------- */
    function perms(a) { if (a.length < 2) return [a]; const o = []; a.forEach((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).forEach(p => o.push([x, ...p]))); return o; }
    function counter(names) { const all = perms(names).map(p => Object.fromEntries(p.map((n, i) => [n, i]))); return rules => all.filter(p => rules.every(r => r[1](p))).length; }
    function uniqueRules(order, cands) {
      const count = counter(order); shuffle(cands); let use = [];
      for (const c of cands) { if (count([...use, c]) < count(use)) use.push(c); if (count(use) === 1) break; }
      for (const c of [...use]) { const rest = use.filter(x => x !== c); if (count(rest) === 1) use = rest; }
      return use;
    }
    function orderRules(order, lv, say) {
      const n = order.length; let c = [];
      c.push([say('first', order[0]), p => p[order[0]] === 0]); c.push([say('last', order[n - 1]), p => p[order[n - 1]] === n - 1]);
      if (lv === 3) c = rnd() < .5 ? c.slice(1) : c.slice(0, 1);
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          const a = order[i], b = order[j];
          if (lv === 2 && j - i <= 2) c.push([say('before', a, b), p => p[a] < p[b]]);
          if (lv === 3 && j - i === 1 && rnd() < .5) c.push([say('next', b, a), p => p[b] === p[a] + 1]);
          if (lv === 3 && j - i >= 2) for (let k = i + 1; k < j; k++) { const m = order[k]; c.push([say('mid', m, a, b), p => p[a] < p[m] && p[m] < p[b]]); }
          if (lv === 3) c.push([say('before', a, b), p => p[a] < p[b]]);
        }
        if (lv === 3 && i) { const a = order[i]; c.push([say('notfirst', a), p => p[a] !== 0]); }
      }
      return c;
    }

    /* ---------- 第一章的九個謎題：回傳 [線索, 答案, 三段提示] ---------- */
    const PUT = '[裡上下後]面?$|旁邊$';
    function makeFind(lv) {
      const k = choice(Object.keys(D.places)), [zh, t] = D.places[k];
      return [{ text: t[lv - 1] }, k, ['紙條在說「火柴藏在哪裡」。先找出是哪一樣家具，再看位置的字（in、on、under、behind、next to）。',
        lv === 1 ? `火柴在「${zh}」。` : `這句話說的東西是「${zh.replace(new RegExp(PUT, 'g'), '')}」。`, `火柴在${zh}，走過去點它就能找到。`]];
    }
    function makeCandles(lv) {
      const cs = shuffle(Object.keys(D.colors)), order = lv === 3 ? cs : cs.slice(0, 4); let t;
      if (lv === 1) t = [`First, light the ${order[0]} candle.`, `Next, light the ${order[1]} candle.`, `Then, light the ${order[2]} candle.`, `Last, light the ${order[3]} candle.`, `Do not light the ${cs[4]} candle.`];
      else {
        const say = (k, a, b, c) => ({ first: `Light the ${a} candle first.`, last: `Light the ${a} candle last.`, before: `Light the ${a} candle before the ${b} one.`, next: `Light the ${a} candle right after the ${b} one.`,
          notfirst: `The ${a} candle is not the first one.`, mid: `Light the ${a} candle after the ${b} one but before the ${c} one.` })[k];
        t = shuffle(uniqueRules(order, orderRules(order, lv, say)).map(x => x[0])); if (lv === 2) t.push(`Do not light the ${cs[4]} candle.`);
      }
      const z = c => D.colors[c];
      return [{ lines: t, n: order.length }, order, ['照英文句子的順序點蠟燭。first＝第一個，last＝最後一個，before＝在前面，after＝在後面。', `第一個點「${z(order[0])}」，最後一個點「${z(order[order.length - 1])}」。`, '順序是：' + order.map(z).join(' → ')]];
    }
    function pickWord(lv, lo, hi, avoid) { const all = D.words[lv - 1], ws = all.filter(w => lo <= w[0].length && w[0].length <= hi), fresh = ws.filter(w => !avoid.has(w[0])); return choice(fresh.length ? fresh : ws.length ? ws : all); }
    function makeBooks(lv, w) {
      const word = w[0].toUpperCase(), extra = []; while (extra.length < lv - 1) { const c = choice('ABCDEFGHILMNOPRSTUWY'); if (!word.includes(c) && !extra.includes(c)) extra.push(c); }
      const tiles = shuffle([...word, ...extra]);
      return [{ text: w[2], tiles, n: word.length }, word, ['讀英文線索，猜出一個英文單字，再按順序點有那些字母的書。' + (extra.length ? `有 ${extra.length} 本書用不到。` : ''), `這個字的中文是「${w[1]}」，第一個字母是 ${word[0]}。`, `答案是 ${word}（${w[1]}）。`]];
    }
    function makePortraits(lv) {
      const an = shuffle(Object.keys(D.animals)).slice(0, 5), order = lv === 1 ? an.slice(0, 4) : [...an]; let t;
      if (lv === 1) { const ages = sample([13, 14, 16, 18, 30, 40, 60, 80, 22, 35, 51, 97], 4).sort((a, b) => b - a); t = shuffle(order.map((a, i) => `The ${a} is ${num(ages[i])} years old.`)); t.push(`Do not press the ${an[4]}.`); }
      else {
        const say = (k, a, b, c) => { const bf = choice([`The ${a} is older than the ${b}.`, `The ${b} is younger than the ${a}.`]); return { first: `The ${a} is the oldest.`, last: `The ${a} is the youngest.`, before: bf, next: '', notfirst: `The ${a} is not the oldest.`, mid: `The ${a} is younger than the ${b} but older than the ${c}.` }[k]; };
        t = shuffle(uniqueRules(order, orderRules(order, lv, say).filter(r => r[0])).map(x => x[0]));
      }
      const show = shuffle([...an]), z = a => D.animals[a];
      return [{ title: 'Press the pictures from the oldest to the youngest.', lines: t, show, n: order.length }, order, ['按照年紀從最老按到最年輕。older＝比較老，younger＝比較年輕，oldest＝最老，youngest＝最年輕。', `最老的是「${z(order[0])}」，最年輕的是「${z(order[order.length - 1])}」。`, '順序是：' + order.map(z).join(' → ')]];
    }
    function makeCrystal(lv) {
      let say, text, ans;
      if (lv === 1) { const ds = sample(range(0, 10), 4); say = ['code', ...ds.map(d => 'n' + d)]; text = ds.map(d => D.numw[d]).join(' · '); ans = ds.join(''); }
      else if (lv === 2) { const a = choice([13, 14, 15, 16, 17, 18, 19]), b = choice([30, 40, 50, 60, 70, 80, 90]), ab = shuffle([a, b]); say = ['code', 'n' + ab[0], 'n' + ab[1]]; text = ab.map(num).join(' · '); ans = ab.join(''); }
      else { const a = randint(13, 49), b = randint(11, 40), c = randint(50, 99), d = randint(11, 39); say = ['code', 'n' + a, 'plus', 'n' + b, 'then', 'n' + c, 'minus', 'n' + d]; text = `${num(a)} plus ${num(b)} · ${num(c)} minus ${num(d)}`; ans = `${a + b}${c - d}`; }
      return [{ say, text }, ans, ['聽水晶球說的英文數字，依照順序輸入 4 位數。聽不清楚可以重播，也可以按「看英文字」。' + (lv === 3 ? 'plus＝加，minus＝減，算出來是兩個兩位數。' : ''), '英文字是：' + text, '密碼是 ' + ans]];
    }
    function makePotion(lv) {
      const ks = sample(Object.keys(D.ings), 6), P = i => D.ings[ks[i]][0], q = (i, n) => `${num(n)} ${n === 1 ? ks[i] : P(i)}`; let a, t;
      if (lv === 1) { a = [randint(2, 4), randint(1, 3), 1]; t = shuffle(a.map((n, i) => `Add ${q(i, n)}.`)); }
      else if (lv === 2) { a = [2, 6, randint(1, 4), choice([3, 5])]; t = [`Add a pair of ${P(0)}.`, `Put in half a dozen ${P(1)}.`, `Add ${q(2, a[2])}.`, `Then add ${q(3, a[3])}.`, `Do not put in any ${P(4)}.`]; }
      else { const n = randint(2, 3); a = [n, n * 2, n * 2 + 1, randint(1, 2)]; t = [`Start with ${q(0, n)}.`, `Add twice as many ${P(1)} as ${P(0)}.`, `You need one more ${ks[2]} than ${P(1)}.`, `The last thing is ${q(3, a[3])}.`, `Do not add any ${P(4)} or ${P(5)}.`]; }
      const Z = i => D.ings[ks[i]][1];
      return [{ lines: t }, Object.fromEntries(a.map((n, i) => [ks[i], n])), ['照配方把材料放進大釜，數量要剛好，再按「攪拌」。' + (lv === 2 ? 'a pair of＝2 個，half a dozen＝6 個。' : lv === 3 ? 'twice as many＝兩倍，one more than＝比它多 1 個。' : ''), `先放「${Z(0)}」${a[0]} 個。不要放錯種類。`, '需要：' + a.map((n, i) => `${Z(i)} ${n} 個`).join('、')]];
    }
    const hour = x => D.numw[((x - 1) % 12 + 12) % 12 + 1];
    function timeWords(m) { m %= 720; const h = m / 60 | 0, mi = m % 60; if (!mi) return hour(h || 12) + " o'clock"; if (mi === 30) return 'half past ' + hour(h || 12); return mi < 30 ? (mi === 15 ? 'a quarter' : num(mi)) + ' past ' + hour(h || 12) : (mi === 45 ? 'a quarter' : num(60 - mi)) + ' to ' + hour(h + 1); }
    const clockZh = m => `${(m / 60 | 0) || 12}:${String(m % 60).padStart(2, '0')}`;
    function makeClock(lv) {
      const text = [], ans = [];
      if (lv === 1) { const hs = sample(range(1, 13), 3), mis = [0, 30, choice([10, 20, 40, 50])], F = ["It is {0} o'clock.", 'It is half past {0}.', 'It is {0} {1}.']; hs.forEach((h, i) => { text.push(fmt(F[i], num(h), mis[i] ? num(mis[i]) : '')); ans.push(h % 12 * 60 + mis[i]); }); }
      else if (lv === 2) for (const mi of [choice([15, 45]), choice([5, 10, 20, 25]), choice([35, 40, 50, 55])]) { const m = randint(0, 11) * 60 + mi; text.push(`It is ${timeWords(m)}.`); ans.push(m); }
      else {
        const T = [['The movie starts at {0} and takes {1}. When does it end?', 1], ['The train leaves at {0}. It arrives {1} later. When does it arrive?', 1], ['Dinner begins at {0}. You must get home {1} before dinner. What time is that?', -1]];
        const L = sample([[60, 'one hour'], [90, 'an hour and a half'], [45, 'forty-five minutes'], [120, 'two hours'], [30, 'half an hour'], [75, 'an hour and a quarter']], 3);
        T.forEach(([t, sg], i) => { const [d, dt] = L[i], m = randint(1, 11) * 60 + choice([0, 10, 15, 20, 30, 40, 45, 50]); text.push(fmt(t, timeWords(m), dt)); ans.push((m + sg * d + 720) % 720); });
      }
      return [{ steps: text }, ans, [lv > 1 ? '一共要撥三次時間。half past＝過 30 分，a quarter＝15 分，past＝過幾分，to＝差幾分到幾點。' : "一共要撥三次時間。o'clock＝整點，half past seven＝7:30。", `第一個時間是 ${clockZh(ans[0])}。`, '三個時間依序是 ' + ans.map(clockZh).join('、')]];
    }
    function makeSentence(lv) {
      const [s, zh] = choice(D.sentences[lv - 1]), ws = s.split(' '), tiles = [...ws]; if (lv === 3) tiles.push(choice(['yesterday', 'because', 'slowly', 'their', 'never', 'until'].filter(w => !s.toLowerCase().includes(w))));
      for (let i = 0; i < 20; i++) { shuffle(tiles); if (tiles.slice(0, ws.length).join(' ') !== s) break; }
      return [{ tiles, n: ws.length }, s, ['把齒輪排成一個正確的英文句子。大寫開頭的是第一個字，有句點或問號的是最後一個字。' + (lv === 3 ? '有 1 個字用不到。' : ''), '中文意思是：' + zh, '正確的句子是：' + s]];
    }
    function makeGate(lv, w) { const word = w[0].toUpperCase(); return [{ text: w[2], n: word.length }, word, ['把一路上收集到的字母排成一個單字，大門上的英文就是線索。', `這個字的中文是「${w[1]}」，第一個字母是 ${word[0]}。`, `答案是 ${word}（${w[1]}）。`]]; }

    /* ---------- 一局 ---------- */
    function newRun(lv) {
      const used = new Set(), puz = {}, w1 = pickWord(lv, 3, 8, used); used.add(w1[0]); const w2 = pickWord(lv, 4, 8, used); used.add(w2[0]);
      const mk = { find: makeFind, candles: makeCandles, books: l => makeBooks(l, w1), portraits: makePortraits, crystal: makeCrystal, potion: makePotion, clock: makeClock, sentence: makeSentence, gate: l => makeGate(l, w2) };
      for (const p of D.puzzles) { const [clue, ans, hints] = mk[p[0]](lv); puz[p[0]] = { clue, ans, hints, hint: 0, wrong: 0, step: 0, done: 0 }; }
      const letters = shuffle([...w2[0].toUpperCase()]), give = shuffle([...letters, ...Array(8 - letters.length).fill(null)]), stars = [];
      for (const room of [...new Set(D.puzzles.map(p => p[2]))].sort((a, b) => a - b)) for (const spot of sample(range(0, D.star_spots), 2)) { const w = pickWord(lv, 3, 8, used); used.add(w[0]); stars.push({ room, spot, w: w[0], zh: w[1], clue: w[2], got: 0 }); }
      const t = now(); return { id: 'w' + Math.random().toString(36).slice(2, 12), ch: 0, lv, puz, give, stars, looks: {}, sec: 0, seen: t, t, psec: 0, v: 0 };
    }
    let S = { run: null, best: {}, hist: {}, badges: [], end: null };
    try { const o = store && JSON.parse(store.getItem(SAVE) || 'null'); if (o && o.best) S = Object.assign(S, o); } catch (e) { }
    if (S.run && now() - S.run.seen > KEEP) S.run = null; if (S.run) S.run.seen = now();       // 關掉網頁的時間不算
    const save = () => { try { store && store.setItem(SAVE, JSON.stringify(S)); } catch (e) { } };         // 無痕模式存不進去也能玩，只是關掉就沒了
    const tick = r => { const t = now(); r.sec += Math.max(0, Math.min(D.gap_max, t - r.seen)); r.seen = t; }, r1 = x => Math.round(x * 10) / 10;
    const P = id => D.puzzles.find(p => p[0] === id), ready = (r, id) => P(id)[3].every(x => r.puz[x].done), sum = (a, f) => a.reduce((s, x) => s + f(x), 0), all = r => Object.values(r.puz);
    const points = r => Math.max(0, sum(all(r).filter(p => p.done), p => Math.max(20, 100 - Math.min(60, p.wrong * 10) - [0, ...D.hint_pt][p.hint])) + D.star_pt * sum(r.stars, s => s.got) - D.look_pt * Object.keys(r.looks).length);
    const timePoints = s => Math.round(D.time_pt * Math.max(0, Math.min(1, (D.time_zero - s) / (D.time_zero - D.time_full))));
    const hintLeft = r => cfg.hint_max ? Math.max(0, cfg.hint_max - sum(all(r), p => p.hint)) : null, top = cfg.hint_ans ? 3 : 2;
    function view(r) {
      const done = D.puzzles.filter(p => r.puz[p[0]].done).map(p => p[0]), ps = {};
      for (const [id, name, room] of D.puzzles) {
        const p = r.puz[id], ok = ready(r, id), v = { name, room, ready: ok, done: p.done, hint: p.hint, hints: p.hints.slice(0, p.hint), wrong: p.wrong, step: p.step };
        if (ok || p.done) { v.clue = p.clue.steps ? { text: p.clue.steps[Math.min(p.step, p.clue.steps.length - 1)], n: p.clue.steps.length, sky: null } : p.clue; if (p.done) v.ans = p.ans; } ps[id] = v;
      }
      const cur = D.puzzles.find(p => !r.puz[p[0]].done) || D.puzzles[D.puzzles.length - 1];
      return clone({ id: r.id, v: r.v, ch: 0, lv: r.lv, room: cur[2], puz: ps, order: D.puzzles.map(p => p[0]), items: D.puzzles.filter(p => p[4] && r.puz[p[0]].done).map(p => ({ id: p[4], name: D.items[p[4]], used: done.includes(D.used[p[4]]) })),
        letters: r.give.filter((x, i) => x && r.puz[D.puzzles[i][0]].done), sec: r1(r.sec), points: points(r), looks: r.looks, msg: null, hints_on: cfg.hints, hint_left: hintLeft(r), hint_top: top,
        stars: r.stars.map((s, i) => Object.assign({ room: s.room, spot: s.spot, got: s.got, i, by: null }, s.got ? { w: s.w, zh: s.zh, clue: s.clue } : {})) });
    }
    function check(id, p, ans) {
      const a = p.ans;
      if (id === 'clock') { const n = parseInt(ans, 10); return n >= 0 && n % 720 === a[p.step]; }
      if (id === 'candles' || id === 'portraits') return Array.isArray(ans) && ans.map(String).join('|') === a.join('|');
      if (id === 'potion') { if (!ans || typeof ans !== 'object') return false; const k = Object.keys(ans).filter(x => +ans[x]); return k.length === Object.keys(a).length && k.every(x => +ans[x] === a[x]); }
      if (id === 'sentence') return String(ans || '').split(/\s+/).filter(Boolean).join(' ') === a;
      return String(ans || '') === a;
    }
    function lookup(w) {
      w = w.replace(/’/g, "'").replace(/^[.,?!]+|[.,?!]+$/g, ''); const g = D.gloss, h = k => Object.prototype.hasOwnProperty.call(g, k); if (h(w)) return g[w];
      for (const ws of D.words) for (const x of ws) if (x[0].toLowerCase() === w) return x[1];
      if (w.endsWith("'s") && h(w.slice(0, -2))) return g[w.slice(0, -2)] + '（的）'; for (const e of ['s', 'es', 'ed', 'ing']) if (w.endsWith(e) && h(w.slice(0, -e.length))) return g[w.slice(0, -e.length)]; return '';
    }
    const fail = (m, code) => { const e = new Error(m); e.code = code || 400; throw e; };
    function finish(r) {
      const base = points(r), tp = timePoints(r.sec), wrong = sum(all(r), p => p.wrong), hints = sum(all(r), p => p.hint), stars = sum(r.stars, s => s.got), li = r.puz.crystal, lv = String(r.lv), score = base + tp;
      const badges = [['escape', 1], ['fast', r.sec <= D.time_full], ['nohint', !hints], ['perfect', !wrong], ['stars', stars === r.stars.length], ['listen', !li.wrong && !li.hint], ['master', r.lv === 3], ['nodict', !Object.keys(r.looks).length]].filter(b => b[1]).map(b => b[0]);
      const res = { s: score, sec: Math.round(r.sec), t: now(), wrong, hints, stars }, old = S.best[lv], isNew = !old || score > old.s || (score === old.s && r.sec < old.sec); if (isNew) S.best[lv] = res; S.badges = [...new Set([...S.badges, ...badges])].sort();
      const h = S.hist[lv] = [...(S.hist[lv] || []), res].sort((a, b) => b.s - a.s || a.sec - b.sec || a.t - b.t).slice(0, 10), rank = h.indexOf(res) + 1; S.run = null;
      const review = D.puzzles.map(([id, name]) => { const p = r.puz[id], c = p.clue; return { id, name, clue: id === 'sentence' ? [p.ans] : c.lines || c.steps || [c.text || '🔊'], ans: p.hints[2], wrong: p.wrong, hint: p.hint, sec: p.sec }; });
      return { score, base, time_pt: tp, sec: Math.round(r.sec), wrong, hints, stars, star_n: r.stars.length, badges, new: isNew, best: S.best[lv].s, team: [], rank, people: h.length, review, words: r.stars.filter(s => s.got).map(s => ({ w: s.w, zh: s.zh, clue: s.clue })), looks: r.looks };
    }
    function act(d) {
      const r = S.run; if (!r || r.id !== d.run) fail('這一局已經結束了，請回大廳重新開始', 410); tick(r); const out = {}, id = d.p;
      if (d.kind === 'solve' || d.kind === 'hint') {
        const p = Object.prototype.hasOwnProperty.call(r.puz, id) ? r.puz[id] : fail('找不到這個謎題'); if (!ready(r, id) || p.done) fail(p.done ? '這個謎題已經解開了' : '還不能解這個謎題');
        if (d.kind === 'hint') { if (p.hint >= top) fail('這一題的提示都看完了'); if (hintLeft(r) === 0) fail('這一局的提示用完了'); p.hint++; out.hint = p.hints[p.hint - 1]; }
        else if (check(id, p, d.ans)) {
          out.right = true; p.step++;
          if (!p.clue.steps || p.step >= p.ans.length) { const i = D.puzzles.findIndex(x => x[0] === id); p.done = Math.max(1, r1(r.sec)); p.sec = r1(r.sec - r.psec); r.psec = r.sec; Object.assign(out, { solved: id, item: P(id)[4], letter: i < 8 ? r.give[i] : null }); if (id === 'gate') out.end = finish(r); }
        } else { p.wrong++; out.right = false; }
      } else if (d.kind === 'star') { if (!r.stars[d.i]) fail('找不到'); r.stars[d.i].got = 1; out.star = d.i; }
      else if (d.kind === 'look') { const w = String(d.w || '').trim().toLowerCase().slice(0, 24), zh = lookup(w); if (zh) r.looks[w] = zh; out.zh = zh; }
      else fail('找不到');
      r.v++; out.run = view(r); if (out.end) S.end = { id: r.id, end: out.end }; save(); return clone(out);
    }
    function lobby() {
      const r = S.run; return clone({ title: cfg.title, left: null, rec: 1, badges: S.badges, coop: false, team: null, run: r ? { team: 0, id: r.id, ch: 0, lv: r.lv, done: all(r).filter(p => p.done).length, sec: Math.round(r.sec) } : null,
        chapters: [{ name: D.chapter, open: true, ctops: [[], [], []], tops: [1, 2, 3].map(l => (S.hist[l] || []).map((x, i) => ({ rank: i + 1, s: x.s, sec: x.sec, t: x.t }))), levels: D.levels.map(([name, note], i) => ({ name, note, open: true, best: S.best[i + 1] || null, rank: 0 })) }] });
    }
    const E = {
      state: () => S, view, newRun, lookup, setRun: r => { S.run = r; save(); },
      call(path, d) {
        switch (path) {
          case '/api/setup': return { title: cfg.title, student: { cls: '', seat: 0, name: '' }, version: D.version };
          case '/api/lobby': return lobby();
          case '/api/start': { const lv = +d.lv; if (![1, 2, 3].includes(lv)) fail('這個難度現在沒有開放'); S.run = newRun(lv); S.end = null; save(); return { run: view(S.run) }; }
          case '/api/run': { if (S.run) { tick(S.run); save(); } return { run: S.run ? view(S.run) : null, left: null, emotes: [], end: S.run ? null : clone(S.end) }; }
          case '/api/act': return act(d || {});
          case '/api/logout': S = { run: null, best: {}, hist: {}, badges: [], end: null }; try { store && store.removeItem(SAVE); } catch (e) { } return {};
        } fail('找不到 ' + path, 404);
      }
    }; return E;
  }
  if (typeof module !== 'undefined') module.exports = { make }; else {
    let store = null; try { store = root.localStorage; } catch (e) { }
    const E = root.MLWeb = make(root.ML_DATA, { store }); root.CB.api = async (p, d) => E.call(p, d && JSON.parse(JSON.stringify(d)));       // 畫面程式照舊呼叫 CB.api，只是不連伺服器
  }
})(typeof window === 'undefined' ? globalThis : window);
