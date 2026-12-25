/* 著作權所有 © 2026 Jyun Han Chen
 * 聲音：合成音效、英文語音（_lib/voice/*.mp3）、背景音樂（程式即時產生的音樂盒）。沒有喇叭也能玩。 */
window.Snd = (function () {
  const S = {}, LS = localStorage; let ac = null, mus = null, sfx = LS.ml_sfx !== '0', music = LS.ml_music !== '0', talk = 0, timer = 0, bar = 0, cur = null;
  S.on = () => sfx; S.musicOn = () => music; S.speaking = () => performance.now() < talk;
  function ctx() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { } return ac; }
  function note(f, t, d, v, type = 'sine', out) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(out || ac.destination); o.start(t); o.stop(t + d + .05); return o; }
  function noise(t, d, v, f0, f1, q = 1) { const n = ac.sampleRate * d | 0, b = ac.createBuffer(1, n, ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(), k = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; k.type = 'bandpass'; k.Q.value = q; k.frequency.setValueAtTime(f0, t); k.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(k).connect(g).connect(ac.destination); s.start(t); }
  const FX = {
    tick: t => note(1300, t, .07, .07, 'triangle'), click: t => { note(420, t, .08, .14, 'square'); note(900, t + .03, .06, .05); }, rustle: t => { noise(t, .22, .22, 2500, 900); noise(t + .2, .25, .16, 1800, 3000); },
    fire: t => { noise(t, .3, .3, 700, 2600, .7); note(660, t + .05, .3, .05); }, blow: t => { noise(t, .5, .28, 1600, 300, .8); note(196, t, .35, .12, 'triangle'); note(155, t + .16, .4, .12, 'triangle'); },
    stone: t => { noise(t, 1.7, .5, 90, 60, .6); noise(t, 1.6, .2, 300, 180, .8); }, door: t => { noise(t, 1.2, .2, 500, 240, 6); note(70, t, 1.1, .16, 'sawtooth'); note(98, t + 1.1, .3, .25); },
    plop: t => { const o = note(300, t, .2, .2); o.frequency.exponentialRampToValueAtTime(820, t + .12); }, bell: t => [131, 262, 330, 392, 524, 786].forEach((f, i) => note(f, t, 3.4 - i * .35, .13 / (i * .6 + 1))),
    magic: t => [523, 659, 784, 1047, 1319, 1568, 2093].forEach((f, i) => note(f, t + i * .07, .7, .07, 'triangle')), good: t => [659, 784, 988, 1319].forEach((f, i) => note(f, t + i * .09, .45, .1, 'triangle')),
    bad: t => { note(233, t, .25, .12, 'triangle'); note(185, t + .17, .4, .12, 'triangle'); }, star: t => [1568, 1976, 2349, 3136].forEach((f, i) => note(f, t + i * .06, .5, .05)), win: t => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => note(f, t + i * .14, .8, .12, 'triangle')),
  };
  S.fx = k => { if (!sfx || !ctx()) return; try { FX[k](ac.currentTime + .01); } catch (e) { } };
  // 依序播放語音檔；回傳 Promise（播完或沒聲音都會結束）
  S.say = async (list, gap = 160) => {
    if (!sfx) return false; S.hush(); const me = cur = {}; ctx();
    const au = list.map(n => { const a = new Audio('_lib/voice/' + n + '.mp3'); a.preload = 'auto'; return a; }); let ok = false;
    for (const a of au) { if (cur !== me) return ok; talk = performance.now() + 4000; if (mus) mus.gain.setTargetAtTime(.25, ac.currentTime, .1);
      ok = await new Promise(r => { me.a = a; const end = v => { clearTimeout(z); r(v); }, z = setTimeout(() => end(false), 7000); a.onended = () => end(true); a.onerror = () => end(false); a.onpause = () => { if (cur !== me) end(true); }; a.play().catch(() => end(false)); }) || ok; await new Promise(r => setTimeout(r, gap)); }
    if (cur === me) { talk = 0; if (mus) mus.gain.setTargetAtTime(1, ac.currentTime, .4); } return ok;
  };
  S.hush = () => { const c = cur; cur = null; talk = 0; if (c && c.a) c.a.pause(); if (window.speechSynthesis) speechSynthesis.cancel(); if (mus) mus.gain.setTargetAtTime(1, ac.currentTime, .4); };
  // 單字：先找語音檔，沒有就用裝置內建的英文語音
  const voice = () => window.speechSynthesis && speechSynthesis.getVoices().find(v => /^en[-_]US/i.test(v.lang)) || window.speechSynthesis && speechSynthesis.getVoices().find(v => /^en/i.test(v.lang));
  if (window.speechSynthesis) speechSynthesis.getVoices();
  S.canRead = () => !!voice();
  S.read = text => { if (!sfx || !voice()) return false; S.hush(); const u = new SpeechSynthesisUtterance(text); u.voice = voice(); u.lang = u.voice.lang; u.rate = .82; speechSynthesis.speak(u); return true; };
  let have = new Set(); fetch('_lib/voice/list.json').then(r => r.json()).then(l => { have = new Set(l); }).catch(() => { });
  S.word = async w => { const k = w.toLowerCase(), f = [k, k.replace(/s$/, '')].find(x => have.has(x)); return f && (f === k || !S.canRead()) ? S.say(['w_' + f]) : S.read(w); };
  // 音樂盒：A 小調四個和弦，隨機挑音，很輕
  const CH = [[220, 261.6, 329.6, 440], [174.6, 220, 261.6, 349.2], [261.6, 329.6, 392, 523.3], [196, 246.9, 293.7, 392]];
  function play() { if (!music || !ac || ac.state !== 'running' || document.hidden) return; const t = ac.currentTime + .1, c = CH[bar++ % 4]; note(c[0] / 2, t, 5.4, .05, 'triangle', mus); note(c[2] / 2, t, 5.4, .025, 'sine', mus); for (let i = 0; i < 8; i++) if (i === 0 || Math.random() < .62) { const f = c[Math.random() * 4 | 0] * (Math.random() < .45 ? 4 : 2); note(f, t + i * .6, 1.9, .022, 'sine', mus); note(f * 2.01, t + i * .6, .6, .006, 'sine', mus); } }
  S.music = () => { if (timer || !ctx()) return; if (!mus) { mus = ac.createGain(); const d = ac.createDelay(1), g = ac.createGain(); d.delayTime.value = .37; g.gain.value = .32; mus.connect(ac.destination); mus.connect(d); d.connect(g).connect(d); g.connect(ac.destination); } play(); timer = setInterval(play, 4800); };
  S.quiet = () => { clearInterval(timer); timer = 0; };
  S.toggle = k => { if (k === 'music') { music = !music; LS.ml_music = music ? 1 : 0; } else { sfx = !sfx; LS.ml_sfx = sfx ? 1 : 0; if (!sfx) S.hush(); } };
  return S;
})();
