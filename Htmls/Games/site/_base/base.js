/* 教室伺服器底座：共用網頁元件（base.js）
 * ★ 正本在 03_教室管理/YYYYMMDD_教室伺服器底座/web/_base/，各工具裡的是同步過去的副本，請不要直接改。
 *
 *   CB.api(路徑, 資料)            呼叫伺服器（自動帶登入 token；失敗會 throw，e.message 是中文訊息）
 *   await CB.login()             學生頁：確保已登入（自動依 IP 登入，或跳出選班級座號），回傳 {cls, seat, name}
 *   CB.studentBar(el, 學生)       右上角「601 5號 王小明 [換人]」
 *   CB.hostPanel(el, {onChange}) 老師頁：名單、上課班級、線上人數、別台電腦管理
 *   CB.poll(fn, 毫秒)             每隔一段時間執行一次（連不上會顯示提示，連回來自動消失）
 *   CB.toast(訊息, 'ok'|'err')    右下角小提示
 *   CB.esc(文字)                  HTML 跳脫
 */
(function () {
  const KEY = 'cb_tok_' + location.port;
  const $ = (s, el = document) => el.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function el(html) {
    const t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  }

  async function api(path, data, opts = {}) {
    const headers = {};
    const tok = localStorage.getItem(KEY);
    if (tok) headers['X-CB-Token'] = tok;
    let body;
    if (data !== undefined) { headers['Content-Type'] = 'application/json'; body = JSON.stringify(data); }
    const r = await fetch(path, { method: data === undefined ? 'GET' : 'POST', headers, body, cache: 'no-store' });
    let j;
    try { j = await r.json(); } catch (e) { j = { ok: false, msg: '伺服器回應看不懂（' + r.status + '）' }; }
    if (r.status === 401 && !opts.keepToken) localStorage.removeItem(KEY);
    if (!j.ok) { const e = new Error(j.msg || '失敗'); e.code = r.status; e.data = j; throw e; }
    return j;
  }

  let toastBox;
  function toast(msg, kind = 'ok') {
    if (!toastBox) { toastBox = el('<div class="cb-toasts"></div>'); document.body.appendChild(toastBox); }
    const t = el(`<div class="cb-toast ${kind}">${esc(msg)}</div>`);
    toastBox.appendChild(t);
    setTimeout(() => t.classList.add('out'), 2600);
    setTimeout(() => t.remove(), 3100);
  }

  let offline;
  function setOffline(on) {
    if (on && !offline) { offline = el('<div class="cb-offline">⚠ 連不上老師的電腦，正在重試…</div>'); document.body.appendChild(offline); }
    if (!on && offline) { offline.remove(); offline = null; }
  }

  function poll(fn, ms = 2000) {
    let stop = false, timer;
    async function run() {
      if (stop) return;
      try { await fn(); setOffline(false); }
      catch (e) { if (e instanceof TypeError) setOffline(true); else if (e.code === 401) { stop = true; location.reload(); } else console.warn(e); }
      timer = setTimeout(run, document.hidden ? ms * 3 : ms);
    }
    run();
    return { stop() { stop = true; clearTimeout(timer); }, now() { clearTimeout(timer); run(); } };
  }

  /* ---------------- 學生登入 ---------------- */
  async function login() {
    const me = await api('/api/me');
    if (me.token) localStorage.setItem(KEY, me.token);
    if (me.student || me.login === 'none' || me.need_login === false) return me.student;
    return new Promise(resolve => showLogin(me, resolve));
  }

  function showLogin(me, resolve) {
    const box = el(`<div class="cb-modal"><div class="cb-dialog">
      <h2>👋 請選你的座位</h2><div class="cb-login"></div><p class="cb-hint"></p></div></div>`);
    document.body.appendChild(box);
    const area = $('.cb-login', box), hint = $('.cb-hint', box);
    async function go(d) {
      try {
        const r = await api('/api/login', d);
        localStorage.setItem(KEY, r.token);
        box.remove();
        resolve(r.student);
      } catch (e) { hint.textContent = e.message; }
    }
    if (!me.classes.length) {          // 還沒有名單：自己填
      area.innerHTML = `<label>班級 <input class="cb-in" name="cls" placeholder="例如 601" maxlength="12"></label>
        <label>座號 <input class="cb-in" name="seat" type="number" min="1" max="99"></label>
        <label>姓名 <input class="cb-in" name="name" maxlength="20"></label>
        <button class="cb-btn main">進入</button>`;
      $('button', area).onclick = () => go({ cls: $('[name=cls]', area).value, seat: $('[name=seat]', area).value, name: $('[name=name]', area).value });
      return;
    }
    function pick(cls) {
      const list = me.students[cls] || [];
      area.innerHTML = (me.classes.length > 1 ? `<button class="cb-btn small cb-back">← 換班級</button>` : '') +
        `<h3>${esc(cls)}</h3><div class="cb-seats">` +
        list.map(s => `<button class="cb-seat" data-seat="${s.seat}"><b>${s.seat}</b>${esc(s.name)}</button>`).join('') + '</div>';
      area.querySelectorAll('.cb-seat').forEach(b => b.onclick = () => go({ cls, seat: +b.dataset.seat }));
      const back = $('.cb-back', area);
      if (back) back.onclick = classes;
    }
    function classes() {
      area.innerHTML = '<div class="cb-seats">' + me.classes.map(c => `<button class="cb-seat cls">${esc(c)}</button>`).join('') + '</div>';
      area.querySelectorAll('.cb-seat').forEach(b => b.onclick = () => pick(b.textContent));
    }
    if (me.classes.length === 1) pick(me.classes[0]); else classes();
    if (me.current) hint.textContent = '現在上課：' + me.current;
  }

  function studentBar(host, stu) {
    if (!stu) { host.innerHTML = ''; return; }
    host.innerHTML = `<span class="cb-me">${esc(stu.cls)}　${stu.seat} 號　<b>${esc(stu.name)}</b></span>
      <button class="cb-btn small ghost">換人</button>`;
    $('button', host).onclick = async () => {
      if (!confirm('要換成別人登入嗎？')) return;
      try { await api('/api/logout', {}); } catch (e) { }
      localStorage.removeItem(KEY);
      location.reload();
    };
  }

  /* ---------------- 老師：名單與上課班級 ---------------- */
  async function readFileText(file) {
    const buf = await file.arrayBuffer();
    try { return new TextDecoder('utf-8', { fatal: true }).decode(buf); }
    catch (e) { return new TextDecoder('big5').decode(buf); }      // Excel 存的 CSV 常是 Big5
  }

  function hostPanel(host, opts = {}) {
    host.classList.add('cb-panel');
    host.innerHTML = `
      <div class="cb-row">
        <label>上課班級 <select class="cb-in cb-cur"></select></label>
        <span class="cb-online"></span>
        <span class="cb-grow"></span>
        <button class="cb-btn small ghost cb-toggle">📋 名單</button>
        <button class="cb-btn small ghost cb-admin" title="給老師的另一台電腦（筆電、平板）開老師頁">🔑 別台電腦管理</button>
      </div>
      <div class="cb-more" hidden>
        <p class="cb-hint">名單是<b>所有教室工具共用</b>的（在任何一支工具匯入都一樣）：<code class="cb-shared"></code></p>
        <div class="cb-classes"></div>
        <details><summary>➕ 匯入名單</summary>
          <p class="cb-hint">每行一位：<code>班級,座號,姓名,IP</code>（IP 可省略），或小畫家班級對應表的 <code>IP,座號,姓名</code>（要填班級）。同一班會整班換掉。</p>
          <div class="cb-row"><label>班級（名單裡沒有班級欄才要填） <input class="cb-in cb-icls" maxlength="12" style="width:6em"></label>
            <input type="file" class="cb-file" accept=".csv,.txt" multiple></div>
          <textarea class="cb-in cb-text" rows="5" placeholder="601,1,王小明,172.16.9.1"></textarea>
          <button class="cb-btn main cb-import">匯入</button>
        </details>
      </div>`;
    const sel = $('.cb-cur', host), more = $('.cb-more', host);
    let data = null, sig = '';
    $('.cb-toggle', host).onclick = () => { more.hidden = !more.hidden; };
    $('.cb-admin', host).onclick = async () => {
      const r = await api('/api/h/base/admin_url');
      try { await navigator.clipboard.writeText(r.url); toast('已複製網址（只給老師用）'); }
      catch (e) { prompt('複製這個網址到老師的另一台電腦（只給老師用）', r.url); }
    };
    sel.onchange = async () => {
      try { await api('/api/h/base/current', { cls: sel.value }); toast(sel.value ? '上課班級：' + sel.value : '不指定班級'); await refresh(); opts.onChange && opts.onChange(); }
      catch (e) { toast(e.message, 'err'); }
    };
    $('.cb-file', host).onchange = async ev => {
      const files = [...ev.target.files];
      for (const f of files) {
        const text = await readFileText(f);
        const cls = files.length > 1 ? f.name.replace(/\.[^.]+$/, '') : ($('.cb-icls', host).value || f.name.replace(/\.[^.]+$/, ''));
        await doImport(text, cls);
      }
      ev.target.value = '';
    };
    $('.cb-import', host).onclick = () => doImport($('.cb-text', host).value, $('.cb-icls', host).value);
    async function doImport(text, cls) {
      try {
        const r = await api('/api/h/base/import', { text, cls, replace: true });
        toast('匯入 ' + Object.entries(r.classes).map(([c, n]) => `${c}（${n} 人）`).join('、') + (r.errors.length ? `，${r.errors.length} 行看不懂` : ''));
        $('.cb-text', host).value = '';
        await refresh(); opts.onChange && opts.onChange();
      } catch (e) { toast(e.message, 'err'); }
    }
    async function refresh() {
      data = await api('/api/h/base/roster');
      const s = JSON.stringify([data.current, Object.keys(data.classes), data.roster_rev]);
      $('.cb-online', host).textContent = `🟢 線上 ${data.online.length} 人`;
      if (s === sig) return data;
      sig = s;
      $('.cb-shared', host).textContent = data.shared;
      sel.innerHTML = '<option value="">（不指定：學生自己選）</option>' +
        Object.keys(data.classes).map(c => `<option ${c === data.current ? 'selected' : ''}>${esc(c)}</option>`).join('');
      const cl = Object.entries(data.classes);
      $('.cb-classes', host).innerHTML = cl.length ? cl.map(([c, l]) =>
        `<span class="cb-chip">${esc(c)}　${l.length} 人${l.some(s => s.ip) ? '　🖥️ ' + l.filter(s => s.ip).length : ''}</span>`).join('') :
        '<span class="cb-hint">還沒有名單。沒有名單時，學生自己填班級、座號、姓名。</span>';
      if (!cl.length) more.hidden = false;
      return data;
    }
    const p = poll(refresh, 2500);
    return { refresh: () => refresh(), get data() { return data; }, stop: p.stop };
  }

  window.CB = { api, login, studentBar, hostPanel, poll, toast, esc, el, $ };
})();
