/* 著作權所有 © 2026 Jyun Han Chen
 * 3D 引擎：載入房間、走動（鍵盤、搖桿、點地板自動走）、轉視角、點物品、鏡頭拉近、燭火與灰塵。
 * 房間的光影已經用 Blender 烘焙在貼圖裡，這裡全部用 MeshBasicMaterial，平板也跑得動。 */
window.World = (function () {
  const T = THREE, EYE = 1.6, W = {};
  let R, scene, cam, room = null, cv, picks = [], cpicks = [], tweens = [], flames = [], blocks = [], ticks = [], markers = [];
  const me = { x: 0, z: 3, yaw: 0, pitch: 0 }, keys = {}, joy = { x: 0, y: 0 };
  let mode = 'walk', path = null, onArrive = null, close = null, panel = { l: 0, b: 0, t: 0 }, ratio = 1, last = 0, slow = 0, frames = 0, drag = null, dragCb = null, running = false;
  W.quality = () => ({ ratio, fps: W.fps });
  W.scene = () => scene; W.cam = () => cam; W.mode = () => mode; W.me = me; W.node = n => room && room.getObjectByName(n);

  /* ---------- 小工具 ---------- */
  const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  W.tween = (sec, fn, done) => { const t = { t: 0, sec, fn, done }; tweens.push(t); return t; };
  W.anim = (sec, fn) => new Promise(ok => W.tween(sec, fn, ok));
  W.wait = sec => W.anim(sec, () => { });
  W.onTick = fn => ticks.push(fn);
  W.canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.redraw = f => { g.clearRect(0, 0, w, h); f(g, w, h); t.needsUpdate = true; }; return t; };
  const cache = {};
  W.tex = name => { if (!cache[name]) { cache[name] = new T.TextureLoader().load('_lib/art/' + name + '.webp'); cache[name].colorSpace = T.SRGBColorSpace; cache[name].anisotropy = 4; } return cache[name]; };
  W.plane = (w, h, map, o = {}) => new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial(Object.assign({ map, transparent: true }, o)));
  const dot = (stops, s = 128) => W.canvasTex(s, s, (g, w) => { const q = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); stops.forEach(([p, c]) => q.addColorStop(p, c)); g.fillStyle = q; g.fillRect(0, 0, w, w); });
  let TX;
  W.sprite = (map, s, o = {}) => { const m = new T.Sprite(new T.SpriteMaterial(Object.assign({ map, transparent: true, depthWrite: false }, o))); m.scale.setScalar(s); return m; };
  W.halo = (x, y, z, s, color, op = .5) => { const h = W.sprite(TX.halo, s, { color, opacity: op, blending: T.AdditiveBlending }); h.position.set(x, y, z); room.add(h); return h; };

  /* ---------- 燭火 ---------- */
  W.flame = (x, y, z, s = 1, color) => {
    const g = new T.Group(); g.position.set(x, y, z);
    const f = W.sprite(TX.flame, 1, { blending: T.AdditiveBlending, color: color || 0xffffff }); f.scale.set(.075 * s, .15 * s, 1); f.position.y = .05 * s; f.center.set(.5, .3);
    const h = W.sprite(TX.halo, .62 * Math.sqrt(s), { blending: T.AdditiveBlending, color: color || 0xff9a44, opacity: .34 }); h.position.y = .05 * s;
    g.add(f, h); room.add(g); const o = { g, f, h, s, k: Math.random() * 9, off() { room.remove(g); flames = flames.filter(q => q !== o); } }; flames.push(o); return o;
  };

  /* ---------- 建立 ---------- */
  W.init = canvas => {
    cv = canvas; R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    ratio = Math.min(devicePixelRatio || 1, 1.75); R.setPixelRatio(ratio);
    scene = new T.Scene(); scene.background = new T.Color(0x05070f); cam = new T.PerspectiveCamera(66, 1, .05, 60); cam.rotation.order = 'YXZ';
    TX = { halo: dot([[0, 'rgba(255,255,255,1)'], [.25, 'rgba(255,255,255,.42)'], [.6, 'rgba(255,255,255,.09)'], [1, 'rgba(255,255,255,0)']]),
      flame: W.canvasTex(64, 128, (g) => { const q = g.createRadialGradient(32, 88, 2, 32, 74, 52); q.addColorStop(0, '#fffbe0'); q.addColorStop(.35, '#ffd766'); q.addColorStop(.7, 'rgba(255,120,30,.75)'); q.addColorStop(1, 'rgba(255,60,0,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(32, 4); g.bezierCurveTo(40, 44, 58, 66, 54, 94); g.bezierCurveTo(50, 124, 14, 124, 10, 94); g.bezierCurveTo(6, 66, 24, 44, 32, 4); g.fill(); }),
      star: W.canvasTex(128, 128, g => { g.translate(64, 64); const q = g.createRadialGradient(0, 0, 0, 0, 0, 60); q.addColorStop(0, '#fffbe6'); q.addColorStop(.4, 'rgba(255,214,110,.95)'); q.addColorStop(1, 'rgba(255,190,60,0)'); g.fillStyle = q; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 11 : 60; g.lineTo(Math.sin(a) * r, Math.cos(a) * r); } g.fill(); }) };
    W.TX = TX; addEventListener('resize', W.resize); W.resize(); bind(); requestAnimationFrame(loop);
  };
  W.resize = () => { const w = innerWidth, h = innerHeight; R.setSize(w, h, false); cam.aspect = w / h; if (close) aim(close); else { cam.clearViewOffset(); cam.fov = w / h < 1 ? 78 : 64; cam.updateProjectionMatrix(); } };
  W.start = on => { running = on; last = 0; };

  /* ---------- 房間 ---------- */
  const store = {};
  const get = name => store[name] = store[name] || Promise.all([new Promise((ok, no) => new T.GLTFLoader().load('_lib/rooms/' + name + '.glb', ok, W.onProgress, no)), fetch('_lib/rooms/' + name + '.json').then(r => r.json())]).catch(e => { delete store[name]; throw e; });
  W.prefetch = name => { fetch('_lib/rooms/' + name + '.glb').catch(() => { }); };          // 只先放進瀏覽器快取，不佔顯示卡記憶體
  W.load = async (name, start) => {
    const [g, meta] = await get(name);
    if (room) { scene.remove(room); room.traverse(o => { if (o.isMesh || o.isSprite) { o.geometry && o.geometry.dispose(); [].concat(o.material).forEach(m => { if (m.map && !Object.values(cache).includes(m.map) && !Object.values(TX).includes(m.map)) m.map.dispose(); m.dispose(); }); } }); }
    delete store[name];                                          // 模型用過就會被改動，下次重新載入（檔案在瀏覽器快取裡）
    picks = []; cpicks = []; flames = []; ticks = []; markers = []; tweens = []; close = null; mode = 'walk'; path = null;
    room = g.scene; const small = (navigator.deviceMemory || 8) <= 2;
    room.traverse(o => { if (o.isMesh) { const m = o.material.map; if (m) { m.anisotropy = 4; if (small && m.image.width > 2048) { const c = document.createElement('canvas'); c.width = c.height = 1536; c.getContext('2d').drawImage(m.image, 0, 0, 1536, 1536); m.image = c; m.needsUpdate = true; } } o.material = new T.MeshBasicMaterial({ map: m || null, vertexColors: !m, color: 0xffffff }); } });
    scene.add(room); blocks = meta.blocks; meta.flames.forEach(f => W.flame(...f));
    // 飄浮的灰塵
    const n = 130, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = Math.random() * 9 - 4.5; p[i * 3 + 1] = Math.random() * 3.6 + .3; p[i * 3 + 2] = Math.random() * 8 - 4; }
    const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.BufferAttribute(p, 3)); const dust = new T.Points(bg, new T.PointsMaterial({ map: TX.halo, size: .035, transparent: true, opacity: .5, color: 0xffe2a8, depthWrite: false, blending: T.AdditiveBlending })); room.add(dust);
    ticks.push((dt, t) => { for (let i = 0; i < n; i++) { p[i * 3 + 1] += dt * .03; p[i * 3] += Math.sin(t * .4 + i) * dt * .03; if (p[i * 3 + 1] > 4) p[i * 3 + 1] = .3; } bg.attributes.position.needsUpdate = true; });
    if (start) { me.x = start[0]; me.z = start[1]; me.yaw = start[2] || 0; me.pitch = 0; } place(); W.resize(); grid = null; return room;
  };
  function place() { cam.position.set(me.x, EYE, me.z); cam.rotation.set(me.pitch, me.yaw, 0); }

  /* ---------- 可以點的東西 ---------- */
  // d = {box:[x,y,z,w,h,d], label, stand:[x,z], look:[x,y,z], go, when}
  W.add = (id, d) => {
    const m = new T.Mesh(new T.BoxGeometry(d.box[3], d.box[4], d.box[5])); m.position.set(d.box[0], d.box[1], d.box[2]); m.visible = false; room.add(m); m.updateMatrixWorld(true);
    const s = W.sprite(TX.star, .16, { blending: T.AdditiveBlending, depthTest: false }); const mk = d.mark || [d.box[0], d.box[1] + d.box[4] / 2 + .14, d.box[2]]; s.position.set(...mk); s.renderOrder = 5; room.add(s);
    const o = Object.assign({ id, m, s, k: Math.random() * 6 }, d); m.userData.it = o; picks.push(o); return o;
  };
  W.remove = id => { picks = picks.filter(p => { if (p.id === id) { room.remove(p.m, p.s); return false; } return true; }); };
  W.items = () => picks.filter(p => !p.when || p.when());
  W.pickClose = (obj, cb) => { obj.traverse(o => { o.userData.cp = cb; }); cpicks.push(obj); };
  W.clearClose = () => { cpicks = []; dragCb = null; };
  W.onDrag = cb => { dragCb = cb; };
  const ray = new T.Raycaster(), v2 = new T.Vector2();
  function cast(x, y, objs) { v2.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); ray.setFromCamera(v2, cam); return ray.intersectObjects(objs, true); }
  W.rayPlane = (x, y, plane) => { v2.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); ray.setFromCamera(v2, cam); const p = new T.Vector3(); return ray.ray.intersectPlane(plane, p) ? p : null; };
  W.toScreen = (x, y, z) => { const v = new T.Vector3(x, y, z).project(cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight, v.z]; };

  function use(it) { path = null; const go = () => { face(it.look || it.box, it.go); }; const s = it.stand; if (!s || Math.hypot(s[0] - me.x, s[1] - me.z) < .9) go(); else if (!W.walkTo(s[0], s[1], go)) go(); }
  W.use = id => { const p = picks.find(q => q.id === id); if (p) use(p); return !!p; };
  function face(p, cb) { const dx = p[0] - me.x, dz = p[2] - me.z, y = Math.atan2(-dx, -dz), a = me.yaw, d = Math.atan2(Math.sin(y - a), Math.cos(y - a)), p0 = me.pitch, p1 = Math.max(-.7, Math.min(.5, Math.atan2(p[1] - EYE, Math.hypot(dx, dz)))); mode = 'cut'; W.tween(.28, t => { me.yaw = a + d * t; me.pitch = p0 + (p1 - p0) * t; place(); }, () => { mode = 'walk'; cb && cb(); }); }
  W.face = face;
  function near() {                                              // 準星附近、2.3 公尺內的東西（鍵盤 E）
    let best = null, bs = .55; const f = new T.Vector3(-Math.sin(me.yaw) * Math.cos(me.pitch), Math.sin(me.pitch), -Math.cos(me.yaw) * Math.cos(me.pitch)), q = new T.Vector3();
    for (const p of picks) { if (p.when && !p.when()) continue; q.set(p.box[0] - me.x, p.box[1] - EYE, p.box[2] - me.z); const d = q.length(); if (d > 2.6) continue; const k = q.normalize().dot(f); if (k > bs) { bs = k; best = p; } } return best;
  }

  /* ---------- 走路與尋路 ---------- */
  const PAD = .28, GX = 40, GZ = 36, CS = .25; let grid = null;
  const free = (x, z) => { if (Math.abs(x) > 4.68 || Math.abs(z) > 4.18) return false; for (const b of blocks) if (x > b[0] - PAD && x < b[1] + PAD && z > b[2] - PAD && z < b[3] + PAD) return false; return true; };
  const cx = i => -5 + (i + .5) * CS, cz = j => -4.5 + (j + .5) * CS;
  W.walkTo = (x, z, cb) => {
    if (!grid) { grid = []; for (let j = 0; j < GZ; j++) for (let i = 0; i < GX; i++) grid.push(free(cx(i), cz(j))); }
    const nearest = (x, z) => { let b = -1, bd = 1e9; for (let k = 0; k < grid.length; k++) if (grid[k]) { const d = (cx(k % GX) - x) ** 2 + (cz(k / GX | 0) - z) ** 2; if (d < bd) { bd = d; b = k; } } return b; };
    const a = nearest(me.x, me.z), g = nearest(x, z), prev = new Int32Array(grid.length).fill(-1), cost = new Float32Array(grid.length).fill(1e9), open = [[0, a]]; cost[a] = 0;
    while (open.length) { let bi = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[bi][0]) bi = i; const [, k] = open.splice(bi, 1)[0]; if (k === g) break; const i = k % GX, j = k / GX | 0;
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) { const ni = i + di, nj = j + dj; if ((!di && !dj) || ni < 0 || nj < 0 || ni >= GX || nj >= GZ) continue; const q = nj * GX + ni; if (!grid[q] || (di && dj && (!grid[j * GX + ni] || !grid[nj * GX + i]))) continue; const c = cost[k] + Math.hypot(di, dj); if (c < cost[q]) { cost[q] = c; prev[q] = k; open.push([c + Math.hypot(ni - g % GX, nj - (g / GX | 0)), q]); } } }
    if (a !== g && prev[g] < 0) return false; const pts = []; for (let k = g; k !== a && k >= 0; k = prev[k]) pts.unshift([cx(k % GX), cz(k / GX | 0)]);
    const line = (p, q) => { const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / .1); for (let i = 1; i < n; i++) if (!free(p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n)) return false; return true; };
    const out = []; let p = [me.x, me.z], i = 0; while (i < pts.length) { let j = pts.length - 1; while (j > i && !line(p, pts[j])) j--; out.push(p = pts[j]); i = j + 1; }
    path = out; onArrive = cb || null; if (!out.length) { path = null; cb && cb(); } return true;
  };
  W.stop = () => { path = null; };
  function walk(dt) {
    let f = (keys.ArrowUp || keys.KeyW ? 1 : 0) - (keys.ArrowDown || keys.KeyS ? 1 : 0) - joy.y, s = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + joy.x * .8, turn = (keys.ArrowLeft || keys.KeyQ ? 1 : 0) - (keys.ArrowRight ? 1 : 0);
    if (turn) me.yaw += turn * dt * 1.9;
    let dx = 0, dz = 0; const sp = 2.7;
    if (f || s) { path = null; const l = Math.max(1, Math.hypot(f, s)); f /= l; s /= l; dx = (-Math.sin(me.yaw) * f + Math.cos(me.yaw) * s) * sp * dt; dz = (-Math.cos(me.yaw) * f - Math.sin(me.yaw) * s) * sp * dt; }
    else if (path) {
      const [tx, tz] = path[0], ex = tx - me.x, ez = tz - me.z, d = Math.hypot(ex, ez), st = 3.3 * dt;
      const y = Math.atan2(-ex, -ez), q = Math.atan2(Math.sin(y - me.yaw), Math.cos(y - me.yaw)); if (d > .2) me.yaw += q * Math.min(1, dt * 4.5); me.pitch *= 1 - Math.min(1, dt * 3);
      if (d <= st) { me.x = tx; me.z = tz; path.shift(); if (!path.length) { path = null; const cb = onArrive; onArrive = null; place(); cb && cb(); return; } } else { me.x += ex / d * st; me.z += ez / d * st; }
      bob += st; place(); cam.position.y = EYE + Math.sin(bob * 5) * .02; return;
    }
    if (dx || dz) { if (free(me.x + dx, me.z) || !free(me.x, me.z)) me.x += dx; if (free(me.x, me.z + dz) || !free(me.x, me.z)) me.z += dz; me.x = Math.max(-4.68, Math.min(4.68, me.x)); me.z = Math.max(-4.18, Math.min(4.18, me.z)); bob += Math.hypot(dx, dz); }
    place(); cam.position.y = EYE + Math.sin(bob * 5) * .02;
  }
  let bob = 0;

  /* ---------- 鏡頭拉近：把 w×h 的目標放進「面板以外」的畫面 ---------- */
  function aim(c) {
    const fw = Math.max(160, innerWidth - panel.l), fh = Math.max(140, innerHeight - panel.b - panel.t), d = Math.hypot(c.pos[0] - c.at[0], c.pos[1] - c.at[1], c.pos[2] - c.at[2]);
    c.fov = Math.min(100, 2 * Math.atan(Math.max(c.h / 2 / d, c.w / 2 / d / (fw / fh))) * 180 / Math.PI);
    cam.setViewOffset(fw, fh, -panel.l, -panel.t, innerWidth, innerHeight); cam.aspect = fw / fh; if (mode === 'close') { cam.fov = c.fov; cam.updateProjectionMatrix(); }
  }
  W.setPanel = p => { panel = Object.assign({ l: 0, b: 0, t: 0 }, p); if (close) aim(close); };
  const look = (p, a) => new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(new T.Vector3(...p), new T.Vector3(...a), new T.Vector3(0, 1, 0)));
  W.closeup = (c, sec = .8) => new Promise(ok => { path = null; const p0 = cam.position.clone(), q0 = cam.quaternion.clone(), f0 = cam.fov, q1 = look(c.pos, c.at), p1 = new T.Vector3(...c.pos); mode = 'cut'; close = c; aim(c); picks.forEach(p => p.s.visible = false);
    W.tween(sec, t => { cam.position.lerpVectors(p0, p1, t); cam.quaternion.slerpQuaternions(q0, q1, t); cam.fov = f0 + (c.fov - f0) * t; cam.updateProjectionMatrix(); }, () => { mode = 'close'; aim(c); ok(); }); });
  W.back = (sec = .5) => new Promise(ok => { if (!close) return ok(); W.clearClose(); const p0 = cam.position.clone(), q0 = cam.quaternion.clone(), f0 = cam.fov; close = null; panel = { l: 0, b: 0, t: 0 }; cam.clearViewOffset(); cam.aspect = innerWidth / innerHeight; const f1 = cam.aspect < 1 ? 78 : 64; me.pitch *= .3; const q1 = new T.Quaternion().setFromEuler(new T.Euler(me.pitch, me.yaw, 0, 'YXZ')), p1 = new T.Vector3(me.x, EYE, me.z); mode = 'cut';
    W.tween(sec, t => { cam.position.lerpVectors(p0, p1, t); cam.quaternion.slerpQuaternions(q0, q1, t); cam.fov = f0 + (f1 - f0) * t; cam.updateProjectionMatrix(); }, () => { cam.rotation.order = 'YXZ'; place(); mode = 'walk'; ok(); }); });
  // 過場鏡頭：看著某個東西一下子（不動玩家位置）
  W.shot = async (c, sec = .9) => { const keep = panel; panel = { l: 0, b: 0, t: 0 }; await W.closeup(c, sec); panel = keep; };

  /* ---------- 輸入 ---------- */
  W.locked = () => false;                                        // 有視窗打開時由 main 換掉
  function bind() {
    cv.addEventListener('pointerdown', e => { W.touched && W.touched(); if (W.locked()) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), far: false }; try { cv.setPointerCapture(e.pointerId); } catch (x) { } if (mode === 'close' && dragCb) drag.cb = dragCb('down', e.clientX, e.clientY); });
    cv.addEventListener('pointermove', e => {
      if (!drag) { if (e.pointerType === 'mouse') hover(e.clientX, e.clientY); return; } if (drag.id !== e.pointerId) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 9) drag.far = true;
      if (drag.cb) dragCb && dragCb('move', e.clientX, e.clientY); else if (mode === 'walk' && drag.far) { const k = 3.2 / Math.min(innerWidth, innerHeight * 1.6); me.yaw += dx * k; me.pitch = Math.max(-1.1, Math.min(1, me.pitch + dy * k)); }
    });
    const up = e => { if (!drag || drag.id !== e.pointerId) return; const d = drag; drag = null; if (d.cb) { dragCb && dragCb('up', e.clientX, e.clientY); return; } if (!d.far && e.type === 'pointerup' && performance.now() - d.t < 600) tap(e.clientX, e.clientY); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    addEventListener('keydown', e => { if (e.target.closest && e.target.closest('input,textarea')) return; W.touched && W.touched(); if (W.onKey && W.onKey(e)) { e.preventDefault(); return; } if (W.locked()) return; keys[e.code] = true; if (/^Arrow|Space/.test(e.code)) e.preventDefault(); if ((e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space') && mode === 'walk' && !e.repeat) { const n = near(); n && use(n); } });
    addEventListener('keyup', e => { keys[e.code] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
  }
  W.joy = (x, y) => { joy.x = x; joy.y = y; };
  W.release = () => { for (const k in keys) keys[k] = false; joy.x = joy.y = 0; };
  function tap(x, y) {
    if (mode === 'close') { const h = cast(x, y, cpicks)[0]; if (h) { let o = h.object; o.userData.cp && o.userData.cp(o); } return; }
    if (mode !== 'walk') return;
    const act = W.items(), h = cast(x, y, act.map(p => p.m))[0]; if (h) { use(h.object.userData.it); return; }
    const p = W.rayPlane(x, y, new T.Plane(new T.Vector3(0, 1, 0), 0)); if (p && Math.abs(p.x) < 5 && Math.abs(p.z) < 4.5) { W.walkTo(p.x, p.z); ping(p.x, p.z); }
  }
  function ping(x, z) { const s = W.plane(.5, .5, TX.halo, { color: 0xffd27a, blending: T.AdditiveBlending, depthWrite: false }); s.rotation.x = -Math.PI / 2; s.position.set(x, .06, z); room.add(s); W.tween(.7, t => { s.scale.setScalar(.4 + t); s.material.opacity = 1 - t; }, () => room && room.remove(s)); }
  let hov = null;
  function hover(x, y) { const on = !W.locked() && (mode === 'close' ? cast(x, y, cpicks)[0] : mode === 'walk' ? cast(x, y, W.items().map(p => p.m))[0] : null); hov = on && on.object.userData.it || null; cv.style.cursor = on ? 'pointer' : mode === 'walk' ? 'grab' : 'default'; }

  /* ---------- 每一格 ---------- */
  function loop(now) {
    requestAnimationFrame(loop); if (!running || !room) { last = now; return; } const raw = (now - last) / 1000; last = now; if (raw <= 0) return; const dt = Math.min(.05, raw), t = now / 1000;
    // 太慢就降低解析度（連續 1.5 秒低於 28 格）
    W.fps = W.fps ? W.fps * .95 + .05 / raw : 60; if (raw < .5) { slow = raw > 1 / 28 ? slow + raw : Math.max(0, slow - raw * .5); } if (slow > 1.5 && ratio > .7) { slow = 0; ratio = Math.max(.7, ratio * .8); R.setPixelRatio(ratio); W.resize(); }
    for (const w of tweens.slice()) { w.t += Math.min(.25, raw);        // 動畫照真實時間走，慢的平板也不會拖很久
      const k = Math.min(1, w.t / w.sec); w.fn(ease(k)); if (k >= 1) { tweens = tweens.filter(q => q !== w); w.done && w.done(); } }
    if (mode === 'walk' && !W.locked()) walk(dt); else if (mode === 'walk') place();
    for (const f of flames) { const n = Math.sin(t * 11 + f.k) * .5 + Math.sin(t * 23 + f.k * 3) * .3 + Math.sin(t * 5.3 + f.k) * .2; f.f.scale.set(.075 * f.s * (1 - n * .08), .15 * f.s * (1 + n * .13), 1); f.f.material.rotation = n * .06; f.h.material.opacity = .34 + n * .045; }
    const c = mode === 'walk' ? (hov && picks.includes(hov) ? hov : near()) : null;
    for (const p of picks) { const on = mode === 'walk' && (!p.when || p.when()) && !p.nomark; p.s.visible = on; if (on) { p.s.scale.setScalar((p === c ? .26 : .15) + Math.sin(t * 3 + p.k) * .025); p.s.material.rotation = Math.sin(t + p.k) * .2; } }
    if (W.label) { if (c) { const q = c.s.position, s = W.toScreen(q.x, q.y + .16, q.z); W.label(s[2] < 1 ? c.label : '', s[0], s[1]); } else W.label(''); }
    for (const f of ticks) f(dt, t); R.render(scene, cam); frames++;
  }
  W.frames = () => frames;
  return W;
})();
