/* 教師互動教具 50 — 共用程式
 * 每個工具頁：<script src="../assets/tools.js"></script><script src="../assets/common.js"></script>
 * 然後呼叫 TK.init({id:'01', help:'說明', roster:true, onImport(){...}})
 * 資料一律存在 localStorage，鍵名以 "tk50." 開頭：
 *   （tk50.roster 另有 groups：{班級:{n:組數, names:[組名], of:{座號:第幾組(0起)}}}＝班級分組，小組加分榜、角色分配、互評共用）
 *   （tk50.roster 另有 layout：{班級:{座號:[x%,y%]}}＝座位配置，在 tools/座位配置.html 拖曳設定）
 *   tk50.roster      共用班級名單 {cur:'班級', classes:{班級:['1 王小明','2 李小華','4 陳大同',...]}}（可跳號；舊版只存姓名也相容）
 *   tk50.t<編號>@<班級>  各工具自己的資料，依「上課班級」分開存（班級無關的工具 shared:true 存 tk50.t<編號>）
 */
(function () {
  'use strict';
  const PREFIX = 'tk50.';
  const TK = {};
  window.TK = TK;

  /* ---------- 小工具 ---------- */
  TK.$ = (s, el) => (el || document).querySelector(s);
  TK.$$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  TK.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  TK.rand = n => Math.floor(Math.random() * n);
  TK.shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = TK.rand(i + 1);[a[i], a[j]] = [a[j], a[i]]; } return a; };
  TK.pad = n => String(n).padStart(2, '0');
  TK.fmt = sec => { sec = Math.max(0, Math.round(sec)); const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60; return (h ? h + ':' + TK.pad(m) : m) + ':' + TK.pad(s); };
  TK.today = () => { const d = new Date(); return d.getFullYear() + '-' + TK.pad(d.getMonth() + 1) + '-' + TK.pad(d.getDate()); };
  TK.lines = t => String(t || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  TK.el = (tag, attrs, html) => { const e = document.createElement(tag); if (attrs) for (const k in attrs) { if (k === 'class') e.className = attrs[k]; else if (k.startsWith('on')) e.addEventListener(k.slice(2), attrs[k]); else e.setAttribute(k, attrs[k]); } if (html != null) e.innerHTML = html; return e; };

  /* ---------- 儲存 ---------- */
  TK.get = (key, def) => { try { const v = localStorage.getItem(PREFIX + key); return v == null ? def : JSON.parse(v); } catch (e) { return def; } };
  TK.set = (key, val) => { try { localStorage.setItem(PREFIX + key, JSON.stringify(val)); } catch (e) { TK.toast('⚠️ 無法儲存（瀏覽器空間已滿或被封鎖）'); } };
  /* 資料鍵：依上課班級分開。舊版（沒有班級）的資料第一次打開時搬到目前的上課班級。 */
  TK.cls = () => TK.rosterData().cur;
  TK.keyFor = (id, cls) => { const t = (window.TOOLS || []).find(x => x.id === id); return 't' + id + (t && t.shared ? '' : '@' + cls); };
  TK.state = def => {
    TK.skey = TK.keyFor(TK.id, TK.cls());
    let v = TK.get(TK.skey, null);
    if (v == null && TK.skey !== 't' + TK.id) { const old = TK.get('t' + TK.id, null); if (old != null) { v = old; TK.set(TK.skey, old); localStorage.removeItem(PREFIX + 't' + TK.id); } }
    TK.S = Object.assign(JSON.parse(JSON.stringify(def)), v || {}); return TK.S;
  };
  TK.save = () => TK.set(TK.skey || TK.keyFor(TK.id, TK.cls()), TK.S);
  TK.setClass = name => { const d = TK.rosterData(); if (!d.classes[name]) return false; d.cur = name; TK.rosterSave(d); return true; };
  TK.classPicker = () => {
    const d = TK.rosterData(), names = Object.keys(d.classes);
    const wk = TK.weekSuggest(), wkHtml = wk ? `<div class="pill" id="cpWeek" style="font-size:18px;margin-bottom:8px;background:${wk.same ? '#E8F5E9' : '#FFE0B2'}">🗓️ ${TK.weekText(wk)}${wk.same ? ' ✔' : wk.exists ? '' : '（名單裡找不到這班）'}</div>` : '';
    const dlg = TK.dialog('🏫 上課班級', `${wkHtml}<p class="muted">選好班級後，所有工具都讀這個班級的名單與資料。</p><div class="col">${names.map(n => { const c = TK.parseRoster(d.classes[n]).length; return `<button class="btn ${n === d.cur ? '' : 'w'}" data-cls="${TK.esc(n)}">${n === d.cur ? '✔ ' : ''}${TK.esc(n)}（${c ? c + ' 人' : '未輸入名單'}）</button>`; }).join('')}</div>
      <div class="row" style="margin-top:12px"><button class="btn sm o" id="cpEdit">👥 編輯名單／新增班級</button><button class="btn sm w" onclick="TK.closeDialog()">取消</button></div>`);
    dlg.addEventListener('click', e => { const b = e.target.closest('[data-cls]'); if (!b) return; const changed = b.dataset.cls !== TK.cls(); TK.setClass(b.dataset.cls); TK.closeDialog(); if (changed) location.reload(); });
    TK.$('#cpEdit', dlg).onclick = () => { TK.closeDialog(); TK.editRoster(); };
  };

  /* ---------- 共用名單 ---------- */
  TK.rosterData = () => TK.get('roster', { cur: '我的班級', classes: { '我的班級': [] } });
  TK.rosterSave = d => TK.set('roster', d);
  /* 名單每一行：「座號 姓名」「座號」（只有座號）或「姓名」（沒寫座號＝上一位的座號＋1）。
     座號可以跳號（例：沒有 5 號、17 號），各工具一律用 s.no 當座號。 */
  const SEAT_RE = /^\s*(\d{1,3})(?:\s*(?:號|[.、,，:：\t]|\s)\s*(.*))?$/;
  TK.parseRoster = lines => {
    const out = [], seen = new Set(); let last = 0;
    (lines || []).forEach(l => {
      l = String(l).trim(); if (!l) return;
      const m = l.match(SEAT_RE); let no, name;
      if (m) { no = +m[1]; name = (m[2] || '').trim(); } else { no = last + 1; name = l; }
      last = no; if (no < 1 || seen.has(no)) return; seen.add(no);
      out.push({ no, name: name || no + '號' });
    });
    return out.sort((a, b) => a.no - b.no);
  };
  TK.formatRoster = list => list.map(s => s.name === s.no + '號' ? String(s.no) : s.no + ' ' + s.name);
  /* 「1-30」「跳過 5,17,20-22」→ 座號陣列 */
  TK.seatRange = (from, to, skip) => {
    const sk = new Set(); String(skip || '').split(/[,，、\s]+/).filter(Boolean).forEach(p => {
      const r = p.match(/^(\d+)\s*[-~～－]\s*(\d+)$/); if (r) { for (let i = +r[1]; i <= +r[2]; i++) sk.add(i); } else if (/^\d+$/.test(p)) sk.add(+p);
    });
    const a = []; for (let i = Math.max(1, from | 0); i <= (to | 0) && a.length < 200; i++) if (!sk.has(i)) a.push(i); return a;
  };
  /* 把文字框裡的姓名依序配上座號（沒有姓名就只列座號），回傳新的文字 */
  TK.applySeats = (text, from, to, skip) => {
    const seats = TK.seatRange(from, to, skip); if (!seats.length) return { text, msg: '座號範圍不正確' };
    const names = TK.lines(text).map(l => { const m = l.match(SEAT_RE); return m ? (m[2] || '').trim() : l; });
    const hasName = names.some(Boolean);
    if (!hasName) return { text: seats.join('\n'), msg: '產生 ' + seats.length + ' 個座號' };
    const out = names.map((n, i) => { const no = i < seats.length ? seats[i] : seats[seats.length - 1] + (i - seats.length + 1); return no + (n ? ' ' + n : ''); });
    for (let i = names.length; i < seats.length; i++) out.push(String(seats[i]));
    const msg = names.length > seats.length ? `⚠️ 姓名 ${names.length} 人比座號 ${seats.length} 個多，多的人接在後面編號` : names.length < seats.length ? `姓名 ${names.length} 人，空著的座號 ${seats.length - names.length} 個只寫號碼` : `已配上 ${seats.length} 個座號`;
    return { text: out.join('\n'), msg };
  };
  TK.seatToolHTML = p => `<div class="row" style="margin:6px 0;font-size:18px"><span>座號從</span><input class="inp" type="number" id="${p}F" value="1" style="width:76px">
    <span>到</span><input class="inp" type="number" id="${p}T" value="30" style="width:76px"><span>跳過</span><input class="inp" id="${p}S" placeholder="例：5,17,20-22" style="width:170px">
    <button class="btn sm o" id="${p}Go" type="button">套用座號</button></div>`;
  TK.bindSeatTool = (root, p, txt, after) => {
    const nums = TK.parseRoster(TK.lines(txt.value)).map(s => s.no);
    if (nums.length) { TK.$('#' + p + 'T', root).value = Math.max(...nums); TK.$('#' + p + 'F', root).value = Math.min(...nums); }
    TK.$('#' + p + 'Go', root).onclick = () => { const r = TK.applySeats(txt.value, +TK.$('#' + p + 'F', root).value, +TK.$('#' + p + 'T', root).value, TK.$('#' + p + 'S', root).value); txt.value = r.text; TK.toast(r.msg); if (after) after(); };
  };
  TK.roster = () => {
    const d = TK.rosterData(); const list = TK.parseRoster(d.classes[d.cur] || []);
    if (list.length) return list;
    return Array.from({ length: 25 }, (_, i) => ({ no: i + 1, name: (i + 1) + '號' }));
  };
  TK.rosterIsDefault = () => { const d = TK.rosterData(); return !(d.classes[d.cur] || []).filter(Boolean).length; };
  TK.label = s => s.name === s.no + '號' ? s.name : s.no + ' ' + s.name;
  TK.editRoster = () => {
    const d = TK.rosterData(), was = d.cur;
    const names = Object.keys(d.classes);
    const dlg = TK.dialog('👥 班級名單', `
      <div class="row"><select class="inp grow" id="rsCls">${names.map(n => `<option ${n === d.cur ? 'selected' : ''}>${TK.esc(n)}</option>`).join('')}</select>
      <button class="btn sm g" id="rsNew">＋新班級</button></div>
      <p class="muted" style="margin:6px 0">一行一位：「座號 姓名」（例：<b>3 陳大同</b>），沒寫座號就接上一位往下編。<b>有跳號</b>（例如沒有 5 號）就直接寫座號，或貼上姓名後用下面的「套用座號」。留空則用 1～25 號。</p>
      <textarea class="inp" id="rsTxt" rows="10"></textarea>
      ${TK.seatToolHTML('rsSeat')}
      <div class="row" style="margin-top:10px"><button class="btn" id="rsOk">儲存</button><button class="btn w" id="rsCancel">取消</button><button class="btn sm p" id="rsGrp" style="margin-left:auto">🧩 分組（先儲存名單）</button></div>`);
    const sel = TK.$('#rsCls', dlg), txt = TK.$('#rsTxt', dlg);
    const fill = () => { txt.value = TK.formatRoster(TK.parseRoster(d.classes[sel.value] || [])).join('\n'); TK.bindSeatTool(dlg, 'rsSeat', txt); };
    fill();
    sel.onchange = () => { d.classes[d.cur] = TK.lines(txt.value); d.cur = sel.value; fill(); };
    TK.$('#rsNew', dlg).onclick = async () => {
      const n = await TK.ask('新班級名稱（例：五年三班）', '');
      if (!n) return; if (d.classes[n]) { TK.toast('已經有「' + n + '」這個班級'); return; }
      d.classes[d.cur] = TK.lines(txt.value); d.classes[n] = []; d.cur = n;
      const saved = TK.rosterData(); saved.classes[n] = []; TK.rosterSave(saved);   // 班級馬上建立（上課班級等按「儲存」才切換）
      TK.toast('已新增班級「' + n + '」，請輸入名單後按「儲存」'); if (!TK.id && TK.opt.onRoster) TK.opt.onRoster(); setTimeout(() => txt.focus(), 50);
      sel.innerHTML = Object.keys(d.classes).map(k => `<option ${k === n ? 'selected' : ''}>${TK.esc(k)}</option>`).join(''); fill();
    };
    TK.$('#rsCancel', dlg).onclick = () => TK.closeDialog();
    TK.$('#rsGrp', dlg).onclick = () => { TK.$('#rsOk', dlg).click(); setTimeout(() => TK.editGroups(TK.opt.onRoster), TK.id && TK.cls() !== was ? 0 : 30); };
    TK.$('#rsOk', dlg).onclick = () => {
      d.classes[sel.value] = TK.formatRoster(TK.parseRoster(TK.lines(txt.value))); d.cur = sel.value;
      TK.rosterSave(d); TK.closeDialog(); TK.toast('名單已儲存（' + d.classes[d.cur].length + ' 人）');
      if (TK.id && d.cur !== was) { setTimeout(() => location.reload(), 500); return; }  // 換了上課班級 → 重新載入該班資料
      if (TK.opt.onRoster) TK.opt.onRoster();
    };
  };

  /* ---------- 班級分組（各班一份；小組加分榜、小組角色分配、小組互評共用） ---------- */
  TK.groupData = cls => { const d = TK.rosterData(); return ((d.groups || {})[cls || d.cur]) || null; };
  TK.saveGroups = (g, cls) => { const d = TK.rosterData(), c = cls || d.cur; d.groups = d.groups || {}; if (g) d.groups[c] = g; else delete d.groups[c]; TK.rosterSave(d); };
  TK.defaultGroupNames = n => Array.from({ length: n }, (_, i) => '第' + (i + 1) + '組');
  /* 回傳 [{name, members:[{no,name}]}...] 與 unassigned（沒分到組的學生） */
  TK.groupMembers = () => {
    const g = TK.groupData(), r = TK.roster(); if (!g) return null;
    const out = g.names.slice(0, g.n).map(name => ({ name, members: [] })), un = [];
    r.forEach(s => { const i = g.of[s.no]; if (i != null && out[i]) out[i].members.push(s); else un.push(s); });
    out.unassigned = un; return out;
  };
  TK.autoGroups = (n, mode) => {   // mode: seq 依座號平均、rand 隨機平均、seat 依座位圖（左到右每一行一組）
    let r = TK.roster(); const of = {};
    if (mode === 'rand') r = TK.shuffle(r);
    if (mode === 'seat') { const lay = TK.layout() || {}; r = r.slice().sort((a, b) => { const p = lay[a.no] || [999, 999], q = lay[b.no] || [999, 999]; return p[0] - q[0] || p[1] - q[1]; }); }
    if (mode === 'snake') r.forEach((s, i) => { const k = i % (2 * n); of[s.no] = k < n ? k : 2 * n - 1 - k; });
    else r.forEach((s, i) => { of[s.no] = Math.min(n - 1, Math.floor(i * n / r.length)); });
    return of;
  };
  TK.editGroups = (onDone) => {
    const cur = TK.groupData();
    let n = cur ? cur.n : 6, names = cur ? cur.names.slice() : TK.defaultGroupNames(12), of = cur ? Object.assign({}, cur.of) : {}, pick = null;
    while (names.length < 12) names.push('第' + (names.length + 1) + '組');
    const COL = ['#FFD6E0', '#E3F2FD', '#DFF7EC', '#FFF3C4', '#F1E9FF', '#FFE0CC', '#D9F7F2', '#FCE4EC', '#E8F5E9', '#FFF8E1', '#EDE7F6', '#E0F7FA'];
    const hasLay = !!TK.layout();
    const dlg = TK.dialog('🧩 班級分組：' + TK.esc(TK.cls()), `
      <div class="row" style="font-size:18px"><span>組數</span><select class="inp" id="gpN">${[2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(i => `<option>${i}</option>`).join('')}</select>
        <span>自動分組：</span><button class="btn sm b" data-auto="seq">依座號</button><button class="btn sm b" data-auto="snake">S 型（1→6→1）</button><button class="btn sm b" data-auto="rand">🎲 隨機</button>${hasLay ? '<button class="btn sm b" data-auto="seat">🪑 依座位圖</button>' : ''}
        <button class="btn sm w" id="gpClr">全部取消分組</button></div>
      <p class="muted" style="margin:6px 0">點一位學生（變藍色），再點要去的組別，就移過去；點組名可以改名。</p>
      <div id="gpBox" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:10px;max-height:58vh;overflow:auto"></div>
      <div class="row" style="margin-top:10px"><button class="btn" id="gpOk">💾 儲存分組</button><button class="btn w" id="gpCancel">取消</button><button class="btn sm r" id="gpDel" style="margin-left:auto">刪除這班的分組</button></div>`);
    TK.$('.tk-dlg', dlg).style.width = 'min(1200px,96vw)';
    const box = TK.$('#gpBox', dlg), sel = TK.$('#gpN', dlg); sel.value = n;
    const draw = () => {
      const r = TK.roster(), cols = Array.from({ length: n }, () => []), un = [];
      r.forEach(s => { const i = of[s.no]; if (i != null && i < n) cols[i].push(s); else un.push(s); });
      const chip = s => `<span class="tk-gchip ${pick === s.no ? 'on' : ''}" data-no="${s.no}">${TK.esc(TK.label(s))}</span>`;
      box.innerHTML = cols.map((c, i) => `<div class="tk-gcol" data-g="${i}" style="background:${COL[i % 12]}"><div class="tk-ghd"><b data-rn="${i}">${TK.esc(names[i])}</b><span>${c.length} 人</span></div>${c.map(chip).join('')}</div>`).join('') +
        `<div class="tk-gcol" data-g="-1" style="background:#fff;border-style:dashed"><div class="tk-ghd"><b>未分組</b><span>${un.length} 人</span></div>${un.map(chip).join('')}</div>`;
    };
    box.addEventListener('click', async e => {
      const rn = e.target.closest('[data-rn]'); if (rn && pick == null) { const v = await TK.ask('組名', names[+rn.dataset.rn]); if (v) { names[+rn.dataset.rn] = v; draw(); } return; }
      const c = e.target.closest('.tk-gchip'); if (c) { const no = +c.dataset.no; pick = pick === no ? null : no; draw(); return; }
      const col = e.target.closest('[data-g]'); if (col && pick != null) { const g = +col.dataset.g; if (g < 0) delete of[pick]; else of[pick] = g; pick = null; TK.tick(); draw(); }
    });
    sel.onchange = () => { n = +sel.value; Object.keys(of).forEach(k => { if (of[k] >= n) delete of[k]; }); draw(); };
    TK.$$('[data-auto]', dlg).forEach(b => b.onclick = () => { of = TK.autoGroups(n, b.dataset.auto); pick = null; draw(); TK.ding(); });
    TK.$('#gpClr', dlg).onclick = () => { of = {}; draw(); };
    TK.$('#gpCancel', dlg).onclick = () => TK.closeDialog();
    TK.$('#gpDel', dlg).onclick = async () => { if (await TK.confirm('刪除「' + TK.esc(TK.cls()) + '」的分組？')) { TK.saveGroups(null); TK.closeDialog(); if (onDone) onDone(); } };
    TK.$('#gpOk', dlg).onclick = () => { const roles = {}; if (cur && cur.roles) for (const no in cur.roles) if (of[no] != null && of[no] === cur.of[no]) roles[no] = cur.roles[no];  // 沒換組的人保留角色
      TK.saveGroups({ n, names: names.slice(0, 12), of, roles }); TK.closeDialog(); TK.toast('分組已儲存（' + n + ' 組）'); if (onDone) onDone(); };
    draw();
  };

  /* ---------- 座位配置（各班自己的座位圖） ---------- */
  TK.layout = cls => { const d = TK.rosterData(); return ((d.layout || {})[cls || d.cur]) || null; };
  TK.saveLayout = (cls, lay) => { const d = TK.rosterData(); d.layout = d.layout || {}; if (lay && Object.keys(lay).length) d.layout[cls] = lay; else delete d.layout[cls]; TK.rosterSave(d); };
  TK.seatNoOf = el => { if (el.dataset.k && el.dataset.k.includes('|')) return +el.dataset.k.split('|').pop(); return +el.dataset.n; };
  /* 把工具裡的學生格子依座位圖擺放：container 是格子的父層，itemSel 是每位學生的元素 */
  TK.seatmap = (containerSel, itemSel, reserve) => {
    const box = TK.$(containerSel); if (!box) return;
    const pref = () => Object.assign({ fit: true, even: true, stu: false }, (TK.get('seatview', {}) || {})[TK.id] || {});
    const setPref = (k, v) => { const all = TK.get('seatview', {}) || {}; all[TK.id] = Object.assign(pref(), { [k]: v }); TK.set('seatview', all); apply(); };
    // 把一串座標分群（差距 3% 以內算同一行／同一排），回傳 座標→第幾群
    const cluster = vals => { const u = [...new Set(vals)].sort((a, b) => a - b), map = {}; let g = -1, last = -99; u.forEach(v => { if (v - last > 3) g++; map[v] = g; last = v; }); return { map, n: g + 1 }; };
    const apply = () => {
      const lay = TK.layout(), items = TK.$$(itemSel, box), P = pref();
      let note = TK.$('.tk-seatnote', box.parentNode);
      if (!lay) { box.classList.remove('tk-seatmap', 'tk-stuview'); box.style.height = ''; items.forEach(e => { e.style.left = e.style.top = e.style.width = ''; e.style.removeProperty('--k'); }); if (note) note.remove(); return; }
      box.classList.add('tk-seatmap');
      if (!note) {
        note = TK.el('div', { class: 'tk-seatnote muted noprint' }); box.parentNode.insertBefore(note, box);
        note.addEventListener('click', e => { const b = e.target.closest('[data-sv]'); if (b) setPref(b.dataset.sv, !pref()[b.dataset.sv]); });
      }
      const top = box.getBoundingClientRect().top + scrollY, W = box.clientWidth;
      let H = Math.max(360, innerHeight - top - (reserve || 24));
      const placed = items.filter(e => lay[TK.seatNoOf(e)]), lost = items.length - placed.length;
      const P0 = placed.map(e => lay[TK.seatNoOf(e)]), xs = P0.map(p => p[0]), ys = P0.map(p => p[1]);
      const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), yMax = lost ? 76 : 90;
      // 位置：撐滿畫面；「平均擺放」時把同一行／同一排對齊並等距排開（走道的大空隙也一起平均掉）
      const cx = cluster(xs), cy = cluster(ys);
      const nx = x => P.even ? (cx.n > 1 ? 7 + cx.map[x] * 86 / (cx.n - 1) : 50) : (x1 > x0 ? 7 + (x - x0) / (x1 - x0) * 86 : 50);
      const ny = y => P.even ? (cy.n > 1 ? 13 + cy.map[y] * (yMax - 13) / (cy.n - 1) : 45) : (y1 > y0 ? 13 + (y - y0) / (y1 - y0) * (yMax - 13) : 45);
      let k = 0;
      items.forEach(e => { e.classList.remove('tk-unplaced'); const p = lay[TK.seatNoOf(e)];
        if (p) { e.style.left = nx(p[0]) + '%'; e.style.top = ny(p[1]) + '%'; }
        else { e.style.left = (5 + (k % 13) * 7.5) + '%'; e.style.top = Math.min(97, 90 + Math.floor(k / 13) * 6) + '%'; k++; e.classList.add('tk-unplaced'); } });
      // 老師視角（老師站在講台往台下看）：整張圖轉 180 度（講台在下、左右相反）；預設學生視角＝講台在上
      box.classList.toggle('tk-stuview', !!P.stu);
      if (P.stu) items.forEach(e => { e.style.left = (100 - parseFloat(e.style.left)) + '%'; e.style.top = (100 - parseFloat(e.style.top)) + '%'; });
      // 大小：試幾種格子寬度，挑「不重疊又最大」的縮放比例 → 格子盡量放大填滿畫面，不用捲動
      const pos = items.map(e => [parseFloat(e.style.left) / 100, parseFloat(e.style.top) / 100]);
      const best = h => { let bestK = 0, bestW = 150;
        for (const w of P.fit ? [100, 120, 140, 165, 190, 220, 260, 300, 350] : [150]) {
          items.forEach(e => { e.style.width = w + 'px'; });
          const ch = Math.max(...items.map(e => e.offsetHeight)); let m = P.fit ? 2.4 : 1;
          for (let i = 0; i < pos.length; i++) for (let j = i + 1; j < pos.length; j++) {
            const dx = Math.abs(pos[i][0] - pos[j][0]) * W, dy = Math.abs(pos[i][1] - pos[j][1]) * h; m = Math.min(m, Math.max(dx / w, dy / ch) * .94); }
          m = Math.min(m, (W * .32) / w, (h * .3) / ch);
          if (m > bestK) { bestK = m; bestW = w; } }
        items.forEach(e => { e.style.width = bestW + 'px'; }); return bestK; };
      let sc = best(H);
      if (sc < .55) { H = Math.min(H * 1.8, H * .55 / Math.max(sc, .05)); sc = best(H); }   // 真的太擠才拉高、可捲動
      if (!P.fit) sc = Math.min(sc, 1);
      sc = Math.max(.35, sc);
      box.style.height = H + 'px'; items.forEach(e => e.style.setProperty('--k', sc.toFixed(3)));
      note.innerHTML = `🪑 依「${TK.esc(TK.cls())}」的座位圖（講台在${P.stu ? '下' : '上'}方）${lost ? `，${lost} 位還沒排座位（虛線，在最${P.stu ? '上' : '下'}面）` : ''}
        <button class="tk-sv ${P.stu ? 'on' : ''}" data-sv="stu">👀 ${P.stu ? '老師視角（講台在下）' : '學生視角（講台在上）'}</button>
        <button class="tk-sv ${P.even ? 'on' : ''}" data-sv="even">⚖ 平均擺放：${P.even ? '開' : '關'}</button>
        <button class="tk-sv ${P.fit ? 'on' : ''}" data-sv="fit">⛶ 放大填滿畫面：${P.fit ? '開' : '關'}</button>
        <a href="座位配置.html?back=${encodeURIComponent(location.pathname.split('/').pop())}">調整座位</a>`;
      TK.seatInfo = { k: sc, w: parseFloat(items[0] && items[0].style.width), H, even: P.even, fit: P.fit };
    };
    new MutationObserver(apply).observe(box, { childList: true });
    addEventListener('resize', apply); apply(); TK.seatApply = apply;
  };

  /* ---------- 彈窗 ---------- */
  TK.dialog = (title, html) => {
    // 彈窗可以疊在另一個彈窗上（例：名單視窗裡按「新班級」再跳出輸入框），關閉時只關最上面那個
    const m = TK.el('div', { class: 'tk-mask' }); m.style.zIndex = 100 + TK.$$('.tk-mask').length;
    m.innerHTML = `<div class="tk-dlg pop"><h3>${title}</h3>${html}</div>`;
    m.addEventListener('pointerdown', e => { if (e.target === m) TK.closeDialog(); });
    document.body.appendChild(m); return m;
  };
  TK.closeDialog = () => { const ms = TK.$$('.tk-mask'); if (ms.length) ms[ms.length - 1].remove(); };
  TK.dialogOpen = () => !!document.querySelector('.tk-mask');
  TK.ask = (title, def, multi) => new Promise(res => {
    const dlg = TK.dialog(title, (multi ? `<textarea class="inp" id="askI" rows="8"></textarea>` : `<input class="inp" style="width:100%" id="askI">`) +
      `<div class="row" style="margin-top:12px"><button class="btn" id="askOk">確定</button><button class="btn w" id="askNo">取消</button></div>`);
    const i = TK.$('#askI', dlg); i.value = def || ''; setTimeout(() => i.focus(), 30);
    TK.$('#askOk', dlg).onclick = () => { TK.closeDialog(); res(i.value.trim()); };
    TK.$('#askNo', dlg).onclick = () => { TK.closeDialog(); res(null); };
    if (!multi) i.onkeydown = e => { if (e.key === 'Enter') TK.$('#askOk', dlg).click(); };
  });
  TK.confirm = (msg) => new Promise(res => {
    const dlg = TK.dialog('請確認', `<p>${msg}</p><div class="row"><button class="btn r" id="cfY">確定</button><button class="btn w" id="cfN">取消</button></div>`);
    TK.$('#cfY', dlg).onclick = () => { TK.closeDialog(); res(true); };
    TK.$('#cfN', dlg).onclick = () => { TK.closeDialog(); res(false); };
  });
  let toastT;
  TK.toast = msg => {
    let t = document.getElementById('tkToast');
    if (!t) { t = TK.el('div', { class: 'tk-toast', id: 'tkToast' }); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2200);
  };

  /* ---------- 檔案 ---------- */
  TK.download = (name, text, type) => {
    const b = new Blob([text], { type: type || 'application/json;charset=utf-8' });
    const a = TK.el('a', { href: URL.createObjectURL(b), download: name }); document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };
  TK.csv = (name, rows) => TK.download(name, '﻿' + rows.map(r => r.map(c => { c = String(c == null ? '' : c); return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(',')).join('\r\n'), 'text/csv;charset=utf-8');
  TK.pickFile = accept => new Promise(res => {
    const i = TK.el('input', { type: 'file', accept: accept || '.json' });
    i.onchange = () => { const f = i.files[0]; if (!f) return res(null); const r = new FileReader(); r.onload = () => res(r.result); r.readAsText(f, 'utf-8'); };
    i.click();
  });
  TK.pickBinary = accept => new Promise(res => {
    const i = TK.el('input', { type: 'file', accept: accept || '*' });
    i.onchange = () => { const f = i.files[0]; if (!f) return res(null); f.arrayBuffer().then(buf => res({ name: f.name, buf }), () => res(null)); };
    i.click();
  });

  /* ---------- 讀 Excel（.xlsx）：不需要網路與外掛，自己解 zip（瀏覽器內建 DecompressionStream） ---------- */
  const unzip = async buf => {
    const v = new DataView(buf), u8 = new Uint8Array(buf), files = {};
    let e = -1; for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 66000); i--) if (v.getUint32(i, true) === 0x06054b50) { e = i; break; }
    if (e < 0) throw new Error('不是 zip');
    let p = v.getUint32(e + 16, true); const n = v.getUint16(e + 10, true), dec = new TextDecoder();
    for (let k = 0; k < n; k++) {
      if (v.getUint32(p, true) !== 0x02014b50) break;
      const method = v.getUint16(p + 10, true), csize = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), off = v.getUint32(p + 42, true);
      const name = dec.decode(u8.subarray(p + 46, p + 46 + nl)); p += 46 + nl + xl + cl;
      const start = off + 30 + v.getUint16(off + 26, true) + v.getUint16(off + 28, true);
      files[name] = { method, data: u8.subarray(start, start + csize) };
    }
    return async name => {
      const f = files[name]; if (!f) return null;
      if (f.method === 0) return dec.decode(f.data);
      const s = new Blob([f.data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      return dec.decode(await new Response(s).arrayBuffer());
    };
  };
  /* 回傳 [{name:工作表名稱, rows:[[儲存格文字,...],...]}]，依活頁簿裡的工作表順序 */
  TK.readXlsx = async buf => {
    const get = await unzip(buf), xml = t => new DOMParser().parseFromString(t, 'application/xml');
    const kids = (el, tag) => Array.from(el.getElementsByTagNameNS('*', tag));
    const wb = await get('xl/workbook.xml'); if (!wb) throw new Error('不是 xlsx');
    const rels = {}, rt = await get('xl/_rels/workbook.xml.rels');
    if (rt) kids(xml(rt), 'Relationship').forEach(r => { let t = r.getAttribute('Target'); t = t.startsWith('/') ? t.slice(1) : 'xl/' + t; rels[r.getAttribute('Id')] = t.replace(/\/\.\//g, '/'); });
    const ss = [], st = await get('xl/sharedStrings.xml');
    if (st) kids(xml(st), 'si').forEach(si => ss.push(kids(si, 't').filter(t => t.parentNode.localName !== 'rPh').map(t => t.textContent).join('')));
    const colNo = ref => { let c = 0; for (const ch of ref.replace(/\d+$/, '')) c = c * 26 + ch.charCodeAt(0) - 64; return c - 1; };
    const out = [];
    for (const sh of kids(xml(wb), 'sheet')) {
      const rid = sh.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id') || sh.getAttribute('r:id');
      const t = await get(rels[rid] || ''); if (!t) continue;
      const rows = [];
      kids(xml(t), 'row').forEach(r => {
        const row = [];
        kids(r, 'c').forEach((c, i) => {
          const ty = c.getAttribute('t'), ref = c.getAttribute('r'), vv = kids(c, 'v')[0];
          let val = ty === 'inlineStr' ? kids(c, 't').map(x => x.textContent).join('') : vv ? vv.textContent : '';
          if (ty === 's') val = ss[+val] || '';
          row[ref ? colNo(ref) : i] = String(val).trim();
        });
        rows[(+r.getAttribute('r') || rows.length + 1) - 1] = Array.from(row, x => x || '');
      });
      out.push({ name: sh.getAttribute('name'), rows: Array.from(rows, x => x || []) });
    }
    return out;
  };
  /* 表格（CSV 或工作表的列）→ {lines:名單行「座號 姓名」, groups:[每一行的組別文字]}。
     標題列在前 5 列內找「姓名」「座號」「組別」；沒有標題時，第一個 1～3 位數字欄當座號、最後一個文字欄（不是男／女）當姓名（沒有組別）。 */
  const NAME_H = /姓名|名字|^name$/i, SEAT_H = /座號|號碼|座次|^no\.?$|^number$/i, GROUP_H = /^(組別|分組|小組|組|組名|組號|group|team)$/i, ROLE_H = /^(角色|組內角色|職務|工作|role)$/i;
  TK.tableToClass = rows => {
    rows = rows.map(r => (r || []).map(c => String(c == null ? '' : c).trim())).filter(r => r.some(Boolean));
    let h = rows.slice(0, 5).findIndex(r => r.some(c => NAME_H.test(c)));
    if (h < 0) h = rows.slice(0, 5).findIndex(r => r.some(c => SEAT_H.test(c)));
    const head = h >= 0 ? rows[h] : [];
    const nc = head.findIndex(c => NAME_H.test(c)), sc = head.findIndex(c => SEAT_H.test(c)), gc = head.findIndex(c => GROUP_H.test(c)), rc = head.findIndex(c => ROLE_H.test(c));
    const lines = [], groups = [], roles = [];
    rows.slice(h + 1).forEach(r => {
      let no = sc >= 0 ? r[sc] : r.find(c => /^\d{1,3}(\.0+)?$/.test(c));
      no = no && /^\d+(\.0+)?$/.test(no) ? String(parseInt(no, 10)) : '';
      const name = nc >= 0 ? r[nc] : r.filter(c => c && !/^\d+(\.\d+)?$/.test(c) && !/^[男女]$/.test(c)).pop();
      const line = ((no ? no + ' ' : '') + (name || '')).trim(); if (!line) return;
      lines.push(line); groups.push(gc >= 0 ? (r[gc] || '').replace(/\.0+$/, '') : ''); roles.push(rc >= 0 ? (r[rc] || '') : '');
    });
    return { lines, groups, roles, hasGroup: gc >= 0, hasRole: rc >= 0 };
  };
  TK.rowsToRoster = rows => TK.tableToClass(rows).lines;
  /* 每一行的組別文字 → 班級分組 {n, names, of:{座號:第幾組}}；「1」「第1組」「1組」都當第 1 組，其他文字（紅隊…）照出現順序。最多 12 組。 */
  /* 每一行對應的座號（和 parseRoster 同樣的規則；重複座號＝null） */
  const seatNos = lines => { const nos = []; let last = 0; const seen = new Set();
    lines.forEach(l => { const m = String(l).match(SEAT_RE); const no = m ? +m[1] : last + 1; last = no; nos.push(no >= 1 && !seen.has(no) ? (seen.add(no), no) : null); }); return nos; };
  /* 角色文字 → 小組角色分配用的「圖示 名稱」：「組長」→「👑 組長」（照角色清單）；不在清單裡的加 🙂；本來就有圖示的照用 */
  TK.DEFAULT_ROLES = ['👑 組長', '✍️ 記錄員', '🎤 報告員', '⏱️ 計時員', '📦 材料長', '👍 鼓勵員'];
  TK.roleText = r => String(r || '').replace(/^[^\p{L}\p{N}]+\s*/u, '').trim();   // 「👑 組長」→「組長」
  TK.normRole = (v, known) => {
    v = String(v || '').trim(); if (!v) return ''; const t = TK.roleText(v); if (!t) return '';
    const hit = (known || []).concat(TK.DEFAULT_ROLES, ['🙂 組員']).find(k => TK.roleText(k) === t);
    return hit || (t !== v ? v : '🙂 ' + t);
  };
  TK.rolesFromLabels = (lines, labels, known) => { const nos = seatNos(lines), out = {}; labels.forEach((v, i) => { const r = TK.normRole(v, known); if (r && nos[i] != null) out[nos[i]] = r; }); return out; };
  TK.groupsFromLabels = (lines, labels, prefer) => {   // prefer：這班原本的組名順序（重新匯入時組別順序不變，加分榜分數才不會跑到別組）
    const nos = seatNos(lines);
    const norm = v => { v = String(v || '').trim(); const m = v.match(/^第?\s*(\d{1,2})\s*組?$/); return m ? '第' + (+m[1]) + '組' : v; };
    const numOf = v => { const m = v.match(/^第(\d+)組$/); return m ? +m[1] : null; };
    const order = [];
    labels.forEach(v => { v = norm(v); if (v && !order.includes(v)) order.push(v); });
    if (!order.length) return null;
    const pi = v => { const k = (prefer || []).indexOf(v); return k < 0 ? 99 : k; };
    order.sort((a, b) => { const p = pi(a) - pi(b); if (p) return p; const x = numOf(a), y = numOf(b); return x != null && y != null ? x - y : x != null ? -1 : y != null ? 1 : 0; });
    const names = order.slice(0, 12), of = {};
    labels.forEach((v, i) => { const k = names.indexOf(norm(v)); if (k >= 0 && nos[i] != null) of[nos[i]] = k; });
    return { n: Math.max(2, names.length), names: names.concat(TK.defaultGroupNames(12).slice(names.length)), of, roles: {}, dropped: order.length - names.length };
  };

  /* ---------- 寫 Excel（.xlsx）：範本、把目前的班級存成 Excel（不壓縮的 zip） ---------- */
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = u => { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  const zipStore = files => {   // files: [[名稱, 文字]]
    const enc = new TextEncoder(), parts = [], cen = []; let off = 0;
    files.forEach(([name, text]) => {
      const nb = enc.encode(name), data = enc.encode(text), crc = crc32(data);
      const lh = new DataView(new ArrayBuffer(30));
      [[0, 0x04034b50, 4], [4, 20, 2], [6, 0x0800, 2], [8, 0, 2], [10, 0, 2], [12, 0x21, 2], [14, crc, 4], [18, data.length, 4], [22, data.length, 4], [26, nb.length, 2], [28, 0, 2]].forEach(([o, v, s]) => s === 4 ? lh.setUint32(o, v, true) : lh.setUint16(o, v, true));
      parts.push(new Uint8Array(lh.buffer), nb, data);
      const ch = new DataView(new ArrayBuffer(46));
      [[0, 0x02014b50, 4], [4, 20, 2], [6, 20, 2], [8, 0x0800, 2], [10, 0, 2], [12, 0, 2], [14, 0x21, 2], [16, crc, 4], [20, data.length, 4], [24, data.length, 4], [28, nb.length, 2], [30, 0, 2], [32, 0, 2], [34, 0, 2], [36, 0, 2], [38, 0, 4], [42, off, 4]].forEach(([o, v, s]) => s === 4 ? ch.setUint32(o, v, true) : ch.setUint16(o, v, true));
      cen.push(new Uint8Array(ch.buffer), nb); off += 30 + nb.length + data.length;
    });
    const csize = cen.reduce((a, b) => a + b.length, 0), end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, csize, true); end.setUint32(16, off, true);
    return new Blob([...parts, ...cen, new Uint8Array(end.buffer)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  };
  const xe = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  /* sheets: [{name, rows:[[值...]], widths:[欄寬], head:true(第一列粗體)}] */
  TK.writeXlsx = sheets => {
    const used = new Set();
    sheets.forEach(s => { let n = String(s.name).replace(/[\[\]:*?\/\\]/g, '_').slice(0, 31) || '工作表'; let k = 2, b = n; while (used.has(n)) n = b.slice(0, 28) + '(' + k++ + ')'; used.add(n); s.safe = n; });
    const col = i => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
    const sheetXml = s => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${s.head ? '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' : ''}<sheetFormatPr defaultRowHeight="18"/>${s.widths ? '<cols>' + s.widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('') + '</cols>' : ''}<sheetData>` +
      s.rows.map((r, ri) => `<row r="${ri + 1}">` + r.map((v, ci) => v === '' || v == null ? '' : typeof v === 'number' ? `<c r="${col(ci)}${ri + 1}"${s.head && !ri ? ' s="1"' : ''}><v>${v}</v></c>` : `<c r="${col(ci)}${ri + 1}" t="inlineStr"${s.head && !ri ? ' s="1"' : ''}><is><t xml:space="preserve">${xe(v)}</t></is></c>`).join('') + '</row>').join('') + '</sheetData></worksheet>';
    const files = [
      ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + sheets.map((s, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('') + '</Types>'],
      ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
      ['xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' + sheets.map((s, i) => `<sheet name="${xe(s.safe)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('') + '</sheets></workbook>'],
      ['xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + sheets.map((s, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('') + `<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
      ['xl/styles.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="12"/><name val="微軟正黑體"/></font><font><b/><sz val="12"/><name val="微軟正黑體"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFE0B2"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf fontId="0" xfId="0"/><xf fontId="1" fillId="2" xfId="0" applyFont="1" applyFill="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>'],
      ...sheets.map((s, i) => ['xl/worksheets/sheet' + (i + 1) + '.xml', sheetXml(s)])
    ];
    return zipStore(files);
  };
  const saveBlob = (name, blob) => { const a = TK.el('a', { href: URL.createObjectURL(blob), download: name }); document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); };
  const SKIP_SHEET = n => /^(說明|使用說明|範本說明)$/.test(n) || /^[_＿]/.test(n);
  const HELP_ROWS = [['怎麼填（這張「說明」工作表匯入時會略過）'], ['1. 一個工作表＝一個班級，工作表名稱就是班級名稱（在下方標籤按右鍵「重新命名」）。要更多班級：在標籤按右鍵「移動或複製」→ 建立複本。'],
    ['2. 第一列是欄名：座號、姓名、組別、角色。座號可以跳號（沒有的座號不要填）。'], ['3. 組別可以不填（不分組）；要分組就填 1、2、3…（會變成「第1組、第2組…」），或直接填組名（例：紅隊、藍隊），最多 12 組。'],
    ['4. 角色可以不填；要填就寫組長、記錄員、報告員、計時員、材料長、鼓勵員（會自動加上圖示），也可以寫自己的角色名稱（例：小老師）。角色要有組別才會用到（小組角色分配、小組加分榜會顯示）。'],
    ['5. 其他欄（學號、性別…）可以留著，匯入時會略過。'], ['6. 存檔時選「Excel 活頁簿 (*.xlsx)」，回到教具箱按「📥 匯入 Excel」選這個檔。']];
  TK.xlsxTemplate = () => saveBlob('班級名單範本.xlsx', TK.writeXlsx([
    { name: '五年一班', head: true, widths: [8, 16, 10, 12], rows: [['座號', '姓名', '組別', '角色'], [1, '王小明', 1, '組長'], [2, '李小華', 1, '記錄員'], [3, '陳大同', 2, '組長'], [5, '林美美', 2, '報告員'], [6, '張阿志', 3, '組長'], [7, '黃小芬', 3, '小老師']] },
    { name: '五年二班', head: true, widths: [8, 16, 10, 12], rows: [['座號', '姓名', '組別', '角色'], [1, '吳家豪', '紅隊'], [2, '劉佳佳', '藍隊'], [3, '蔡宜君', '紅隊'], [4, '鄭文傑', '藍隊']] },
    { name: '六年三班', head: true, widths: [8, 16, 10, 12], rows: [['座號', '姓名', '組別', '角色'], [1, ''], [2, ''], [3, '']] },
    { name: '說明', widths: [110], rows: HELP_ROWS }]));
  /* 目前所有班級（名單＋分組＋角色）→ Excel，改好可以再匯入 */
  TK.xlsxCurrent = () => {
    const d = TK.rosterData();
    const sheets = Object.keys(d.classes).map(c => {
      const g = (d.groups || {})[c], r = TK.parseRoster(d.classes[c] || []);
      const inG = no => g && g.of[no] != null && g.of[no] < g.n;
      return { name: c, head: true, widths: [8, 16, 12, 12], rows: [['座號', '姓名', '組別', '角色'], ...r.map(s => [s.no, s.name === s.no + '號' ? '' : s.name, inG(s.no) ? g.names[g.of[s.no]] : '', inG(s.no) && g.roles && g.roles[s.no] ? TK.roleText(g.roles[s.no]) : ''])] };
    });
    sheets.push({ name: '說明', widths: [110], rows: HELP_ROWS });
    saveBlob('班級名單_' + TK.today() + '.xlsx', TK.writeXlsx(sheets));
  };

  /* 用 Excel 建立班級：先說明格式＋下載範本，再選檔；每個工作表＝一個班級。done(匯入的班級) 在匯入後呼叫。 */
  TK.importXlsxClasses = done => {
    const dlg = TK.dialog('📥 用 Excel 建立班級', `<p>一個 Excel 檔可以放很多班：<b>每個工作表＝一個班級</b>（工作表名稱＝班級名稱），欄位如下，<b>「組別」「角色」可填可不填</b>，填了就直接分好組、排好角色。</p>
      <table style="border-collapse:collapse;font-size:18px;margin:6px 0 10px">${[['座號', '姓名', '組別', '角色'], ['1', '王小明', '1', '組長'], ['2', '李小華', '1', '記錄員'], ['3', '陳大同', '2', '組長'], ['5', '林美美', '2', '報告員']].map((r, i) => '<tr>' + r.map(c => `<td style="border:2px solid #E0C9B9;padding:3px 14px;${i ? '' : 'background:#FFE0B2;font-weight:800'}">${c}</td>`).join('') + '</tr>').join('')}
      <tr><td colspan="4" style="border:0;padding:4px 0;font-size:15px;color:var(--ink2)">⬆ 工作表標籤：五年一班｜五年二班｜…（沒有 4 號就不要填 4）</td></tr></table>
      <div class="col"><button class="btn" id="xlPick">📂 選擇 Excel 檔（.xlsx）匯入</button>
        <button class="btn sm g" id="xlTpl">📄 下載名單範本（有填法說明）</button>
        <button class="btn sm b" id="xlCur">⬇️ 把目前的班級存成 Excel（含分組與角色，改好再匯入）</button>
        <button class="btn sm w" onclick="TK.closeDialog()">取消</button></div>`);
    TK.$('#xlTpl', dlg).onclick = () => { TK.xlsxTemplate(); TK.toast('已下載「班級名單範本.xlsx」'); };
    TK.$('#xlCur', dlg).onclick = () => { TK.xlsxCurrent(); TK.toast('已下載目前的班級名單'); };
    TK.$('#xlPick', dlg).onclick = () => { TK.closeDialog(); importXlsxFile(done); };
  };
  const importXlsxFile = async done => {
    const f = await TK.pickBinary('.xlsx'); if (!f) return;
    if (!/\.xlsx$/i.test(f.name)) { TK.toast('⚠️ 請選 .xlsx 檔（舊的 .xls 請用 Excel「另存新檔」成 .xlsx）'); return; }
    let sheets; try { sheets = await TK.readXlsx(f.buf); } catch (e) { TK.toast('⚠️ 讀不到這個 Excel 檔（' + e.message + '）'); return; }
    const d = TK.rosterData();
    const list = sheets.filter(s => !SKIP_SHEET(s.name.trim())).map(s => {
      const t = TK.tableToClass(s.rows), r = TK.parseRoster(t.lines), name = s.name.trim();
      const known = (TK.get(TK.keyFor('15', name), null) || {}).roles, oldG = (d.groups || {})[name];
      const x = { name, lines: TK.formatRoster(r), r, old: !!d.classes[name], grp: t.hasGroup ? TK.groupsFromLabels(t.lines, t.groups, oldG && oldG.names && oldG.names.slice(0, oldG.n)) : null };
      if (x.grp && !Object.keys(x.grp.of).length) x.grp = null;
      x.roles = t.hasRole ? TK.rolesFromLabels(t.lines, t.roles, known) : null;
      if (x.roles && !Object.keys(x.roles).length) x.roles = null;
      // 角色存在班級分組裡：這次有組別就用這次的，否則用這班原本的分組（名單裡要有這些座號）
      const G = x.grp || (oldG && x.old ? oldG : null);
      if (x.roles) { x.roleOk = {}; x.roleNo = 0; for (const no in x.roles) if (G && G.of[no] != null && G.of[no] < G.n) x.roleOk[no] = x.roles[no]; else x.roleNo++; }
      return x;
    });
    if (!list.length) { TK.toast('⚠️ 這個檔案沒有班級工作表'); return; }
    const gtxt = x => x.grp ? `<span style="color:#6A1B9A">🧩 分 ${x.grp.names.slice(0, x.grp.n).filter((_, i) => Object.values(x.grp.of).includes(i)).length} 組（${TK.esc(x.grp.names.slice(0, Math.min(x.grp.n, 4)).join('、'))}${x.grp.n > 4 ? '…' : ''}）${x.grp.dropped ? '⚠️ 超過 12 組，多的沒分' : ''}${x.r.length - Object.keys(x.grp.of).length ? '，' + (x.r.length - Object.keys(x.grp.of).length) + ' 人沒填組別' : ''}</span>` : '';
    const rtxt = x => !x.roles ? '' : `<span style="color:#00695C">🎭 角色 ${Object.keys(x.roleOk).length} 人（${TK.esc(Array.from(new Set(Object.values(x.roleOk))).slice(0, 4).join('、'))}）</span>` + (x.roleNo ? `<span style="color:#D84F6B">　⚠️ ${x.roleNo} 人沒有組別，角色不匯入</span>` : '');
    const emptyDef = Object.keys(d.classes).find(n => n === '我的班級' && !(d.classes[n] || []).filter(Boolean).length && !list.some(x => x.name === n));
    const dlg = TK.dialog('📥 匯入 Excel 建立班級', `<p class="muted">「${TK.esc(f.name)}」有 ${list.length} 個班級工作表，<b>每個工作表＝一個班級</b>（工作表名稱就是班級名稱）。勾選要匯入的班級：</p>
      <div class="col" style="max-height:52vh;overflow:auto">${list.map((x, i) => `<label class="pill" style="display:flex;gap:10px;align-items:flex-start;font-size:18px;text-align:left;cursor:${x.r.length ? 'pointer' : 'default'};opacity:${x.r.length ? 1 : .5}">
        <input type="checkbox" data-x="${i}" style="width:24px;height:24px;flex:0 0 auto" ${x.r.length && !x.old ? 'checked' : ''} ${x.r.length ? '' : 'disabled'}>
        <span><b>${TK.esc(x.name)}</b>　${x.r.length ? x.r.length + ' 人' : '讀不到名單'}　${x.r.length ? (x.old ? '<span style="color:#D84F6B">⚠️ 已有這個班級：勾了會取代名單' + (x.grp ? '和分組' : '') + (x.roles ? '、角色' : '') + '（加分、點名等資料保留）</span>' : '<span style="color:#2E7D32">🆕 新班級</span>') : ''}
        ${x.r.length && x.grp ? '<br>' + gtxt(x) : ''}${x.r.length && x.roles ? '<br>' + rtxt(x) : ''}
        <br><span class="muted" style="font-size:15px">${TK.esc(x.r.slice(0, 4).map(s => s.no + ' ' + (s.name === s.no + '號' ? '' : s.name)).join('、'))}${x.r.length > 4 ? '…' : ''}</span></span></label>`).join('')}</div>
      ${emptyDef ? '<label style="display:block;margin-top:10px;font-size:18px"><input type="checkbox" id="xlDrop" checked style="width:20px;height:20px"> 移除空白的預設班級「我的班級」</label>' : ''}
      <p class="muted" style="font-size:15px">每個工作表要有「座號」「姓名」欄，「組別」「角色」欄可有可無（標題列可在前 5 列）；名為「說明」的工作表會略過。</p>
      <div class="row" style="margin-top:12px"><button class="btn" id="xlOk">📥 匯入勾選的班級</button><button class="btn w" id="xlNo">取消</button></div>`);
    TK.$('#xlNo', dlg).onclick = TK.closeDialog;
    TK.$('#xlOk', dlg).onclick = () => {
      const pick = TK.$$('[data-x]', dlg).filter(c => c.checked).map(c => list[+c.dataset.x]);
      if (!pick.length) return TK.toast('沒有勾選任何班級');
      const s = TK.rosterData();
      pick.forEach(x => {
        s.classes[x.name] = x.lines;
        s.groups = s.groups || {}; const old = s.groups[x.name];
        if (x.grp) {
          const g = Object.assign({}, x.grp); delete g.dropped;
          // 沒有角色欄：同一組（組名相同）的人保留原本的角色
          if (!x.roles && old && old.roles) for (const no in old.roles) if (g.of[no] != null && old.of[no] != null && old.names[old.of[no]] === g.names[g.of[no]]) g.roles[no] = old.roles[no];
          s.groups[x.name] = g;
        }
        if (x.roles && s.groups[x.name]) s.groups[x.name].roles = Object.assign({}, x.roleOk);
      });
      if (emptyDef && TK.$('#xlDrop', dlg) && TK.$('#xlDrop', dlg).checked) {
        delete s.classes[emptyDef]; if (s.layout) delete s.layout[emptyDef]; if (s.groups) delete s.groups[emptyDef];
        if (s.cur === emptyDef) s.cur = pick[0].name;
      }
      TK.rosterSave(s); TK.closeDialog();
      TK.toast('已匯入 ' + pick.length + ' 個班級：' + pick.map(x => x.name + '（' + x.r.length + ' 人' + (x.grp ? '，' + x.grp.n + ' 組' : '') + (x.roles ? '，角色 ' + Object.keys(x.roleOk).length + ' 人' : '') + '）').join('、'));
      if (done) done(pick);
    };
  };

  /* ---------- 匯出／匯入（單一工具或全部） ---------- */
  // 備份可挑項目：班級名單／座位表／小組與角色／課表（#08＋我的課表）／其他工具資料，也可只挑某幾班
  const PARTS = [['roster', '👥 班級名單', '座號、姓名'], ['seat', '🪑 座位表', '座位配置頁拖好的位置與顯示設定'], ['group', '🧩 小組與角色', '組數、組名、誰在哪組、組內角色'],
    ['sched', '📅 課表', '#08 今日課表、首頁「我的課表」'], ['tools', '🧰 其他工具資料', '加分、點名、抽籤紀錄等 49 個工具的資料（檔案較大）']];
  const partName = p => (PARTS.find(x => x[0] === p) || [, p])[1].replace(/^\S+\s/, '');
  // localStorage 的一個鍵屬於哪一項、哪一班（cls=null 表示各班共用）
  const keyPart = k => {
    const s = k.slice(PREFIX.length);
    if (s === 'seatview') return { part: 'seat', cls: null };
    if (s === 'myweek') return { part: 'sched', cls: null };
    const m = s.match(/^t(\d+)(?:@(.*))?$/);
    return { part: m && m[1] === '08' ? 'sched' : 'tools', cls: m && m[2] != null ? m[2] : null };
  };
  const META = 'tk50meta.';   // 不以 "tk50." 開頭：備份時間不會被匯出，也不會被匯入的舊檔蓋掉
  TK.meta = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(META + k) || 'null'); localStorage.setItem(META + k, JSON.stringify(v)); } catch (e) { return null; } };
  TK.exportPick = (parts, classes) => {
    const all = TK.rosterData(), P = new Set(parts), C = new Set(classes), data = {};
    const r = { cur: C.has(all.cur) ? all.cur : classes[0], classes: {} };
    classes.forEach(c => { r.classes[c] = P.has('roster') ? (all.classes[c] || []) : TK.parseRoster(all.classes[c] || []).length; });
    if (P.has('seat')) { r.layout = {}; classes.forEach(c => { if (all.layout && all.layout[c]) r.layout[c] = all.layout[c]; }); }
    if (P.has('group')) { r.groups = {}; classes.forEach(c => { if (all.groups && all.groups[c]) r.groups[c] = all.groups[c]; }); }
    data[PREFIX + 'roster'] = JSON.stringify(r);
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i); if (!k.startsWith(PREFIX) || k === PREFIX + 'roster') continue;
      const kp = keyPart(k);
      if (!P.has(kp.part) || (kp.cls != null && !C.has(kp.cls))) continue;   // 分班存的資料只帶勾選的班級
      data[k] = localStorage.getItem(k);
    }
    return { app: 'tk50', kind: 'all', parts, classes, time: new Date().toISOString(), data };
  };
  // opt.full：一打開就全部勾選（備份提醒的「立即備份」）
  TK.exportAll = (opt) => {
    opt = opt && !(opt instanceof Event) ? opt : {};
    const d = TK.rosterData(), cls = Object.keys(d.classes);
    const dlg = TK.dialog('⬇️ 匯出資料備份', `
      <p class="muted" style="margin-top:0">勾選要匯出的內容。換電腦要完整搬家就全部勾；只想把名單、座位、分組給別台電腦或別的老師，就不要勾「其他工具資料」。</p>
      <div class="col" style="gap:6px">${PARTS.map(([k, n, s]) => `<label style="display:flex;gap:10px;align-items:center;font-size:19px"><input type="checkbox" data-part="${k}" ${k === 'tools' && !opt.full ? '' : 'checked'} style="width:22px;height:22px"><b>${n}</b><span class="muted" style="font-size:15px">${s}</span></label>`).join('')}</div>
      <div style="margin-top:12px;font-size:18px"><b>班級</b>　<button class="btn sm w" id="epAllC">全選</button> <button class="btn sm w" id="epNoC">全不選</button></div>
      <div class="row" style="flex-wrap:wrap;gap:6px 14px;margin-top:6px;max-height:160px;overflow:auto">${cls.map(c => `<label style="font-size:18px"><input type="checkbox" data-cls="${TK.esc(c)}" checked style="width:20px;height:20px"> ${TK.esc(c)}（${TK.parseRoster(d.classes[c] || []).length}）</label>`).join('')}</div>
      <div class="row" style="margin-top:14px"><button class="btn sm o" id="epFull">全部勾選</button><button class="btn g" id="epOk">⬇️ 匯出</button><button class="btn sm w" id="epCancel">取消</button></div>`);
    const boxes = s => TK.$$(s, dlg);
    TK.$('#epAllC', dlg).onclick = () => boxes('[data-cls]').forEach(b => b.checked = true);
    TK.$('#epNoC', dlg).onclick = () => boxes('[data-cls]').forEach(b => b.checked = false);
    TK.$('#epFull', dlg).onclick = () => boxes('input[type=checkbox]').forEach(b => b.checked = true);
    TK.$('#epCancel', dlg).onclick = () => TK.closeDialog();
    TK.$('#epOk', dlg).onclick = () => {
      const parts = boxes('[data-part]').filter(b => b.checked).map(b => b.dataset.part);
      const classes = boxes('[data-cls]').filter(b => b.checked).map(b => b.dataset.cls);
      if (!parts.length) return TK.toast('⚠️ 請至少勾一項內容');
      if (!classes.length) return TK.toast('⚠️ 請至少勾一個班級');
      const full = parts.length === PARTS.length && classes.length === cls.length;
      const o = full ? (() => { const data = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(PREFIX)) data[k] = localStorage.getItem(k); } return { app: 'tk50', kind: 'all', time: new Date().toISOString(), data }; })() : TK.exportPick(parts, classes);
      TK.download((full ? '教具備份' : '教具備份_' + parts.map(partName).join('＋')) + '_' + TK.today() + '.json', JSON.stringify(o, null, 1));
      const m = TK.meta('backup') || {}, now = new Date().toISOString();
      m.any = now; m.anyParts = full ? ['all'] : parts; if (full) m.full = now;
      TK.meta('backup', m);
      TK.closeDialog(); TK.toast('已匯出：' + (full ? '全部資料' : parts.length + ' 項、' + classes.length + ' 班'));
      if (opt.done) opt.done();
    };
  };
  // 備份提醒：多久沒有「完整備份」（含其他工具資料、全部班級）
  const dayDiff = iso => { if (!iso) return null; const a = new Date(iso), b = new Date(); a.setHours(0, 0, 0, 0); b.setHours(0, 0, 0, 0); return Math.round((b - a) / 864e5); };
  TK.backupStatus = () => {
    const m = TK.meta('backup') || {}, snooze = TK.meta('backupSnooze');
    let hasData = false;
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(PREFIX + 't') || k === PREFIX + 'myweek') { hasData = true; break; } }
    const d = TK.rosterData(); if (!hasData) hasData = Object.values(d.classes).some(v => TK.parseRoster(v || []).length);
    const fullDays = dayDiff(m.full), anyDays = dayDiff(m.any);
    const snoozed = snooze && new Date(snooze) > new Date();
    return { hasData, fullDays, anyDays, anyParts: m.anyParts || [], full: m.full, any: m.any, remind: hasData && !snoozed && (fullDays == null || fullDays >= TK.BACKUP_DAYS) };
  };
  TK.BACKUP_DAYS = 14;
  TK.snoozeBackup = days => { const t = new Date(); t.setDate(t.getDate() + days); TK.meta('backupSnooze', t.toISOString()); };

  // 匯入挑選過（或完整）的備份：只合併勾選的班級與項目，其他班級和資料保留
  const filePack = o => {
    const r = JSON.parse(o.data[PREFIX + 'roster'] || 'null') || { classes: {} };
    const parts = Array.isArray(o.parts) ? o.parts.slice() : (() => {
      const has = new Set(); if (Object.values(r.classes || {}).some(Array.isArray)) has.add('roster');
      if (r.layout && Object.keys(r.layout).length) has.add('seat'); if (r.groups && Object.keys(r.groups).length) has.add('group');
      for (const k in o.data) if (k !== PREFIX + 'roster' && k.startsWith(PREFIX)) has.add(keyPart(k).part);
      return PARTS.map(p => p[0]).filter(p => has.has(p));
    })();
    // 分班存的工具資料也算進班級清單（舊檔可能有名單裡已刪掉的班級資料，這裡只列名單上的班）
    const classes = Array.isArray(o.classes) ? o.classes.slice() : Object.keys(r.classes || {});
    return { r, parts, classes };
  };
  const importPick = (o, parts, classes) => {
    const pk = filePack(o); parts = parts || pk.parts; classes = classes || pk.classes;
    const P = new Set(parts), C = new Set(classes), r = pk.r, d = TK.rosterData(), skip = [];
    const wasEmpty = Object.keys(d.classes).every(c => !TK.parseRoster(d.classes[c] || []).length);
    classes.forEach(c => {
      if (P.has('roster') && Array.isArray(r.classes && r.classes[c])) d.classes[c] = r.classes[c];
      if (!d.classes[c]) { skip.push(c); return; }   // 沒帶名單、這台電腦也沒這班 → 分組座位接不上
      if (P.has('seat')) { d.layout = d.layout || {}; if (r.layout && r.layout[c]) d.layout[c] = r.layout[c]; else delete d.layout[c]; }
      if (P.has('group')) { d.groups = d.groups || {}; if (r.groups && r.groups[c]) d.groups[c] = r.groups[c]; else delete d.groups[c]; }
    });
    if (d.classes['我的班級'] && !TK.parseRoster(d.classes['我的班級']).length && Object.keys(d.classes).length > 1 && !C.has('我的班級')) delete d.classes['我的班級'];
    if (wasEmpty && r.cur && C.has(r.cur) && d.classes[r.cur]) d.cur = r.cur;
    if (!d.classes[d.cur]) d.cur = Object.keys(d.classes)[0];
    TK.rosterSave(d);
    for (const k in o.data) {
      if (!k.startsWith(PREFIX) || k === PREFIX + 'roster') continue;
      const kp = keyPart(k);
      if (!P.has(kp.part) || (kp.cls != null && (!C.has(kp.cls) || skip.includes(kp.cls)))) continue;
      if (k === PREFIX + 'seatview') { const cur = TK.get('seatview', {}) || {}; TK.set('seatview', Object.assign(cur, JSON.parse(o.data[k]))); continue; }
      localStorage.setItem(k, o.data[k]);
    }
    TK.toast('已匯入 ' + (classes.length - skip.length) + ' 班的' + parts.map(partName).join('、') + (skip.length ? '（' + skip.join('、') + ' 這台電腦沒有名單，略過）' : ''));
    return true;
  };
  // 首頁「匯入備份」：先預覽檔案內容，勾選要匯入的項目與班級
  TK.importBackup = (text, done) => {
    let o; try { o = JSON.parse(text); } catch (e) { TK.toast('⚠️ 檔案不是正確的 JSON'); return; }
    if (!o || o.app !== 'tk50' || o.kind !== 'all' || !o.data) { if (TK.importJSON(text) && done) done(); return; }
    const pk = filePack(o), d = TK.rosterData(), P = new Set(pk.parts);
    const t = o.time ? new Date(o.time) : null;
    const when = t && !isNaN(t) ? `${t.getFullYear()}/${t.getMonth() + 1}/${t.getDate()} ${TK.pad(t.getHours())}:${TK.pad(t.getMinutes())}` : '不明';
    const cnt = c => { const v = pk.r.classes && pk.r.classes[c]; return Array.isArray(v) ? TK.parseRoster(v).length : (typeof v === 'number' ? v : 0); };
    const dlg = TK.dialog('⬆️ 匯入備份', `
      <div class="pill" style="font-size:17px;margin-bottom:8px">📄 ${Array.isArray(o.parts) ? '挑選過的備份' : '完整備份'}・${when} 匯出</div>
      <p class="muted" style="margin:0 0 8px">勾選要匯入的內容和班級。<b>勾到的班級會換成檔案裡的資料，沒勾的班級和項目維持這台電腦原本的樣子。</b></p>
      <div class="col" style="gap:6px">${PARTS.map(([k, n, s]) => `<label style="display:flex;gap:10px;align-items:center;font-size:19px;${P.has(k) ? '' : 'opacity:.45'}"><input type="checkbox" data-ip="${k}" ${P.has(k) ? 'checked' : 'disabled'} style="width:22px;height:22px"><b>${n}</b><span class="muted" style="font-size:15px">${P.has(k) ? s : '檔案裡沒有'}</span></label>`).join('')}</div>
      <div style="margin-top:12px;font-size:18px"><b>班級</b>　<button class="btn sm w" id="ipAllC">全選</button> <button class="btn sm w" id="ipNoC">全不選</button></div>
      <div class="col" style="gap:4px;margin-top:6px;max-height:200px;overflow:auto">${pk.classes.map(c => `<label style="font-size:18px"><input type="checkbox" data-ic="${TK.esc(c)}" checked style="width:20px;height:20px"> <b>${TK.esc(c)}</b>（${cnt(c)} 人）
        ${d.classes[c] ? '<span style="color:#E65100">⚠️ 這台電腦已有，勾到的項目會被取代</span>' : (P.has('roster') ? '<span style="color:#2E7D32">🆕 新班級</span>' : '<span style="color:#C62828">這台電腦沒有這班、檔案也沒帶名單 → 會略過</span>')}</label>`).join('')}</div>
      <div class="row" style="margin-top:14px"><button class="btn b" id="ipOk">⬆️ 匯入</button><button class="btn sm w" id="ipCancel">取消</button></div>`);
    TK.$('#ipAllC', dlg).onclick = () => TK.$$('[data-ic]', dlg).forEach(b => b.checked = true);
    TK.$('#ipNoC', dlg).onclick = () => TK.$$('[data-ic]', dlg).forEach(b => b.checked = false);
    TK.$('#ipCancel', dlg).onclick = () => TK.closeDialog();
    TK.$('#ipOk', dlg).onclick = () => {
      const parts = TK.$$('[data-ip]', dlg).filter(b => b.checked).map(b => b.dataset.ip);
      const classes = TK.$$('[data-ic]', dlg).filter(b => b.checked).map(b => b.dataset.ic);
      if (!parts.length) return TK.toast('⚠️ 請至少勾一項內容');
      if (!classes.length && parts.some(p => p !== 'sched' && p !== 'tools')) return TK.toast('⚠️ 請至少勾一個班級');
      TK.closeDialog(); importPick(o, parts, classes); if (done) done();
    };
  };
  TK.importJSON = (text) => {
    let o; try { o = JSON.parse(text); } catch (e) { TK.toast('⚠️ 檔案不是正確的 JSON'); return false; }
    if (!o || o.app !== 'tk50' || (!o.data && o.kind !== 'class')) { TK.toast('⚠️ 這不是教具的備份檔'); return false; }
    if (o.kind === 'all' && Array.isArray(o.parts)) return importPick(o);
    if (o.kind === 'all') { for (const k in o.data) if (k.startsWith(PREFIX)) localStorage.setItem(k, o.data[k]); TK.toast('已還原全部資料'); return true; }
    if (o.kind === 'class') {  // 座位配置頁匯出的「班級＋名單＋座位」
      const d = TK.get('roster', null) || { cur: o.class, classes: {} };
      d.classes[o.class] = o.roster || []; d.layout = d.layout || {}; if (o.layout && Object.keys(o.layout).length) d.layout[o.class] = o.layout; else delete d.layout[o.class];
      if (o.groups) { d.groups = d.groups || {}; d.groups[o.class] = o.groups; }
      if (!(d.classes[d.cur])) d.cur = o.class; TK.set('roster', d); TK.toast('已匯入班級「' + o.class + '」（' + (o.roster || []).length + ' 人' + (o.layout ? '＋座位' : '') + '）'); return true;
    }
    if (o.kind === 'tool') {
      if (TK.id && o.tool !== TK.id) { TK.toast('⚠️ 這是「' + (o.toolName || o.tool) + '」的資料，不是本工具的'); return false; }
      if (o.roster) { const cur = TK.get('roster', null); if (cur) { for (const c in o.roster.classes) cur.classes[c] = o.roster.classes[c]; if (o.roster.layout) { cur.layout = cur.layout || {}; for (const c in o.roster.layout) cur.layout[c] = o.roster.layout[c]; } if (o.roster.groups) { cur.groups = cur.groups || {}; for (const c in o.roster.groups) cur.groups[c] = o.roster.groups[c]; } TK.set('roster', cur); } else localStorage.setItem(PREFIX + 'roster', JSON.stringify(o.roster)); }
      // 匯入到「目前的上課班級」（把別班的資料拿來用也可以）
      localStorage.setItem(PREFIX + TK.keyFor(o.tool, TK.cls()), JSON.stringify(o.data));
      TK.toast('已匯入'); return true;
    }
    return false;
  };
  TK.dataPanel = () => {
    const dlg = TK.dialog('💾 資料（存在這台電腦的瀏覽器）', `
      <p class="muted">資料自動儲存在這台電腦。換電腦或清除瀏覽器前，請先匯出備份。</p>
      <div class="col">
        <div class="pill" style="font-size:18px">${(TK.info || {}).shared ? '本工具的資料各班共用' : '目前上課班級：' + TK.esc(TK.cls())}</div>
        <button class="btn g" id="dpExp">⬇️ 匯出本工具資料（含名單）</button>
        <button class="btn b" id="dpImp">⬆️ 匯入資料檔</button>
        <button class="btn o" id="dpRos">👥 編輯班級名單</button>
        <button class="btn w" id="dpClr">🧹 清除本工具資料</button>
      </div>`);
    TK.$('#dpExp', dlg).onclick = () => {
      const info = TK.info || {};
      TK.download(TK.id + '_' + (info.name || '工具') + (info.shared ? '' : '_' + TK.cls()) + '_' + TK.today() + '.json', JSON.stringify({ app: 'tk50', kind: 'tool', tool: TK.id, toolName: info.name, time: new Date().toISOString(), cls: TK.cls(), data: TK.get(TK.skey || TK.keyFor(TK.id, TK.cls()), {}), roster: TK.get('roster', null) }, null, 1));
    };
    TK.$('#dpImp', dlg).onclick = async () => { const t = await TK.pickFile('.json'); if (t && TK.importJSON(t)) setTimeout(() => location.reload(), 700); };
    TK.$('#dpRos', dlg).onclick = () => { TK.closeDialog(); TK.editRoster(); };
    TK.$('#dpClr', dlg).onclick = async () => { if (await TK.confirm('確定清除「' + ((TK.info || {}).name || '') + '」' + ((TK.info || {}).shared ? '' : '（' + TK.esc(TK.cls()) + '）') + '的資料？（名單不會被清除）')) { localStorage.removeItem(PREFIX + (TK.skey || TK.keyFor(TK.id, TK.cls()))); location.reload(); } };
  };

  /* ---------- 聲音 ---------- */
  let ac;
  TK.beep = (freq, dur, type, vol) => {
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      const o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'sine'; o.frequency.value = freq || 660;
      const t = ac.currentTime, d = dur || .15; g.gain.setValueAtTime(vol || .25, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
      o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d);
    } catch (e) { }
  };
  TK.ding = () => { TK.beep(880, .25); setTimeout(() => TK.beep(1320, .4), 160); };
  TK.tick = () => TK.beep(1200, .03, 'square', .08);
  TK.alarm = () => { [0, 300, 600, 1000, 1300, 1600].forEach((t, i) => setTimeout(() => TK.beep(i % 2 ? 660 : 990, .25, 'triangle', .3), t)); };
  TK.buzz = () => TK.beep(160, .35, 'sawtooth', .2);

  /* ---------- 彩帶 ---------- */
  TK.confetti = (n) => {
    const c = TK.el('canvas', { class: 'tk-confetti' }); document.body.appendChild(c);
    const W = c.width = innerWidth, H = c.height = innerHeight, x = c.getContext('2d');
    const cols = ['#FF8FAB', '#FFB74D', '#7ED9B0', '#7EC8F5', '#C3A6F5', '#FFE08A'];
    const ps = Array.from({ length: n || 140 }, () => ({ x: W / 2 + (Math.random() - .5) * W * .3, y: H * .45, vx: (Math.random() - .5) * 18, vy: -Math.random() * 18 - 6, r: Math.random() * 6 + 5, c: cols[TK.rand(6)], a: Math.random() * 6 }));
    let f = 0; (function step() {
      x.clearRect(0, 0, W, H); ps.forEach(p => { p.vy += .45; p.x += p.vx; p.y += p.vy; p.a += .2; x.fillStyle = p.c; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); x.restore(); });
      if (++f < 150) requestAnimationFrame(step); else c.remove();
    })();
  };

  /* ---------- 全螢幕 ---------- */
  TK.fullscreen = () => { if (!document.fullscreenElement) document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => { }); else document.exitFullscreen(); };

  /* ---------- 我的課表（科任老師：每一節上哪一班，到時間提示切換上課班級） ---------- */
  // tk50.myweek = {periods:[[節次,開始,結束],...], cells:{1:[班級或'',...], ... 5:[...]}, auto:false}
  const WDAY = ['日', '一', '二', '三', '四', '五', '六'];
  TK.WEEK_DEF = [['第1節', '08:40', '09:20'], ['第2節', '09:30', '10:10'], ['第3節', '10:30', '11:10'], ['第4節', '11:20', '12:00'], ['第5節', '13:30', '14:10'], ['第6節', '14:20', '15:00'], ['第7節', '15:20', '16:00']];
  TK.myWeek = () => TK.get('myweek', null);
  const hm = t => { const [h, m] = String(t || '0:0').split(':').map(Number); return (h || 0) * 60 + (m || 0); };
  TK.WEEK_EARLY = 10;   // 下課時間：下一節開始前 10 分鐘就提示
  // 現在（或指定時間）應該上哪一班：{name, start, end, cls, next:true 表示是下一節}
  TK.weekNow = (date) => {
    const w = TK.myWeek(); if (!w || !w.periods) return null;
    const d = date || new Date(), wd = d.getDay(), row = (w.cells || {})[wd]; if (!row) return null;
    const now = d.getHours() * 60 + d.getMinutes();
    for (let i = 0; i < w.periods.length; i++) {
      const [name, a, b] = w.periods[i], c = row[i];
      if (!c) continue;
      if (now >= hm(a) && now < hm(b)) return { name, start: a, end: b, cls: c, next: false, wd };
      if (now < hm(a) && hm(a) - now <= TK.WEEK_EARLY) return { name, start: a, end: b, cls: c, next: true, wd };
    }
    return null;
  };
  // 建議切換：有課、班級存在、而且不是目前的上課班級
  TK.weekSuggest = (date) => {
    const n = TK.weekNow(date); if (!n) return null;
    const d = TK.rosterData(); n.exists = !!d.classes[n.cls]; n.same = n.cls === d.cur; return n;
  };
  TK.weekText = n => `${n.next ? '下一節' : '現在'} ${TK.esc(n.name)}（${n.start}–${n.end}）是 <b>${TK.esc(n.cls)}</b>`;
  TK.editMyWeek = (done) => {
    const d = TK.rosterData(), cls = Object.keys(d.classes);
    const w = JSON.parse(JSON.stringify(TK.myWeek() || { periods: TK.WEEK_DEF, cells: {}, auto: false }));
    const t08 = TK.get('t08@' + d.cur, null);
    const dlg = TK.dialog('🗓️ 我的課表', `
      <p class="muted" style="margin-top:0">填每一節要上哪一班（空堂不用選）。到了那一節（或下課前 ${TK.WEEK_EARLY} 分鐘），首頁會提示切換上課班級，工具頁右上的 🏫 也會閃一下。</p>
      <div style="overflow:auto"><table class="tb" id="mwT" style="font-size:16px"></table></div>
      <div class="row" style="margin-top:8px;flex-wrap:wrap">
        <button class="btn sm w" id="mwAdd">＋ 加一節</button><button class="btn sm w" id="mwDel">－ 刪最後一節</button>
        ${t08 && t08.periods ? `<button class="btn sm w" id="mwCopy">📅 從 #08 今日課表（${TK.esc(d.cur)}）複製節次時間</button>` : ''}
        <label style="font-size:17px"><input type="checkbox" id="mwAuto" ${w.auto ? 'checked' : ''} style="width:20px;height:20px"> 首頁到時間直接切換（不先問）</label>
      </div>
      <div class="row" style="margin-top:12px"><button class="btn" id="mwOk">儲存</button><button class="btn sm w" id="mwClear">清空課表</button><button class="btn sm w" id="mwCancel">取消</button></div>`);
    TK.$('.tk-dlg', dlg).style.width = 'min(1100px,96vw)';
    const opts = v => `<option value="">（空堂）</option>` + cls.concat(v && !cls.includes(v) ? [v] : []).map(c => `<option ${c === v ? 'selected' : ''} value="${TK.esc(c)}">${TK.esc(c)}${cls.includes(c) ? '' : '（找不到這班）'}</option>`).join('');
    const read = () => {   // 先把畫面上改過的值收回 w
      TK.$$('[data-mp]', dlg).forEach(i => { const [r, c] = i.dataset.mp.split(',').map(Number); w.periods[r][c] = i.value; });
      TK.$$('[data-mc]', dlg).forEach(s => { const [dd, r] = s.dataset.mc.split(',').map(Number); (w.cells[dd] = w.cells[dd] || [])[r] = s.value; });
    };
    const draw = () => {
      TK.$('#mwT', dlg).innerHTML = `<tr><th>節次</th><th>開始</th><th>結束</th>${[1, 2, 3, 4, 5].map(x => '<th>星期' + WDAY[x] + '</th>').join('')}</tr>` +
        w.periods.map((p, i) => `<tr><td><input class="inp" style="width:90px;font-size:16px;padding:4px" data-mp="${i},0" value="${TK.esc(p[0])}"></td>
          <td><input class="inp" type="time" style="font-size:16px;padding:4px" data-mp="${i},1" value="${p[1]}"></td><td><input class="inp" type="time" style="font-size:16px;padding:4px" data-mp="${i},2" value="${p[2]}"></td>` +
          [1, 2, 3, 4, 5].map(x => `<td><select class="inp" style="font-size:16px;padding:4px;min-width:110px" data-mc="${x},${i}">${opts(((w.cells || {})[x] || [])[i] || '')}</select></td>`).join('') + '</tr>').join('');
    };
    draw();
    TK.$('#mwAdd', dlg).onclick = () => { read(); const last = w.periods[w.periods.length - 1] || ['', '08:00', '08:40']; w.periods.push(['第' + (w.periods.length + 1) + '節', last[2], last[2]]); draw(); };
    TK.$('#mwDel', dlg).onclick = () => { read(); if (w.periods.length > 1) { w.periods.pop(); for (const k in w.cells) w.cells[k].length = Math.min(w.cells[k].length, w.periods.length); } draw(); };
    if (TK.$('#mwCopy', dlg)) TK.$('#mwCopy', dlg).onclick = () => {
      read();
      // 只帶「第N節」這種上課節次（早自修、午休不用選班級）；原本填的班級依節次名稱對回去
      const old = {}; w.periods.forEach((p, i) => [1, 2, 3, 4, 5].forEach(x => { const v = ((w.cells[x] || [])[i]); if (v) old[x + '|' + p[0]] = v; }));
      w.periods = t08.periods.filter(p => /^第.+節$/.test(p[0])).map(p => p.slice(0, 3));
      if (!w.periods.length) w.periods = t08.periods.map(p => p.slice(0, 3));
      const cells = {}; [1, 2, 3, 4, 5].forEach(x => { cells[x] = w.periods.map(p => old[x + '|' + p[0]] || ''); }); w.cells = cells;
      draw(); TK.toast('已複製 ' + w.periods.length + ' 節的時間');
    };
    TK.$('#mwCancel', dlg).onclick = () => TK.closeDialog();
    TK.$('#mwClear', dlg).onclick = async () => { if (await TK.confirm('清空我的課表？')) { localStorage.removeItem(PREFIX + 'myweek'); TK.closeDialog(); TK.toast('已清空我的課表'); if (done) done(); } };
    TK.$('#mwOk', dlg).onclick = () => {
      read(); w.auto = TK.$('#mwAuto', dlg).checked;
      const bad = w.periods.findIndex(p => !p[1] || !p[2] || hm(p[2]) <= hm(p[1]));
      if (bad >= 0) return TK.toast('⚠️ ' + w.periods[bad][0] + ' 的結束時間要晚於開始時間');
      const n = Object.values(w.cells).reduce((s, r) => s + r.filter(Boolean).length, 0);
      TK.set('myweek', w); TK.closeDialog(); TK.toast('🗓️ 我的課表已儲存（每週 ' + n + ' 節課）'); if (done) done();
    };
  };

  /* ---------- 班級改名／刪除（名單、分組、座位、各工具紀錄、我的課表一起處理） ---------- */
  // 工具資料裡的學生鍵是「班級|座號」（例 '五年一班|3'），改名時鍵和字串值都要跟著換
  const renameDeep = (v, o, n) => {
    const p = o + '|', q = n + '|';
    if (typeof v === 'string') return v.startsWith(p) ? q + v.slice(p.length) : v;
    if (Array.isArray(v)) return v.map(x => renameDeep(x, o, n));
    if (v && typeof v === 'object') { const r = {}; for (const k in v) r[k.startsWith(p) ? q + k.slice(p.length) : k] = renameDeep(v[k], o, n); return r; }
    return v;
  };
  const classKeys = cls => { const out = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!k.startsWith(PREFIX)) continue; const m = k.slice(PREFIX.length).match(/^t(\d+)@(.*)$/); if (m && m[2] === cls) out.push([k, m[1]]); } return out; };
  // 一次改好幾班（可以互換、接龍：五年一班→六年一班、六年一班→畢業），d＝名單資料，呼叫端負責存
  TK.renameClasses = (d, map) => {
    const pairs = Object.entries(map).filter(([o, n]) => n && o !== n && d.classes[o]);
    if (!pairs.length) return 0;
    const tmp = pairs.map((p, i) => '\u0001改名中' + i);
    const step = (from, to) => from.forEach((o, i) => {
      const n = to[i];
      d.classes[n] = d.classes[o]; delete d.classes[o];
      ['layout', 'groups'].forEach(f => { if (d[f] && d[f][o]) { d[f][n] = d[f][o]; delete d[f][o]; } });
      if (d.cur === o) d.cur = n;
      classKeys(o).forEach(([k, id]) => { let v = localStorage.getItem(k); try { v = JSON.stringify(renameDeep(JSON.parse(v), o, n)); } catch (e) { } localStorage.setItem(PREFIX + 't' + id + '@' + n, v); localStorage.removeItem(k); });
      const w = TK.myWeek(); if (w && w.cells) { let ch = false; for (const x in w.cells) w.cells[x] = w.cells[x].map(c => c === o ? (ch = true, n) : c); if (ch) TK.set('myweek', w); }
    });
    const order = Object.keys(d.classes);   // 改名後排回原本的順序（下拉選單不會亂跳）
    step(pairs.map(p => p[0]), tmp); step(tmp, pairs.map(p => p[1]));
    const to = Object.fromEntries(pairs), cl = {}; order.forEach(c => { const n = to[c] || c; if (n in d.classes) cl[n] = d.classes[n]; });
    Object.keys(d.classes).forEach(c => { if (!(c in cl)) cl[c] = d.classes[c]; }); d.classes = cl;
    return pairs.length;
  };
  TK.deleteClass = (d, cls) => {
    delete d.classes[cls]; if (d.layout) delete d.layout[cls]; if (d.groups) delete d.groups[cls];
    classKeys(cls).forEach(([k]) => localStorage.removeItem(k));
    const w = TK.myWeek(); if (w && w.cells) { let ch = false; for (const x in w.cells) w.cells[x] = w.cells[x].map(c => c === cls ? (ch = true, '') : c); if (ch) TK.set('myweek', w); }
    if (!Object.keys(d.classes).length) d.classes['我的班級'] = [];
    if (!d.classes[d.cur]) d.cur = Object.keys(d.classes)[0];
  };
  // 新學期清紀錄、保留設定（題目、評分項目、值日工作…）：每個工具只歸零「紀錄」欄位；null＝整個工具回到預設
  TK.RECORD_RESET = {
    '01': s => (s.groups || []).forEach(g => g.score = 0), '02': s => { s.pts = {}; s.red = {}; }, '06': s => { s.off = 0; }, '07': s => { s.n = 0; s.done = 0; },
    '10': s => { s.rec = {}; }, '12': s => { s.rec = {}; }, '13': null, '14': s => { s.cnt = {}; s.q = []; s.now = null; }, '17': s => { s.days = {}; }, '18': s => { s.log = []; },
    '21': s => { s.hist = []; s.removed = []; }, '24': s => (s.opts || []).forEach(o => o[1] = 0), '44': s => { s.c = [0, 0, 0, 0, 0]; s.hist = []; }, '45': s => { s.sc = {}; },
    '47': s => { s.recs = []; }, '49': s => { s.v = {}; s.cur = 0; }, '50': s => { s.v = {}; }
  };
  TK.clearRecords = cls => {
    let n = 0;
    classKeys(cls).forEach(([k, id]) => {
      if (!(id in TK.RECORD_RESET)) return;
      const f = TK.RECORD_RESET[id];
      if (!f) { localStorage.removeItem(k); n++; return; }
      try { const s = JSON.parse(localStorage.getItem(k)); f(s); localStorage.setItem(k, JSON.stringify(s)); n++; } catch (e) { }
    });
    return n;
  };
  // 建議的新班名：五年一班→六年一班、5年1班→6年1班、501→601；六年級＝畢業（null）；看不懂＝原名
  const CN = '一二三四五六';
  TK.nextGrade = name => {
    let m = name.match(/^(.*?)([一二三四五六])(年.*)$/);
    if (m) { const i = CN.indexOf(m[2]); return i >= 5 ? null : m[1] + CN[i + 1] + m[3]; }
    m = name.match(/^(.*?)([1-6])(年.*)$/); if (m) return +m[2] >= 6 ? null : m[1] + (+m[2] + 1) + m[3];
    m = name.match(/^([1-6])(\d{2})$/); if (m) return +m[1] >= 6 ? null : (+m[1] + 1) + m[2];
    return name;
  };
  TK.semesterShift = (done) => {
    const d = TK.rosterData(), cls = Object.keys(d.classes);
    const row = (c, i) => {
      const nx = TK.nextGrade(c), grad = nx === null;
      return `<tr><td style="font-size:18px"><b>${TK.esc(c)}</b><br><small class="muted">${TK.parseRoster(d.classes[c] || []).length} 人</small></td>
        <td><select class="inp" data-sa="${i}" style="font-size:17px;padding:4px">
          <option value="ren" ${!grad && nx !== c ? 'selected' : ''}>改名為 →</option><option value="keep" ${grad || nx === c ? 'selected' : ''}>不改名</option><option value="del">刪除（畢業／不教了）</option></select></td>
        <td><input class="inp" data-sn="${i}" style="font-size:17px;padding:4px;width:160px" value="${TK.esc(grad ? c : nx)}">${grad ? '<br><small style="color:#C62828">六年級：畢業的話選「刪除」</small>' : ''}</td></tr>`;
    };
    const dlg = TK.dialog('🎓 學期換班', `
      <p class="muted" style="margin-top:0">新學年、新學期用。班級改名時，<b>名單、分組、座位、各工具紀錄都跟著搬</b>（例：五年一班→六年一班）。下面已經依年級幫您填好，可以自己改。</p>
      <div class="row" style="margin-bottom:8px"><button class="btn sm g" id="ssBk">⬇️ 先完整備份（建議）</button><span class="muted" id="ssBkOk"></span></div>
      <div style="max-height:300px;overflow:auto"><table class="tb" style="width:100%"><tr><th>現在的班級</th><th>要怎麼做</th><th>新名稱</th></tr>${cls.map(row).join('')}</table></div>
      <div style="margin-top:10px;font-size:18px"><b>改名或不改名的班級，順便清除：</b></div>
      <div class="col" style="gap:4px;font-size:17px">
        <label><input type="checkbox" id="ssRec" checked style="width:20px;height:20px"> 上學期的紀錄（加分、集點、點名、作業、發言、評分、觀察、檢核…；<b>題目、評分項目、值日工作等設定保留</b>）</label>
        <label><input type="checkbox" id="ssGrp" style="width:20px;height:20px"> 分組與角色</label>
        <label><input type="checkbox" id="ssSeat" style="width:20px;height:20px"> 座位表</label>
        <label><input type="checkbox" id="ssT08" style="width:20px;height:20px"> #08 今日課表</label>
        <label><input type="checkbox" id="ssWeek" style="width:20px;height:20px"> 我的課表（科任老師新學期要重排）</label>
      </div>
      <div class="row" style="margin-top:14px"><button class="btn" id="ssOk">🎓 開始換班</button><button class="btn sm w" id="ssCancel">取消</button></div>`);
    TK.$('.tk-dlg', dlg).style.width = 'min(820px,96vw)';
    TK.$('#ssBk', dlg).onclick = () => TK.exportAll({ full: true, done: () => { TK.$('#ssBkOk', dlg).textContent = '✔ 已備份'; } });
    TK.$$('[data-sa]', dlg).forEach(s => s.onchange = () => { TK.$('[data-sn="' + s.dataset.sa + '"]', dlg).disabled = s.value !== 'ren'; });
    TK.$$('[data-sa]', dlg).forEach(s => s.onchange());
    TK.$('#ssCancel', dlg).onclick = () => TK.closeDialog();
    TK.$('#ssOk', dlg).onclick = async () => {
      const plan = cls.map((c, i) => ({ c, a: TK.$('[data-sa="' + i + '"]', dlg).value, n: TK.$('[data-sn="' + i + '"]', dlg).value.trim() }));
      const finals = plan.filter(p => p.a !== 'del').map(p => p.a === 'ren' ? p.n : p.c);
      if (plan.some(p => p.a === 'ren' && !p.n)) return TK.toast('⚠️ 新名稱不能空白');
      const dup = finals.find((n, i) => finals.indexOf(n) !== i); if (dup) return TK.toast('⚠️ 換完會有兩個「' + dup + '」，請改其中一個');
      const ren = plan.filter(p => p.a === 'ren' && p.n !== p.c), del = plan.filter(p => p.a === 'del');
      const opt = { rec: TK.$('#ssRec', dlg).checked, grp: TK.$('#ssGrp', dlg).checked, seat: TK.$('#ssSeat', dlg).checked, t08: TK.$('#ssT08', dlg).checked, week: TK.$('#ssWeek', dlg).checked };
      const clr = [opt.rec && '紀錄', opt.grp && '分組', opt.seat && '座位', opt.t08 && '#08 課表', opt.week && '我的課表'].filter(Boolean);
      if (!ren.length && !del.length && !clr.length) return TK.toast('沒有要變更的項目');
      const msg = [ren.length ? '✏️ 改名：' + ren.map(p => TK.esc(p.c) + ' → ' + TK.esc(p.n)).join('、') : '', del.length ? '🗑️ 刪除：' + del.map(p => TK.esc(p.c)).join('、') + '（名單和紀錄都會刪掉）' : '', clr.length ? '🧹 清除：' + clr.join('、') : ''].filter(Boolean).join('<br>');
      if (!await TK.confirm('確定要換班嗎？<br>' + msg)) return;
      del.forEach(p => TK.deleteClass(d, p.c));
      TK.renameClasses(d, Object.fromEntries(ren.map(p => [p.c, p.n])));
      finals.forEach(c => {
        if (!d.classes[c]) return;
        if (opt.rec) TK.clearRecords(c);
        if (opt.grp && d.groups) { delete d.groups[c]; const k = PREFIX + 't15@' + c; const v = TK.get('t15@' + c, null); if (v) { v.assign = null; localStorage.setItem(k, JSON.stringify(v)); } }
        if (opt.seat && d.layout) delete d.layout[c];
        if (opt.t08) localStorage.removeItem(PREFIX + 't08@' + c);
      });
      if (opt.week) localStorage.removeItem(PREFIX + 'myweek');
      if (!d.classes[d.cur]) d.cur = Object.keys(d.classes)[0];
      TK.rosterSave(d); TK.closeDialog();
      TK.toast('🎓 換班完成' + (ren.length ? '：改名 ' + ren.length + ' 班' : '') + (del.length ? '、刪除 ' + del.length + ' 班' : '') + (clr.length ? '、清除' + clr.join('、') : ''));
      if (done) done();
    };
  };

  /* ---------- 各班紀錄匯出成 Excel（每班一個工作表） ---------- */
  const ATT = ['到', '缺', '遲', '病假', '事假'], HW = ['未交', '已交', '遲交'], GOAL = ['未達', '進行中', '達成'], MOOD = ['開心', '平靜', '興奮', '疲累', '難過', '生氣'];
  const mdText = s => { const m = String(s).match(/^\d{4}-(\d{2})-(\d{2})(.*)$/); return m ? +m[1] + '/' + +m[2] + m[3] : s; };
  TK.recordsSheet = (c, detail) => {
    const d = TK.rosterData(), r = TK.parseRoster(d.classes[c] || []), P = c + '|', get = id => TK.get(TK.keyFor(id, c), null);
    const cols = [];   // {h, w, f(s)}
    const add = (h, f, w) => cols.push({ h, f, w: w || 10 });
    const g = (d.groups || {})[c];
    if (g) { add('組別', s => g.of[s.no] != null ? (g.names[g.of[s.no]] || '第' + (g.of[s.no] + 1) + '組') : ''); if (Object.keys(g.roles || {}).length) add('角色', s => g.roles[s.no] ? TK.roleText(g.roles[s.no]) : ''); }
    const t01 = get('01'); if (g && t01 && (t01.groups || []).some(x => x.score)) add('小組加分', s => g.of[s.no] != null && t01.groups[g.of[s.no]] ? t01.groups[g.of[s.no]].score : '');
    const t02 = get('02'); if (t02 && (Object.keys(t02.pts || {}).length || Object.keys(t02.red || {}).length)) { add('集點', s => (t02.pts || {})[P + s.no] || 0); add('兌換次數', s => (t02.red || {})[P + s.no] || 0); }
    const t14 = get('14'); if (t14 && Object.keys(t14.cnt || {}).length) add('發言次數', s => (t14.cnt || {})[P + s.no] || 0);
    const t12 = get('12'), ses = t12 ? Object.keys(t12.rec || {}).filter(k => k.startsWith(P)).sort() : [];
    if (ses.length) {
      const st = (k, s) => (t12.rec[k] || {})[s.no] || 0;
      add('點名次數', () => ses.length, 9); [1, 2, 3, 4].forEach(i => add(ATT[i], s => ses.filter(k => st(k, s) === i).length, 7));
      if (detail) ses.forEach(k => add('點名 ' + mdText(k.slice(P.length).replace('|', ' ')), s => ATT[st(k, s)], 13));
    }
    const t13 = get('13'), hw = t13 ? (t13.list || []) : [];
    if (hw.length) {
      add('作業已交', s => hw.filter(a => (a.got || {})[s.no] === 1).length, 9); add('作業遲交', s => hw.filter(a => (a.got || {})[s.no] === 2).length, 9); add('作業未交', s => hw.filter(a => !(a.got || {})[s.no]).length, 9);
      if (detail) hw.slice().reverse().forEach(a => add(mdText(a.date) + ' ' + a.name, s => HW[(a.got || {})[s.no] || 0], 14));
    }
    const t45 = get('45');
    if (t45 && Object.keys(t45.sc || {}).some(k => k.startsWith(P))) {
      const tot = row => { let got = 0, max = 0; t45.crit.forEach((cr, j) => { max += cr[1] * t45.lv[0][1]; const v = row[j]; if (v != null) got += cr[1] * t45.lv[v][1]; }); return max ? Math.round(got / max * 100) : 0; };
      if (detail) t45.crit.forEach((cr, j) => add(t45.title + '：' + cr[0], s => { const v = ((t45.sc[P + s.no]) || {})[j]; return v != null ? t45.lv[v][0] : ''; }, 14));
      add(t45.title + ' 總分', s => { const row = t45.sc[P + s.no]; return row && Object.keys(row).length ? tot(row) : ''; }, 14);
    }
    const t50 = get('50');
    if (t50 && Object.keys(t50.v || {}).some(k => k.startsWith(P))) {
      if (detail) t50.goals.forEach((go, j) => add(go, s => GOAL[((t50.v[P + s.no]) || {})[j] || 0], 12));
      add(t50.title + ' 達成', s => { const row = t50.v[P + s.no] || {}; return t50.goals.filter((x, j) => row[j] === 2).length + '/' + t50.goals.length; }, 14);
    }
    const t10 = get('10'), days = t10 ? Object.keys(t10.rec || {}).sort() : [];
    if (detail && days.length) days.forEach(dd => add('心情 ' + mdText(dd), s => { const m = (t10.rec[dd] || {})[P + s.no]; return m != null ? MOOD[m] || '' : ''; }, 11));
    const t47 = get('47'), recs = t47 ? (t47.recs || []).filter(x => String(x.k).startsWith(P)) : [];
    if (recs.length) {
      const mine = s => recs.filter(x => x.k === P + s.no).sort((a, b) => a.t - b.t);
      add('觀察紀錄筆數', s => mine(s).length, 12);
      if (detail) add('觀察紀錄', s => mine(s).map(x => { const t = new Date(x.t); return (t.getMonth() + 1) + '/' + t.getDate() + ' ' + [...(x.tags || []).map(TK.roleText), x.note].filter(Boolean).join(' '); }).join('；'), 60);
    }
    return {
      name: c, head: true, widths: [7, 12, ...cols.map(x => x.w)],
      rows: [['座號', '姓名', ...cols.map(x => x.h)], ...r.map(s => [s.no, s.name === s.no + '號' ? '' : s.name, ...cols.map(x => { const v = x.f(s); return v == null ? '' : v; })])],
      info: { n: r.length, ses: ses.length, hw: hw.length, rec: recs.length, cols: cols.length }
    };
  };
  TK.recordsXlsx = () => {
    const d = TK.rosterData(), cls = Object.keys(d.classes).filter(c => TK.parseRoster(d.classes[c] || []).length);
    if (!cls.length) return TK.toast('還沒有任何班級名單');
    const dlg = TK.dialog('📊 各班紀錄匯出 Excel', `
      <p class="muted" style="margin-top:0">一個 Excel 檔，<b>每班一個工作表</b>，每位學生一列：組別、小組加分、集點、發言次數、點名統計、作業繳交、評分規準總分、目標檢核、觀察紀錄筆數。沒有資料的工具不會出現欄位。</p>
      <div style="font-size:18px"><b>班級</b>　<button class="btn sm w" id="rxAll">全選</button> <button class="btn sm w" id="rxNone">全不選</button></div>
      <div class="row" style="flex-wrap:wrap;gap:6px 14px;margin-top:6px;max-height:160px;overflow:auto">${cls.map(c => `<label style="font-size:18px"><input type="checkbox" data-rx="${TK.esc(c)}" checked style="width:20px;height:20px"> ${TK.esc(c)}（${TK.parseRoster(d.classes[c]).length}）</label>`).join('')}</div>
      <label style="display:block;margin-top:10px;font-size:18px"><input type="checkbox" id="rxDet" style="width:20px;height:20px"> 加上明細欄（每次點名、每份作業、每個評分項目、每個目標、每天心情、觀察紀錄內容）</label>
      <div class="row" style="margin-top:14px"><button class="btn g" id="rxOk">⬇️ 匯出 Excel</button><button class="btn sm w" id="rxCancel">取消</button></div>`);
    TK.$('#rxAll', dlg).onclick = () => TK.$$('[data-rx]', dlg).forEach(b => b.checked = true);
    TK.$('#rxNone', dlg).onclick = () => TK.$$('[data-rx]', dlg).forEach(b => b.checked = false);
    TK.$('#rxCancel', dlg).onclick = () => TK.closeDialog();
    TK.$('#rxOk', dlg).onclick = () => {
      const pick = TK.$$('[data-rx]', dlg).filter(b => b.checked).map(b => b.dataset.rx), det = TK.$('#rxDet', dlg).checked;
      if (!pick.length) return TK.toast('⚠️ 請至少勾一個班級');
      const sheets = pick.map(c => TK.recordsSheet(c, det));
      const now = new Date(), stamp = now.getFullYear() + '/' + (now.getMonth() + 1) + '/' + now.getDate() + ' ' + TK.pad(now.getHours()) + ':' + TK.pad(now.getMinutes());
      const over = { name: '總覽', head: true, widths: [16, 8, 10, 10, 12, 12], rows: [['班級', '人數', '點名次數', '作業份數', '觀察紀錄筆數', '紀錄欄位數'], ...sheets.map(s => [s.name, s.info.n, s.info.ses, s.info.hw, s.info.rec, s.info.cols]), [], ['匯出時間：' + stamp + (det ? '（含明細）' : '')], ['點名統計只算有點過名的次數；作業「未交」＝沒有勾已交或遲交；評分規準總分是百分制。']] };
      saveBlob('各班紀錄_' + TK.today() + '.xlsx', TK.writeXlsx([over, ...sheets]));
      TK.closeDialog(); TK.toast('已匯出 ' + pick.length + ' 班的紀錄');
    };
  };

  /* ---------- 初始化（頂端列） ---------- */
  TK.init = (opt) => {
    TK.opt = opt || {}; TK.id = TK.opt.id;
    TK.info = (window.TOOLS || []).find(t => t.id === TK.id) || { name: TK.opt.name || document.title, icon: TK.opt.icon || '🧸' };
    const cat = (window.CATS || []).find(c => c.id === TK.info.cat);
    document.title = TK.info.name + '｜教師互動教具';
    document.body.classList.add('tool');
    const top = TK.el('header', { class: 'tk-top noprint' });
    top.innerHTML = `<a class="tk-ib" href="../index.html" title="回首頁">🏠 首頁</a>
      <div class="ttl">${TK.info.icon} ${TK.esc(TK.info.name)}<small>${cat ? cat.icon + ' ' + cat.name : ''}</small></div>
      <button class="tk-ib" id="tkCls" title="切換上課班級" style="background:#FFF3C4;border-color:#FFB74D;font-weight:800">🏫 ${TK.esc(TK.cls())}</button>
      ${TK.opt.roster ? '<button class="tk-ib" id="tkRos">👥 名單</button>' : ''}
      ${TK.opt.seats ? `<a class="tk-ib" id="tkSeat" href="座位配置.html?back=${encodeURIComponent(location.pathname.split('/').pop())}">🪑 座位</a>` : ''}
      <button class="tk-ib" id="tkHelp">❓ 說明</button>
      ${TK.opt.noData ? '' : '<button class="tk-ib" id="tkData">💾 資料</button>'}
      <button class="tk-ib" id="tkFs">🖥️ 全螢幕</button>`;
    document.body.prepend(top);
    if (TK.$('#tkRos')) TK.$('#tkRos').onclick = TK.editRoster;
    TK.$('#tkCls').onclick = TK.classPicker;
    const wkCheck = () => {
      const wk = TK.weekSuggest(), b = TK.$('#tkCls'); if (!b) return;
      const on = !!(wk && wk.exists && !wk.same);
      b.classList.toggle('tk-pulse', on); b.title = on ? '🗓️ ' + TK.weekText(wk).replace(/<[^>]+>/g, '') + '，點這裡切換' : '切換上課班級';
      const tag = on ? wk.wd + wk.name + wk.cls : '';
      if (on && sessionStorage.getItem('tk50weekTip') !== tag) { sessionStorage.setItem('tk50weekTip', tag); TK.toast('🗓️ ' + TK.weekText(wk).replace(/<[^>]+>/g, '') + '，點右上 🏫 切換'); }
    };
    wkCheck(); setInterval(wkCheck, 30000);
    if (TK.$('#tkData')) TK.$('#tkData').onclick = TK.dataPanel;
    TK.$('#tkFs').onclick = TK.fullscreen;
    TK.$('#tkHelp').onclick = () => TK.dialog('❓ ' + TK.esc(TK.info.name), `<p>${TK.esc(TK.info.desc || '')}</p><div style="line-height:1.8">${TK.opt.help || ''}</div><button class="btn" onclick="TK.closeDialog()">知道了</button>`);
    document.addEventListener('keydown', e => { if (e.key === 'Escape') TK.closeDialog(); });
  };
})();
