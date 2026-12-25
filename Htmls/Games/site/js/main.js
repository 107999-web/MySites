/* 著作權所有 © 2026 Jyun Han Chen
 * 學生頁：選班級座號 → 大廳（難度、排行榜）→ 密室 → 成績與複習 */
(function () {
  const $ = CB.$, esc = CB.esc, app = $('#app'), TOK = 'cb_tok_' + location.port, art = (n, c = '', alt = '') => `<img class="art ${c}" src="_lib/art/${n}.webp" alt="${alt}">`;
  const mmss = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }, ROOM = ['書房', '藥水教室', '鐘塔', '月光溫室', '魔法廚房', '星象台', '沉船船艙', '珊瑚走廊', '法老寶庫', '太空站', '月球基地', '外星飛船', '時光實驗室', '恐龍叢林', '火山洞穴', '豪華列車', '世界市集', '機場塔台', '魔法教室', '飛行球場', '校長塔樓', '巧克力工廠', '薑餅小鎮', '糖果城堡', '動物醫院', '草原動物園', '夜間救援站', '美術館大廳', '偵探事務所', '怪盜的密室'], LV = ['入門', '進階', '大師'];
  const BADGE = { escape: '成功逃出', fast: '六分鐘內逃出', nohint: '沒用提示', perfect: '零失誤', stars: '紙蝴蝶全收集', listen: '聽力一次過關', master: '大師難度', nodict: '沒查字典' };
  const TIP = { find: '書桌上有一張紙條，去看看上面寫什麼！', candles: '拿到火柴了！壁爐上有五根蠟燭，照英文的順序點亮。', books: '書背上的字母浮現了！到後面的書架排出單字。', portraits: '牆上的動物畫像在比年紀，從最老按到最年輕。', crystal: '後面角落的水晶球會說話，聽英文數字打開密碼櫃。', potion: '配方和湯匙都有了！到左邊的材料架調配藥水。', clock: '大鐘停了。照英文時間，把指針撥對三次。', sentence: '齒輪機器少的零件找到了！把單字排成句子。', gate: '最後一步！用收集到的字母打開大門。',
    pots: '左邊花架上的花盆放亂了，照英文線索從左排到右。', weather: '右邊的天氣機器要照星期的順序按天氣球。', maze: '螢火蟲燈亮了！走到地上的馬賽克，看牠最後飛到哪一格。', menu: '餐桌旁有四位客人，讀一讀他們想吃什麼。', teapot: '左邊的茶壺會說話！照聽到的順序拿茶葉罐。', coins: '拿到購物清單和金幣了，到右邊的小舖付錢。', telescope: '照英文把大望遠鏡對準方向和高度，一共三次。', levers: '左邊有一本日記，判斷每一句話對不對，拉動拉桿。', starbook: '最後一步！用收集到的字母打開右邊的星光寶書。',
    cargo: '左邊的貨架空空的，照英文線索把東西放回正確的位置。', wheel: '右邊的傳聲筒會說話！照聽到的方向和次數轉船舵。', logbook: '船長的日記打開了！到書桌排出船長昨天做的事。', tank: '左邊的大窗外有好多海洋動物，數一數，轉動貝殼的數字。', paint: '右邊的大魚沒有顏色，照英文幫牠塗上。', plates: '地上的石板出現圖案了！照順序踩石板，打開金字塔的門。', rings: '左邊有三個數字石環，讀線索推理出三個數字。', cats: '前面有八座貓雕像，照英文描述找出三座。', tomb: '最後一步！用收集到的字母打開右邊的太陽大門。',
    planets: '中間的投影桌上有好多行星，照離太陽的遠近排好。', robot: '左邊的機器人等你組裝！聽英文，換上正確的零件。', panel: '控制面板有電了！照英文打開燈、推拉桿、轉轉盤。', plan: '左邊的牆上是太空人明天的行程，把卡片排到正確的時間。', crew: '右邊有八個外星人，選出所有符合條件的隊員。', rover: '月球車可以開了！照順序撿東西，最後停在旗子。', tubes: '左邊有四支能量管，照英文裝到正確的高度。', talk: '外星朋友想和你聊天，選出最適合的回答。', stargate: '最後一步！用收集到的字母打開右邊的星際之門。',
    wires: '左邊的電線都掉了，照英文把四條電線接到正確的插座。', date: '右邊的時光日曆會說話！聽英文，設定月份和日期。', start: '時光機有電了！看操作台的三個螢幕，照規則按按鈕。', pens: '左邊的恐龍想睡覺了，照英文幫牠們找到睡覺的地方。', eggs: '右邊的蛋滾出來了！把蛋放回恐龍媽媽的窩。', river: '河裡的石頭浮出來了！踩對五個單字，走到對岸。', halves: '左邊的石板斷成兩半，把句子接起來。', bag: '前面有好多裝備，讀英文，選出要帶的東西。', dinogate: '最後一步！用收集到的字母打開右邊的時光之門。',
    flags: '左邊的國旗掉下來了，照英文把國旗掛到正確的國家下面。', announce: '右邊的廣播說話了！聽火車開到哪裡、第幾月台、幾點出發。', metro: '有護照和通行證了！看中間的地鐵圖，照英文搭車、換車。', names: '左邊的旅客弄丟了名牌，看看大家正在做什麼，把名牌還回去。', signs: '右邊的告示牌只剩圖案，讀英文找出意思一樣的圖。', journey: '走到地上的世界地圖，照順序點出 Olive 去過的國家。', chat: '左邊的大螢幕上，有一段對話的順序亂了，把它排好。', flights: '前面是航班看板，讀英文，找出說的是哪一班飛機。', skygate: '最後一步！用收集到的字母打開右邊的登機門。',
    timetable: '左邊的課表空空的，照英文把科目放到對的時間。', spell: '右邊的咒語牆會說話！照聽到的順序點圖案。', habits: '有魔杖和咒語書了！看中間的星星表，算出每位同學該有幾顆星。', flyers: '左邊有六位飛行選手的資料卡，讀英文，找出說的是哪一位。', hoops: '右邊有好多空中圈圈，照英文幫 Fizz 選飛行路線。', match: '比賽開始！讀戰報，在中間的記分板填上分數。', mail: '左邊有校長寫的信，每一句都少了一個字，把字填回去。', floors: '前面是高塔的剖面圖，照英文把房間放到正確的樓層。', cloudgate: '最後一步！用收集到的字母打開右邊的雲端大門。',
    orders: '左邊的貨架旁有客人的訂單，讀英文，把對的貨品交給每一位客人。', stir: '右邊的巧克力機會說話！聽清楚要幾度、攪拌幾分鐘、加幾公克的糖。', chocobar: '有入場券和巧克力勺了！到中間，照英文做出十二格的巧克力。', town: '左邊的小鎮地圖空空的，照英文把房子放回去。', shopwin: '右邊的櫥窗有好多甜點，數一數，判斷每一句話對不對。', scale: '大秤可以用了！算出四種巨大甜點各重幾公斤。', invite: '前面有女王寫的信，讀完再回答問題。', seats: '左邊是宴會的座位圖，照英文安排每位客人坐哪裡。', candygate: '最後一步！用收集到的字母打開右邊的城堡大門。',
    patients: '左邊有好多動物在等醫生，讀英文，找出是哪一隻動物在說話。', dose: '右邊的電話響了！聽醫生說一次吃幾顆藥、一天吃幾次、要配什麼。', fever: '有聽診器和體溫計了！到中間，照英文畫出小象上星期的體溫圖。', riddle: '左邊是草原觀察板，讀謎語，照順序找出是哪些動物。', askme: '右邊的問答板只剩下回答，選出每個問句的開頭。', family: '有望遠鏡和吉普車鑰匙了！到中間，把名字放進大象的家譜。', feel: '前面的板子上寫著動物發生的事，選出每隻動物的心情。', search: '左邊是搜救地圖，照英文找出走失的動物在哪一格。', wildgate: '最後一步！用收集到的字母打開右邊的家園大門。',
    years: '左邊牆上的畫掉下來了，讀英文，從最舊的排到最新的。', witness: '右邊的電話響了！聽目擊者說，小偷戴了什麼。', checked: '有畫框和嫌犯素描了！到中間，照英文把 Olive 檢查過的東西打勾。', alibi: '左邊是美術館的平面圖，找出昨晚九點每個人在哪裡。', interview: '右邊是偵探的筆記，選對的字把句子補好。', logic: '有筆記本和錄音筆了！到中間的表格，填上每個人幾點來、帶了什麼。', safe: '左邊是怪盜的保險箱，每一句英文說一個字母，拼出密碼。', restore: '前面的名畫被改過了，照英文把畫改回原來的樣子。', artgate: '最後一步！用收集到的字母打開右邊的展覽廳大門。' };
  // 每一章的介紹文字（要加新的一章，在這裡加一筆）
  const CHAP = [{ say: 'welcome', end: 'escape', pose: 'owl_hi', title: 'Welcome to the Midnight Library!', intro: '午夜的鐘聲響起，圖書館的門鎖上了。我是貓頭鷹 <b>Olive</b>，會陪你找到出口。', how: '圖書館的門在午夜鎖上了。走進三間房間，讀懂英文線索，解開九個謎題就能逃出去。', win: 'You escaped!', word: '的大門使用' },
    { say: 'welcome2', end: 'escape2', pose: 'owl_point3', title: 'Find the Star Book!', intro: '圖書館後面有一座月光溫室，傳說最裡面藏著會發光的<b>星光寶書</b>。我是貓頭鷹 <b>Olive</b>，我們一起去找它！', how: '月光溫室後面藏著一本星光寶書。走過三間房間，讀懂英文線索，解開九個謎題就能打開它。', win: 'You found the Star Book!', word: '，用來打開星光寶書' },
    { say: 'welcome3', end: 'escape3', pose: 'owl_point6', title: 'Dive to the Lost Pyramid!', intro: '星光寶書畫著一張海圖：深深的海底有一艘沉船，船的後面是一座<b>金字塔</b>。我是貓頭鷹 <b>Olive</b>，坐進魔法泡泡，我們去找法老的寶藏！', how: '海底的沉船後面有一座金字塔。走過三間房間，讀懂英文線索，解開九個謎題就能打開太陽大門。', win: "You found the Pharaoh's treasure!", word: '，用來打開太陽大門' },
    { say: 'welcome4', end: 'escape4', pose: 'owl_point9', title: 'Mission to the Moon!', intro: '金字塔的寶藏裡有一張星星通行卡，把我們帶到了<b>太空站</b>。有一個外星小朋友迷路了！我是貓頭鷹 <b>Olive</b>，我們到月球上，幫忙打開回家的星際之門！', how: '外星小朋友在月球迷路了。走過太空站、月球基地和外星飛船，讀懂英文線索，解開九個謎題就能打開星際之門。', win: 'You opened the Star Gate!', word: '，用來打開星際之門' },
    { say: 'welcome5', end: 'escape5', pose: 'owl_point12', title: 'Back to the Dinosaurs!', intro: '外星朋友送我們一張舊藍圖，上面畫著一台<b>時光機</b>。有一隻恐龍寶寶不小心跑到了現代！我是貓頭鷹 <b>Olive</b>，我們一起送牠回到恐龍時代！', how: '恐龍寶寶跑到了現代。走過時光實驗室、恐龍叢林和火山洞穴，讀懂英文線索，解開九個謎題就能打開回家的時光之門。', win: 'You opened the Time Gate!', word: '，用來打開時光之門' },
    { say: 'welcome6', end: 'escape6', pose: 'owl_point15', title: 'All Aboard the World Train!', intro: '小企鵝 <b>Pip</b> 在旅行的時候和爸爸媽媽走散了！我是貓頭鷹 <b>Olive</b>，今天是列車長。我們搭<b>環遊世界列車</b>，送 Pip 回南極的家！', how: '小企鵝 Pip 迷路了。走過豪華列車、世界市集和機場塔台，讀懂英文線索，解開九個謎題就能打開登機門，送 Pip 回家。', win: 'Pip is flying home!', word: '，用來打開登機門' },
    { say: 'welcome7', end: 'escape7', pose: 'owl_point18', title: 'Welcome to the Cloud Magic School!', intro: '小雲龍 <b>Fizz</b> 還不會飛，要通過魔法學校的考驗才能畢業。我是貓頭鷹 <b>Olive</b>，今天當老師，我們一起幫 Fizz 飛上天空！', how: '小雲龍 Fizz 還不會飛。走過魔法教室、飛行球場和校長塔樓，讀懂英文線索，解開九個謎題就能打開雲端大門，讓 Fizz 畢業。', win: 'Fizz can fly!', word: '，用來打開雲端大門' },
    { say: 'welcome8', end: 'escape8', pose: 'owl_point21', title: 'Welcome to the Candy Kingdom!', intro: '今天是糖果女王的生日，可是蛋糕還沒準備好！我是貓頭鷹 <b>Olive</b>，今天當廚師。我們幫薑餅寶寶 <b>Coco</b> 把蛋糕送到城堡！', how: '糖果女王今天生日。走過巧克力工廠、薑餅小鎮和糖果城堡，讀懂英文線索，解開九個謎題就能打開城堡大門，參加生日宴會。', win: 'Happy birthday, dear Queen!', word: '，用來打開城堡大門' },
    { say: 'welcome9', end: 'escape9', pose: 'owl_point24', title: 'Welcome to the Animal Rescue Team!', intro: '小象 <b>Peanut</b> 在暴風雨裡受了傷，還和家人走散了！我是貓頭鷹 <b>Olive</b>，今天當動物醫生。我們先治好 Peanut，再帶牠回家！', how: '小象 Peanut 受傷又走失了。走過動物醫院、草原動物園和夜間救援站，讀懂英文線索，解開九個謎題就能打開家園大門，讓牠回到媽媽身邊。', win: 'Peanut is back with Mom!', word: '，用來打開家園大門' },
    { say: 'welcome10', end: 'escape10', pose: 'owl_point27', title: 'The Case of the Missing Painting!', intro: '美術館最有名的畫《微笑的月亮》不見了！我是貓頭鷹偵探 <b>Olive</b>，這是我的助手小狗 <b>Biscuit</b>。我們一起找線索，抓到怪盜！', how: '名畫《微笑的月亮》不見了。走過美術館大廳、偵探事務所和怪盜的密室，讀懂英文線索，解開九個謎題就能打開展覽廳大門，把畫掛回去。', win: 'The painting is back!', word: '，用來打開展覽廳大門' }];
  const EARS = ['crystal', 'teapot', 'wheel', 'robot', 'date', 'announce', 'spell', 'stir', 'dose', 'witness'], STEPS = ['clock', 'telescope', 'cats', 'talk'], DIAL = ['tank', 'rings', 'tubes', 'habits', 'match', 'scale'], UNIT = { clock: '個時間', cats: '座貓雕像', talk: '句話' }, first = i => i % 3 === 0;
  const back = (() => { const b = new URLSearchParams(location.search).get('b') || sessionStorage.ml_back || ''; if (/^\d{4,5}$/.test(b)) { sessionStorage.ml_back = b; return `${location.protocol}//${location.hostname}:${b}/`; } return ''; })();
  let stu = null, poll = null, page = '', sync = 0, ctl = null, pid = '', msgId = '', idle = performance.now(), touch = matchMedia('(pointer: coarse)').matches, codeS = '', sayT = 0, view = 0;
  const G = window.G = { run: null, read: {}, busy: false, scene: null };

  /* ---------- 小視窗 ---------- */
  const modal = $('#modal'); let onClose = null;
  function show(html, cls = '', close) { W0(); modal.innerHTML = `<div class="dlg ${cls}">${html}</div>`; modal.hidden = false; onClose = close || null; const b = modal.querySelector('[data-focus]') || modal.querySelector('button'); b && b.focus({ preventScroll: true }); return modal.firstElementChild; }
  function hide() { if (modal.hidden) return; modal.hidden = true; modal.innerHTML = ''; const f = onClose; onClose = null; f && f(); }
  modal.addEventListener('click', e => { if (e.target === modal && !modal.querySelector('.must') || e.target.closest('[data-x]')) hide(); });
  const W0 = () => World.release();
  const ask = (t, yes, no = '取消') => new Promise(ok => { let v = false; const d = show(`<p class="big">${t}</p><div class="row"><button class="btn ghost" data-x>${no}</button><button class="btn" id="yes" data-focus>${yes}</button></div>`, 'small', () => ok(v)); $('#yes', d).onclick = () => { v = true; hide(); }; });
  World.locked = () => !modal.hidden || G.busy || page !== 'game';

  /* ---------- 伺服器 ---------- */
  async function act(d) {                                        // 斷線自動重送；同一個 n 伺服器只算一次
    d.run = G.run.id; d.n = Math.random().toString(36).slice(2, 12);
    for (let i = 0; ; i++) {
      try { const r = await CB.api('/api/act', d); if (r.run) take(r.run, { p: r.solved || (d.kind === 'solve' && r.right ? d.p : ''), star: r.star }); return r; }
      catch (e) { if (e instanceof TypeError && i < 4) { await new Promise(r => setTimeout(r, 900)); continue; } CB.toast(e instanceof TypeError ? '發生錯誤，請再試一次' : e.message, 'err'); if (e.code === 410) lobby(); if (e.code === 401) location.reload(); return null; }
    }
  }
  function take(r, mine) {                                      // mine：我自己剛做的（解開的謎題、拿到的紙蝴蝶），不用再通知
    const o = G.run; if (o && o.id === r.id && r.v < o.v) return; G.run = r; sync = performance.now(); if (page === 'game') hud(); if (o && o.id === r.id && r.team && page === 'game') mates(o, r, mine || {}); if (r.msg && r.msg.id !== msgId) { msgId = r.msg.id; sessionStorage.ml_msg = msgId; G.say('老師說：' + r.msg.text, 'kind', 15000); Snd.fx('star'); }
  }

  /* ---------- 合作：隊友做了什麼 ---------- */
  let stale = false;
  function mates(o, n, mine) {
    const who = i => i === null || i === undefined ? '隊友' : Team.name(i);
    n.stars.forEach((q, i) => { if (q.got && !o.stars[i].got && i !== mine.star) { Rooms.starOff(i); CB.toast(`${who(q.by)} 找到紙蝴蝶：${q.w} ${q.zh}`); } });
    n.order.forEach((p, i) => {
      const a = o.puz[p], b = n.puz[p]; if (p === mine.p) return;
      if (b.done && !a.done) { const it = n.items.find(x => !o.items.some(y => y.id === x.id)); Snd.fx('magic'); CB.toast(`${who(b.by)} 解開了「${b.name}」${it ? '，拿到' + it.name : ''}`); if (b.room === Rooms.room) stale = true; }
      else if (p === pid && !b.done) { if (b.step !== a.step) { ctl && ctl.step && ctl.step(); CB.toast(`${who(b.by)} 答對了！看下一個${p === 'clock' ? '時間' : '目標'}`); clueBox(); } else if (JSON.stringify(a.clue) !== JSON.stringify(b.clue)) clueBox(); }
    });
  }
  function clueBox() { const e = $('#clue'); if (e) { e.innerHTML = clueHtml(); lay(); } }
  setInterval(async () => {                                      // 隊友解開了我這間的謎題：先離開那一題，再把房間換成解開後的樣子（人留在原地）
    if (!stale || page !== 'game' || G.busy || !modal.hidden || World.mode() === 'cut') return; if (pid) { if (G.run.puz[pid].done) leave(); return; }
    stale = false; G.busy = true; fade(true); await new Promise(r => setTimeout(r, 260)); try { await Rooms.enter(Rooms.room, true); } catch (e) { location.reload(); } G.busy = false; hud(); fade(false); next();
  }, 250);
  let pulling = null; G.pull = () => pulling = pulling || (async () => { try { await got(await CB.api('/api/run')); } finally { pulling = null; } })();
  async function got(r) {                                       // 遊戲中拿到伺服器的狀態
    Team.setEmotes(r.emotes); if (page !== 'game') return;
    if (!r.run) { if (r.end && G.run && r.end.id === G.run.id) { if (G.busy) return; const t = G.run.team; if (pid) panelOff(); if (t) CB.toast('隊友解開了最後一題！'); return ending(r.end.end); } if (G.busy) return; CB.toast('這一局已經結束了', 'err'); return lobby(); }
    take(r.run); if (r.left === 0 && !$('.must')) show(`<p class="big must">🔔 老師先暫停遊戲</p><p>進度已經存好，等老師再開放就能接著玩。</p>`, 'small'); if (r.left !== 0 && $('.must.big') && /暫停/.test($('.must.big').textContent)) hide();
  }
  G.page = () => page; G.pid = () => pid; G.room = () => Rooms.room; G.roomName = i => ROOM[i];

  /* ---------- 登入 ---------- */
  function enter(su) {
    page = 'enter'; let g = 0, c = 0, s = 0; const nums = (n, k) => [...Array(n)].map((_, i) => `<button type="button" class="num" data-k="${k}" data-v="${i + 1}">${i + 1}</button>`).join('');
    app.innerHTML = `<section class="title"><div class="head"><h1>${esc(su.title)}</h1><p>英文密室逃脫</p></div><form class="paper enter"><h2>幾年級？</h2><div class="nums">${nums(6, 'g')}</div><h2>幾班？</h2><div class="nums">${nums(su.classes, 'c')}</div><h2>座號？</h2><div class="nums">${nums(su.seats, 's')}</div>
      <h2>暱稱 <small>可以不填，不要寫真實姓名</small></h2><input id="nick" maxlength="8" placeholder="最多 8 個字" autocomplete="off"><p class="err" role="alert"></p><button class="btn go" disabled>請先選年級、班級、座號</button></form></section>`;
    const f = $('form', app); f.onclick = e => { const b = e.target.closest('.num'); if (!b) return; const v = +b.dataset.v; if (b.dataset.k === 'g') g = v; if (b.dataset.k === 'c') c = v; if (b.dataset.k === 's') s = v; b.parentNode.querySelectorAll('.on').forEach(x => x.classList.remove('on')); b.classList.add('on'); if (g && c && s) { $('.go', f).disabled = false; $('.go', f).textContent = `我是 ${g} 年 ${c} 班 ${s} 號`; } };
    f.onsubmit = async e => { e.preventDefault(); if (!(g && c && s)) return; try { await login({ grade: g, cls: c, seat: s, name: $('#nick').value }); lobby(); } catch (x) { $('.err', f).textContent = x.message; } };
  }
  async function login(d) { const r = await CB.api('/api/enter', d); localStorage.setItem(TOK, r.token); stu = r.student; }
  async function logout() { if (!await ask('要清除這台裝置上的成績和沒玩完的進度嗎？', '清除')) return; try { await CB.api('/api/logout', {}); } catch (e) { } localStorage.removeItem(TOK); if (back) location.href = back; else { history.replaceState(null, '', location.pathname); location.reload(); } }

  /* ---------- 大廳 ---------- */
  let lb = null, tab = -1, chap = +sessionStorage.ml_ch || 0, duo = sessionStorage.ml_duo === '1';
  async function lobby() {
    page = 'lobby'; G.run = null; World.start(false); Snd.quiet(); Snd.hush(); hide(); $('#cv').hidden = $('#hud').hidden = true; panelOff(); $('#fade').className = '';
    try { lb = await CB.api('/api/lobby'); } catch (e) { if (e.code === 401) return location.reload(); CB.toast(e.message, 'err'); return; }
    if (tab < 0) tab = Math.max(0, lb.rec - 1); if (!lb.chapters[chap] || !lb.chapters[chap].open) chap = Math.max(0, lb.chapters.findIndex(c => c.open)); draw(); if (!poll) poll = CB.poll(beat, 5000);
  }
  function draw() {
    if (!lb.coop && !lb.team) duo = false; if (lb.team) { duo = true; chap = lb.team.ch; } const y = $('.lob') ? $('.lob').scrollTop : 0, cp = lb.chapters[chap], old = $('#code'), typed = old ? old.value : '', foc = old && document.activeElement === old;
    app.innerHTML = `<section class="title web ch${chap}"><header class="who"><b>網頁試玩版</b><button class="btn small ghost" id="out">清除紀錄</button></header><div class="head"><h1>${esc(lb.title)}</h1><p>英文密室逃脫</p></div><div class="lob"><div class="left">
      ${lb.left === 0 ? '<p class="paper stop">🔔 現在沒有開放遊戲，請等老師開放。</p>' : ''}
      ${lb.run ? `<button class="paper resume" id="resume" ${lb.left === 0 ? 'disabled' : ''}>${art('owl_hi')}<span><b>接著玩${lb.run.team ? '（合作）' : ''}</b><br>${esc(lb.chapters[lb.run.ch].name)}・${LV[lb.run.lv - 1]}・解開 ${lb.run.done}／9・${mmss(lb.run.sec)}</span></button>` : ''}
      ${lb.coop && !lb.team ? `<div class="duo" role="group" aria-label="幾個人玩"><button data-duo="0" class="${duo ? '' : 'on'}" aria-pressed="${!duo}">👤 自己玩</button><button data-duo="1" class="${duo ? 'on' : ''}" aria-pressed="${duo}">👥 合作（2～4 人）</button></div>` : ''}${lb.team ? waitRoom() : `
      ${duo ? `<form class="paper join"><label for="code"><b>隊友已經開隊了？</b>輸入隊伍號碼</label><input id="code" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="4 位數"><button class="btn small" ${lb.left === 0 ? 'disabled' : ''}>加入</button></form><p class="paper tip"><b>還沒有隊伍？</b>你當隊長：選章節，再點一個難度，就會拿到隊伍號碼。</p>` : ''}
      <div class="chs" role="tablist" aria-label="章節">${lb.chapters.map((c, i) => `<button role="tab" aria-selected="${i === chap}" class="c${i} ${i === chap ? 'on' : ''}" data-c="${i}" ${c.open ? '' : 'disabled'}><small>第${'一二三四五六七八九十'[i]}章${c.open ? '' : '・老師沒有開放'}</small><b>${esc(c.name)}</b><span>${ROOM.slice(i * 3, i * 3 + 3).join('・')}</span></button>`).join('')}</div>
      <div class="lvs">${cp.levels.map((l, i) => `<button class="paper lv l${i}" data-lv="${i + 1}" ${l.open && lb.left !== 0 ? '' : 'disabled'}><span class="st">${'★'.repeat(i + 1)}</span><b>${l.name}</b>${i + 1 === lb.rec ? '<em>推薦</em>' : ''}<small>${l.open ? esc(l.note) : '老師沒有開放'}</small><span class="best">${duo ? '開新隊伍' : l.best ? `最佳 ${l.best.s} 分・${mmss(l.best.sec)}` : '還沒逃出過'}</span></button>`).join('')}</div>`}
      <div class="paper how">${art('owl_read')}<div><b>怎麼玩？</b><p>${CHAP[chap].how}</p><p>${touch ? '左下角搖桿走路，滑動螢幕看四周，點發光的東西。' : '方向鍵或 WASD 走路，按住滑鼠拖曳看四周，點發光的東西。點地板也會走過去。'}</p>${duo ? '' : ''}<p><small>成績只存在這台裝置，不會收集任何個人資料。</small></p></div></div>
      ${lb.badges.length ? `<div class="paper bdg">${lb.badges.map(b => `<span>${art('bd_' + b)}<small>${BADGE[b]}</small></span>`).join('')}</div>` : ''}</div>
      <aside class="paper rank"><h2>🏆 我的最佳紀錄</h2><div class="tabs">${LV.map((n, i) => `<button class="${i === tab ? 'on' : ''}" data-t="${i}">${n}</button>`).join('')}</div><ol>${duo ? cp.ctops[tab].map(x => `<li class="tm ${x.key.split('+').includes(stu.cls + '/' + stu.seat) ? 'me' : ''}"><i>${x.rank}</i><span>${x.team.map(m => esc(m.name || m.cls + '-' + m.seat)).join('、')}</span><b>${x.s}</b><small>${mmss(x.sec)}</small></li>`).join('') || '<li class="none">還沒有隊伍逃出，找朋友一起來！</li>' : cp.tops[tab].map(x => `<li><i>${x.rank}</i><span>${new Date(x.t * 1000).toLocaleDateString('zh-TW')}</span><b>${x.s}</b><small>${mmss(x.sec)}</small></li>`).join('') || '<li class="none">還沒有紀錄，快來逃出第一次！</li>'}</ol></aside></div></section>`;
    $('.lob').scrollTop = y; $('#out').onclick = logout; app.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { tab = +b.dataset.t; draw(); });
    app.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { chap = sessionStorage.ml_ch = +b.dataset.c; draw(); });
    app.querySelectorAll('[data-duo]').forEach(b => b.onclick = () => { duo = b.dataset.duo === '1'; sessionStorage.ml_duo = duo ? 1 : 0; draw(); });
    const jf = $('.join'); if (jf) { const c = $('#code'); c.value = typed; if (foc) c.focus(); c.oninput = () => { c.value = c.value.normalize('NFKC').replace(/\D/g, '').slice(0, 4); }; jf.onsubmit = async e => { e.preventDefault(); const v = c.value; if (v.length < 4) return CB.toast('隊伍號碼是 4 位數', 'err'); if (await lose()) team({ op: 'join', code: v }); }; }
    if (lb.team) { $('#t-out').onclick = async () => { await CB.api('/api/team', { op: 'leave' }).catch(() => { }); lb.team = null; peek(); }; const g = $('#t-go'); if (g) g.onclick = () => { g.disabled = true; team({ op: 'start' }); }; app.querySelectorAll('[data-drop]').forEach(b => b.onclick = () => team({ op: 'drop', key: b.dataset.drop })); }
    const r = $('#resume'); if (r) r.onclick = resume;
    app.querySelectorAll('[data-lv]').forEach(b => b.onclick = async () => { if (!await lose()) return; if (duo) return team({ op: 'new', lv: +b.dataset.lv, ch: chap }); try { b.disabled = true; play((await CB.api('/api/start', { lv: +b.dataset.lv, ch: chap })).run); } catch (e) { CB.toast(e.message, 'err'); lobby(); } });
  }
  async function peek() { const n = await CB.api('/api/lobby'); if (page === 'lobby') took(n); }
  function took(n) {                                            // 大廳的新狀態；隊長按了開始就直接進密室
    const t = lb && lb.team; if (t && !n.team) { if (n.run && n.run.team) { lb = n; hide(); return resume(); } CB.toast('你已經不在隊伍裡了'); } if (modal.hidden && JSON.stringify(n) !== JSON.stringify(lb)) { lb = n; draw(); }
  }
  setInterval(() => { if (page === 'lobby' && lb && lb.team && !document.hidden) peek().catch(() => { }); }, 1200);
  async function resume() { const x = await CB.api('/api/run').catch(e => CB.toast(e.message, 'err')); Team.setEmotes(x && x.emotes); x && x.run ? play(x.run) : lobby(); }
  async function team(d) { try { took(await CB.api('/api/team', d)); return true; } catch (e) { CB.toast(e.message, 'err'); peek().catch(() => { }); return false; } }
  const lose = () => !lb.run || ask(lb.run.team ? '你還在另一隊的密室裡，換新的一局就會離開那一隊（隊友可以繼續玩）。' : '你還有一局沒玩完，開始新的一局，那一局就不見了。', '沒關係', '回去');
  function waitRoom() {
    const t = lb.team, me = t.members.find(m => m.me), n = t.members.length;
    return `<div class="paper wait"><p>隊伍號碼</p><div class="code" aria-label="隊伍號碼 ${t.code}">${[...t.code].map(c => `<b>${c}</b>`).join('')}</div><p>請隊友選「合作」，輸入這個號碼。</p><p class="lbl">${esc(lb.chapters[t.ch].name)}・${LV[t.lv - 1]}</p>
      <div class="crew">${[...Array(t.max)].map((_, i) => { const m = t.members[i]; return m ? `<div class="cm" style="--c:${Team.col[i]}">${art('p_' + m.animal)}<b>${esc(m.name || m.cls + '-' + m.seat)}</b><small>${m.lead ? '👑 隊長' : esc(m.cls + '-' + m.seat)}${m.me ? '（你）' : ''}</small>${me.lead && !m.me ? `<button class="x" data-drop="${esc(m.key)}" title="請這位離開" aria-label="請 ${esc(m.name || m.seat + ' 號')} 離開">✕</button>` : ''}</div>` : '<div class="cm no"><span>？</span><small>等隊友</small></div>'; }).join('')}</div>
      <div class="row"><button class="btn ghost" id="t-out">離開隊伍</button>${me.lead ? `<button class="btn" id="t-go" ${n > 1 && lb.left !== 0 ? '' : 'disabled'}>${n > 1 ? `${n} 個人開始！` : '至少要 2 個人'}</button>` : '<span class="lbl">等隊長按開始…</span>'}</div></div>`;
  }
  async function beat() {
    if (page === 'lobby') await peek();
    else if (page === 'game') { if (!G.busy) await G.pull(); }
    else await CB.api('/api/setup');
  }

  /* ---------- 進入密室 ---------- */
  let inited = false;
  async function play(run) {
    page = 'load'; Snd.music(); G.run = run; G.read = { find: run.ch || run.puz.find.done || !!sessionStorage['ml_r' + run.id] }; msgId = sessionStorage.ml_msg || ''; stale = false; const fresh = !run.order.some(p => run.puz[p].done) && (run.team ? !sessionStorage['ml_w' + run.id] : run.sec < 5); if (run.team) sessionStorage['ml_w' + run.id] = 1; chap = sessionStorage.ml_ch = run.ch;
    app.innerHTML = `<section class="title load ch${run.ch}">${art('owl_think', 'bob')}<h2>貓頭鷹正在點燈…</h2><div class="pbar"><i></i></div></section>`;
    World.onProgress = e => { const b = $('.pbar i'); if (b && e.total) b.style.width = Math.min(98, e.loaded / e.total * 100) + '%'; };
    try { $('#cv').hidden = false; if (!inited) { World.init($('#cv')); World.label = label; inited = true; } await Rooms.enter(run.room); }
    catch (e) { console.error(e); page = 'lobby'; CB.toast('3D 畫面載入失敗，請重新整理再試一次', 'err'); return lobby(); }
    app.innerHTML = ''; page = 'game'; $('#hud').hidden = false; $('#joy').hidden = !touch; $('#hud').classList.toggle('tc', touch); World.start(true); take(run); fade(false); next(); Team.start();
    if (!first(run.room + 1)) World.prefetch(Rooms.names[run.room + 1]);
    if (fresh) { const cp = CHAP[run.ch]; Snd.say([cp.say]); show(`${art(cp.pose, 'side')}<div><h2>${cp.title}</h2><p>${cp.intro}</p><p>${touch ? '<b>左下角搖桿</b>走路，<b>滑動螢幕</b>看四周，<b>點發光的星星</b>調查。' : '<b>方向鍵／WASD</b> 走路，<b>按住滑鼠拖曳</b>看四周，<b>點發光的星星</b>（或按 E）調查。'}</p><p>線索裡的英文看不懂？<b>點那個單字</b>就會出現中文（每個字 −2 分）。</p>${run.team ? '<p class="cop">👥 <b>線索分開了！</b>有 🔒 的句子在隊友那裡，請隊友<b>念給你聽</b>，不要直接看隊友的螢幕喔。</p>' : ''}</div><div class="row"><button class="btn" data-x data-focus>開始探險</button></div>`, 'owlbox'); }
  }
  const fade = on => { $('#fade').className = on ? 'on' : ''; };
  G.enter = async i => { if (G.busy) return; G.busy = true; Snd.fx('door'); fade(true); await new Promise(r => setTimeout(r, 420)); try { await Rooms.enter(i); } catch (e) { CB.toast('房間載入失敗，請檢查網路後再試一次', 'err'); await Rooms.enter(Rooms.room).catch(() => location.reload()); } G.busy = false; hud(); fade(false); next(); if (!first(i + 1)) World.prefetch(Rooms.names[i + 1]); };

  /* ---------- 抬頭顯示 ---------- */
  const secs = () => G.run.sec + Math.min(20, (performance.now() - sync) / 1000), openP = () => G.run.order.filter(p => G.run.puz[p].ready && !G.run.puz[p].done);
  function hud() {
    const r = G.run, d = r.order.filter(p => r.puz[p].done).length; $('#rname').textContent = ROOM[Rooms.room || 0]; $('#dots').innerHTML = r.order.map((p, i) => `<i class="${r.puz[p].done ? 'd' : r.puz[p].ready ? 'o' : ''}${i % 3 === 0 && i ? ' g' : ''}" title="${esc(r.puz[p].name)}"></i>`).join(''); $('#dots').setAttribute('aria-label', `解開 ${d}／9`);
    $('#pts').textContent = r.points + ' 分'; $('#b-hint').hidden = !r.hints_on; $('#b-hint span').textContent = r.hint_left === null ? '提示' : '提示 ' + r.hint_left; const st = r.stars.filter(s => s.got).length;
    $('#bag').innerHTML = r.items.filter(i => !i.used).map(i => `<span class="it" title="${esc(i.name)}">${art(i.id, '', i.name)}<small>${esc(i.name)}</small></span>`).join('') + (r.letters.length ? `<span class="ls" title="收集到的字母">${r.letters.map(l => `<b>${esc(l)}</b>`).join('')}</span>` : '') + `<span class="it bf" title="紙蝴蝶">${art('butterfly', '', '紙蝴蝶')}<small>${st}／${r.stars.length}</small></span>`;
  }
  setInterval(() => { if (page === 'game' && G.run) $('#clk').textContent = mmss(secs()); }, 400);
  function label(t, x, y) { const e = $('#tag'); if (!t || !modal.hidden) { if (!e.hidden) e.hidden = true; return; } if (e.textContent !== t) e.textContent = t; e.hidden = false; const w = e.offsetWidth / 2 + 6; e.style.transform = `translate(${Math.round(Math.max(w, Math.min(innerWidth - w, x)))}px, ${Math.round(Math.max(110, y))}px) translate(-50%, -100%)`; }
  const owl = p => { const r = Rooms.room || 0; $('#owl img').src = `_lib/art/owl_${p}${r > 2 && (p === 'point' || p === 'think') ? r : ''}.webp`; };   // 第二、三章每間房間換衣服
  G.say = (t, pose = 'point', ms = 6500) => { clearTimeout(sayT); $('#say').textContent = t; owl(pose); $('#owl').classList.add('talk'); if (pid) CB.toast(t); sayT = setTimeout(next, ms); };
  function next() { if (page !== 'game') return; const o = openP(), here = o.filter(p => G.run.puz[p].room === Rooms.room); let t; if (here.length) t = here.includes('find') && G.read.find ? '想想紙條說的地方，走過去點點看！' : TIP[here[0]]; else if (o.length) t = G.run.puz[o[0]].room > Rooms.room ? '門打開了！走進去看看下一間房間。' : '這裡沒有要解的謎題了，回到前面的房間看看。'; else t = ''; $('#say').textContent = t; owl('point'); $('#owl').classList.toggle('talk', !!t); }
  $('#owl').onclick = () => { if (!G.busy) hintBox(); };

  /* ---------- 英文線索：每個字都可以點 ---------- */
  const words = t => esc(t).replace(/([A-Za-z][A-Za-z’'-]*(?:&#39;[a-z]+)?)/g, (m, w, o, s) => /&(?:#\d*|[a-z]*)$/.test(s.slice(Math.max(0, o - 4), o)) ? m : `<button type="button" class="w" data-w="${w.replace(/&#39;/g, "'")}">${w}</button>`).replace(/<button[^>]*>[^<]*<\/button>[.,!?;:]/g, m => `<span class="nw">${m}</span>`);
  document.addEventListener('click', async e => {
    const b = e.target.closest('.w'); const old = $('#pop'); if (old && !(b && old.dataset.w === b.dataset.w)) old.remove(); if (!b || !G.run) return; const w = b.dataset.w, k = w.toLowerCase(), pop = document.createElement('div'); if (old && old.isConnected) old.remove(); pop.id = 'pop'; pop.dataset.w = w; pop.textContent = '…'; document.body.append(pop);
    const place = () => { const r = b.getBoundingClientRect(), pw = pop.offsetWidth; pop.style.left = Math.max(6, Math.min(innerWidth - pw - 6, r.left + r.width / 2 - pw / 2)) + 'px'; pop.style.top = (r.top > 70 ? r.top - pop.offsetHeight - 8 : r.bottom + 8) + 'px'; }; place(); Snd.word(k);
    let zh = G.run.looks && G.run.looks[k]; if (!zh && page === 'game') { const r = await act({ kind: 'look', w: k }); zh = r && r.zh; } pop.innerHTML = zh ? `<b>${esc(w)}</b> ${esc(zh)}` : `<b>${esc(w)}</b> <small>字典裡沒有這個字（不扣分）</small>`; place(); setTimeout(() => pop.remove(), 4500);
  });

  /* ---------- 紙條 ---------- */
  G.note = () => { const p = G.run.puz.find; G.read.find = true; sessionStorage['ml_r' + G.run.id] = 1; Snd.fx('rustle'); show(`<div class="note"><p class="en">${words(p.clue.text)}</p><p class="sig">— Olive</p></div><div class="row">${Snd.canRead() ? '<button class="btn ghost" id="rd">🔊 念給我聽</button>' : ''}<button class="btn" data-x data-focus>${p.done ? '關閉' : '去找找看'}</button></div>`, 'paperbox', next); const r = $('#rd'); if (r) r.onclick = () => Snd.read(p.clue.text); };

  /* ---------- 解謎面板 ---------- */
  const HOW = { candles: '點蠟燭把它點亮，再點一次可以熄掉最後一根。', books: '點書放到上面的格子，再點一次拿回來。也可以用鍵盤打字。', portraits: '依序點畫像（或下面的按鈕），再點一次可以取消最後一個。', crystal: '聽水晶球說的數字，輸入四位數密碼。', potion: '點罐子加一個材料，點下面的材料可以拿掉一個。', clock: '拖曳指針，或用下面的按鈕撥時間。', sentence: '點單字放到上面，再點一次拿回來。', gate: '點符文石拼出單字。也可以用鍵盤打字。',
    pots: '點花盆放到上層的格子，再點一次拿回來。', weather: '依序點天氣球，再點一次可以取消最後一個。', maze: '點螢火蟲最後停下來的格子。', menu: '點食物，會依序放到客人面前；再點一次拿回來。', teapot: '點茶葉罐放到上面的架子，再點一次拿回來。', coins: '點硬幣付錢，點下面的硬幣可以拿回一個。', telescope: '點地上的方位，或用下面的按鈕轉動。', levers: '點拉桿上面的 True 是對，點下面的 False 是錯。', starbook: '點星星水晶拼出單字。也可以用鍵盤打字。',
    cargo: '點東西放到架子上，會照順序放進格子；再點一次拿回來。', wheel: '點船舵的左邊或右邊，每點一次轉一下。轉錯了可以按重來。', logbook: '點卡片放到後面的板子，再點一次拿回來。', tank: '點貝殼上的珍珠，或用下面的按鈕改數字。', paint: '先點一碗顏料，再點魚的身體。', plates: '依序點石板，再點一次可以取消最後一個。', rings: '點石環，或用下面的按鈕改數字。', cats: '點一座貓雕像，再按確定。', tomb: '點字母石板拼出單字。也可以用鍵盤打字。',
    planets: '點行星放到軌道上，1 號離太陽最近；再點一次拿回來。', robot: '點機器人身上的零件，或用下面的按鈕換零件。', panel: '點燈開或關，點拉桿往上或往下，點轉盤轉一格。', plan: '點卡片放到上面的時間，再點一次拿回來。', crew: '點外星人選起來，再點一次取消。亮的圖案是會做的事。', rover: '用方向按鈕（鍵盤方向鍵也可以）開月球車，開到東西上就會撿起來。', tubes: '點管子的高度，或用下面的按鈕加減。', talk: '選一句最適合的回答，再按確定。', stargate: '點字母水晶拼出單字。也可以用鍵盤打字。',
    wires: '先點一條電線，再點牆上的插座。點已經接好的插座可以拔掉。', date: '點牌子的上半是加、下半是減，也可以用下面的按鈕。', start: '照 1、2、3 的順序，每一條規則按一個按鈕。', pens: '先點一隻恐龍，再點牠睡覺的地方。左邊是河，中間是樹，右邊是岩石。', eggs: '點蛋放到窩裡，會從左邊的窩開始放；再點一次拿回來。', river: '每一排踩一塊石頭，再點一次可以取消。1 是最靠近你的那一排。', halves: '點下面的石板，會從第 1 句開始接；再點一次拿回來。', bag: '點東西選起來，再點一次放回去。', dinogate: '點字母化石拼出單字。也可以用鍵盤打字。',
    flags: '點國旗掛上去，會從左邊的國家開始掛；再點一次拿下來。', announce: '點牌子的上半是加、下半是減，也可以用下面的按鈕。', metro: '從星星出發，照 1、2、3 的順序點下車的車站。黑色大圓圈可以換車。', names: '點名牌，會從左邊的旅客開始放；再點一次拿回來。', signs: '點告示牌，會從第 1 句開始放；再點一次拿回來。', journey: '照順序點景點，再點一次最後一個可以取消。', chat: '點左邊的句子，會從第 1 格開始放；再點一次拿回來。', flights: '照 1、2、3 的順序點看板上的航班，再點一次可以取消。', skygate: '點字母拼出單字。也可以用鍵盤打字。',
    timetable: '點科目卡，會先放星期一上午，再放星期一下午，接著是星期二；再點一次拿回來。', spell: '照順序點圖案，可以重複點。點下面的小圖案可以拿掉最後一個。', habits: '點星星，或用下面的按鈕加減。', flyers: '照 1、2、3 的順序點選手的卡片，再點一次最後一個可以取消。', hoops: '每個圈圈有上、中、下三個圓圈，點一個，星星就是要飛的地方。', match: '點數字的上半是加、下半是減，也可以用下面的按鈕。', mail: '點單字，會從第 1 句開始放；再點一次拿回來。', floors: '點房間，會從 1 樓開始往上放；再點一次拿回來。', cloudgate: '點字母拼出單字。也可以用鍵盤打字。',
    orders: '點貨品，會從第 1 位客人開始放；再點一次拿回來。', stir: '每一排點一個數字：溫度、時間、糖。', chocobar: '先點右邊的口味，再點巧克力的格子。同一格再點一次可以拿掉。', town: '點房子，會從北邊的左邊開始放（1～3 是北邊，4～6 是南邊）；再點一次拿回來。', shopwin: '對的點 T，錯的點 F。', scale: '點數字的上半是加、下半是減，也可以用下面的按鈕。', invite: '讀完信，每一題點一個答案。', seats: '點客人，會從 1 號座位開始放；再點一次拿回來。', candygate: '點字母拼出單字。也可以用鍵盤打字。',
    patients: '點動物，會從第 1 句開始放；再點一次拿回來。', dose: '每一排點一個：幾顆藥、一天幾次、配什麼。', fever: '在每一天的那一欄，點對的溫度；點錯了就再點別的溫度。', riddle: '照句子的順序點動物，再點一次可以取消最後一個。', askme: '先看回答，再選問句的開頭。', family: '點名字，會從最上面的奶奶開始放，再來是中間、最下面（左到右）；再點一次拿回來。', feel: '點心情的字，會從第 1 句開始放；再點一次拿回來。', search: '右邊亮起來的是現在要找的動物，點地圖上的格子放好；要改就先點那隻動物。', wildgate: '點字母拼出單字。也可以用鍵盤打字。', years: '點畫，會從最舊的位置開始放；再點一次拿回來。', witness: '每一排點一個：帽子、眼睛、脖子。', checked: '點東西打勾，再點一次取消。沒檢查的不要打勾。', alibi: '先點右邊的人，再點左邊的房間。', interview: '每一題選一個，句子才會對。', logic: '點格子換答案，一直點會換下一個。', safe: '點字母，會從第 1 句開始放；再點一次拿回來。', restore: '點星星、小鳥、魚換數量，點小船換顏色，點船上的動物換一隻。', artgate: '點字母拼出單字。也可以用鍵盤打字。' };
  const PART = ['頭', '眼睛', '身體', '腳'], TUBE = ['紅', '藍', '綠', '黃'];
  const lineHtml = (c, l, i) => { const no = c.who ? `<i class="no">${i + 1}</i>` : ''; return l ? `<li>${no}${words(no ? l.replace(/^\d\. /, '') : l)}</li>` : `<li class="lock">${no}🔒 ${Team.face(c.who[i])}<span>在 <b>${esc(Team.name(c.who[i]))}</b> 那裡，問問看</span></li>`; };
  function clueHtml() {
    const p = G.run.puz[pid], c = p.clue; let body = '';
    if (c.title) body += `<p class="en ttl">${words(c.title)}</p>`;
    if (c.lines) body += `<ul class="en">${c.lines.map((l, i) => lineHtml(c, l, i)).join('')}</ul>`; else if (c.text && !EARS.includes(pid)) body += `<p class="en one">${words(c.text)}</p>`;
    if (STEPS.includes(pid)) body = `<p class="stp">第 ${Math.min(3, p.step + 1)}／3 ${UNIT[pid] || '個目標'}</p>` + body;
    if (c.states) body = body.replace('en one', 'en one diary') + `<ol class="en sts">${c.states.map((t, i) => `<li>${words(t)}${c.opts ? `<div class="op">${c.opts[i].map((o, j) => `<span><b>${'ABC'[j]}</b> ${words(o)}</span>`).join('')}</div>` : ''}</li>`).join('')}</ol>`;
    return body;
  }
  const dialNames = () => pid === 'tubes' ? TUBE.map(n => n + '色') : pid === 'habits' ? G.run.puz.habits.clue.cast.map(n => n[0].toUpperCase() + n.slice(1)) : pid === 'match' ? ['星・上', '星・下', '月・上', '月・下'] : pid === 'scale' ? G.run.puz.scale.clue.kinds.map(n => n[0].toUpperCase() + n.slice(1)) : [1, 2, 3].map(n => (pid === 'tank' ? '貝殼 ' : '石環 ') + n);
  function panelHtml() {
    const p = G.run.puz[pid];

    let body = `<div id="clue">${clueHtml()}</div>`;
    if (pid === 'teapot') body += '<div class="row"><button class="btn" id="hear">🫖 聽茶壺說</button><button class="btn ghost" id="see">看中文意思</button></div><p class="one" id="seen" hidden></p>';
    if (pid === 'telescope') body += '<div class="aim" id="aim"></div><div class="hands"><span>方向</span><button data-d="-1" aria-label="往左轉">↶ 左轉</button><button data-d="1" aria-label="往右轉">右轉 ↷</button><span>高度</span><button data-h="-10">−10</button><button data-h="10">＋10</button></div>';
    if (pid === 'wheel') body += '<div class="row"><button class="btn" id="hear">📯 聽傳聲筒</button><button class="btn ghost" id="see">看英文字</button></div><p class="en one" id="seen" hidden></p><div class="aim" id="aim"></div><div class="hands two"><button data-w="L">↶ 往左轉</button><button data-w="R">往右轉 ↷</button></div>';
    if (pid === 'robot') body += `<div class="row"><button class="btn" id="hear">🤖 聽描述</button><button class="btn ghost" id="see">看英文字</button></div><p class="en one" id="seen" hidden></p><div class="hands four">${PART.map((n, i) => `<div><button data-i="${i}" data-v="-1" aria-label="上一種${n}">◀</button><span>${n}</span><button data-i="${i}" data-v="1" aria-label="下一種${n}">▶</button></div>`).join('')}</div>`;
    if (pid === 'date') body += '<div class="row"><button class="btn" id="hear">📻 聽日期</button><button class="btn ghost" id="see">看英文字</button></div><p class="en one" id="seen" hidden></p><div class="hands day5"><span>月</span><button class="w2" data-m="-1" aria-label="上一個月">−1</button><button class="w2" data-m="1" aria-label="下一個月">＋1</button><span>日</span><button data-d="-5">−5</button><button data-d="-1">−1</button><button data-d="1">＋1</button><button data-d="5">＋5</button></div>';
    if (pid === 'announce') body += `<div class="row"><button class="btn" id="hear">📢 聽廣播</button><button class="btn ghost" id="see">看英文字</button></div><p class="en one" id="seen" hidden></p><div class="hands four">${['城市', '月台', '小時', '分鐘'].map((n, i) => `<div><button data-i="${i}" data-v="-1" aria-label="${n}往前">◀</button><span>${n}</span><button data-i="${i}" data-v="1" aria-label="${n}往後">▶</button></div>`).join('')}</div>`;
    if (pid === 'spell') body += '<div class="row"><button class="btn" id="hear">🪄 聽咒語</button><button class="btn ghost" id="see">看英文字</button></div><p class="en one" id="seen" hidden></p><div class="row"><button class="btn ghost small" id="bk">↶ 退一步</button></div>';
    if (pid === 'stir') body += '<div class="row"><button class="btn" id="hear">🍫 聽巧克力機</button><button class="btn ghost" id="see">看英文字</button></div><p class="en one" id="seen" hidden></p>';
    if (pid === 'witness') body += '<div class="row"><button class="btn" id="hear">☎️ 聽目擊者說</button><button class="btn ghost" id="see">看英文字</button></div><p class="en one" id="seen" hidden></p>';
    if (pid === 'dose') body += '<div class="row"><button class="btn" id="hear">☎️ 聽醫生說</button><button class="btn ghost" id="see">看英文字</button></div><p class="en one" id="seen" hidden></p>';
    if (pid === 'start') body += '<div class="row"><button class="btn ghost small" id="bk">↶ 退一步</button></div>';
    if (pid === 'rover') body += '<div class="aim" id="aim"></div><div class="hands go4"><button data-k="U" aria-label="往上">▲</button><button data-k="L" aria-label="往左">◀</button><button data-k="D" aria-label="往下">▼</button><button data-k="R" aria-label="往右">▶</button><button data-k="B" aria-label="退一步">↶ 退一步</button></div>';
    if (pid === 'talk') body += `<div class="row hr"><button class="btn small" id="hear">🔊 再聽一次</button></div><div class="ans3">${p.clue.opts.map((t, i) => `<button data-i="${i}">${esc(t)}</button>`).join('')}</div>`;
    if (DIAL.includes(pid)) body += `<div class="hands dial${dialNames().length > 3 ? ' d4' : ''}">${dialNames().map((n, i) => `<div><span>${n}</span><button data-i="${i}" data-v="-1" aria-label="第 ${i + 1} 個減一">−</button><button data-i="${i}" data-v="1" aria-label="第 ${i + 1} 個加一">＋</button></div>`).join('')}</div>`;
    if (pid === 'crystal') body += `<div class="row"><button class="btn" id="hear">🔮 聽水晶球</button><button class="btn ghost" id="see">看英文字</button></div><p class="en one" id="seen" hidden></p><div class="disp" id="disp"></div><div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '⌫', 0].map(n => `<button data-n="${n}">${n}</button>`).join('')}</div>`;
    if (pid === 'potion' || pid === 'coins') body += '<div id="chips"></div>';
    if (pid === 'clock') body += '<div class="hands"><span>時針</span><button data-m="-60">−1</button><button data-m="60">＋1</button><span>分針</span><button data-m="-5">−5</button><button data-m="5">＋5</button></div>';
    return `<header><b>${esc(p.name)}</b><button class="x" id="p-x" aria-label="離開">✕</button></header><div class="sc">${body}<p class="how">${HOW[pid]}</p></div><footer>${!EARS.includes(pid) && pid !== 'talk' && Snd.canRead() ? '<button class="btn ghost small" id="p-rd" title="念給我聽">🔊</button>' : ''}${!STEPS.includes(pid) && pid !== 'crystal' ? '<button class="btn ghost small" id="p-re">↺ 重來</button>' : ''}<button class="btn go" id="p-ok" ${STEPS.includes(pid) && pid !== 'talk' || DIAL.includes(pid) || pid === 'potion' ? '' : 'disabled'}>${pid === 'potion' ? '🥄 攪拌' : pid === 'coins' ? '🪙 付錢' : '✔ 確定'}</button></footer>`;
  }
  function drawPanel() {
    const el = $('#panel'), p = G.run.puz[pid]; el.innerHTML = panelHtml(); el.className = 'pp p-' + pid; el.hidden = false; $('#p-x').onclick = leave; $('#p-ok').onclick = submit; const c = p.clue, rd = $('#p-rd'), re = $('#p-re'); if (rd) rd.onclick = () => { const c = G.run.puz[pid].clue; Snd.read((c.title ? c.title + ' ' : '') + (c.lines || [c.text]).filter(Boolean).join(' ') + (c.states ? ' ' + c.states.join(' ') : '')); }; if (re) re.onclick = () => { if (!G.busy && ctl) ctl.reset(); };
    if (pid === 'crystal') { $('#hear').onclick = G.listen; $('#see').onclick = () => { $('#seen').hidden = false; $('#seen').innerHTML = words(c.text); lay(); }; el.querySelector('.pad').onclick = e => { const b = e.target.closest('[data-n]'); if (b) digit(b.dataset.n); }; disp(); }
    if (pid === 'wheel') { $('#hear').onclick = G.listen; $('#see').onclick = () => { $('#seen').hidden = false; $('#seen').innerHTML = words(c.text); lay(); }; el.querySelector('.hands').onclick = e => { const b = e.target.closest('[data-w]'); if (b && !G.busy) Rooms.wheel.turn(b.dataset.w); }; }
    if (pid === 'robot') { $('#hear').onclick = G.listen; $('#see').onclick = () => { $('#seen').hidden = false; $('#seen').innerHTML = words(c.text); lay(); }; el.querySelector('.four').onclick = e => { const b = e.target.closest('button'); if (b && !G.busy) Rooms.robot.turn(+b.dataset.i, +b.dataset.v); }; }
    if (pid === 'date') { $('#hear').onclick = G.listen; $('#see').onclick = () => { $('#seen').hidden = false; $('#seen').innerHTML = words(c.text); lay(); }; el.querySelector('.day5').onclick = e => { const b = e.target.closest('button'); if (b && !G.busy) b.dataset.m ? Rooms.date.add('m', +b.dataset.m) : Rooms.date.add('d', +b.dataset.d); }; }
    if (pid === 'announce') { $('#hear').onclick = G.listen; $('#see').onclick = () => { $('#seen').hidden = false; $('#seen').innerHTML = words(c.text); lay(); }; el.querySelector('.four').onclick = e => { const b = e.target.closest('button'); if (b && !G.busy) Rooms.announce.add(+b.dataset.i, +b.dataset.v); }; }
    if (pid === 'spell') { $('#hear').onclick = G.listen; $('#see').onclick = () => { $('#seen').hidden = false; $('#seen').innerHTML = words(c.text); lay(); }; $('#bk').onclick = () => Rooms.spell.back(); }
    if (pid === 'stir' || pid === 'dose' || pid === 'witness') { $('#hear').onclick = G.listen; $('#see').onclick = () => { $('#seen').hidden = false; $('#seen').innerHTML = words(c.text); lay(); }; }
    if (pid === 'start') $('#bk').onclick = () => { if (!G.busy) Rooms.start.back(); };
    if (pid === 'rover') el.querySelector('.go4').onclick = e => { const b = e.target.closest('button'); if (b && !G.busy) b.dataset.k === 'B' ? Rooms.rover.back() : Rooms.rover.go(b.dataset.k); };
    if (pid === 'talk') { $('#hear').onclick = G.listen; el.querySelector('.ans3').onclick = e => { const b = e.target.closest('button'); if (!b || G.busy) return; Rooms.talk.v = c.opts[+b.dataset.i]; Snd.fx('click'); el.querySelectorAll('.ans3 button').forEach(x => x.classList.toggle('on', x === b)); G.canSubmit(true); }; }
    if (DIAL.includes(pid)) el.querySelector('.dial').onclick = e => { const b = e.target.closest('button'); if (b && !G.busy) Rooms.dial.add(+b.dataset.i, +b.dataset.v); };
    if (pid === 'teapot') { $('#hear').onclick = G.listen; $('#see').onclick = () => { $('#seen').hidden = false; $('#seen').textContent = c.text; lay(); }; }
    if (pid === 'telescope') { el.querySelector('.hands').onclick = e => { const b = e.target.closest('button'); if (b && !G.busy) Rooms.scope.turn(+b.dataset.d || 0, +b.dataset.h || 0); }; Rooms.scope && Rooms.scope.show(); }
    if (pid === 'clock') el.querySelector('.hands').onclick = e => { const b = e.target.closest('[data-m]'); if (b && !G.busy) Rooms.clock.add(+b.dataset.m); };
  }
  function lay() { const el = $('#panel'); if (el.hidden) return; const r = el.getBoundingClientRect(), side = innerWidth > innerHeight * 1.05; World.setPanel(side ? { l: r.right, t: 58 } : { b: innerHeight - r.top, t: 58 }); }
  addEventListener('resize', () => setTimeout(lay, 60));
  function panelOff() { $('#panel').hidden = true; pid = ''; ctl = null; Rooms.setCur(null); document.body.classList.remove('solving'); const o = $('#pop'); o && o.remove(); }
  G.close = async (id, cam, make) => { if (G.busy) return; G.busy = true; pid = id; Rooms.setCur(id); codeS = ''; document.body.classList.add('solving'); drawPanel(); lay(); await World.closeup(cam); ctl = make() || {}; G.busy = false; if (EARS.includes(id) || id === 'talk') G.listen(); };
  async function leave() { if (G.busy || !pid) return; G.busy = true; Snd.hush(); ctl && ctl.leave && ctl.leave(); panelOff(); await World.back(); G.busy = false; next(); }
  G.ctl = () => ctl;
  G.canSubmit = v => { const b = $('#p-ok'); if (b) b.disabled = !v; };
  G.listen = () => { Snd.say([].concat(G.run.puz[pid].clue.say), pid === 'teapot' ? 420 : pid === 'robot' ? 350 : 160); if (!Snd.on() && pid !== 'talk') CB.toast(`聲音關掉了，可以按「${pid === 'teapot' ? '看中文意思' : '看英文字'}」`, 'err'); };
  G.code = () => codeS; G.codeClear = () => { codeS = ''; disp(); };
  function digit(n) { if (G.busy) return; if (n === '⌫') codeS = codeS.slice(0, -1); else if (codeS.length < 4) codeS += n; Snd.fx('tick'); disp(); }
  function disp() { const d = $('#disp'); if (d) d.textContent = (codeS + '––––').slice(0, 4).split('').join(' '); Rooms.code && Rooms.code(codeS); G.canSubmit(codeS.length === 4); }
  G.pot = (pot, take) => { const el = $('#chips'); if (!el) return; const k = Object.keys(pot); el.innerHTML = k.length ? k.map(i => `<button data-i="${i}" title="拿掉一個">${art(i)}<b>${pot[i]}</b></button>`).join('') : '<small>大釜裡還沒有材料</small>'; el.onclick = e => { const b = e.target.closest('[data-i]'); if (b && !G.busy) { take(b.dataset.i); } }; G.canSubmit(k.length > 0); };
  G.coins = (own, take) => { const el = $('#chips'); if (!el) return; const k = Object.keys(own), t = k.reduce((a, v) => a + v * own[v], 0); el.innerHTML = (k.length ? k.map(v => `<button class="coin" data-i="${v}" title="拿回一個"><span>${v}</span><b>${own[v]}</b></button>`).join('') : '<small>還沒有放硬幣</small>') + `<strong class="tot">共 ${t} 元</strong>`; el.onclick = e => { const b = e.target.closest('[data-i]'); if (b && !G.busy) take(b.dataset.i); }; G.canSubmit(t > 0); };
  G.aim = t => { const e = $('#aim'); if (e) e.textContent = t; };
  async function submit() {
    if (G.busy || !ctl) return; const c = ctl, id = pid, r = await G.solve(id, c.value()); if (!r) return; G.busy = true;
    if (!r.right) { await (c.wrong && c.wrong()); G.busy = false; if (!STEPS.includes(id) && id !== 'start' && id !== 'metro' && id !== 'spell') G.canSubmit(!!c.slots); return; }
    if (!r.solved) { c.step && c.step(); G.busy = false; drawPanel(); lay(); CB.toast(id === 'clock' ? '答對了！看下一個時間' : id === 'cats' ? '找到了！再找下一座' : id === 'talk' ? '答得好！聽下一句' : '對準了！找下一個目標'); return; }
    panelOff(); document.body.classList.add('solving'); try { await c.right(); } catch (e) { console.error(e); } c.leave && c.leave(); document.body.classList.remove('solving');
    if (r.end) { G.busy = false; return ending(r.end); } await World.back(); G.busy = false; reward(r);
  }
  G.solve = async (p, ans) => { const b = G.busy; G.busy = true; const r = await act({ kind: 'solve', p, ans, step: G.run.puz[p].step }); G.busy = b; if (!r) return null; if (r.right) { Snd.fx('good'); if (r.solved === 'find') setTimeout(() => reward(r), 900); } else { Snd.fx('bad'); if (pid) CB.toast(['再想想看，還差一點！', '不對喔，再讀一次線索。', '不急，慢慢來，再試一次！'][Math.random() * 3 | 0], 'err'); } return r; };
  const GET = { matches: 'matches', lens: 'magnifying glass', recipe: 'recipe', spoon: 'silver spoon', potion: 'magic potion', gear: 'gear', rune: 'rune stone', can: 'watering can', firefly: 'firefly lantern', purse: 'bag of coins', list: 'shopping list', key: 'silver key', chart: 'star chart', crystal: 'star crystal', compass: 'golden compass', medal: "captain's medal", pearl: 'glowing pearl', trident: 'golden trident', sunkey: 'sun key', scarab: 'scarab', crown: "pharaoh's crown", keycard: 'star key card', wrench: 'silver wrench', battery: 'battery', moonmap: 'moon map', antenna: 'antenna', cube: 'energy cube', badge: 'friendship badge', timegear: 'time gear', ticket: 'time ticket', dinowhistle: 'dinosaur whistle', dinoegg: 'dinosaur egg', torch: 'torch', firestone: 'fire stone', fossil: 'fossil', passport: 'passport', railpass: 'train pass', fan: 'folding fan', spice: 'bag of spice', suitcase: 'suitcase', headset: 'headset', boarding: 'boarding pass', wand: 'magic wand', spellbook: 'spell book', goldfeather: 'golden feather', cloudball: 'cloud ball', trophy: 'trophy', schoolbadge: 'school badge', towerkey: 'tower key', goldticket: 'golden ticket', ladle: 'chocolate ladle', candycane: 'candy cane', gingerkey: 'gingerbread key', birthdaycake: 'birthday cake', sugarcrown: 'candy crown', lollikey: 'lollipop key', stethoscope: 'stethoscope', thermometer: 'thermometer', binoculars: 'binoculars', jeepkey: 'jeep key', familyphoto: 'family photo', rangerbadge: 'ranger badge', nightlantern: 'night lantern', goldframe: 'golden frame', sketch: 'sketch', casebook: 'notebook', recorder: 'voice recorder', blackmask: 'black mask', moonkey: 'moon key', paintbrush: 'paintbrush' };
  function reward(r) { const it = r.item && G.run.items.find(i => i.id === r.item); Snd.fx('magic'); if (!it && !r.letter) return next(); show(`<div class="get">${it ? art(it.id, 'pop') : ''}${r.letter ? `<b class="rl">${esc(r.letter)}</b>` : ''}</div><p class="big">${it ? `拿到<b>${esc(it.name)}</b> <i>${GET[it.id]}</i>` : ''}${it && r.letter ? '<br>' : ''}${r.letter ? `找到字母 <b>${esc(r.letter)}</b>` : ''}</p>${r.letter ? `<p>字母要留到最後${CHAP[G.run.ch].word}。</p>` : ''}<div class="row"><button class="btn" data-x data-focus>繼續</button></div>`, 'small', next); }
  G.star = async i => { const r = await act({ kind: 'star', i }); if (!r) return null; const s = r.run.stars[i]; Snd.fx('star'); setTimeout(() => { Snd.word(s.w); show(`<div class="get">${art('butterfly', 'pop')}</div><p class="card"><b>${esc(s.w)}</b><span>${esc(s.zh)}</span></p><p class="en">${words(s.clue)}</p><div class="row"><button class="btn ghost" id="again">🔊 再聽一次</button><button class="btn" data-x data-focus>＋20 分</button></div>`, 'small'); $('#again').onclick = () => Snd.word(s.w); }, 700); return r; };

  /* ---------- 提示、筆記、選單 ---------- */
  function hintBox() {
    const id = pid || openP().find(p => G.run.puz[p].room === Rooms.room) || openP()[0]; if (!id || !G.run.hints_on) return; const p = G.run.puz[id], COST = [10, 15, 25], left = G.run.hint_left, more = p.hint < G.run.hint_top && left !== 0;
    const tip = left === 0 ? '這一局的提示用完了。再讀一次線索，看不懂的字可以點一下查中文。' : p.hint >= G.run.hint_top ? (p.hint < 3 ? '這一題的提示都看完了，再想想看！' : '') : left === null ? '' : `${G.run.team ? '全隊' : '這一局'}還可以用 ${left} 次提示。`;
    show(`${art(p.hint >= 3 ? 'owl_kind' : 'owl_think', 'side')}<div><h2>${esc(p.name)}的提示</h2>${p.hints.length ? `<ol class="hs">${p.hints.map(h => `<li>${esc(h)}</li>`).join('')}</ol>` : `<p>${esc(TIP[id])}</p>`}${tip ? `<p class="hl"><b>${tip}</b></p>` : ''}</div><div class="row"><button class="btn ghost" data-x>${p.hint ? '知道了' : '我自己想'}</button>${more ? `<button class="btn" id="more">${['看解題方向', '看關鍵中文', '直接看答案'][p.hint]}（−${COST[p.hint]} 分）</button>` : ''}</div>`, 'owlbox');
    const m = $('#more'); if (m) m.onclick = async () => { m.disabled = true; if (await act({ kind: 'hint', p: id })) hintBox(); };
  }
  function notebook() {
    const r = G.run, l = r.order.filter(p => r.puz[p].clue && (r.puz[p].done || p !== 'find' || G.read.find)), looks = Object.entries(r.looks), st = r.stars.filter(s => s.got);
    show(`<h2>📔 探險筆記</h2><div class="nb"><div><h3>線索</h3>${l.map(p => { const q = r.puz[p], c = q.clue; return `<div class="cl ${q.done ? 'ok' : ''}"><b>${q.done ? '✔ ' : ''}${esc(q.name)}</b>${(c.lines || c.states && [c.text, ...c.states] || [p === 'crystal' ? '🔮 聽水晶球說的數字' : p === 'teapot' ? '🫖 聽茶壺說的單字' : p === 'wheel' ? '📯 聽傳聲筒說的話' : p === 'robot' ? '🤖 聽機器人的描述' : c.text || (c.tiles || []).join(' / ')]).map((t, i) => t === null ? `<p class="lock">🔒 在 ${esc(Team.name(c.who[i]))} 那裡</p>` : `<p class="en">${/[\u4e00-\u9fff]/.test(t) ? esc(t) : words(t)}</p>`).join('')}</div>`; }).join('') || '<p>還沒有找到線索。</p>'}</div>
      <div><h3>紙蝴蝶單字 ${st.length}／${r.stars.length}</h3>${st.map(s => `<p class="vw"><button class="w" data-w="${esc(s.w)}">${esc(s.w)}</button> ${esc(s.zh)}</p>`).join('') || '<p>房間裡藏著會發光的紙蝴蝶。</p>'}<h3>查過的字</h3>${looks.map(([w, z]) => `<p class="vw"><button class="w" data-w="${esc(w)}">${esc(w)}</button> ${esc(z)}</p>`).join('') || '<p>還沒有查過字典。</p>'}</div></div><div class="row"><button class="btn" data-x data-focus>關閉</button></div>`, 'wide');
  }
  function menu() {
    const r = G.run, max = r.room, d = show(`<h2>選單</h2><p class="lbl">到哪一間房間？</p><div class="rooms">${ROOM.map((n, i) => (i / 3 | 0) !== r.ch ? '' : `<button data-r="${i}" class="${i === Rooms.room ? 'on' : ''}" ${i > max ? 'disabled' : ''}>${i > max ? '🔒 ' : ''}${n}</button>`).join('')}</div>
      <div class="opts"><button id="o-s">${Snd.on() ? '🔊 音效、語音：開' : '🔇 音效、語音：關'}</button><button id="o-m">${Snd.musicOn() ? '🎵 音樂：開' : '🎵 音樂：關'}</button>${document.fullscreenEnabled ? '<button id="o-f">⛶ 全螢幕</button>' : ''}<button id="o-l">🚪 回大廳（${r.team ? '隊友可以繼續玩' : '進度會保留'}）</button></div><div class="row"><button class="btn" data-x data-focus>繼續玩</button></div>`, 'small');
    d.querySelector('.rooms').onclick = e => { const b = e.target.closest('[data-r]'); if (b && +b.dataset.r !== Rooms.room) { hide(); G.enter(+b.dataset.r); } }; $('#o-s').onclick = () => { Snd.toggle('sfx'); menu(); }; $('#o-m').onclick = () => { Snd.toggle('music'); menu(); }; const f = $('#o-f'); if (f) f.onclick = () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => { }); hide(); }; $('#o-l').onclick = lobby;
  }
  const guard = f => () => { if (page === 'game' && !G.busy) f(); };
  $('#b-hint').onclick = guard(hintBox); $('#b-book').onclick = guard(notebook); $('#b-menu').onclick = guard(async () => { if (pid) await leave(); menu(); });
  World.onKey = e => {
    if (page !== 'game') return false; if (!modal.hidden) { if (e.key === 'Escape' && !$('.must')) { hide(); return true; } return false; } if (G.busy) return true;
    if (e.key === 'Escape') { pid ? leave() : menu(); return true; }
    if (pid) { if (e.key === 'Enter' && !(e.target.closest && e.target.closest('button'))) { const b = $('#p-ok'); if (b && !b.disabled) submit(); return true; } if (e.key === 'Backspace' && pid === 'coins') return true; if (pid === 'rover' && /^Arrow/.test(e.key)) { Rooms.rover.go(e.key[5]); return true; } if (pid === 'crystal' && /^\d$/.test(e.key)) { digit(e.key); return true; } if (e.key === 'Backspace') { if (pid === 'crystal') digit('⌫'); else ctl && ctl.back && ctl.back(); return true; } if (ctl && ctl.key && /^[a-z]$/i.test(e.key) && !e.ctrlKey) { ctl.key(e.key); return true; } return false; }
    if (e.code === 'KeyH') { hintBox(); return true; } if (e.code === 'KeyN') { notebook(); return true; } return false;
  };

  /* ---------- 搖桿 ---------- */
  const joy = $('#joy'); let jid = null; const jm = e => { const r = joy.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } joy.firstElementChild.style.transform = `translate(${x * R * .55}px, ${y * R * .55}px)`; World.joy(Math.abs(x) < .12 ? 0 : x, Math.abs(y) < .12 ? 0 : y); };
  joy.addEventListener('pointerdown', e => { e.preventDefault(); World.touched(); jid = e.pointerId; joy.setPointerCapture(jid); jm(e); }); joy.addEventListener('pointermove', e => { if (e.pointerId === jid) jm(e); }); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => joy.addEventListener(n, () => { jid = null; joy.firstElementChild.style.transform = ''; World.joy(0, 0); }));
  addEventListener('pointerdown', e => { idle = performance.now(); if (e.pointerType === 'touch' && !touch) { touch = true; $('#hud').classList.add('tc'); if (page === 'game') joy.hidden = false; } }, true); addEventListener('keydown', () => { idle = performance.now(); }, true); World.touched = () => { idle = performance.now(); };
  document.addEventListener('contextmenu', e => { if (e.target.closest('canvas, #joy')) e.preventDefault(); });

  /* ---------- 成績 ---------- */
  function ending(e) {
    page = 'end'; tab = G.run.lv - 1; $('#fade').className = 'on white'; Snd.fx('win'); setTimeout(() => Snd.say([CHAP[G.run.ch].end]), 900); G.busy = false;
    setTimeout(() => { World.start(false); $('#cv').hidden = $('#hud').hidden = true; $('#fade').className = ''; app.innerHTML = `<section class="title end ch${G.run.ch}"><div class="head"><h1>${CHAP[G.run.ch].win}</h1><p>${esc(lb ? lb.chapters[G.run.ch].name : '')}・${LV[G.run.lv - 1]}</p></div><div class="lob"><div class="paper sum"><div class="num0"><b>${e.score}</b> 分</div>${e.team.length ? `<p class="cop">👥 ${e.team.map(esc).join('、')}</p>` : ''}<p>${e.team.length === 1 ? '只剩一個人，不列入合作排行榜' : e.new ? `🎉 刷新${e.team.length ? '這一隊' : '個人'}最佳！` : `${e.team.length ? '這一隊' : '個人'}最佳 ${e.best} 分`}${e.team.length === 1 ? '' : ''}</p>
      <table><tr><td>解謎、紙蝴蝶</td><td>${e.base}</td></tr><tr><td>時間 ${mmss(e.sec)}</td><td>＋${e.time_pt}</td></tr><tr><td>答錯 ${e.wrong} 次・提示 ${e.hints} 次・紙蝴蝶 ${e.stars}／${e.star_n}</td><td></td></tr></table><div class="bdg">${e.badges.map(b => `<span>${art('bd_' + b)}<small>${BADGE[b]}</small></span>`).join('')}</div><div class="row"><button class="btn ghost" id="lob">回大廳</button>${e.team.length ? '' : '<button class="btn" id="re">再玩一次</button>'}</div></div>
      <div class="paper rev"><h2>複習一下</h2>${e.review.map(v => `<div class="cl ${v.wrong || v.hint ? '' : 'ok'}"><b>${v.wrong || v.hint ? '' : '✔ '}${esc(v.name)}</b>${v.wrong ? `<small>答錯 ${v.wrong} 次</small>` : ''}${v.hint ? `<small>提示 ${v.hint} 次</small>` : ''}${v.clue.map(c => `<p class="en">${esc(c)}</p>`).join('')}<p class="ans">${esc(v.ans)}</p></div>`).join('')}${e.words.length ? `<h2>這次收集的單字</h2>${e.words.map(w => `<p class="vw"><b>${esc(w.w)}</b> ${esc(w.zh)}</p>`).join('')}` : ''}</div></div></section>`; const lv = G.run.lv, ch = G.run.ch; $('#lob').onclick = lobby; if ($('#re')) $('#re').onclick = async () => { try { play((await CB.api('/api/start', { lv, ch })).run); } catch (x) { CB.toast(x.message, 'err'); lobby(); } }; }, 1500);
  }

  /* ---------- 公用平板：很久沒動就換人（進度會保留） ---------- */
  setInterval(() => { const s = (performance.now() - idle) / 1000; return; if (!$('#idle')) { hide(); show('<p class="big must">還在嗎？</p><p id="idle"></p><div class="row"><button class="btn" data-x data-focus>我還在！</button></div>', 'small'); } if (s < 241.2) idle = performance.now() - 241200; const left = Math.ceil(256 - s); $('#idle').textContent = `${Math.max(0, left)} 秒後會自動換人，進度會保留。`; if (left <= 0) logout(); }, 1000);

  (async () => {
    let su; try { su = await CB.api('/api/setup'); } catch (e) { app.innerHTML = '<section class="title"><div class="paper stop">載入失敗，請重新整理。</div></section>'; return; }
    const q = new URLSearchParams(location.search), d = { grade: +q.get('g'), cls: +q.get('c'), seat: +q.get('s'), name: q.get('n') || '' };
    if (d.grade && d.cls && d.seat) { history.replaceState(null, '', location.pathname); const me = su.student; if (me && me.cls === `${d.grade}${String(d.cls).padStart(2, '0')}` && me.seat === d.seat) stu = me; else try { await login(d); } catch (e) { CB.toast(e.message, 'err'); } }
    stu = stu || su.student; stu ? lobby() : enter(su);
  })();
})();
