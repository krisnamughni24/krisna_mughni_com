// krisnamughni.com: loading screen, entrance and landing page. Everything that moves is a short video; no 3D runs in the browser.
(() => {
  const $ = q => document.querySelector(q), root = document.documentElement, wait = ms => new Promise(r => setTimeout(r, ms)), clamp = v => Math.min(1, Math.max(0, v));
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || !!navigator.connection?.saveData;
  const stage = $('#stage'), intro = $('#enter'), loop = $('#clip'), fall = $('#fall'), swim = $('#swim'), rise = $('#rise'), rest = $('#rest'); let live = intro;

  // the moving row of skills above his name, from the label in index.html; four copies, so the row never runs out
  const skills = $('.stack').getAttribute('aria-label').split(': ')[1].split(', ');
  for (let k = 0; k < 4; k++) for (const w of skills) { const i = document.createElement('i'); i.textContent = w; $('.stack span').append(i); }

  // moments of the entrance, in seconds of its video (studio/js/scene.js): the picture slides to its resting place from LOOSE on,
  // the words come in at WORDS, and SETTLED is where a click or a key skips to
  const LOOSE = 3.1, WORDS = 4.4, SETTLED = 5.3;

  // ---------- files: the entrance, the loop and a still of it, per screen shape ----------
  const kind = () => innerWidth/innerHeight < .9 ? 'tall' : 'wide', cache = new Map();
  // a file as one piece; tell() hears how much of it has arrived, 0 to 1
  const get = async (k, tell) => { const r = await fetch(k), all = +r.headers.get('content-length'), parts = []; if (!r.ok) throw Error(r.status); if (!tell || !all || !r.body) return r.blob(); const rd = r.body.getReader(); let n = 0; for (;;) { const {done, value} = await rd.read(); if (done) return new Blob(parts, {type:r.headers.get('content-type') || 'video/mp4'}); parts.push(value); tell(Math.min(1, (n += value.length)/all)); } };
  const load = (k, tell) => { if (!cache.has(k)) cache.set(k, get(k, tell).then(b => URL.createObjectURL(b)).catch(e => { cache.delete(k); throw e; })); return cache.get(k); };
  // which part of the picture stays in view when the window is narrower than it: the middle at first, a little to the right once the cards are out (also object-position in style.css)
  const REST = .62; let pan = .5; const slide = () => kind() === 'wide' ? pan : .5, aim = t => { const k = clamp((t-LOOSE)/(SETTLED-LOOSE)); pan = .5+(REST-.5)*k*k*(3-2*k); stage.style.setProperty('--pan', pan*100+'%'); };

  // ---------- pointer trail: the picture turns into coarse dots where the pointer passed ----------
  const fx = (() => {
    const c = $('#dots'), gl = !calm && matchMedia('(hover: hover) and (pointer: fine)').matches && c.getContext('webgl', {alpha:true, antialias:false}); if (!gl) return null;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }')); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, `precision highp float; uniform sampler2D uA; uniform vec2 uR; uniform float uC;
      void main(){ vec2 p = vec2(gl_FragCoord.x, uR.y-gl_FragCoord.y); vec4 t = texture2D(uA, p/uR); float d = .86+.14*step(.16, length(fract(p/uC)-.5)); gl_FragColor = vec4(t.rgb*d*t.a, t.a); }`));
    gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null; gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
    const uR = gl.getUniformLocation(p, 'uR'), uC = gl.getUniformLocation(p, 'uC'), small = document.createElement('canvas'), sx = small.getContext('2d', {willReadFrequently:true}); let W, H, cell = 12, heat = null, gw = 0, gh = 0, hot = false;
    const size = () => { const q = Math.min(devicePixelRatio || 1, 1.5); W = c.width = Math.round(innerWidth*q); H = c.height = Math.round(stage.offsetHeight*q); cell = Math.max(13, innerWidth/72)*.75; gl.viewport(0, 0, W, H); gl.uniform2f(uR, W, H); gl.uniform1f(uC, cell*q); };
    const trail = () => {
      const src = live, sw = src.videoWidth || src.naturalWidth, s2 = src.videoHeight || src.naturalHeight; gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); if (!hot || !sw) { hot = false; return; }
      const k = Math.max(gw/sw, gh/s2); sx.drawImage(src, (gw-sw*k)*slide(), (gh-s2*k)/2, sw*k, s2*k); const d = sx.getImageData(0, 0, gw, gh); let max = 0; for (let i = 0; i < heat.length; i++) { heat[i] *= .93; max = Math.max(max, heat[i]); d.data[i*4+3] = heat[i] > .3 ? 255 : 0; }
      if (max > .3) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.drawArrays(gl.TRIANGLES, 0, 3); requestAnimationFrame(trail); } else hot = false;
    };
    stage.addEventListener('pointermove', e => { if (state !== 'intro' && state !== 'loop') return; const w = Math.ceil(innerWidth/cell), h = Math.ceil(stage.offsetHeight/cell); if (w !== gw || h !== gh) { gw = small.width = w; gh = small.height = h; heat = new Float32Array(w*h); } const x = e.clientX/innerWidth*gw, y = (e.clientY-stage.getBoundingClientRect().top)/stage.offsetHeight*gh; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const a = Math.floor(x+i), b = Math.floor(y+j), r = Math.hypot(i, j); if (a >= 0 && b >= 0 && a < gw && b < gh && Math.random() > r*.26) heat[b*gw+a] = Math.min(1, heat[b*gw+a]+.5); } if (!hot) { hot = true; requestAnimationFrame(trail); } }, {passive:true});
    return {size};
  })();

  // ---------- sound ----------
  // media/sound.mp3 holds the cues one after another, as [start, length] in seconds, and media/ambient.mp3 a loop; both come from studio/sound.py
  const sound = (() => {
    const CUES = {draw:[0, 1.6], beat:[2, 2.6], enter:[5, 10.5], words:[16, 4.5], fall:[0, 12.5, 1], home:[13, 7.5, 1]}, ROUND = 25.6, LEVEL = .9, BED = .42, btn = $('#sound'), Ctx = window.AudioContext || window.webkitAudioContext, now = {}; let ctx, out, cues, extra, more, space, bed, late, loading, on = false, fresh = true;
    if (!Ctx) { btn.hidden = true; return {load: async () => {}, free: async () => true, cue() {}, hush() {}, rise() {}, more() {}, away() {}}; }
    const heard = () => on && ctx?.state === 'running' && !!cues, keep = v => { try { localStorage.setItem('krisna-sound', v); } catch {} }, last = () => { try { return localStorage.getItem('krisna-sound'); } catch { return null; } };
    // fresh: the entrance has not been heard yet, so the button offers to play it again
    const show = () => { const l = on && ctx?.state === 'running'; root.classList.toggle('loud', l); btn.setAttribute('aria-pressed', l); btn.lastElementChild.textContent = l ? 'Sound on' : fresh && !calm ? 'Play with sound' : 'Sound off'; };
    const make = () => { if (ctx) return; ctx = new Ctx(); const cap = ctx.createDynamicsCompressor(); cap.threshold.value = -5; cap.knee.value = 4; cap.ratio.value = 12; cap.attack.value = .002; cap.release.value = .16; out = ctx.createGain(); out.gain.value = LEVEL; out.connect(cap).connect(ctx.destination); ctx.onstatechange = show; };
    const file = async n => { const r = await fetch(`media/${n}.mp3?v=3`); if (!r.ok) throw Error(r.status); return ctx.decodeAudioData(await r.arrayBuffer()); };
    // the cues first; the loop is not needed until he is out, so it may arrive later
    const load = () => loading ??= (async () => { make(); file('ambient').then(f => { space = f; if (!late) return; const [w, sec, at, t0] = late, t = ctx.currentTime; rise(Math.max(0, w-t), sec, at == null ? at : at+t-t0); }, () => {}); cues = await file('sound'); })().catch(() => { btn.hidden = true; });
    const node = (file, vol, dark) => { const s = ctx.createBufferSource(), g = ctx.createGain(), f = dark && ctx.createBiquadFilter(); s.buffer = file; g.gain.value = vol; if (f) { f.type = 'lowpass'; f.frequency.value = 20000; f.Q.value = .5; s.connect(f).connect(g); } else s.connect(g); g.connect(out); return {s, g, f}; };
    const hush = (name, sec = .25) => { const n = now[name]; if (!n) return; delete now[name]; const t = ctx.currentTime; n.g.gain.setTargetAtTime(0, t, sec/4); n.s.stop(t+sec*1.5); };
    // one cue; past is how far the picture already is
    const cue = (name, past = 0) => { if (!heard()) return; if (name === 'enter') fresh = false; const [at, len, own] = CUES[name], buf = own ? extra : cues; if (!buf) return; hush(name, .05); if (past >= len) return; const n = now[name] = node(buf, 1); n.s.start(0, at+past, len-past); };
    // the about part's cues, fetched when it is first wanted
    const fetchMore = () => { if (!ctx || more) return; more = file('about').then(f => extra = f, () => { more = null; }); };
    // the loop under the page while he is away: it drops back for the blast and sounds far off in the empty space (fall), and comes back on the way home (home)
    const away = kind => { if (!bed) return; const t = ctx.currentTime, g = bed.g.gain, f = bed.f.frequency; for (const p of [g, f]) { p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); }
      if (kind === 'fall') { g.linearRampToValueAtTime(BED*.3, t+.25); g.setTargetAtTime(BED*.55, t+7.4, .8); f.setValueAtTime(f.value, t+7.25); f.exponentialRampToValueAtTime(650, t+7.7); }
      else { f.setValueAtTime(f.value, t+3.5); f.exponentialRampToValueAtTime(20000, t+4.8); g.setValueAtTime(g.value, t+3.5); g.linearRampToValueAtTime(BED, t+5); } };
        // the loop under the page fades in; at, when given, is where the entrance is now (the loop file keeps the entrance's clock), and the loop starts again from there so its beats fall on the entrance's beats
    const rise = (after, sec, at) => { if (!heard()) return; const t = ctx.currentTime; if (!space) { late = [t+after, sec, at, t]; return; } late = null;
      if (bed && at != null) { const old = bed; old.g.gain.cancelScheduledValues(t); old.g.gain.setTargetAtTime(0, t, .03); old.s.stop(t+.25); bed = null; }
      if (!bed) { bed = node(space, 0, true); Object.assign(bed.s, {loop:true, loopStart:.25, loopEnd:.25+ROUND}); bed.s.start(0, .25+(((at || 0)-.25)%ROUND+ROUND)%ROUND); }
      const g = bed.g.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.setValueAtTime(g.value, t+after); g.linearRampToValueAtTime(BED, t+after+sec); };
    // start() has to be called straight from a click or a key, or the browser keeps the page quiet
    const start = async () => { make(); on = true; keep('on'); const go = ctx.resume().catch(() => {}); out.gain.cancelScheduledValues(0); out.gain.setTargetAtTime(LEVEL, ctx.currentTime, .05); await load(); await Promise.race([go, wait(400)]); if (!cues) on = false; show(); return heard(); };
    const stop = () => { on = false; keep('off'); show(); if (!ctx) return; out.gain.setTargetAtTime(0, ctx.currentTime, .08); setTimeout(() => { if (!on) ctx.suspend(); }, 450); };
    // true when there is nothing to ask: the browser lets the sound start by itself, or there is no sound to start
    const free = async () => { if (!cues || heard()) return true; if (last() === 'off') return false; on = true; await Promise.race([ctx.resume().catch(() => {}), wait(200)]); if (!heard()) on = false; show(); return on; };
    btn.addEventListener('click', async () => { if (on && ctx?.state === 'running') return stop(); if (!await start()) return; if (fresh && state === 'loop' && !calm) { if (bed) { bed.g.gain.cancelScheduledValues(0); bed.g.gain.value = 0; } replay(); } else rise(0, 1.5); });
    document.addEventListener('visibilitychange', () => { if (!on || !ctx) return; if (document.hidden) ctx.suspend(); else ctx.resume().catch(() => {}); });
    show(); return {load, free, start, stop, cue, hush, rise, away, more:() => { make(); fetchMore(); }};
  })();

  // ---------- loading: the curl is drawn in one stroke as the entrance arrives, never faster than a hand would ----------
  const drawn = () => new Promise(done => { const line = $('#ink polyline'), t0 = performance.now(); let at = 0; sound.cue('draw'); (function pen() { if (state !== 'load') return done(); const t = clamp((performance.now()-t0)/950), hand = t*t*(3-2*t); at += (Math.min(hand, arrived)-at)*.3; if (arrived === 1 && t === 1 && at > .985) at = 1; line.style.strokeDasharray = at*100+' 200'; if (at < 1) requestAnimationFrame(pen); else done(); })(); });
  // browsers keep a page quiet until someone touches it, so the whole heart waits for that touch: anywhere, or Enter or the space bar
  const ask = async () => { if (await sound.free() || state !== 'load') return; root.classList.add('gate'); await new Promise(go => {
    const end = f => { stage.removeEventListener('click', click); removeEventListener('keydown', key); root.classList.remove('gate'); go(f()); }, click = e => end(e.target.closest('#mute') ? sound.stop : sound.start), key = e => { if ((e.key === 'Enter' || e.key === ' ') && !e.target.closest?.('button')) end(sound.start); };
    stage.addEventListener('click', click); addEventListener('keydown', key); }); };

  // ---------- the show: loading, entrance, loop ----------
  let shape = kind(), state = 'load', arrived = 0; const file = (n, ext) => `media/${shape}${n}.${ext}?v=3`; // raise v after a new render, so nobody keeps an old video beside a new page
  // the words; a wireframe that does not match its letters (say, the font did not load) is left out
  const words = () => { if (root.classList.contains('open')) return; for (const m of document.querySelectorAll('.mesh')) { const h = m.parentElement; if (getComputedStyle(m).display !== 'none' && Math.abs(h.offsetWidth/parseFloat(getComputedStyle(h).fontSize)-m.viewBox.baseVal.width/1000) > .04) m.remove(); } root.classList.add('open'); if (state === 'intro') sound.cue('words'); };
  const quit = () => { state = 'still'; rest.src = file('', 'webp'); rest.classList.add('on'); root.classList.add('start'); words(); if (asked) setTimeout(() => about(), 0); };
  const frame = v => new Promise(r => v.requestVideoFrameCallback ? v.requestVideoFrameCallback(r) : v.addEventListener('timeupdate', r, {once:true}));
  // the loop takes over once its first frame is really on screen, so there is no gap
  let settle = async () => { if (state === 'loop') return; state = 'loop'; pan = REST; words(); try { const k = shape, src = await load(file('', 'mp4')); if (k !== shape) return; loop.src = src; loop.poster = file('', 'webp'); const seen = frame(loop); await loop.play(); await Promise.race([seen, wait(400)]); if (k !== shape) return; loop.classList.add('on'); live = loop; rest.classList.remove('on'); intro.classList.remove('on'); intro.pause(); } catch { quit(); } };
  // the entrance for this shape of screen, ready to play
  let ready; const bring = async () => { const k = shape, src = await load(file('-intro', 'mp4'), n => arrived = Math.max(arrived, n*.9)); if (k !== shape) return ready; load(file('', 'mp4')).catch(() => {}); intro.src = src; await new Promise((ok, no) => { intro.addEventListener('canplay', ok, {once:true}); intro.addEventListener('error', no, {once:true}); }); };
  const enter = async () => {
    const line = drawn(), cues = sound.load(); ready = bring(); try { await ready; await Promise.race([cues, wait(4000)]); arrived = 1; } catch { return quit(); }
    await line; await ask(); if (state !== 'load') return; root.classList.add('whole'); sound.cue('beat'); await wait(420);
    try { await ready; const seen = frame(intro); await intro.play(); await Promise.race([seen, wait(400)]); } catch { return quit(); }
    if (state !== 'load') return; state = 'intro'; intro.classList.add('on'); root.classList.add('start'); sound.cue('enter', intro.currentTime); sound.rise(2.8, 5, intro.currentTime);
    (function watch() { if (state !== 'intro') return; aim(intro.currentTime); if (intro.currentTime >= WORDS) words(); if (intro.ended) return settle(); requestAnimationFrame(watch); })();
  };
  // the whole entrance once more, from the empty screen
  const replay = () => { state = 'load'; root.classList.add('cut'); root.classList.remove('start', 'open', 'whole'); for (const v of [intro, loop, rest]) v.classList.remove('on'); loop.pause(); live = intro; pan = .5; stage.style.setProperty('--pan', '50%'); void stage.offsetWidth; root.classList.remove('cut'); enter(); };
  const skip = e => { if (state !== 'intro' || intro.currentTime >= SETTLED || e.target.closest?.('a, button')) return; intro.currentTime = SETTLED; sound.hush('enter', .6); sound.rise(0, 3); }; addEventListener('pointerdown', skip); addEventListener('keydown', skip);
  let rs; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => { fx?.size(); if (kind() === shape) return; shape = kind(); if (state === 'load') { ready = bring(); return ready.catch(() => {}); } if (state === 'me-still') { rest.src = file('-about', 'webp'); return; } if (['falling', 'away', 'rising'].includes(state)) return jump(); if (state === 'still' || calm) return quit(); state = 'turn'; root.classList.add('start'); sound.hush('enter', .6); settle(); }, 200); });
  document.addEventListener('visibilitychange', () => { if (!['intro', 'loop', 'falling', 'away', 'rising'].includes(state)) return; if (document.hidden) live.pause(); else live.play().catch(() => {}); });

  // ---------- about me: the cards burst, he falls on his back, steadies himself, turns into a mesh through a portal, the world turns over, and he rises whole through a second portal to swim beside the text ----------
  // Seconds of the videos (studio/js/scene.js, studio/about.py): the text comes in at TEXT, once he is whole again past the second portal; on the way back the cards are whole again at HOME.
  // A fall starts on a half second of the portrait loop and the way back on a half second of the swimming loop, so the picture never jumps: at the loop's end
  // the main video takes over at its first frame; at any other half second a short start made for that moment plays first, and hands over to the main video
  // at its own last frame (HEAD or HEAD_BACK seconds, a key frame of the main video).
  const TEXT = 8.6, HOME = 5, HEAD = 30/24, HEAD_BACK = 42/24, STARTS = 10, me = $('#me'), btn = $('#about'), fallhead = $('#fallhead'), risehead = $('#risehead');
  const canplay = v => new Promise((ok, no) => { if (v.readyState >= 3) return ok(); v.addEventListener('canplay', ok, {once:true}); v.addEventListener('error', no, {once:true}); });
  let asked = location.hash === '#about';
  // v shows src paused at `at`, its frame ready to be put on screen
  const hold = async (v, src, at = 0) => {
    if (v.src !== src) v.src = src; v.pause();
    if (v.readyState < 2) await new Promise((ok, no) => { v.addEventListener('loadeddata', ok, {once:true}); v.addEventListener('error', no, {once:true}); });
    if (Math.abs(v.currentTime-at) > .001) await new Promise(ok => { v.addEventListener('seeked', ok, {once:true}); v.currentTime = at; });
  };
  // the next start in the looping video v at least `ahead` seconds away: when (in its seconds), which short start (0: the main video at the loop's end), and whether the loop has to come round first
  const next = (v, ahead) => { const d = v.duration || 6, t = v.currentTime+ahead; for (let n = 1; n <= STARTS; n++) if (n/2 >= t) return [n/2, n, false]; return t <= d-.05 ? [d, 0, false] : [.5, 1, true]; };
  // resolves on the last frame before `at` (after the loop has come round, with lap), or false if v stops first
  const reach = (v, at, lap = false) => new Promise(r => { let last = v.currentTime, round = !lap; const tick = (_, m) => { if (v.paused || v !== live) return r(false); const c = m?.mediaTime ?? v.currentTime; if (c < last-.5) round = true; last = c; if (round && c >= at-1/24-.012) return r(true); if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(tick); else requestAnimationFrame(tick); }; tick(); });
  // `to`, paused on its first frame, takes the screen from `from` at once
  const cut = (from, to) => { to.style.transition = ''; to.style.zIndex = 1; from.style.zIndex = 0; to.classList.add('on'); live = to; to.play().catch(() => {}); requestAnimationFrame(() => requestAnimationFrame(() => { if (live !== from) { from.classList.remove('on'); from.pause(); } })); };
  // `to` takes over from `from` at its first frame: at once when `from` has just come round to where `to` starts, otherwise in a short fade
  const near = v => v.loop && v.duration-v.currentTime < .5, round = v => new Promise(r => { let t = v.currentTime; (function look() { if (v.currentTime < t || v.paused) return r(); t = v.currentTime; requestAnimationFrame(look); })(); });
  const swap = async (from, to, fade, at = 0) => { to.currentTime = at; const seen = frame(to); await to.play(); await Promise.race([seen, wait(400)]); to.style.zIndex = 1; from.style.zIndex = 0; to.style.transition = fade ? 'opacity .32s, object-position 2.4s cubic-bezier(.4,0,.2,1)' : ''; to.classList.add('on'); live = to; if (fade) await wait(340); if (live === to) { from.classList.remove('on'); from.pause(); } };
  // waits for the next start in `from`, with the short start for it ready if one is needed; the main video waits paused where it takes over
  const prepare = async (from, head, main, name, mainAt, busy) => {
    for (let i = 0; i < 4; i++) {
      const [at, n, lap] = next(from, i ? .12 : .25), src = n && await load(file(`-${name}-${n}`, 'mp4')); if (busy()) return null;
      await Promise.all([n ? hold(head, src) : null, hold(main, main.src, n ? mainAt : 0)]); if (busy()) return null;
      const [again] = next(from, .04); if (lap || again <= at+.001) return {at, n, lap};
    }
    return null;
  };
  const open = on => { btn.setAttribute('aria-expanded', on); me.inert = !on; history.replaceState(null, '', on ? '#about' : location.pathname+location.search); };
  const about = async () => {
    if (!['loop', 'still'].includes(state)) { asked = state === 'load' || state === 'intro' || state === 'turn'; return; } asked = false; open(true);
    if (state === 'still') { state = 'me-still'; rest.src = file('-about', 'webp'); root.classList.add('me', 'me-in'); $('#me-title').focus({preventScroll:true}); return; }
    state = 'falling'; root.classList.add('me'); sound.more();
    const busy = () => k !== shape || state !== 'falling', k = shape;
    try {
      const [a, b] = await Promise.all([load(file('-about-in', 'mp4')), load(file('-about', 'mp4'))]); load(file('-about-out', 'mp4')).catch(() => {}); if (busy()) return;
      swim.poster = file('-about', 'webp'); await Promise.all([hold(fall, a), hold(swim, b)]);
      const go = await prepare(loop, fallhead, fall, 'about-in', HEAD, busy); if (busy()) return;
      if (go && await reach(loop, go.at, go.lap) && !busy()) {
        const first = go.n ? fallhead : fall; cut(loop, first); root.classList.add('aside'); sound.cue('fall'); sound.away('fall');
        if (go.n) { await reach(fallhead, HEAD); if (!busy() && live === fallhead) cut(fallhead, fall); }
      } else if (!busy()) { await swap(loop, fall, true); root.classList.add('aside'); sound.cue('fall'); sound.away('fall'); }
      (function watch() { if (state !== 'falling') return; if (fall.currentTime >= TEXT && !root.classList.contains('me-in')) { root.classList.add('me-in'); $('#me-title').focus({preventScroll:true}); } if (live === fall && fall.duration-fall.currentTime < .2) return reach(fall, fall.duration).then(() => { if (state !== 'falling') return; state = 'away'; cut(fall, swim); }); requestAnimationFrame(watch); })();
    } catch { state = 'loop'; quit(); about(); }
  };
  const back = async () => {
    if (state === 'me-still') { state = 'still'; open(false); root.classList.remove('me', 'me-in'); rest.src = file('', 'webp'); return; }
    if (state !== 'away' && state !== 'falling') return; open(false); const from = live, early = state === 'falling'; state = 'rising'; root.classList.remove('me-in');
    const busy = () => k !== shape || state !== 'rising', k = shape;
    try {
      const src = await load(file('-about-out', 'mp4')); if (busy()) return; await hold(rise, src); if (busy()) return;
      const go = !early && from === swim && await prepare(swim, risehead, rise, 'about-out', HEAD_BACK, busy); if (busy()) return;
      if (go && await reach(swim, go.at, go.lap) && !busy()) {
        const first = go.n ? risehead : rise; cut(swim, first); root.classList.remove('aside'); sound.cue('home'); sound.away('home');
        if (go.n) { await reach(risehead, HEAD_BACK); if (!busy() && live === risehead) cut(risehead, rise); }
      } else if (!busy()) { await swap(from, rise, true); root.classList.remove('aside'); sound.hush('fall', .4); sound.cue('home'); sound.away('home'); }
      for (const v of [fall, fallhead]) if (v !== live) v.pause(); await hold(loop, loop.src);
      await new Promise(r => (function watch() { if (state !== 'rising') return r(); if (live === rise && rise.currentTime >= HOME) root.classList.remove('me'); if (live === rise && rise.duration-rise.currentTime < .2) return reach(rise, rise.duration).then(r); requestAnimationFrame(watch); })());
      if (state !== 'rising') return; state = 'loop'; root.classList.remove('me'); cut(rise, loop);
    } catch { state = 'loop'; root.classList.remove('me', 'me-in', 'aside'); settle(); }
  };
  // a new shape of window while he is away: straight to the swimming loop of that shape
  const jump = async () => { state = 'away'; open(true); root.classList.add('me', 'me-in', 'aside'); try { const k = shape, src = await load(file('-about', 'mp4')); if (k !== shape) return; for (const v of [fall, rise, fallhead, risehead]) { v.classList.remove('on'); v.pause(); } swim.poster = file('-about', 'webp'); swim.src = src; await canplay(swim); await swim.play(); swim.classList.add('on'); live = swim; } catch { state = 'still'; rest.src = file('-about', 'webp'); rest.classList.add('on'); } };
  // the same button opens and closes it; Escape closes it; a link to #about opens it once the entrance is over
  btn.addEventListener('click', () => ['falling', 'away', 'me-still'].includes(state) ? back() : about());
  // a pointer on the button: fetch what the fall needs, and the short starts of the next second and a half
  btn.addEventListener('pointerenter', () => { if (state !== 'loop') return; for (const n of ['-about-in', '-about']) load(file(n, 'mp4')).catch(() => {}); const [, n] = next(loop, .3); for (let i = 0; i < 3; i++) if (n+i >= 1 && n+i <= STARTS) load(file(`-about-in-${n+i}`, 'mp4')).catch(() => {}); sound.more(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && ['falling', 'away', 'me-still'].includes(state)) { back(); btn.focus(); } });
  // once the landing has settled, the fall is fetched quietly, so About me answers at once
  const warm = () => { if (state !== 'loop') return; for (const n of ['-about-in', '-about']) load(file(n, 'mp4')).catch(() => {}); sound.more(); };
  const after = settle; settle = async () => { await after(); if (asked && state === 'loop') about(); else setTimeout(warm, 1800); };
  // on a phone the cards sit side by side and show one at a time: a tab scrolls to its card, and a swipe moves the tabs along
  const deck = $('#me .cards'), tabs = [...document.querySelectorAll('.tabs button')], step = () => deck.children[1].offsetLeft-deck.children[0].offsetLeft;
  tabs.forEach((b, i) => b.addEventListener('click', () => deck.scrollTo({left:i*step(), behavior:calm ? 'auto' : 'smooth'})));
  deck.addEventListener('scroll', () => { const i = Math.round(deck.scrollLeft/step()); tabs.forEach((b, k) => k === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')); }, {passive:true});

  if (calm) quit(); else { fx?.size(); enter(); }
})();
