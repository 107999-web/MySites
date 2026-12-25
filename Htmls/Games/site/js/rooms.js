/* 著作權所有 © 2026 Jyun Han Chen
 * 第一章的三間房間：哪些東西可以點、九個謎題的 3D 操作、解開後的演出（第二～六章在 rooms2.js～rooms6.js，共用這裡的零件 X.K）。
 * G（main.js）提供：G.run 目前狀態、G.solve(謎題, 答案) → {right, solved…}、G.panel(謎題, 選項)、G.closePanel()、G.say(文字)、G.star(i)、G.enter(房間) */
window.Rooms = (function () {
  const T = THREE, W = World, P2 = Math.PI / 2, X = {};
  const NAMES = ['study', 'potion', 'tower', 'garden', 'kitchen', 'dome', 'ship', 'coral', 'treasure', 'station', 'base', 'ufo', 'lab', 'jungle', 'cave', 'train', 'market', 'airport', 'magicroom', 'arena', 'spire', 'choco', 'village', 'castle', 'clinic', 'savanna', 'rescue', 'gallery', 'office', 'hideout'], START = NAMES.map((_, i) => [0, i === 1 ? 3.35 : 3.4, 0]);
  const done = p => !!G.run.puz[p].done, ready = p => G.run.puz[p].ready, open = p => ready(p) && !done(p);
  const COLOR = { red: 0xff6a4a, blue: 0x6aa8ff, green: 0x6aff8a, yellow: 0xffd84a, white: 0xffffff }, CC = ['red', 'blue', 'green', 'yellow', 'white'];
  const SPOTS = [[[-4.5, 2.35, -2.1], [4.35, .85, 2.3], [1.35, .8, 3.6], [-2.8, 3.8, -4.15], [3.2, .62, -3.85]], [[-4.4, 1.6, -3.8], [4.35, 1.15, 3.4], [-2.6, 3.3, 4.2], [0, 3.25, -4.2], [2.7, 1.25, 2.7]], [[3.5, 1.1, -2.5], [1.9, 1.15, 3.8], [-3.7, 1.35, 3.4], [-1.2, .95, -4.1], [.2, 3.2, .3]],
    [[-3.35, 1.95, -3.0], [3.4, 1.25, -2.5], [2.6, 1.3, 3.6], [-4.3, 1.1, 3.0], [.3, 3.3, 1.2]], [[-3.2, 1.75, -3.8], [3.0, 3.0, -4.0], [4.35, 1.2, 3.4], [-2.5, 2.5, 4.1], [-4.1, 1.0, 3.3]], [[-3.4, 1.3, -3.6], [1.15, 2.1, -4.0], [2.7, 3.1, -2.1], [-1.9, 1.1, 3.9], [3.4, 3.05, 4.1]],
    [[-2.1, 1.15, -3.7], [3.9, 1.65, -3.7], [-1.8, 1.15, 3.9], [3.5, 1.5, 3.3], [1.9, 1.0, 3.8]], [[-3.0, .95, 3.4], [3.0, .95, 3.4], [-3.6, 1.7, -3.2], [3.6, 1.7, -3.2], [1.25, 3.2, 3.9]], [[-4.0, 1.1, 3.3], [2.15, 1.1, 3.7], [-2.75, 1.75, -3.2], [3.55, 2.75, -3.4], [0, 1.2, 1.5]],
    [[-4.3, 1.6, -3.8], [2.7, 1.2, -4.0], [4.4, 1.2, -3.85], [-2.4, 1.0, 3.95], [2.3, 2.9, 2.6]], [[-3.0, 1.3, -4.0], [3.3, 1.35, -4.0], [2.45, 1.6, 3.9], [-3.3, .95, 3.9], [-2.4, 2.9, 3.0]], [[-4.0, 1.9, -3.5], [4.0, 1.9, -3.5], [-2.5, 1.2, 3.9], [3.9, 1.9, 3.5], [0, 3.3, 1.4]],
    [[-2.95, 1.4, -3.95], [4.0, 1.65, -3.95], [-4.4, .9, -3.3], [3.0, 2.8, 4.0], [0, 3.2, .6]], [[-3.9, 1.5, -3.4], [3.9, 1.4, -3.4], [2.4, 1.05, 3.9], [-2.4, 1.05, 3.9], [1.4, 2.9, 1.4]], [[-4.0, 1.25, -3.4], [4.0, 1.25, -3.4], [2.4, 1.2, 3.75], [-2.4, 1.2, 3.75], [-1.0, 3.0, 1.5]],
    [[-3.5, 1.45, -4.05], [3.7, 1.42, -4.0], [-3.35, 1.05, 2.05], [2.8, 2.6, 4.0], [0, 2.6, 1.7]], [[-3.2, 1.35, -3.75], [3.1, 1.6, -3.75], [2.4, 1.0, 4.0], [-2.4, 1.0, 4.0], [1.2, 2.9, 1.2]], [[-3.75, 1.25, -3.5], [3.75, 1.95, -3.6], [2.3, 2.3, 4.0], [-4.2, 1.1, 3.5], [0, 2.7, 1.5]],
    [[-2.6, 1.45, -3.95], [2.95, 1.55, -4.0], [-3.15, 1.15, 2.1], [3.15, 1.15, 2.1], [0, 2.8, 1.3]], [[-2.6, 1.3, -4.0], [2.9, 1.3, -4.0], [2.6, 1.35, 3.9], [-2.6, 1.35, 3.9], [1.2, 2.8, 1.4]], [[-3.75, 1.8, -3.3], [3.75, 1.75, -3.3], [2.9, 2.2, 3.85], [-4.35, 1.45, 3.3], [0, 2.8, 1.5]],
    [[-3.0, 1.35, -3.95], [3.1, 1.4, -3.95], [2.7, 1.35, 3.85], [-2.7, 1.35, 3.85], [0, 2.8, 1.3]], [[-1.55, 1.3, -3.6], [2.9, 1.6, -3.3], [2.8, 1.35, 3.8], [-2.6, 1.75, 3.5], [1.2, 2.8, 1.4]], [[-3.7, 1.95, -3.2], [3.75, 1.35, -3.3], [2.7, 1.5, 3.85], [-2.7, 1.5, 3.85], [0, 2.7, 1.5]],
    [[-2.5, 1.35, -4.0], [3.5, 1.4, -4.0], [2.8, 2.2, 3.8], [-2.5, 1.3, 3.85], [0, 2.7, 1.4]], [[-3.1, 1.35, -3.65], [3.1, 1.15, -3.6], [2.6, 1.0, 3.8], [-3.5, 1.15, 3.8], [1.2, 2.7, 1.4]], [[-4.25, 1.1, -3.4], [3.4, 1.0, -3.85], [2.8, 1.5, 3.85], [-3.0, 1.45, 3.9], [0, 2.7, 1.5]],
    [[-2.35, 1.35, -3.9], [3.75, 1.5, -3.95], [2.8, 2.2, 3.8], [-2.8, 1.35, 3.85], [0, 2.8, 1.4]], [[-3.0, 1.35, -3.95], [2.4, 1.3, -3.95], [2.6, 1.5, 3.8], [-2.6, 1.3, 3.8], [1.2, 2.7, 1.4]], [[-4.2, 1.3, -3.4], [3.5, 1.35, -3.8], [2.8, 1.5, 3.85], [-2.9, 1.5, 3.85], [0, 2.7, 1.5]]];
  let stars = {}, cur = null;                                                 // 正在解的謎題
  X.cur = () => cur;

  /* ---------- 共用零件 ---------- */
  const font = (g, s, f = 'Georgia, "Times New Roman", serif', w = 'bold') => { g.font = `${w} ${s}px ${f}`; g.textAlign = 'center'; g.textBaseline = 'middle'; };
  let root = null; const put = o => { root.add(o); return o; };
  const boxMat = (face, side) => [side, side, side, side, face, side].map(m => m);
  const mat = (map, color = 0xffffff) => new T.MeshBasicMaterial({ map: map || null, color });
  function fly(m, to, sec = .32, rot) { const p = m.position.clone(), q = new T.Vector3(...to), r0 = m.rotation.y; return W.anim(sec, t => { m.position.lerpVectors(p, q, t); m.position.y += Math.sin(t * Math.PI) * .1; if (rot !== undefined) m.rotation.y = r0 + (rot - r0) * t; }); }
  function shake(ms) { const a = ms.map(m => m.position.clone()); return W.anim(.45, t => ms.forEach((m, i) => { m.position.x = a[i].x + (root.userData.ax === 'x' ? 0 : Math.sin(t * 28) * .02 * (1 - t)); m.position.z = a[i].z + (root.userData.ax === 'x' ? Math.sin(t * 28) * .02 * (1 - t) : 0); })); }
  function glowNode(n, k) { const o = W.node(n); if (o) o.material.color.setScalar(k); }
  const burst = (x, y, z, n = 26, color = 0xffd27a) => { for (let i = 0; i < n; i++) { const s = put(W.sprite(W.TX.star, .05 + Math.random() * .1, { color, blending: T.AdditiveBlending })), a = Math.random() * 6.28, b = Math.random() * 2 - 1, r = .4 + Math.random() * .9; s.position.set(x, y, z); W.tween(.7 + Math.random() * .7, t => { s.position.set(x + Math.cos(a) * r * t, y + b * r * t + .3 * t - .5 * t * t, z + Math.sin(a) * r * t); s.material.opacity = 1 - t; }, () => root.remove(s)); } };
  X.burst = burst;

  // 字母書、句子齒輪、符文石共用：點一下放到格子裡，再點一下拿回來
  function tiles(pid, list, n, mk, pool, slot) {
    const it = list.map((t, i) => { const m = mk(t, i); m.position.set(...pool(i, list.length)); put(m); return { t, i, m, at: -1, b: false }; }), sl = Array(n).fill(null);
    const upd = () => G.canSubmit(sl.every(Boolean));
    const api = {
      tap(o) { if (G.busy) return; Snd.fx('tick'); if (o.at >= 0) { sl[o.at] = null; o.at = -1; fly(o.m, pool(o.i, list.length)); } else { const k = sl.indexOf(null); if (k < 0) return; sl[k] = o; o.at = k; fly(o.m, slot(k, n)); } upd(); },
      reset() { it.forEach(o => { if (o.at >= 0) { sl[o.at] = null; o.at = -1; fly(o.m, pool(o.i, list.length)); } }); upd(); },
      key(c) { const o = it.find(q => q.at < 0 && q.t.toUpperCase() === c.toUpperCase()); if (o) api.tap(o); return !!o; },
      back() { for (let k = n - 1; k >= 0; k--) if (sl[k]) { api.tap(sl[k]); return; } },
      value: () => sl.map(o => o ? o.t : ''), list: it, slots: sl, shake: () => shake(it.map(o => o.m)), arm() { it.forEach(o => W.pickClose(o.m, () => api.tap(o))); },
    };
    return api;
  }

  /* ---------- 進房間 ---------- */
  X.starOff = i => { const f = stars[i]; if (f) f(); };
  X.enter = async (i, stay) => {                                 // stay＝重新整理這一間，人留在原地（隊友解開謎題時）
    const tm = G.run.team, k = tm ? tm.findIndex(m => m.me) : 0, a = stay ? null : [START[i][0] + (tm ? [0, -.8, .8, 0][k] : 0), START[i][1] + (k === 3 ? -.7 : 0), START[i][2]]; cur = null; root = await W.load(NAMES[i], a); root.userData.ax = 'z'; X.room = i; window.G.scene = root;
    W.node('glow_way').visible = false;
    [study, potion, tower, ...X.more][i]();
    stars = {}; G.run.stars.forEach(s => { if (s.room === i && !s.got) star(s); });
  };
  function star(s) {
    const [x, y, z] = SPOTS[s.room][s.spot], m = put(W.sprite(W.tex('butterfly'), .3)), h = W.halo(x, y, z, .8, 0xffd27a, .4); m.position.set(x, y, z);
    W.onTick((dt, t) => { m.scale.set(.3 * (.55 + .45 * Math.abs(Math.sin(t * 5 + x))), .3, 1); m.position.y = y + Math.sin(t * 1.4 + x) * .05; });
    W.add('star' + s.i, { box: [x, y, z, .42, .42, .42], label: '紙蝴蝶', nomark: true, look: [x, y, z], go: async () => { const r = await G.star(s.i); if (r) stars[s.i] && stars[s.i](); } });
    stars[s.i] = () => { delete stars[s.i]; W.remove('star' + s.i); burst(x, y, z, 18); W.tween(1.1, t => { m.position.y = y + t * 1.2; m.material.opacity = 1 - t; h.material.opacity = .4 * (1 - t); }, () => root.remove(m, h)); };
  }
  const goDoor = (id, box, stand, to, label) => W.add(id, { box, stand, label, look: box, go: () => G.enter(to) });

  // 打開的門後面：畫一條往裡面走的拱形通道，地上有光
  function portal(x, z, ry, w, h, c1, c2, img) {
    const t = img ? W.tex(img) : W.canvasTex(256, 420, (g, W_, H) => { g.fillStyle = '#120c14'; g.fillRect(0, 0, W_, H); for (let i = 31; i >= 0; i--) { const d = i / 31, k = .15 + .87 * Math.pow(d, 1.7), a = W_ / 2 * k, cy = H * .52, top = cy - H * .5 * k, bot = cy + H * .47 * k, rib = i % 5 === 3, q = (.12 + .88 * Math.pow(1 - d, 1.4)) * (rib ? 1.12 : .86), path = () => { g.beginPath(); g.moveTo(128 - a, bot); g.lineTo(128 - a, top + a); g.arc(128, top + a, a, Math.PI, 0); g.lineTo(128 + a, bot); g.closePath(); }; const m = (rib ? c1 : c1.map((v, n) => (v + c2[n] * 2) / 3)).map(v => Math.min(255, v * q | 0)); path(); g.fillStyle = `rgb(${m.join()})`; g.fill(); g.fillStyle = `rgba(0,0,0,${.10 + .1 * d})`; g.fillRect(128 - a, bot - H * .02 * k, a * 2, H * .02 * k); } const q = g.createRadialGradient(128, 215, 5, 128, 215, 190); q.addColorStop(0, 'rgba(255,250,225,.95)'); q.addColorStop(.3, `rgba(${c1},.5)`); q.addColorStop(1, `rgba(${c1},0)`); g.fillStyle = q; g.fillRect(0, 0, W_, H); });
    const m = put(W.plane(w, h, t, { transparent: false })), fx = Math.sin(ry), fz = Math.cos(ry); m.position.set(x, h / 2, z); m.rotation.y = ry;
    const f = put(W.plane(w * 1.7, 2.6, W.canvasTex(64, 128, g => { const q = g.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, `rgba(${c1},.95)`); q.addColorStop(1, `rgba(${c1},0)`); g.fillStyle = q; g.beginPath(); g.moveTo(14, 0); g.lineTo(50, 0); g.lineTo(64, 128); g.lineTo(0, 128); g.fill(); }), { blending: T.AdditiveBlending, depthWrite: false })); f.rotation.order = 'YXZ'; f.rotation.set(-P2, ry, 0); f.position.set(x + fx * 1.32, .035, z + fz * 1.32); return m;
  }
  /* ================= 第一間：書房 ================= */
  function archWindow(x, y, z, w, h, ry, map, u0, u1, v0 = 0, v1 = 1, dim = 0xffffff) {
    const s = new T.Shape(), a = w / 2 - .02, k = h * .62; s.moveTo(-a, 0); s.lineTo(a, 0); s.lineTo(a, k); for (const t of [.2, .4, .6, .8, 1]) s.lineTo(a * Math.pow(Math.max(0, Math.cos(t * P2)), .8), k + h * .38 * Math.sin(t * P2)); for (const t of [.8, .6, .4, .2]) s.lineTo(-a * Math.pow(Math.cos(t * P2), .8), k + h * .38 * Math.sin(t * P2)); s.lineTo(-a, k);
    const g = new T.ShapeGeometry(s), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, u0 + (u1 - u0) * (p.getX(i) / w + .5), v0 + (v1 - v0) * p.getY(i) / h);
    const m = put(new T.Mesh(g, new T.MeshBasicMaterial({ map, color: dim }))); m.position.set(x, y, z); m.rotation.y = ry; return m;
  }
  function study() {
    const sky = W.tex('b_sky'); archWindow(4.965, .95, -2.1, 1.3, 2.6, -P2, sky, .5, .78); archWindow(4.965, .95, 2.1, 1.3, 2.6, -P2, sky, .14, .42);
    for (const z of [-2.1, 2.1]) { const g = put(W.plane(1.5, 3.4, W.canvasTex(64, 128, (c) => { const q = c.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, 'rgba(150,190,255,.34)'); q.addColorStop(1, 'rgba(150,190,255,0)'); c.fillStyle = q; c.fillRect(0, 0, 64, 128); const e = c.createLinearGradient(0, 0, 64, 0); e.addColorStop(0, '#000'); e.addColorStop(.35, 'rgba(0,0,0,0)'); e.addColorStop(.65, 'rgba(0,0,0,0)'); e.addColorStop(1, '#000'); c.globalCompositeOperation = 'destination-out'; c.fillStyle = e; c.fillRect(0, 0, 64, 128); }), { blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); g.position.set(3.75, 1.35, z); g.rotation.set(0, -P2, 0); g.rotation.order = 'YXZ'; g.rotation.x = -.95; }
    // 紙條與八個藏東西的地方
    W.add('note', { box: [.05, .95, -.6, .7, .3, .55], stand: [.1, .3], label: '桌上的紙條', look: [.05, .82, -.6], go: () => G.note() });
    const H = { vase: ['花瓶', [-4.1, 1.3, -3.35, .5, 1, .5], [-3.45, -2.5], 'i_vase'], globe: ['地球儀', [2.75, .75, 1, .8, 1.3, .8], [2.2, 1.9], 'i_globe'], rug: ['地毯', [0, .06, 1.7, 2.6, .16, 1.8], [0, 3.2], 'i_rug'],
      drawer: ['小桌子的抽屜', [3.95, .75, -3.0, .75, 1.1, .7], [3.4, -2.2], 'i_drawer'], armchair: ['扶手椅', [-2.7, .6, 1.6, 1, 1.2, 1], [-2.6, .55], 'i_armchair'], clock: ['落地鐘', [4.72, 1.2, 0, .6, 2.4, .7], [3.8, 0], 'i_clock'],
      chest: ['大木箱', [-3.7, .4, 3.75, 1.2, .8, .8], [-2.6, 3.3], 'i_chest'], plant: ['盆栽', [4.05, .7, 3.75, .9, 1.4, .8], [3.2, 3.2], 'i_plant'] };
    if (!done('find')) for (const k in H) {
      const [label, box, stand, node] = H[k];
      W.add('h_' + k, { box, stand, label, look: [box[0], Math.max(.3, box[1]), box[2]], nomark: true, go: async () => {
        if (G.busy) return; if (!G.read.find) { G.say('先看看書桌上的紙條，再決定要找哪裡。', 'point'); return; }
        const o = W.node(node), lid = k === 'chest' && W.node('i_chestlid'), r0 = o.rotation.clone(), p0 = o.position.clone(); Snd.fx('rustle');
        const mv = W.anim(.7, t => { const s = Math.sin(t * Math.PI); if (k === 'drawer') o.position.z = p0.z + .24 * s; else if (lid) lid.rotation.x = 1.0 * s; else if (k === 'rug') { o.position.y = p0.y + .1 * s; o.rotation.z = r0.z + .05 * s; } else if (k === 'globe') o.rotation.y = r0.y + 6.283 * t; else { o.rotation.z = r0.z + .05 * Math.sin(t * 18) * (1 - t); } });
        const r = await G.solve('find', k); await mv; o.rotation.copy(r0); o.position.copy(p0); if (!r) return;
        if (r.right) { burst(box[0], box[1] + .3, box[2]); for (const q in H) W.remove('h_' + q); } else G.say('這裡什麼都沒有。再讀一次紙條，注意是「哪一樣東西」和「位置」。', 'think'); } });
    }
    // 五色蠟燭（在壁爐上）
    const cz = i => .6 - i * .5, lit = {};
    W.add('candles', { box: [-4.62, 1.75, -.4, .6, .6, 2.6], stand: [-3.0, -.4], label: '五色蠟燭', when: () => !done('candles'), look: [-4.6, 1.75, -.4], mark: [-4.5, 2.25, -.4], go: () => {
      if (!open('candles')) return G.say('蠟燭可以點燃，可是沒有火。先找到火柴吧！', 'think');
      G.close('candles', { pos: [-2.35, 1.95, -.4], at: [-4.62, 1.82, -.4], w: 2.7, h: 1.15 }, () => {
        const seq = [], c = G.run.puz.candles.clue, tags = [];
        const off = () => { seq.length = 0; tags.splice(0).forEach(t => root.remove(t)); CC.forEach(k => { if (lit[k]) { lit[k].off(); delete lit[k]; } }); G.canSubmit(false); };
        CC.forEach((k, i) => { const m = put(new T.Mesh(new T.BoxGeometry(.3, .7, .36))); m.visible = false; m.position.set(-4.64, 1.78, cz(i));
          W.pickClose(m, () => { if (G.busy) return; const j = seq.indexOf(k); if (j >= 0) { if (j === seq.length - 1) { seq.pop(); lit[k].off(); delete lit[k]; root.remove(tags.pop()); G.canSubmit(false); } return; } if (seq.length >= c.n) return;
            seq.push(k); Snd.fx('fire'); lit[k] = W.flame(-4.64, 2.03, cz(i), 1.5, COLOR[k]); const t = put(W.sprite(num(seq.length), .15)); t.position.set(-4.4, 1.62, cz(i)); tags.push(t); G.canSubmit(seq.length === c.n); }); });
        return { value: () => seq, reset: off, wrong: () => { Snd.fx('blow'); off(); }, right: async () => { tags.forEach(t => root.remove(t)); CC.forEach((k, i) => { if (!lit[k]) lit[k] = W.flame(-4.64, 2.03, cz(i), 1.5, COLOR[k]); lit[k].s = 2; burst(-4.6, 2.1, cz(i), 7, COLOR[k]); }); await W.wait(1.1); }, leave: () => { if (!done('candles')) off(); } };
      }); } });
    if (done('candles')) CC.forEach((k, i) => W.flame(-4.64, 2.03, cz(i), 1.8, COLOR[k]));
    // 會說話的書架
    const shelf = W.node('i_bookcase'), portalS = () => { way = portal(0, -4.37, 0, 1.75, 2.95, [255, 196, 106], [150, 92, 44]); }; let B = null, way = null;
    const bookTex = (c, k) => W.canvasTex(128, 224, (g, w, h) => { const col = ['#8f2f2a', '#2f4f8f', '#2f6b52', '#8a5a22', '#5b3a82'][k % 5]; g.fillStyle = col; g.fillRect(0, 0, w, h); const q = g.createLinearGradient(0, 0, w, 0); q.addColorStop(0, 'rgba(0,0,0,.4)'); q.addColorStop(.3, 'rgba(255,255,255,.16)'); q.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = '#e6b850'; [14, 24, h - 26, h - 16].forEach(y => g.fillRect(0, y, w, 4)); g.shadowColor = '#000'; g.shadowBlur = 8; font(g, 104); g.fillStyle = '#ffe9a8'; g.fillText(c, w / 2, h / 2 + 4); });
    const pitch = n => Math.min(.24, 2.1 / n), px = (i, n) => (i - (n - 1) / 2) * pitch(n);
    function books() { const c = G.run.puz.books.clue; if (B || !c) return; const n = c.tiles.length, s = pitch(n) - .012;
      for (let j = 0; j < c.n; j++) { const f = W.plane(.17, .3, W.canvasTex(64, 112, (g, w, h) => { g.strokeStyle = 'rgba(255,214,120,.85)'; g.lineWidth = 5; g.setLineDash([10, 8]); g.strokeRect(5, 5, w - 10, h - 10); })); f.position.set((j - (c.n - 1) / 2) * .24, 1.55, -4.06); put(f); (books.f = books.f || []).push(f); }
      B = tiles('books', c.tiles, c.n, (t, i) => new T.Mesh(new T.BoxGeometry(Math.min(s, .17), .3, .22), boxMat(mat(bookTex(t, i)), mat(null, 0x4a2418))), (i, n) => [px(i, n), 1.145, -4.14], (k, n) => [(k - (n - 1) / 2) * .24, 1.55, -4.14]); }
    const swing = t => { shelf.rotation.y = 1.75 * t; };
    const door = () => { if (!way) portalS(); shelf.rotation.y = 1.75; W.halo(0, 1.5, -4.1, 4, 0xffc46a, .35); goDoor('door', [0, 1.4, -4.3, 1.8, 2.8, .5], [.35, -3.4], 1, '走進藥水教室'); };
    if (open('books')) books(); if (done('books')) door();
    W.add('books', { box: [0, 1.35, -4.1, 2.2, .9, .4], stand: [.55, -2.6], label: '空出來的書架', when: () => !done('books'), look: [0, 1.4, -4.1], go: () => {
      if (!open('books')) return G.say('這一格書架空空的，書背上好像有看不見的字……也許蠟燭能幫忙。', 'think');
      books(); G.close('books', { pos: [0, 1.45, -1.95], at: [0, 1.35, -4.1], w: 2.4, h: .95 }, () => { B.arm(); return Object.assign({}, B, { value: () => B.value().join(''), wrong: () => B.shake(), right: async () => { burst(0, 1.6, -3.9, 30); await W.wait(.7); [...B.list.map(o => o.m), ...books.f].forEach(m => root.remove(m)); portalS(); Snd.fx('stone'); W.shot({ pos: [1.2, 1.7, -1.6], at: [0, 1.4, -4.4], w: 3.2, h: 2.4 }, .8); await W.anim(1.9, swing); door(); await W.wait(.3); } }); }); } });
    books.f = null;
  }
  const numC = {}; function num(n) { return numC[n] = numC[n] || W.canvasTex(96, 96, g => { g.beginPath(); g.arc(48, 48, 42, 0, 7); g.fillStyle = '#1b2347'; g.fill(); g.lineWidth = 6; g.strokeStyle = '#ffd36a'; g.stroke(); font(g, 54, 'system-ui'); g.fillStyle = '#fff'; g.fillText(n, 48, 51); }); }

  /* ================= 第二間：藥水教室 ================= */
  const ING = ['mushroom', 'feather', 'egg', 'leaf', 'bone', 'shell', 'star', 'berry'], PL = ['mushrooms', 'feathers', 'eggs', 'leaves', 'bones', 'shells', 'stars', 'berries']; X.ING = ING;
  const parch = (g, w, h) => { g.fillStyle = '#f3e2b8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8a6428'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8); };
  function potion() {
    archWindow(3.0, 1.75, -4.462, 1.2, 2.3, 0, W.tex('b_sky'), .5, .78);
    const bb = put(W.plane(2.3, 1.3, W.canvasTex(920, 520, (g, w, h) => { g.fillStyle = '#e8efe6'; font(g, 62, '"Segoe Print", "Comic Sans MS", cursive'); g.fillText('Midnight Potion Class', w / 2, 74); g.fillRect(150, 118, w - 300, 4); font(g, 46, '"Segoe Print", "Comic Sans MS", cursive', 'normal'); g.fillStyle = '#ffe9a0'; g.fillText('1. Read the recipe.', w / 2, 200); g.fillStyle = '#bfe6ff'; g.fillText('2. Count twice.', w / 2, 290); g.fillStyle = '#ffc7d6'; g.fillText('3. Never wake the frog!', w / 2, 380); g.fillStyle = 'rgba(232,239,230,.6)'; font(g, 38); g.fillText('☾  ✦  ☾', w / 2, 465); }), { opacity: .9 })); bb.position.set(-2.9, 2, -4.37);
    // 冒泡的大釜
    W.node('glow_liquid').visible = false; const liq = put(new T.Mesh(new T.CircleGeometry(.66, 40), new T.ShaderMaterial({ uniforms: { t: { value: 0 }, c: { value: new T.Color(.25, 1, .5) } }, vertexShader: 'varying vec2 u;void main(){u=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float t;uniform vec3 c;varying vec2 u;void main(){float r=length(u)*2.,a=atan(u.y,u.x);float s=.5+.5*sin(a*3.+r*9.-t*1.6+sin(r*7.+t)*.8);float f=smoothstep(.8,1.,r);vec3 k=c*(.35+.55*s)+vec3(.9,1.,.8)*pow(s,6.)*.35*(1.-r)+c*f*.5;gl_FragColor=vec4(k,1.);}' }))); liq.rotation.x = -P2; liq.position.set(0, 1.265, -.2); const lh = W.halo(0, 1.6, -.2, 2.6, 0x5aff9a, .32), bub = []; for (let i = 0; i < 16; i++) { const s = put(W.sprite(W.TX.halo, .12, { color: 0x9affc0, blending: T.AdditiveBlending })); bub.push([s, Math.random() * 6.28, Math.random() * .5, Math.random()]); }
    let done2 = false, tint = liq.material.uniforms.c.value;
    W.onTick((dt, t) => { const k = .85 + Math.sin(t * 2.2) * .15; liq.material.uniforms.t.value = t; lh.material.opacity = .26 + k * .08; bub.forEach(b => { b[3] += dt * .45; if (b[3] > 1) { b[3] = 0; b[1] = Math.random() * 6.28; b[2] = Math.random() * .5; } b[0].position.set(Math.cos(b[1]) * b[2], 1.27 + b[3] * .75, -.2 + Math.sin(b[1]) * b[2]); b[0].material.opacity = .8 * Math.sin(b[3] * Math.PI); }); });
    // 材料罐
    const glass = new T.MeshBasicMaterial({ color: 0x9fd0ff, transparent: true, opacity: .2, depthWrite: false }), rim = mat(null, 0x8a5a34), jars = [];
    ING.forEach((k, i) => { const g = new T.Group(), c = i % 4, y = i < 4 ? 1.79 : 1.09; g.position.set(-4.72, y, -.2 + 1.275 - c * .85);
      const b = new T.Mesh(new T.CylinderGeometry(.19, .19, .4, 18, 1, true), glass); b.position.y = .2; const l = new T.Mesh(new T.CylinderGeometry(.17, .185, .08, 18), rim); l.position.y = .43; const h = new T.Mesh(new T.TorusGeometry(.19, .012, 6, 24), mat(null, 0xd8f0ff)); h.rotation.x = P2; h.position.y = .01;
      const s = W.sprite(W.tex(k), .25, { depthWrite: false }); s.position.y = .24; const s2 = W.sprite(W.tex(k), .16); s2.position.set(.02, .13, .09); const tg = W.plane(.46, .115, W.canvasTex(368, 92, (q, w, h) => { parch(q, w, h); font(q, 56); q.fillStyle = '#4a2413'; q.fillText(PL[i], w / 2, h / 2 + 2); })); tg.rotation.y = P2; tg.position.set(.36, -.045, 0);
      g.add(s, s2, l, h, b, tg); put(g); jars.push(g); });
    const pot = {}; X.pot = pot;
    const chips = () => G.pot(pot, k => { if (pot[k]) { pot[k]--; if (!pot[k]) delete pot[k]; chips(); } });
    const goPot = () => { if (!open('potion')) return G.say(done('potion') ? '藥水已經調好了！' : '要調配藥水，需要「配方」和「攪拌的湯匙」。先解開動物畫像和水晶球。', 'think');
      G.close('potion', { pos: [-1.75, 1.72, -.2], at: [-4.7, 1.62, -.2], w: 3.6, h: 1.75 }, () => { chips(); const hit = jars.map((j, i) => { const m = put(new T.Mesh(new T.BoxGeometry(.5, .62, .8))); m.visible = false; m.position.copy(j.position); m.position.y += .2;
        W.pickClose(m, () => { if (G.busy || Object.values(pot).reduce((a, b) => a + b, 0) >= 24 || (pot[ING[i]] || 0) >= 9) return; pot[ING[i]] = (pot[ING[i]] || 0) + 1; Snd.fx('plop'); const s = put(W.sprite(W.tex(ING[i]), .28)); const p = j.position; W.tween(.55, t => { s.position.set(p.x + .3 + t * 2.3, p.y + .3 + Math.sin(t * Math.PI) * .5 - t * .6, p.z * (1 - t) - .2 * t); s.material.opacity = 1 - t * t; }, () => root.remove(s)); chips(); }); return m; });
        return { value: () => Object.assign({}, pot), reset: () => { for (const k in pot) delete pot[k]; chips(); }, wrong: async () => { Snd.fx('blow'); tint.setRGB(1, .25, .2); W.tween(1.6, () => { }, () => tint.setRGB(.25, 1, .5)); for (const k in pot) delete pot[k]; chips(); },
          right: async () => { await W.shot({ pos: [1.9, 2.3, 1.7], at: [0, 1.3, -.2], w: 2.4, h: 1.8 }, .8); Snd.fx('magic'); tint.setRGB(1, .8, .2); burst(0, 1.5, -.2, 50, 0x9affc0); await W.wait(1.2); await W.shot({ pos: [.4, 1.7, -1.7], at: [0, 1.4, -4.4], w: 2.6, h: 2.6 }, .8); burst(0, 1.3, -4.1, 30, 0x9affc0); gate2(); Snd.fx('door'); await W.anim(1.6, t => { W.node('i_door').rotation.y = 1.7 * t; }); exit(); await W.wait(.3); }, leave: () => hit.forEach(m => root.remove(m)) }; }); };
    W.add('jars', { box: [-4.68, 1.6, -.2, .7, 1.5, 3.6], stand: [-3.2, -.2], label: '材料架', look: [-4.7, 1.6, -.2], mark: [-4.4, 2.42, -.2], when: () => !done('potion'), go: goPot });
    W.add('cauldron', { box: [0, 1, -.2, 1.7, 1.1, 1.7], stand: [-1.75, -.2], label: '大釜', look: [0, 1.1, -.2], mark: [0, 1.95, -.2], when: () => !done('potion'), go: goPot });
    let pt = null; const gate2 = () => { pt = pt || portal(0, -4.415, 0, 1.2, 2.55, [130, 170, 255], [62, 78, 150]); }; const exit = () => { gate2(); W.node('i_door').rotation.y = 1.7; W.halo(0, 1.4, -4.1, 3.6, 0x9ac4ff, .4); goDoor('door', [0, 1.3, -4.35, 1.3, 2.6, .5], [0, -3.3], 2, '爬上鐘塔'); }; if (done('potion')) exit();
    goDoor('home', [0, 1.3, 4.4, 1.3, 2.6, .3], [0, 3.5], 0, '回到書房');
    // 動物畫像
    const pz = i => -2.1 + i * 1.05; let hung = false, order = [], tags = [];
    const hang = () => { const c = G.run.puz.portraits.clue; if (hung || !c) return; hung = true; const bg = W.canvasTex(148, 196, (g, w, h) => { const q = g.createRadialGradient(w / 2, h * .42, 8, w / 2, h / 2, h * .62); q.addColorStop(0, '#7d8f86'); q.addColorStop(1, '#1f2c33'); g.fillStyle = q; g.fillRect(0, 0, w, h); }); c.show.forEach((a, i) => { const b = put(W.plane(.75, .99, bg, { transparent: false })); b.position.set(4.935, 2.15, pz(i)); b.rotation.y = -P2; const p = put(W.plane(.72, .72, W.tex('p_' + a), { color: 0xeadfce })); p.position.set(4.925, 2.06, pz(i)); p.rotation.y = -P2; W.tex('p_' + a); }); }; hang();
    W.add('portraits', { box: [4.75, 1.9, 0, .5, 1.6, 5.2], stand: [2.2, 0], label: '動物畫像', look: [4.9, 1.9, 0], mark: [4.7, 2.95, 0], when: () => !done('portraits'), go: () => G.close('portraits', { pos: [1.35, 1.85, 0], at: [4.9, 1.84, 0], w: 5.3, h: 1.9 }, () => {
      const c = G.run.puz.portraits.clue; const btn = i => W.node('i_btn' + i); order = []; const clr = () => { order.forEach(i => { btn(i).position.x = 4.93; btn(i).material = btn(i).userData.m0 || btn(i).material; }); order = []; tags.splice(0).forEach(t => root.remove(t)); G.canSubmit(false); };
      const hit = c.show.map((a, i) => { const m = put(new T.Mesh(new T.BoxGeometry(.3, 1.75, .98))); m.visible = false; m.position.set(4.85, 1.9, pz(i)); W.pickClose(m, () => { if (G.busy) return; const j = order.indexOf(i); if (j >= 0) { if (j === order.length - 1) { order.pop(); btn(i).position.x = 4.93; root.remove(tags.pop()); G.canSubmit(false); } return; } if (order.length >= c.n) return; order.push(i); Snd.fx('click'); btn(i).position.x = 4.965; const t = put(W.sprite(num(order.length), .26)); t.position.set(4.7, 1.62, pz(i) + .28); tags.push(t); G.canSubmit(order.length === c.n); }); return m; });
      btn(0).position.x = 4.93; return { value: () => order.map(i => c.show[i]), reset: clr, wrong: () => { Snd.fx('blow'); clr(); }, right: async () => { for (let i = 0; i < 5; i++) burst(4.7, 2.2, pz(i), 8); await W.wait(1.1); clr(); }, leave: () => { clr(); hit.forEach(m => root.remove(m)); } }; }) });
    // 水晶球與密碼櫃
    const ball = put(new T.Mesh(new T.SphereGeometry(.21, 32, 24), new T.ShaderMaterial({ uniforms: { t: { value: 0 }, k: { value: .5 } }, vertexShader: 'varying vec3 n,v,p;void main(){vec4 q=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-q.xyz);p=position*9.;gl_Position=projectionMatrix*q;}',
      fragmentShader: 'uniform float t,k;varying vec3 n,v,p;void main(){float f=1.-max(0.,dot(n,v));float s=sin(p.x*1.3+t+sin(p.y*2.+t*.7)*1.6)*sin(p.y*1.7-t*.8+sin(p.z*2.)*1.4);vec3 c=mix(vec3(.12,.06,.32),vec3(.62,.4,1.),smoothstep(-.4,.9,s))*(1.+k);c+=vec3(.55,.75,1.)*pow(f,2.5);c+=smoothstep(.93,1.,dot(n,normalize(vec3(-.4,.6,.7))))*.9;gl_FragColor=vec4(pow(c,vec3(.85)),1.);}' })));
    ball.position.set(2.35, 1.13, -3.55); const bh = W.halo(2.35, 1.13, -3.5, 1.3, 0xa07aff, .5); W.onTick((dt, t) => { ball.material.uniforms.t.value = t; const k = Snd.speaking() ? .9 + Math.sin(t * 14) * .5 : .3; ball.material.uniforms.k.value += (k - ball.material.uniforms.k.value) * dt * 8; bh.material.opacity = .35 + ball.material.uniforms.k.value * .3; });
    const scr = W.canvasTex(288, 104, () => { }), sp = put(W.plane(.35, .125, scr)); sp.position.set(3.65, 1.43, -3.648); const code = s => scr.redraw((g, w, h) => { font(g, 74, 'Consolas, monospace'); g.fillStyle = '#7dffb0'; g.fillText((s + '____').slice(0, 4).split('').join(' '), w / 2, h / 2 + 4); }); X.code = code; code(done('crystal') ? 'OPEN' : '');
    W.add('crystal', { box: [2.9, 1.2, -3.7, 2, 1, .8], stand: [2.5, -2.4], label: '水晶球和密碼櫃', look: [2.9, 1.2, -3.7], mark: [2.35, 1.62, -3.5], when: () => !done('crystal'), go: () => G.close('crystal', { pos: [2.75, 1.5, -1.7], at: [2.95, 1.28, -3.75], w: 2.3, h: 1.1 }, () => { W.pickClose(ball, () => G.listen()); W.pickClose(sp, () => { }); code(''); return { value: () => G.code(), reset: () => G.codeClear(), wrong: () => G.codeClear(), right: async () => { code('OPEN'); Snd.fx('door'); const s = W.node('i_safe'); burst(3.65, 1.4, -3.5); sp.visible = false; await W.anim(1, t => { s.rotation.y = -1.7 * t; }); await W.wait(.4); } }; }) });
    if (done('crystal')) { W.node('i_safe').rotation.y = -1.7; sp.visible = false; }
  }


  // 最後一題（第一章的大門、第二章的寶書）：把收集到的字母放進格子
  const rune = t => { const m = new T.Mesh(new T.CylinderGeometry(.135, .15, .07, 6), [mat(null, 0x24447e), mat(W.canvasTex(160, 160, (g, w) => { const q = g.createRadialGradient(80, 80, 8, 80, 80, 80); q.addColorStop(0, '#9fd8ff'); q.addColorStop(.55, '#3f7fd0'); q.addColorStop(1, '#1f3f86'); g.fillStyle = q; g.fillRect(0, 0, w, w); g.translate(80, 80); g.rotate(P2); g.shadowColor = '#fff'; g.shadowBlur = 14; font(g, 100); g.fillStyle = '#fff'; g.fillText(t, 0, 5); })), mat(null, 0x1f3f86)]); const o = new T.Group(); m.rotation.z = P2; m.rotation.order = 'YXZ'; m.rotation.set(0, 0, P2); m.geometry.rotateY(P2); o.add(m); return o; };
  function lastGate(pid, label, img, locked) {
    let L = null; const letters = () => { const c = G.run.puz[pid].clue; if (L || !c) return; const ls = G.run.letters; L = tiles(pid, ls, c.n, rune, (i, n) => [4.62, 1.5, (i - (n - 1) / 2) * .33], (k, n) => [4.68, 2.0, (k - (n - 1) / 2) * .3]); L.fr = []; for (let k = 0; k < c.n; k++) { const f = put(W.plane(.27, .27, W.canvasTex(90, 90, g => { g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(45 + Math.sin(i * Math.PI / 3) * 40, 45 + Math.cos(i * Math.PI / 3) * 40); g.closePath(); g.strokeStyle = 'rgba(150,200,255,.9)'; g.lineWidth = 5; g.stroke(); }))); f.rotation.y = -P2; f.position.set(4.765, 2.0, (k - (c.n - 1) / 2) * .3); L.fr.push(f); } W.halo(4.4, 1.75, 0, 2.6, 0x6aa8ff, .3); };
    if (open(pid)) letters();
    W.add(pid, { box: [4.7, 1.7, 0, .6, 3.2, 2.4], stand: [2.9, 0], label, look: [4.8, 1.8, 0], mark: [4.4, 2.45, 0], when: () => !done(pid), go: () => {
      if (!open(pid)) return G.say(locked, 'think');
      letters(); G.close(pid, { pos: [2.3, 1.75, 0], at: [4.7, 1.74, 0], w: 2.75, h: 1.1 }, () => { L.arm(); root.userData.ax = 'x'; return Object.assign({}, L, { value: () => L.value().join(''), wrong: () => L.shake(), right: async () => {
        burst(4.5, 2, 0, 50, 0x9fd8ff); Snd.fx('magic'); await W.wait(.7); [...L.list.map(o => o.m), ...L.fr, W.node('i_band')].forEach(m => m.parent && m.parent.remove(m)); const view = portal(4.955, 0, -P2, 2.9, 3.45, [255, 214, 140], [0, 0, 0], img); const h = W.halo(4.2, 1.7, 0, .5, 0xffe2a0, .9); Snd.fx('door'); W.shot({ pos: [.4, 1.7, 0], at: [4.9, 1.7, 0], w: 4, h: 3 }, .8);
        await W.anim(2.4, t => { W.node('i_gateL').rotation.y = -1.6 * t; W.node('i_gateR').rotation.y = 1.6 * t; if (pid === 'stargate' || pid === 'dinogate' || pid === 'skygate' || pid === 'cloudgate' || pid === 'candygate' || pid === 'wildgate' || pid === 'artgate') view.position.x = 4.955 - .17 * Math.min(1, t * 2); if (t > .85) W.node('i_gateL').visible = W.node('i_gateR').visible = false; h.scale.setScalar(.5 + t * 9); }); }, leave: () => { root.userData.ax = 'z'; } }); }); } });
  }
  /* ================= 第三間：鐘塔 ================= */
  function tower() {
    const gl = W.tex('b_glass'); archWindow(-3.9, 1.3, -4.462, 1.2, 2.8, 0, gl, .08, .92, .05, .97); archWindow(3.9, 1.3, -4.462, 1.2, 2.8, 0, gl, .08, .92, .05, .97);
    // 大鐘
    const face = put(new T.Mesh(new T.CircleGeometry(1.7, 64), new T.MeshBasicMaterial({ map: W.canvasTex(1024, 1024, (g, w) => { const c = w / 2, q = g.createRadialGradient(c, c, 60, c, c, c); q.addColorStop(0, '#fff8dc'); q.addColorStop(.7, '#f3dfae'); q.addColorStop(1, '#c79f5e'); g.fillStyle = q; g.fillRect(0, 0, w, w); g.translate(c, c); g.strokeStyle = 'rgba(58,40,90,.35)'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 250, 0, 7); g.stroke(); g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r = i % 2 ? 90 : 235; g.lineTo(Math.sin(a) * r, -Math.cos(a) * r); } g.closePath(); g.fillStyle = 'rgba(58,60,120,.14)'; g.fill(); for (let i = 0; i < 60; i++) { g.save(); g.rotate(i * Math.PI / 30); g.fillStyle = '#3a285a'; g.fillRect(-(i % 5 ? 2 : 5), -478, i % 5 ? 4 : 10, i % 5 ? 20 : 34); g.restore(); } font(g, 92); g.fillStyle = '#2c1e4a'; for (let i = 1; i <= 12; i++) g.fillText(i, Math.sin(i * Math.PI / 6) * 378, -Math.cos(i * Math.PI / 6) * 378 + 5); }) }))); face.position.set(0, 2.75, -4.42); W.halo(0, 2.75, -4.2, 5.6, 0xaec4ff, .22);
    const hand = (l, w, col, z) => { const s = new T.Shape(); s.moveTo(-w * .5, -.22); s.lineTo(w * .5, -.22); s.lineTo(w * .42, l * .55); s.lineTo(w * 1.3, l * .72); s.lineTo(0, l); s.lineTo(-w * 1.3, l * .72); s.lineTo(-w * .42, l * .55); const m = put(new T.Mesh(new T.ShapeGeometry(s), mat(null, col))); m.position.set(0, 2.75, z); return m; };
    const hh = hand(.86, .13, 0x7a2437, -4.37), mh = hand(1.36, .085, 0x23407e, -4.35), pin = put(new T.Mesh(new T.CircleGeometry(.1, 24), mat(null, 0xd9a441))); pin.position.set(0, 2.75, -4.33);
    let tm = 0; const show = m => { hh.rotation.z = -m / 720 * 2 * Math.PI; mh.rotation.z = -(m % 60) / 60 * 2 * Math.PI; }; const set = m => { tm = ((m % 720) + 720) % 720; show(tm); }; set(done('clock') ? 0 : 130);
    X.clock = { add: d => { set(Math.round(tm / 5) * 5 + d); Snd.fx('tick'); }, get: () => Math.round(tm / 5) * 5 % 720 };
    W.add('clock', { box: [0, 2.6, -4.3, 3.6, 3.6, .5], stand: [0, -.6], label: '大鐘', look: [0, 2.6, -4.4], mark: [0, 1.05, -4], when: () => !done('clock'), go: () => G.close('clock', { pos: [0, 2.3, -.1], at: [0, 2.75, -4.4], w: 3.9, h: 3.9 }, () => {
      const pl = new T.Plane(new T.Vector3(0, 0, 1), 4.36); let which = '', la = 0; W.pickClose(face, () => { });
      W.onDrag((ev, x, y) => { if (G.busy) return false; const p = W.rayPlane(x, y, pl); if (!p) return ev !== 'down' ? undefined : false; const a = Math.atan2(p.x, p.y - 2.75), r = Math.hypot(p.x, p.y - 2.75), dist = (u, v) => Math.abs(Math.atan2(Math.sin(u - v), Math.cos(u - v)));
        if (ev === 'down') { if (r > 1.9) return false; const dh = dist(a, tm / 720 * 2 * Math.PI), dm = dist(a, (tm % 60) / 60 * 2 * Math.PI); which = dh < .4 && r < .98 && (dh < dm + .12) ? 'h' : dm < .6 ? 'm' : dh < .5 ? 'h' : 'm'; la = a; if (which === 'm' && dm >= .6) { const t = Math.round(((a + 2 * Math.PI) % (2 * Math.PI)) / (2 * Math.PI) * 12) * 5 % 60; set(Math.floor(tm / 60) * 60 + t); } return true; }
        if (ev === 'move') { const d = Math.atan2(Math.sin(a - la), Math.cos(a - la)); la = a; set(tm + d / (2 * Math.PI) * (which === 'h' ? 720 : 60)); }
        if (ev === 'up') { if (which === 'h') { const mi = Math.round((tm % 60) / 5) * 5; set(Math.floor(tm / 60) * 60 + mi); } else set(Math.round(tm / 5) * 5); Snd.fx('tick'); } return true; });
      G.canSubmit(true); return { value: () => X.clock.get(), reset: () => set(0), wrong: () => shake([hh, mh]).then(() => { hh.position.x = mh.position.x = 0; }), step: () => { Snd.fx('bell'); burst(0, 2.75, -4.1, 24); }, right: async () => { await W.shot({ pos: [0, 2.2, 3.2], at: [0, 3.3, -1.5], w: 5.6, h: 4.4 }, .8); const b = W.node('i_bell'); Snd.fx('bell'); setTimeout(() => Snd.fx('bell'), 1000); await W.anim(2.4, t => { b.rotation.x = Math.sin(t * 16) * .35 * (1 - t); set(tm + 3); }); } }; }) });
    // 句子齒輪
    const gears = [...Array(7)].map((_, i) => W.node('i_gear' + i)).filter(Boolean); let sp = done('sentence') ? 1 : 0; W.onTick(dt => { gears.forEach((g, i) => { g.rotation.x += dt * sp * (i % 2 ? 1 : -1) * (.5 + .28 * i % .7); }); });
    let S = null; const plate = t => { const m = new T.Mesh(new T.BoxGeometry(.05, .3, .84), [0, 1, 2, 3, 4, 5].map(i => i === 0 ? mat(W.canvasTex(420, 150, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#f0cf7c'); q.addColorStop(.5, '#c9983c'); q.addColorStop(1, '#8f6420'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.strokeStyle = '#5c3d10'; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12); [[20, 20], [w - 20, 20], [20, h - 20], [w - 20, h - 20]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fillStyle = '#5c3d10'; g.fill(); }); let s = 72; do { font(g, s); s -= 4; } while (g.measureText(t).width > w - 50); g.fillStyle = '#2a1605'; g.fillText(t, w / 2, h / 2 + 3); })) : mat(null, 0x7a5418))); return m; };
    const at = (i, n, y0) => { const per = n > 5 ? 5 : n, r = Math.floor(i / 5), c = i % 5, k = r === 0 ? per : n - 5; return [-4.74, y0 - r * .4, ((k - 1) / 2 - c) * .92]; };
    const words = () => { const c = G.run.puz.sentence.clue; if (S || !c) return; S = tiles('sentence', c.tiles, c.n, plate, (i, n) => at(i, n, 1.4), (k, n) => at(k, n, 2.45)); S.fr = []; for (let k = 0; k < c.n; k++) { const f = put(W.plane(.86, .3, W.canvasTex(258, 90, (g, w, h) => { g.strokeStyle = 'rgba(255,214,120,.8)'; g.lineWidth = 6; g.setLineDash([14, 10]); g.strokeRect(6, 6, w - 12, h - 12); font(g, 40); g.fillStyle = 'rgba(255,214,120,.55)'; g.fillText(k + 1, w / 2, h / 2); }))); f.rotation.y = P2; const p = at(k, c.n, 2.45); f.position.set(-4.785, p[1], p[2]); S.fr.push(f); } };
    if (open('sentence')) words();
    W.add('sentence', { box: [-4.75, 1.8, 0, .5, 2.2, 4.8], stand: [-2.3, 0], label: '齒輪機器', look: [-4.8, 1.8, 0], mark: [-4.5, 3.05, 0], when: () => !done('sentence'), go: () => {
      if (!open('sentence')) return G.say('機器少了一個黃銅齒輪，動不了。先把大鐘的時間調對。', 'think');
      words(); G.close('sentence', { pos: [-1.0, 1.75, 0], at: [-4.75, 1.72, 0], w: 4.75, h: 2.1 }, () => { S.arm(); root.userData.ax = 'x'; return Object.assign({}, S, { key: null, value: () => S.value().join(' '), wrong: () => S.shake(), right: async () => { Snd.fx('stone'); W.tween(1.5, t => sp = t * 2.2, () => sp = 1); burst(-4.6, 2.3, 0, 40); await W.shot({ pos: [-.4, 2.3, 0], at: [-4.9, 2.7, 0], w: 6, h: 3.2 }, .8); await W.wait(1.1); }, leave: () => { root.userData.ax = 'z'; } }); }); } });
    lastGate('gate', '最後的大門', 'b_dawn', '大門上有空的符文格子。先讓齒輪機器動起來，才能拿到符文石。');
    goDoor('home', [0, 1.3, 4.4, 1.3, 2.6, .3], [0, 3.5], 1, '回到藥水教室');
  }
  X.more = [];                                                    // 第二章：rooms2.js 會放三個函式進來
  X.K = { done, ready, open, font, put, mat, fly, shake, burst, tiles, goDoor, portal, archWindow, num, parch, lastGate, root: () => root };
  X.setCur = c => { cur = c; }; X.names = NAMES;
  return X;
})();
