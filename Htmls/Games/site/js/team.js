/* 著作權所有 © 2026 Jyun Han Chen
 * 合作模式的畫面：每半秒同步位置、3D 房間裡的隊友、左上角的隊友列、招呼語。線索怎麼分、分數怎麼算都在伺服器。
 * G（main.js）提供：G.run、G.page()、G.pid()、G.pull()（拿完整狀態）、G.room() */
window.Team = (function () {
  const T = THREE, W = World, $ = CB.$, esc = CB.esc, COL = ['#ffb347', '#6ab7ff', '#ff8fc7', '#8fe08a'], X = { col: COL };
  let grp = null, av = {}, pos = [], on = [], said = 0, emotes = [], sendSay = -1, open = false, busy = false, rid = '', hud = '';
  const team = () => (window.G && G.run && G.run.team) || null;
  X.name = i => { const m = team() && team()[i]; return m ? m.name || `${m.cls}-${m.seat}` : '隊友'; };
  X.face = i => `<img class="face" style="--c:${COL[i]}" src="_lib/art/p_${team()[i].animal}.webp" alt="">`;

  /* ---------- 隊友的樣子：斗篷＋動物半身像＋名牌 ---------- */
  function tag(m, i) { return W.canvasTex(384, 128, g => drawTag(g, i, '')); }
  function drawTag(g, i, say) {
    g.font = 'bold 46px "Microsoft JhengHei", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const t = say || X.name(i); let s = 46; while (g.measureText(t).width > 340 && s > 18) g.font = `bold ${s -= 2}px "Microsoft JhengHei", sans-serif`;
    const w = Math.min(380, g.measureText(t).width + 40); g.beginPath(); g.roundRect(192 - w / 2, 28, w, 72, 30); g.fillStyle = say ? '#fffaf0' : 'rgba(10,14,34,.8)'; g.fill(); g.lineWidth = 6; g.strokeStyle = COL[i]; g.stroke(); g.fillStyle = say ? '#2b1a10' : '#fff'; g.fillText(t, 192, 66);
  }
  function make(i) {
    const m = team()[i], g = new T.Group(), c = new T.Color(COL[i]), hex = k => '#' + c.clone().multiplyScalar(k).getHexString();
    const skin = W.canvasTex(256, 128, (q, w, h) => { const l = q.createLinearGradient(0, 0, w, 0); [0, .25, .5, .75, 1].forEach((p, n) => l.addColorStop(p, hex([.34, .62, .3, .16, .34][n]))); q.fillStyle = l; q.fillRect(0, 0, w, h); const d = q.createLinearGradient(0, 0, 0, h); d.addColorStop(0, 'rgba(255,255,255,.12)'); d.addColorStop(1, 'rgba(0,0,0,.55)'); q.fillStyle = d; q.fillRect(0, 0, w, h); q.fillStyle = 'rgba(0,0,0,.16)'; for (let n = 0; n < 12; n++) q.fillRect(n * w / 12, 0, 6, h); q.fillStyle = hex(.95); q.fillRect(0, h - 12, w, 7); });
    const P = [[.37, .02], [.36, .1], [.3, .4], [.27, .75], [.26, 1.0], [.22, 1.1], [.02, 1.15]].map(p => new T.Vector2(...p)), body = new T.Mesh(new T.LatheGeometry(P, 24), new T.MeshBasicMaterial({ map: skin }));
    const sh = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: W.TX.halo, color: 0, transparent: true, opacity: .6, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = .022;
    const head = W.sprite(W.tex('p_' + m.animal), .72), name = W.sprite(tag(m, i), 1); head.position.y = 1.36; name.scale.set(.75, .25, 1); name.position.y = 1.88; name.renderOrder = 6; g.add(sh, body, head, name); grp.add(g);
    return av[i] = { g, body, head, name, k: i * 2, x: 0, z: 0, say: 0, fresh: true };
  }
  const talk = (i, t) => { const a = av[i]; if (a) { a.name.material.map.redraw(g => drawTag(g, i, t)); a.name.scale.set(1.05, .35, 1); a.say = performance.now() + 5000; } };
  let last = 0;
  function frame(t) {
    requestAnimationFrame(frame); const dt = Math.min(.1, (t - last) / 1000); last = t; const tm = team(); if (!grp) return; const show = tm && G.page() === 'game' && W.mode() === 'walk'; grp.visible = !!show; if (!show) return;
    tm.forEach((m, i) => {
      const p = pos[i], here = !m.me && on[i] && p && p[3] === G.room(); let a = av[i]; if (!here) { if (a) { a.g.visible = false; a.fresh = true; } return; } a = a || make(i); a.g.visible = true;
      if (a.fresh) { a.x = p[0]; a.z = p[1]; a.fresh = false; } const k = Math.min(1, dt * 5), dx = p[0] - a.x, dz = p[1] - a.z; a.x += dx * k; a.z += dz * k; const go = Math.min(1, Math.hypot(dx, dz) * 3); a.k += dt * (1.6 + go * 8);
      a.g.position.set(a.x, 0, a.z); a.body.rotation.y = p[2]; a.head.position.y = 1.36 + Math.sin(a.k) * (.012 + .03 * go); a.body.scale.y = 1 + Math.sin(a.k) * .012;
      const d = Math.hypot(a.x - W.me.x, a.z - W.me.z), o = Math.max(0, Math.min(1, (d - .55) / .6)); a.g.visible = o > .02; a.g.traverse(q => { if (q.material) { q.material.transparent = true; q.material.opacity = (q.material.color.r + q.material.color.g + q.material.color.b ? 1 : .6) * o; } });   // 太靠近就變透明，才不會擋住視線
      if (a.say && performance.now() > a.say) { a.say = 0; a.name.scale.set(.75, .25, 1); a.name.material.map.redraw(g => drawTag(g, i, '')); }
    });
  }

  /* ---------- 隊友列 ---------- */
  function draw() {
    const tm = team(), el = $('#team'); if (!tm) { el.hidden = true; return; } el.hidden = false; const lines = tm.map((m, i) => {
      if (m.me) return ''; const p = pos[i], q = p && p[4] && G.run.puz[p[4]], st = m.left ? '離開了' : !on[i] ? '離線' : q ? '🔍 ' + q.name : p ? G.roomName(p[3]) : ''; return `<span class="mate ${on[i] && !m.left ? '' : 'off'}" style="--c:${COL[i]}">${X.face(i)}<span><b>${esc(X.name(i))}</b><small>${esc(st)}</small></span></span>`;
    }).join(''), h = lines + `<button id="b-say" title="跟隊友打招呼" aria-expanded="${open}">💬<span>說英文</span></button>${open ? `<span class="says">${emotes.map((t, i) => `<button data-say="${i}">${esc(t)}</button>`).join('')}</span>` : ''}`; if (h !== hud) { hud = h; el.innerHTML = h; }
  }
  $('#team').addEventListener('click', e => { const s = e.target.closest('[data-say]'); if (s) { sendSay = +s.dataset.say; open = false; Snd.say(['e' + sendSay]); CB.toast('你說：' + emotes[sendSay]); draw(); sync(); } else if (e.target.closest('#b-say')) { open = !open; draw(); } });

  /* ---------- 同步 ---------- */
  async function sync() {
    const tm = team(); if (!tm || G.page() !== 'game' || busy) return; busy = true; const id = G.run.id, me = W.me, d = { run: id, x: +me.x.toFixed(2), z: +me.z.toFixed(2), a: +me.yaw.toFixed(2), room: G.room(), p: G.pid() }; if (sendSay >= 0) { d.say = sendSay; sendSay = -1; }
    try {
      const r = await CB.api('/api/sync', d); if (!team() || G.run.id !== id) return; if (r.v < 0) { await G.pull(); return; } pos = r.pos; on = r.on;
      r.say.forEach(([n, i, t]) => { if (n <= said) return; said = n; if (tm[i] && !tm[i].me) { talk(i, t); CB.toast(`${X.name(i)}：${t}`); const k = emotes.indexOf(t); if (k >= 0 && !G.pid()) Snd.say(['e' + k]); } });
      if (r.v !== G.run.v || tm.some((m, i) => m.on !== on[i])) await G.pull(); draw();
    } catch (e) { if (e.code === 401) location.reload(); } finally { busy = false; }
  }
  X.start = () => {
    const tm = team(); if (!grp) { grp = new T.Group(); W.scene().add(grp); requestAnimationFrame(frame); } if (tm && rid === G.run.id) return draw(); Object.values(av).forEach(a => grp.remove(a.g)); av = {}; pos = []; on = tm ? tm.map(m => m.on) : []; said = 0; rid = tm ? G.run.id : ''; hud = ''; open = false; draw(); sync();
  };
  X.setEmotes = l => { if (l) emotes = l; };
  X.avatars = () => Object.entries(av).filter(([, a]) => a.g.visible).map(([i, a]) => [+i, a.x, a.z]);
  setInterval(sync, 500);
  return X;
})();
