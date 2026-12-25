// krisnamughni.com: loading screen, entrance, landing page and about me. The 3D scene runs live in the browser (studio/js/scene.js);
// visitors who ask for less motion or less data, or whose browser cannot draw it, get still pictures.
(() => {
  const $ = q => document.querySelector(q), root = document.documentElement, wait = ms => new Promise(r => setTimeout(r, ms)), clamp = v => Math.min(1, Math.max(0, v));
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || !!navigator.connection?.saveData;
  const stage = $('#stage'), canvas = $('#c'), rest = $('#rest'); let live = canvas;

  // the moving row of skills above his name, from the label in index.html; four copies, so the row never runs out
  const skills = $('.stack').getAttribute('aria-label').split(': ')[1].split(', ');
  for (let k = 0; k < 4; k++) for (const w of skills) { const i = document.createElement('i'); i.textContent = w; $('.stack span').append(i); }

  // moments of the entrance, in seconds from its start (studio/js/scene.js): the picture slides to its resting place from LOOSE on,
  // the words come in at WORDS, and SETTLED is where a click or a key skips to
  const LOOSE = 3.1, WORDS = 4.4, SETTLED = 5.3;

  // ---------- the shape of the picture: wide (16:9) or tall (9:16), drawn to cover the window as a video would (object-fit in style.css) ----------
  const kind = () => innerWidth/innerHeight < .9 ? 'tall' : 'wide';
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
      const src = live, sw = src.naturalWidth || src.width, s2 = src.naturalHeight || src.height; gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); if (!hot || !sw) { hot = false; return; }
      const k = Math.max(gw/sw, gh/s2); sx.drawImage(src, (gw-sw*k)*slide(), (gh-s2*k)/2, sw*k, s2*k); const d = sx.getImageData(0, 0, gw, gh); let max = 0; for (let i = 0; i < heat.length; i++) { heat[i] *= .93; max = Math.max(max, heat[i]); d.data[i*4+3] = heat[i] > .3 ? 255 : 0; }
      if (max > .3) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.drawArrays(gl.TRIANGLES, 0, 3); requestAnimationFrame(trail); } else hot = false;
    };
    stage.addEventListener('pointermove', e => { if (state !== 'intro' && state !== 'loop') return; const w = Math.ceil(innerWidth/cell), h = Math.ceil(stage.offsetHeight/cell); if (w !== gw || h !== gh) { gw = small.width = w; gh = small.height = h; heat = new Float32Array(w*h); } const x = e.clientX/innerWidth*gw, y = (e.clientY-stage.getBoundingClientRect().top)/stage.offsetHeight*gh; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const a = Math.floor(x+i), b = Math.floor(y+j), r = Math.hypot(i, j); if (a >= 0 && b >= 0 && a < gw && b < gh && Math.random() > r*.26) heat[b*gw+a] = Math.min(1, heat[b*gw+a]+.5); } if (!hot) { hot = true; requestAnimationFrame(trail); } }, {passive:true});
    return {size};
  })();

  // ---------- sound ----------
  // media/sound.mp3 holds the cues one after another, as [start, length] in seconds, and media/ambient.mp3 a loop; both come from studio/sound.py
  const sound = (() => {
    const CUES = {draw:[0, 1.6], beat:[2, 2.6], enter:[5, 10.5], words:[16, 4.5], sync:[21, 3.8], fall:[0, 12.5, 1], home:[13, 7.5, 1], pick:[21, .7, 1], fly:[22, 1.4, 1], rise:[24, 13.6, 1], drop:[38, 6.4, 1], hang:[45, 1.9, 1], bye:[47.2, 1, 1], chest:[49, 12.6, 1], chestout:[62, 6.3, 1], 'pl-in':[0, 12.4, 2], 'pl-out':[12.7, 6.2, 2], 'pl-go':[19.2, 1.3, 2], 'pl-count':[20.8, .45, 2], 'pl-pulse':[21.55, .5, 2], 'pl-boost':[22.35, 1.7, 2], 'pl-crash':[24.35, 1.7, 2], 'pl-legend':[26.35, 1.3, 2], 'pl-crack':[27.95, .9, 2], 'pl-shot':[29.15, .2, 2], 'pl-pop':[29.65, .55, 2], 'pl-hurt':[30.5, .9, 2], 'pl-power':[31.7, 1.1, 2], 'pl-boss':[33.1, 2.6, 2], 'pl-win':[36, 3.2, 2], 'pl-lose':[39.5, 2.3, 2], 'pl-tick':[42.1, .3, 2], 'pl-miss':[42.7, .4, 2]}, ROUND = 25.6, LEVEL = .9, BED = .42, btn = $('#sound'), Ctx = window.AudioContext || window.webkitAudioContext, now = {}; let ctx, out, cues, extra, more, game, gameAt, space, bed, late, loading, on = false, fresh = true, hold = false;
    if (!Ctx) { btn.hidden = true; return {load: async () => {}, free: async () => true, cue() {}, hush() {}, rise() {}, more() {}, morePlay() {}, away() {}, reset() {}, duck() {}, mute() {}, audio:() => null, decode:() => Promise.reject()}; }
    const heard = () => on && ctx?.state === 'running' && !!cues, keep = v => { try { localStorage.setItem('krisna-sound', v); } catch {} }, last = () => { try { return localStorage.getItem('krisna-sound'); } catch { return null; } };
    // fresh: the entrance has not been heard yet, so the button offers to play it again
    const show = () => { const l = on && ctx?.state === 'running'; root.classList.toggle('loud', l); btn.setAttribute('aria-pressed', l); btn.lastElementChild.textContent = l ? 'Sound on' : fresh && !calm ? 'Play with sound' : 'Sound off'; };
    const make = () => { if (ctx) return; ctx = new Ctx(); const cap = ctx.createDynamicsCompressor(); cap.threshold.value = -5; cap.knee.value = 4; cap.ratio.value = 12; cap.attack.value = .002; cap.release.value = .16; out = ctx.createGain(); out.gain.value = LEVEL; out.connect(cap).connect(ctx.destination); ctx.onstatechange = show; };
    const file = async n => { const r = await fetch(`media/${n}.mp3?v=${{about:10, play:3, sound:5}[n] ?? 4}`); if (!r.ok) throw Error(r.status); return ctx.decodeAudioData(await r.arrayBuffer()); };
    // the cues first; the loop is not needed until he is out, so it may arrive later
    const load = () => loading ??= (async () => { make(); file('ambient').then(f => { space = f; if (!late) return; const [w, sec, at, t0] = late, t = ctx.currentTime; rise(Math.max(0, w-t), sec, at == null ? at : at+t-t0); }, () => {}); cues = await file('sound'); })().catch(() => { btn.hidden = true; });
    const node = (file, vol, dark) => { const s = ctx.createBufferSource(), g = ctx.createGain(), f = dark && ctx.createBiquadFilter(); s.buffer = file; g.gain.value = vol; if (f) { f.type = 'lowpass'; f.frequency.value = 20000; f.Q.value = .5; s.connect(f).connect(g); } else s.connect(g); g.connect(out); return {s, g, f}; };
    const hush = (name, sec = .25) => { const n = now[name]; if (!n) return; delete now[name]; const t = ctx.currentTime; n.g.gain.setTargetAtTime(0, t, sec/4); n.s.stop(t+sec*1.5); };
    // one cue; past is how far the picture already is
    const cue = (name, past = 0, o) => { if (!heard()) return; if (name === 'enter') fresh = false; const [at, len, own] = CUES[name], buf = own === 2 ? game : own ? extra : cues;
      // a cue of the Arcade or of the about part asked for while its file is still coming plays late, from where it would be by then, if that is within a second
      if (!buf) { const coming = own === 2 ? gameAt : own ? more : null; if (coming && !o?.late) { const t = performance.now(); coming.then(() => { const d = (performance.now()-t)/1000; if (d < 1) cue(name, past+d, {...o, late:true}); }); } return; } hush(name, .05); if (past >= len) return; const n = now[name] = node(buf, o?.gain ?? 1); if (o?.rate) n.s.playbackRate.value = o.rate; n.s.start(o?.delay ? ctx.currentTime+o.delay : 0, at+past, len-past); };
    // the Arcade's cues, fetched when Play is first wanted; a song or part of one for a game, decoded once
    const morePlay = () => { if (!ctx || gameAt) return; gameAt = file('play').then(f => game = f, () => { gameAt = null; }); };
    const songs = new Map(), decode = url => { if (!ctx) return Promise.reject(Error('no sound')); if (!songs.has(url)) songs.set(url, fetch(url).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }).then(b => ctx.decodeAudioData(b)).catch(e => { songs.delete(url); throw e; })); return songs.get(url); };
    // the about part's cues, fetched when it is first wanted
    const fetchMore = () => { if (!ctx || more) return; more = file('about').then(f => extra = f, () => { more = null; }); };
    // the loop under the page while he is away: it drops back for the blast and sounds far off in the empty space (fall), and comes back on the way home (home)
    // the loop under the page set at once, after a Skip: far off in the space, or home
    const bedNow = kind => { if (!bed) return; const t = ctx.currentTime, g = bed.g.gain, f = bed.f.frequency; for (const p of [g, f]) p.cancelScheduledValues(t); g.setTargetAtTime(kind === 'space' ? BED*.55 : BED, t, .15); f.setTargetAtTime(kind === 'space' ? 650 : 20000, t, .15); };
    // (after: seconds from now that it starts, as when he hangs over the portal before the fall)
    const away = (kind, after = 0) => { if (!bed) return; const t0 = ctx.currentTime, t = t0+after, g = bed.g.gain, f = bed.f.frequency; for (const p of [g, f]) { p.cancelScheduledValues(t0); p.setValueAtTime(p.value, t0); if (after) p.setValueAtTime(p.value, t); }
      if (kind === 'fall') { g.linearRampToValueAtTime(BED*.3, t+.25); g.setTargetAtTime(BED*.55, t+7.4, .8); f.setValueAtTime(f.value, t+7.25); f.exponentialRampToValueAtTime(650, t+7.7); }
      else { f.setValueAtTime(f.value, t+3.5); f.exponentialRampToValueAtTime(20000, t+4.8); g.setValueAtTime(g.value, t+3.5); g.linearRampToValueAtTime(BED, t+5); } };
        // the loop under the page fades in; at, when given, is where the entrance is now (the loop file keeps the entrance's clock), and the loop starts again from there so its beats fall on the entrance's beats
    const rise = (after, sec, at) => { if (!heard()) return; const t = ctx.currentTime; if (!space) { late = [t+after, sec, at, t]; return; } late = null;
      if (bed && at != null) { const old = bed; old.g.gain.cancelScheduledValues(t); old.g.gain.setTargetAtTime(0, t, .03); old.s.stop(t+.25); bed = null; }
      if (!bed) { bed = node(space, 0, true); Object.assign(bed.s, {loop:true, loopStart:.25, loopEnd:.25+ROUND}); bed.s.start(0, .25+(((at || 0)-.25)%ROUND+ROUND)%ROUND); }
      const g = bed.g.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.setValueAtTime(g.value, t+after); g.linearRampToValueAtTime(hold ? 0 : BED, t+after+sec); };
    // start() has to be called straight from a click or a key, or the browser keeps the page quiet
    const start = async () => { make(); on = true; keep('on'); const go = ctx.resume().catch(() => {}); out.gain.cancelScheduledValues(0); out.gain.setTargetAtTime(LEVEL, ctx.currentTime, .05); await load(); await Promise.race([go, wait(400)]); if (!cues) on = false; show(); return heard(); };
    const stop = () => { on = false; keep('off'); show(); if (!ctx) return; out.gain.setTargetAtTime(0, ctx.currentTime, .08); setTimeout(() => { if (!on) ctx.suspend(); }, 450); };
    // true when there is nothing to ask: the browser lets the sound start by itself, or there is no sound to start
    const free = async () => { if (!cues || heard()) return true; if (last() === 'off') return false; on = true; await Promise.race([ctx.resume().catch(() => {}), wait(200)]); if (!heard()) on = false; show(); return on; };
    btn.addEventListener('click', async () => { if (on && ctx?.state === 'running') return stop(); if (!await start()) return; if (fresh && state === 'loop' && !calm) { if (bed) { bed.g.gain.cancelScheduledValues(0); bed.g.gain.value = 0; } replay(); } else rise(0, 1.5); });
    document.addEventListener('visibilitychange', () => { if (!on || !ctx) return; if (document.hidden) ctx.suspend(); else ctx.resume().catch(() => {}); });
    // everything quiet at once, for the entrance to start again: every cue, and the loop under the page (rise starts it again)
    const reset = () => { if (!ctx) return; for (const n of Object.keys(now)) hush(n, .1); late = null; if (bed) { const t = ctx.currentTime, g = bed.g.gain; g.cancelScheduledValues(t); g.setTargetAtTime(0, t, .04); bed.s.stop(t+.3); bed = null; } };
    // the loop under the page drops back while a trailer plays with its own sound, and comes back when it stops
    const duck = low => { if (!bed) return; const t = ctx.currentTime, g = bed.g.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.setTargetAtTime(hold ? 0 : low ? BED*.1 : BED, t, .2); };
    // in a game of the Arcade the loop under the page is silent (hold), from its card to its result, and comes back when the game closes
    const mute = on => { hold = on; if (!bed) return; const t = ctx.currentTime, g = bed.g.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.setTargetAtTime(on ? 0 : BED, t, on ? .15 : .5); };
    show(); return {load, free, start, stop, cue, hush, rise, away, now:bedNow, reset, duck, mute, more:() => { make(); fetchMore(); }, morePlay:() => { make(); morePlay(); }, audio:() => heard() ? {ctx, out} : null, decode};
  })();

  // ---------- loading: the curl is drawn in one stroke as the entrance arrives, never faster than a hand would ----------
  const drawn = () => new Promise(done => { const line = $('#ink polyline'), t0 = performance.now(); let at = 0; sound.cue('draw'); (function pen() { if (state !== 'load') return done(); const t = clamp((performance.now()-t0)/950), hand = t*t*(3-2*t); at += (Math.min(hand, arrived)-at)*.3; if (arrived === 1 && t === 1 && at > .985) at = 1; line.style.strokeDasharray = at*100+' 200'; if (at < 1) requestAnimationFrame(pen); else done(); })(); });
  // browsers keep a page quiet until someone touches it, so the whole heart waits for that touch: anywhere, or Enter or the space bar;
  // asked once a visit: the heart in the header plays it all again with or without sound, as answered
  let answered = false;
  const ask = async () => { if (await sound.free() || state !== 'load' || answered) return; root.classList.add('gate'); await new Promise(go => {
    const end = f => { answered = true; stage.removeEventListener('click', click); removeEventListener('keydown', key); root.classList.remove('gate'); go(f()); }, click = e => end(e.target.closest('#mute') ? sound.stop : sound.start), key = e => { if ((e.key === 'Enter' || e.key === ' ') && !e.target.closest?.('button')) end(sound.start); };
    stage.addEventListener('click', click); addEventListener('keydown', key); }); };

  // ---------- the show: loading, entrance, loop ----------
  let shape = kind(), state = 'load', arrived = 0, scene = null, quality = 1, run = false, last = 0, slow = [];
  const file = (n, ext) => `media/${shape}${n}.${ext}?v=10`; // the still pictures
  // the words; a wireframe that does not match its letters (say, the font did not load) is left out
  const words = () => { if (root.classList.contains('open')) return; for (const m of document.querySelectorAll('.mesh')) { const h = m.parentElement; if (getComputedStyle(m).display !== 'none' && Math.abs(h.offsetWidth/parseFloat(getComputedStyle(h).fontSize)-m.viewBox.baseVal.width/1000) > .04) m.remove(); } root.classList.add('open'); if (state === 'intro') sound.cue('words'); };
  const quit = () => { run = false; state = 'still'; float(false); live = rest; rest.src = file('', 'webp'); rest.classList.add('on'); canvas.classList.remove('on'); root.classList.add('start'); words(); if (asked) setTimeout(() => about(), 0); else if (wanted) setTimeout(() => work(), 0); else if (ctAsked) setTimeout(() => contact(), 0); else if (plAsked) setTimeout(() => arcade(), 0); };
  // the drawing: its size in CSS pixels, in the shape the scene is framed for, and pixels per CSS pixel: the screen's own, up to 2, and at most about five million
  // pixels in all, so that the cards and windows stay sharp on dense screens (a slow device draws fewer: pace)
  const fit = () => { const a = shape === 'wide' ? 16/9 : 9/16, w = Math.max(innerWidth, stage.offsetHeight*a), h = w/a; return [Math.round(w), Math.round(h), Math.min(devicePixelRatio || 1, 2, Math.sqrt(5e6/(w*h)))*quality]; };
  // a slow device draws fewer pixels: after each second that averages under 40 pictures a second, a fifth fewer per side, down to half
  const pace = dt => { slow.push(dt); if (slow.length < 60) return; const avg = slow.reduce((a, b) => a+b)/slow.length; slow = []; if (avg > 1/40 && quality > .55) { quality *= .8; scene.size(...fit()); } };
  const tick = t => { if (!run) return; const dt = last == null ? 0 : Math.min(.05, Math.max(0, (t-last)/1000)); last = t; scene.tick(dt); if (state !== 'intro') pace(dt); watch(); requestAnimationFrame(tick); };
  // the clock starts on the first picture: a picture that follows a long draw (the first one makes all the shaders) can carry a time stamp from before it was asked for
  const go = () => { if (run || !scene || document.hidden) return; run = true; last = null; requestAnimationFrame(tick); };
  // the scene, its avatar and its card pictures; the curl is drawn as they arrive
  let ready; const bring = () => ready ??= (async () => { if (fx) canvas.dataset.keep = ''; await import('./studio/js/scene.js'); scene = window.studio; await scene.live(...fit(), n => arrived = Math.max(arrived, n*.9)); scene.skin($('#skin')); float(true); })();
  const enter = async () => {
    const line = drawn(), cues = sound.load(); try { await bring(); await Promise.race([cues, wait(4000)]); arrived = 1; } catch { return quit(); }
    await line; await ask(); if (state !== 'load') return; root.classList.add('whole'); await sync(); if (state !== 'load') return;
    root.classList.add('beat3'); sound.cue('beat'); await wait(420); if (state !== 'load') return;
    try { scene.draw(); } catch { return quit(); }
    state = 'intro'; canvas.classList.add('on'); root.classList.add('start'); sound.cue('enter'); sound.rise(2.8, 5, 0); go(); if (skipAll) { skipAll = false; introSkip(); }
  };
  // before the entrance (3.6 s, not with reduced motion): the heart beats twice, a scan line runs down the screen and the count goes up to 100, synced;
  // Skip ends it, and the entrance after it
  let syncing = null, skipAll = false; const syncOut = $('#sync');
  const sync = () => new Promise(done => { if (calm) return done(); root.classList.add('sync'); sound.cue('sync'); const t0 = performance.now();
    syncing = () => { syncing = null; root.classList.remove('sync'); done(); };
    (function count() { if (!syncing) return; const t = (performance.now()-t0)/1000, k = clamp((t-.3)/3.1); syncOut.textContent = k < 1 ? `SYNCING ${Math.round(k*100)}%` : 'SYNCED'; if (t >= 3.6) return syncing(); requestAnimationFrame(count); })(); });
  // each picture: the entrance's moments, then the portrait loop, and the moments of the about part
  const watch = () => { const u = scene.time+scene.INTRO; if (state === 'intro') { aim(u); if (u >= WORDS) words(); if (u >= scene.INTRO+scene.WAVE) settle(); } else { follow(); ctFollow(); plFollow(); wkFollow(); } longs(); };
  let settle = () => { state = 'loop'; pan = REST; aim(99); words(); };
  // Skip: shown while a long animation plays (the sync and the entrance, a way in until he rests there, a way home), and jumps to where it ends
  const skipBtn = $('#skip'), longs = () => { const on = !!syncing || ['intro', 'falling', 'rising', 'ct-up', 'ct-down', 'pl-up', 'pl-down', 'work-down'].includes(state) || state === 'work' && !root.classList.contains('work-in'); if (on !== root.classList.contains('long')) root.classList.toggle('long', on); };
  skipBtn.addEventListener('click', () => {
    if (syncing) { skipAll = true; sound.hush('sync', .2); syncing(); return; } if (state === 'intro') return introSkip();
    const was = scene.skipTo(); if (!was) return; for (const n of ['hang', 'fall', 'home', 'rise', 'drop', 'bye', 'pl-in', 'pl-out', 'chest', 'chestout']) sound.hush(n, .25);
    sound.now(was === 'me-in' || was === 'ct-in' ? 'space' : 'home'); if (was === 'pl-home') plOut = true; skipBtn.blur(); });

  // the whole entrance once more, from the empty screen
  const replay = () => { shut(true); ctReset(); plReset(); state = 'load'; run = false; asked = later = false; sound.reset(); gather(null, true); root.classList.add('cut'); root.classList.remove('start', 'open', 'whole', 'beat3', 'sync', 'long', 'me', 'me-in', 'aside'); open(false); canvas.classList.remove('on'); pan = .5; stage.style.setProperty('--pan', '50%'); void stage.offsetWidth; root.classList.remove('cut'); scene.play(); enter(); };
  // the heart in the header: everything again from the loading screen, in the page (a modified click still opens the link)
  $('header .dot').addEventListener('click', e => { if (calm || !scene || state === 'load' || state === 'still' || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); scrollTo(0, 0); replay(); });
  const introSkip = () => { const u = scene.time+scene.INTRO; if (u < SETTLED) { scene.skip(SETTLED-u); sound.hush('enter', .6); sound.rise(0, 3); } if (state === 'intro') settle(); };
  const skip = e => { if (state !== 'intro' || scene.time+scene.INTRO >= SETTLED || e.target.closest?.('a, button')) return; introSkip(); }; addEventListener('pointerdown', skip); addEventListener('keydown', skip);
  let rs; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => { fx?.size(); const k = kind(), turned = k !== shape; shape = k; if (scene) scene.size(...fit()); if (state === 'work') requestAnimationFrame(() => scene.work(true, dirs())); if (!turned) return; if (state === 'me-still') rest.src = file('-about', 'webp'); else if (state === 'ct-still') rest.src = file('-contact', 'webp'); else if (state.startsWith('pl-still')) rest.src = file('-arcade', 'webp'); else if (state === 'still') rest.src = file('', 'webp'); }, 200); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) run = false; else if (['intro', 'loop', 'falling', 'away', 'rising', 'work', 'work-down', 'ct-up', 'ct', 'ct-down', 'pl-up', 'pl', 'pl-down'].includes(state)) go(); });

  // ---------- about me: the cards burst, he falls on his back, steadies himself, turns into a mesh through a portal, it closes and opens again above him, and he rises whole through it to swim among the windows of his life ----------
  // Seconds into the about part (studio/js/scene.js): the words come in at TEXT, once he is whole again past the portal; on the way back the cards are whole again at HOME.
  // The scene starts each part from wherever it is, at once. Back during the fall closes the text at once, and he turns back as soon as he swims.
  const TEXT = 8.6, HOME = 5, me = $('#me'), btn = $('#about'), opener = $('#me-open'); let asked = location.hash === '#about', later = false;
  const open = on => { btn.setAttribute('aria-expanded', on); opener.setAttribute('aria-expanded', on); me.inert = !on; history.replaceState(null, '', on ? '#about' : location.pathname+location.search); };
  const about = () => {
    if (state.startsWith('pl')) plLeave(); wkEnd();
    if (!['loop', 'still'].includes(state)) { asked = state === 'load' || state === 'intro'; return; } asked = false; open(true);
    if (state === 'still') { state = 'me-still'; rest.src = file('-about', 'webp'); root.classList.add('me', 'me-in'); $('#me-title').focus({preventScroll:true}); return; }
    if (!scene.fall()) return; state = 'falling'; later = false; root.classList.add('me', 'aside'); sound.more(); sound.cue('hang'); sound.cue('fall', 0, {delay:scene.PRE}); sound.away('fall', scene.PRE);
  };
  const up = () => { if (!scene.rise()) return; gather(null, true); state = 'rising'; root.classList.remove('aside'); sound.cue('home'); sound.away('home'); };
  const back = () => {
    if (state === 'me-still') { state = 'still'; open(false); root.classList.remove('me', 'me-in'); rest.src = file('', 'webp'); return; }
    if (state !== 'falling' && state !== 'away') return; open(false); root.classList.remove('me-in');
    if (state === 'falling') later = true; else up();
  };
  const follow = () => {
    const A = scene.about();
    if ((state === 'falling' || state === 'away') && root.classList.contains('me-in')) scene.view(look());
    if (state === 'falling') { if ((A?.k >= TEXT || A?.part === 'away') && !later && !root.classList.contains('me-in')) { root.classList.add('me-in'); $('#me-title').focus({preventScroll:true}); } if (A?.part === 'away') { state = 'away'; if (later) up(); } }
    else if (state === 'rising') { if (A?.part === 'back' && A.k >= HOME) root.classList.remove('me'); if (!A) { state = 'loop'; root.classList.remove('me'); } }
  };
  // About me beside See my work opens it; the home icon in the header or Escape closes it; a link to #about opens it once the entrance is over
  for (const b of [btn, opener]) { b.addEventListener('click', () => { if (b === btn && state.startsWith('pl')) return; ['falling', 'away', 'me-still'].includes(state) ? back() : about(); }); b.addEventListener('pointerenter', () => sound.more()); }
  addEventListener('keydown', e => { if (e.key !== 'Escape' || !['falling', 'away', 'me-still'].includes(state)) return; if (band) return gather(null); back(); opener.focus({preventScroll:true}); });
  const after = settle; settle = () => { after(); if (asked) about(); else { setTimeout(() => sound.more(), 1800); setTimeout(() => { if (sound.audio()) sound.morePlay(); }, 6000); } };

  // on a phone the cards sit side by side and show one at a time: a tab scrolls to its card, and a swipe moves the tabs along
  const deck = $('#me .cards'), tabs = [...document.querySelectorAll('.tabs button')], step = () => deck.children[1].offsetLeft-deck.children[0].offsetLeft;
  tabs.forEach((b, i) => b.addEventListener('click', () => { if (root.classList.contains('float')) return gather(band === b.getAttribute('aria-controls') ? null : b.getAttribute('aria-controls')); deck.scrollTo({left:i*step(), behavior:calm ? 'auto' : 'smooth'}); }));
  deck.addEventListener('scroll', () => { const i = Math.round(deck.scrollLeft/step()); tabs.forEach((b, k) => k === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')); }, {passive:true});

  // ---------- about me, live: the parts of his life (a band: the id of its card) as an index of plain text beside him; pick one and it rises to be the glass title of a table
  // of what is in it ----------
  const float = on => { root.classList.toggle('float', on); for (const b of tabs) if (on) { b.removeAttribute('aria-current'); b.setAttribute('aria-pressed', 'false'); } else { b.removeAttribute('aria-pressed'); } if (!on) tabs[0]?.setAttribute('aria-current', 'true'); };
  let band = null, press = null;
  // open one band (null closes it); quiet and at once when the way back does it
  const gather = (b, hush) => { if (b === band) return; band = b; scene?.gather(b); for (const t of [...tabs, ...picks]) t.setAttribute('aria-pressed', (t.getAttribute('aria-controls') ?? t.dataset.b) === b); tbOpen(b, hush); if (b && !hush) sound.cue('fly'); };
  // the index: a row for each part, its icon, name, how many and the first two of them (for the skillset, its skills and how many certifications)
  const tbCount = card => card.querySelectorAll(card.id === 'speaks' ? '.kit li' : 'li').length, index = $('#me .index'), first = card => card.id === 'speaks' ? [...[...card.querySelectorAll('.kit b')].map(b => b.textContent.trim()), `${card.querySelectorAll('.certs li').length} certifications`] : [...card.querySelectorAll('li b')].slice(0, 2).map(b => b.textContent.trim());
  for (const card of me.querySelectorAll('.card')) { const b = document.createElement('button'), nm = document.createElement('span'), n = document.createElement('u'), pk = document.createElement('span');
    b.type = 'button'; b.dataset.b = card.id; b.setAttribute('aria-pressed', 'false'); if (card.id === 'now') b.className = 'now'; nm.className = 'nm'; pk.className = 'pk';
    nm.append(card.querySelector('h3 svg').cloneNode(true), card.querySelector('h3').textContent.trim()); n.textContent = tbCount(card); nm.append(n); pk.textContent = first(card).join(', '); b.append(nm, pk); index.append(b); }
  const picks = [...index.children]; for (const p of picks) p.addEventListener('click', () => gather(band === p.dataset.b ? null : p.dataset.b));
  // the table of a band: its row of the index rises to be the glass title (its name, icon, how many, and a close button), the other rows fade, and what is in it comes
  // in below as plain text, a row at a time: role, where (a link to the place's own site) and years (on phones where goes under the role); for the skillset, each skill and the tools and frameworks
  // it takes, the languages with their flags, then the certifications. A table taller than the room scrolls under its title.
  // Closing sends the title back down to its row as the index comes back. He looks at the title while it is open.
  const tbl = $('#me .table'), tbCap = tbl.querySelector('.gl'), tbHeads = [...tbl.querySelectorAll('th')], tbRows = tbl.querySelector('tbody'), TB_HEADS = {studied:['Study', 'Where', 'Years'], speaks:['Skill', 'Tools and frameworks', '']};
  // where a band's row of the index is on the stage: {x, y} its middle, w its width
  const rowAt = b => { const p = picks.find(q => q.dataset.b === b), r = p?.getBoundingClientRect(), st = stage.getBoundingClientRect(); return r?.width ? {x:r.left+r.width/2-st.left, y:r.top+r.height/2-st.top, w:r.width} : null; };
  const tbFill = b => { const card = $('#'+b), t = q => q.textContent.trim(); tbl.classList.toggle('now', b === 'now'); tbCap.querySelector('.ic').innerHTML = card.querySelector('h3 svg').outerHTML; tbCap.querySelector('h3').textContent = t(card.querySelector('h3')); tbCap.querySelector('u').textContent = tbCount(card);
    tbCap.querySelector('.x').setAttribute('aria-label', `Close ${t(card.querySelector('h3'))}`); (TB_HEADS[b] ?? ['Role', 'Where', 'Years']).forEach((h, i) => tbHeads[i].textContent = h);
    // where: a link to the place's own site when the card has one
    const where = li => { const a = li.querySelector('span a'), w = esc(t(li.querySelector('span'))); return a ? `<a href="${esc(a.href)}" target="_blank" rel="noopener">${w}</a>` : w; };
    // a role (or a study): the mark of the place first, when logos.js has it, then the role, with the place under it on phones
    const logo = li => { const a = li.querySelector('span a'), w = t(li.querySelector('span')).split(',')[0].trim(); return window.LOGOS?.[w] ? mark(w, a ? 'a' : 'span', a ? ` href="${esc(a.href)}" target="_blank" rel="noopener" tabindex="-1"` : '') : ''; };
    const role = li => `<tr><td class="r"><div class="ci">${logo(li)}<p>${esc(t(li.querySelector('b')))}<span>${where(li)}</span></p></div></td><td class="w">${where(li)}</td><td class="y">${esc(t(li.querySelector('em')))}</td></tr>`, [h4l, h4c] = card.querySelectorAll('h4');
    tbl.classList.toggle('kit', b === 'speaks');
    // the skillset: three groups that open and close (skills open; languages and certifications shut); each skill is the marks of its tools, each certification its issuer's mark and its title
    const group = (g, name, n, open) => `<tr class="sub" data-g="${g}"><th colspan="3"><button type="button" aria-expanded="${open}">${esc(name)}<u>${n}</u><svg viewBox="0 0 24 24" aria-hidden="true"><path class="s" d="m7 10 5 5 5-5"/></svg></button></th></tr>`;
    // a tool or an issuer as its mark (from logos.js), named when pointed at or tapped; a word only if it has no mark
    const mark = (w, tag = 'span', more = '') => { const l = window.LOGOS?.[w]; return l ? `<${tag} class="lg" data-c="${l.c}" aria-label="${esc(w)}"${tag === 'span' ? ' role="img"' : ''}${more}><svg viewBox="${l.v}" aria-hidden="true">${l.b}</svg></${tag}>` : `<span class="ch">${esc(w)}</span>`; };
    const tools = text => text.split(',').map(w => w.trim()).filter(Boolean).map(w => mark(w)).join('');
    // a certification: the issuer's mark (a link to the issuer), then its title, then when
    const cert = li => { const a = li.querySelector('span a'), who = t(li.querySelector('span')); return `<tr data-g="certs" class="hid"><td class="r" colspan="2"><div class="ci">${a ? mark(who, 'a', ` href="${esc(a.href)}" target="_blank" rel="noopener"`) : mark(who)}<p>${esc(t(li.querySelector('b')))}</p></div></td><td class="y">${esc(t(li.querySelector('em')))}</td></tr>`; };
    const kit = [...card.querySelectorAll('.kit li')], langs = [...card.querySelectorAll('.langs li')], certs = [...card.querySelectorAll('.certs li')];
    tbRows.innerHTML = b === 'speaks' ? group('skills', 'Skills', kit.length, true)+kit.map(li => `<tr data-g="skills"><td class="r">${esc(t(li.querySelector('b')))}</td><td class="w all tools" colspan="2">${tools(t(li.querySelector('span')))}</td></tr>`).join('')
        +group('langs', t(h4l), langs.length, false)+`<tr data-g="langs" class="hid"><td class="w all lang" colspan="3">${langs.map(li => `<i>${li.querySelector('svg').outerHTML}${esc(t(li))}</i>`).join('')}</td></tr>`
        +group('certs', t(h4c), certs.length, false)+certs.map(cert).join('')
      : [...card.querySelectorAll('li')].map(role).join('');
    // a logo takes its brand's colour when pointed at, unless that colour would vanish on the dark
    for (const l of tbRows.querySelectorAll('.lg')) { const h = l.dataset.c, [r, g, bb] = [0, 2, 4].map(i => parseInt(h.slice(i, i+2), 16)/255); if (.2126*r+.7152*g+.0722*bb > .16) l.style.setProperty('--c', `#${h}`); }
    [...tbRows.children].forEach((r, i) => r.style.setProperty('--i', i)); };
  // the title from (or back to) a row of the index: {x, y, w} on the stage
  const tbFly = (from, home) => { const r = tbCap.getBoundingClientRect(), st = stage.getBoundingClientRect(), far = `translate(${Math.round(st.left+from.x-r.left-r.width/2)}px,${Math.round(st.top+from.y-r.top-r.height/2)}px) scale(${(from.w/r.width).toFixed(3)})`;
    tbCap.style.transition = 'none'; tbCap.style.transform = home ? 'none' : far; tbCap.style.opacity = home ? 1 : .85; void tbCap.offsetWidth;
    tbCap.style.transition = `transform ${home ? .42 : .62}s cubic-bezier(.2,.8,.2,1),opacity ${home ? .42 : .3}s`; tbCap.style.transform = home ? far : 'none'; tbCap.style.opacity = home ? 0 : 1; };
  // fit the table in the room: on wide screens it sits in the middle of the screen, top to bottom, and glides there when a group opens or shuts; on phones it stays
  // under the words; taller than the room, it scrolls under its title (keep: a group was opened or shut, so the rows keep where they were scrolled to)
  const tbBox = tbl.querySelector('.rows'), tbFit = keep => { const sc = tbBox.scrollTop; tbl.classList.remove('scroll'); tbBox.style.maxHeight = ''; if (tbl.hidden || !root.classList.contains('float')) { tbl.style.top = ''; return; } const sheet = tbl.offsetParent; if (!sheet) return;
    const h = tbl.offsetHeight, rows = tbBox.offsetHeight;
    if (shape === 'wide') { const st = stage.getBoundingClientRect(), sr = sheet.getBoundingClientRect(), m = Math.max(92, st.height*.1), lo = st.top+m-sr.top, hi = st.bottom-m-sr.top, fit = h <= hi-lo;
      tbl.style.top = `${Math.round(fit ? (lo+hi-h)/2 : lo)}px`; if (!fit) { tbl.classList.add('scroll'); tbBox.style.maxHeight = `${Math.floor(hi-lo-(h-rows))}px`; } }
    else { tbl.style.top = ''; const room = sheet.clientHeight-($('#me h2').offsetTop+$('#me h2').offsetHeight+16); if (h > room) { tbl.classList.add('scroll'); tbBox.style.maxHeight = `${Math.floor(room-(h-rows))}px`; } }
    tbBox.scrollTop = keep ? sc : 0; };
  addEventListener('resize', () => { if (band) tbFit(); });
  tbRows.addEventListener('click', e => { const lg = e.target.closest('span.lg'); if (lg) { for (const o of tbRows.querySelectorAll('.lg.tip')) if (o !== lg) o.classList.remove('tip'); lg.classList.add('tip'); clearTimeout(lg.tip); lg.tip = setTimeout(() => lg.classList.remove('tip'), 1800); return; }
    const btn = e.target.closest('tr.sub button'); if (!btn) return; const g = btn.closest('tr').dataset.g, open = btn.getAttribute('aria-expanded') !== 'true'; btn.setAttribute('aria-expanded', open);
    // one group at a time: opening a group shuts whichever other one was open
    if (open) for (const o of tbRows.querySelectorAll(`tr.sub:not([data-g="${g}"]) button[aria-expanded="true"]`)) { o.setAttribute('aria-expanded', false); for (const r of tbRows.querySelectorAll(`tr[data-g="${o.closest('tr').dataset.g}"]:not(.sub)`)) r.classList.add('hid'); }
    let k = 0; for (const r of tbRows.querySelectorAll(`tr[data-g="${g}"]:not(.sub)`)) { r.classList.toggle('hid', !open); if (open) { r.style.setProperty('--k', k++); r.classList.remove('rise'); void r.offsetWidth; r.classList.add('rise'); } } tbFit(true); if (open && tbl.classList.contains('scroll')) tbBox.scrollTo({top:btn.closest('tr').offsetTop-4, behavior:calm ? 'auto' : 'smooth'}); sound.cue('pick'); });
  let tbWait = 0;
  const tbOpen = (b, hush) => { clearTimeout(tbWait); const was = !tbl.hidden;
    if (!b) { scene?.glance(null); root.classList.remove('picked'); tbl.classList.remove('on'); if (!was) return; const from = !hush && !calm && rowAt(tbl.dataset.b); if (!from) { tbl.hidden = true; return; } tbFly(from, true); tbWait = setTimeout(() => { tbl.hidden = true; tbCap.style.cssText = ''; tbFit(); }, 440); return; }
    tbFill(b); tbl.dataset.b = b; tbl.hidden = false; tbCap.style.cssText = ''; root.classList.add('picked'); tbFit(); tbl.classList.remove('on'); void tbl.offsetWidth; tbl.classList.add('on');
    const c = tbCap.getBoundingClientRect(), from = !hush && !calm && !was && rowAt(b); scene?.glance(drawn2(c.left+c.width/2, c.top+c.height/2)); if (from) tbFly(from); };
  tbCap.querySelector('.x').addEventListener('click', () => gather(null));
  // the stage as the page shows it: the drawing covers it as a video would (style.css), so part of it may be cut off; and the free part of it for a gathered band
  // (on wide screens the whole right side, down to the bottom unless the buttons reach across; on phones between the words and the buttons)
  const look = () => {
    const r = stage.getBoundingClientRect(), sw = r.width, sh = r.height, a = shape === 'wide' ? 16/9 : 9/16, dw = sw/sh > a ? sw : sh*a, dh = dw/a, [px, py] = getComputedStyle(canvas).objectPosition.split(' '), at = (v, room) => v?.endsWith('%') ? room*parseFloat(v)/100 : parseFloat(v) || room/2;
    const box = q => { const b = q.getBoundingClientRect(); return {l:b.left-r.left, t:b.top-r.top, r:b.right-r.left, b:b.bottom-r.top}; }, top = box($('header')).b, m = box($('#me .sheet')), words = box($('#me h2')), dk = box($('#me .dock')), h0 = box($('#me .hint')), hint = h0.b > h0.t ? h0 : {...dk, t:dk.t-30}; // (hidden while a table is open on phones: where it would be)
    return {dw, dh, ox:at(px, sw-dw), oy:at(py, sh-dh), dock:hint.t, free:shape === 'wide' ? [m.l, top+10, m.r, box($('#me .dock')).r < sw*.48 ? sh-24 : hint.t-14] : [m.l, words.b+16, m.r, hint.t-14]};
  };
  const ndc = e => { const v = look(), r = stage.getBoundingClientRect(); return [(e.clientX-r.left-v.ox)/v.dw*2-1, 1-(e.clientY-r.top-v.oy)/v.dh*2]; };
  const playing = () => root.classList.contains('float') && root.classList.contains('me-in') && (state === 'away' || state === 'falling');
  stage.addEventListener('pointermove', e => { if (!playing()) return; const [x, y] = ndc(e); if (press) { if (Math.hypot(e.clientX-press.x, e.clientY-press.y) > 6) press.moved = true; if (!press.shut) scene.move(x, y); return; } stage.style.cursor = !e.target.closest('.table') && scene.hover(x, y) >= 0 ? 'grab' : ''; });
  stage.addEventListener('pointerdown', e => { if (!playing() || e.button || e.target.closest('a, button, .table')) return; const [x, y] = ndc(e), i = scene.grab(x, y); if (i < 0) { if (band) press = {shut:true, x:e.clientX, y:e.clientY}; return; } press = {x:e.clientX, y:e.clientY, i}; stage.setPointerCapture?.(e.pointerId); stage.style.cursor = 'grabbing'; sound.cue('pick'); });
  // a finger leaves no pointer behind, so nothing stays lit after a tap
  const lift = e => { if (!press) return; const p = press; press = null; if (p.shut) { if (!p.moved) gather(null); return; } scene.drop(); stage.style.cursor = ''; if (e?.pointerType === 'touch') scene.hover(9, 9); if (!p.moved) gather(scene.band(p.i)); };
  stage.addEventListener('pointerup', lift); stage.addEventListener('pointercancel', lift); stage.addEventListener('pointerleave', () => { if (!press && scene && playing()) scene.hover(9, 9); });

  // ---------- see my work: an inventory, as in a game. The four folders are bags, each project an item with a rarity; picked, its picture flies into his hand ----------
  // ---------- as he reaches for it, its card opens and he moves over between the inventory and the card: for a game, its Steam trailer and screenshots ----------
  // The bags and what is in them come from work.js. The scene (studio/js/scene.js) sends the cards into the bags and back (work), makes his reach (touch),
  // moves him (stand) and on phones raises him above the inventory (peek).
  // Without the scene, over the still picture, an item's card opens at once.
  // the order in each bag: GameDev newest first (by its release date; a game still to come before the rest), Gurita Bisnis by kind of business, in the order work.js
  // lists the kinds (group), then by name; the others by name
  const byName = (a, b) => a.name.localeCompare(b.name, 'en', {sensitivity:'base'}), when = it => it.date || (it.soon ? '9999' : '');
  for (const f of window.WORK || []) { const kinds = [...new Set(f.items.map(it => it.group))];
    f.items.sort(f.id === 'game' ? (a, b) => when(b).localeCompare(when(a)) || byName(a, b) : f.id === 'biz' ? (a, b) => kinds.indexOf(a.group)-kinds.indexOf(b.group) || byName(a, b) : byName); }
  const shelf = window.WORK || [], wk = $('#work'), inv = wk.querySelector('.inv'), bags = inv.querySelector('.bags'), slots = inv.querySelector('.slots'), sheetEl = wk.querySelector('.item'), seer = $('#work-open');
  let wanted = location.hash === '#work', here = 'game', held = null, Hls;
  const esc = t => String(t).replace(/[&<>"]/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;'})[c]), icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path class="s" d="${d}"/></svg>`;
  // the marks of the stores a game is sold on (Simple Icons, simpleicons.org; Xbox and Nintendo Switch from its version 9), filled, on a 24 by 24 grid
  const STORE = {steam:'Steam', epic:'Epic Games Store', playstation:'PlayStation Store', xbox:'Xbox', nintendo:'Nintendo eShop', itch:'itch.io', play:'Google Play', appstore:'App Store'}, MARK = {
    steam:'M11.979 0C5.678 0 .511 4.86.022 11.037l6.432 2.658c.545-.371 1.203-.59 1.912-.59.063 0 .125.004.188.006l2.861-4.142V8.91c0-2.495 2.028-4.524 4.524-4.524 2.494 0 4.524 2.031 4.524 4.527s-2.03 4.525-4.524 4.525h-.105l-4.076 2.911c0 .052.004.105.004.159 0 1.875-1.515 3.396-3.39 3.396-1.635 0-3.016-1.173-3.331-2.727L.436 15.27C1.862 20.307 6.486 24 11.979 24c6.627 0 11.999-5.373 11.999-12S18.605 0 11.979 0zM7.54 18.21l-1.473-.61c.262.543.714.999 1.314 1.25 1.297.539 2.793-.076 3.332-1.375.263-.63.264-1.319.005-1.949s-.75-1.121-1.377-1.383c-.624-.26-1.29-.249-1.878-.03l1.523.63c.956.4 1.409 1.5 1.009 2.455-.397.957-1.497 1.41-2.454 1.012H7.54zm11.415-9.303c0-1.662-1.353-3.015-3.015-3.015-1.665 0-3.015 1.353-3.015 3.015 0 1.665 1.35 3.015 3.015 3.015 1.663 0 3.015-1.35 3.015-3.015zm-5.273-.005c0-1.252 1.013-2.266 2.265-2.266 1.249 0 2.266 1.014 2.266 2.266 0 1.251-1.017 2.265-2.266 2.265-1.253 0-2.265-1.014-2.265-2.265z',
    epic:'M3.537 0C2.165 0 1.66.506 1.66 1.879V18.44a4.262 4.262 0 00.02.433c.031.3.037.59.316.92.027.033.311.245.311.245.153.075.258.13.43.2l8.335 3.491c.433.199.614.276.928.27h.002c.314.006.495-.071.928-.27l8.335-3.492c.172-.07.277-.124.43-.2 0 0 .284-.211.311-.243.28-.33.285-.621.316-.92a4.261 4.261 0 00.02-.434V1.879c0-1.373-.506-1.88-1.878-1.88zm13.366 3.11h.68c1.138 0 1.688.553 1.688 1.696v1.88h-1.374v-1.8c0-.369-.17-.54-.523-.54h-.235c-.367 0-.537.17-.537.539v5.81c0 .369.17.54.537.54h.262c.353 0 .523-.171.523-.54V8.619h1.373v2.143c0 1.144-.562 1.71-1.7 1.71h-.694c-1.138 0-1.7-.566-1.7-1.71V4.82c0-1.144.562-1.709 1.7-1.709zm-12.186.08h3.114v1.274H6.117v2.603h1.648v1.275H6.117v2.774h1.74v1.275h-3.14zm3.816 0h2.198c1.138 0 1.7.564 1.7 1.708v2.445c0 1.144-.562 1.71-1.7 1.71h-.799v3.338h-1.4zm4.53 0h1.4v9.201h-1.4zm-3.13 1.235v3.392h.575c.354 0 .523-.171.523-.54V4.965c0-.368-.17-.54-.523-.54zm-3.74 10.147a1.708 1.708 0 01.591.108 1.745 1.745 0 01.49.299l-.452.546a1.247 1.247 0 00-.308-.195.91.91 0 00-.363-.068.658.658 0 00-.28.06.703.703 0 00-.224.163.783.783 0 00-.151.243.799.799 0 00-.056.299v.008a.852.852 0 00.056.31.7.7 0 00.157.245.736.736 0 00.238.16.774.774 0 00.303.058.79.79 0 00.445-.116v-.339h-.548v-.565H7.37v1.255a2.019 2.019 0 01-.524.307 1.789 1.789 0 01-.683.123 1.642 1.642 0 01-.602-.107 1.46 1.46 0 01-.478-.3 1.371 1.371 0 01-.318-.455 1.438 1.438 0 01-.115-.58v-.008a1.426 1.426 0 01.113-.57 1.449 1.449 0 01.312-.46 1.418 1.418 0 01.474-.309 1.58 1.58 0 01.598-.111 1.708 1.708 0 01.045 0zm11.963.008a2.006 2.006 0 01.612.094 1.61 1.61 0 01.507.277l-.386.546a1.562 1.562 0 00-.39-.205 1.178 1.178 0 00-.388-.07.347.347 0 00-.208.052.154.154 0 00-.07.127v.008a.158.158 0 00.022.084.198.198 0 00.076.066.831.831 0 00.147.06c.062.02.14.04.236.061a3.389 3.389 0 01.43.122 1.292 1.292 0 01.328.17.678.678 0 01.207.24.739.739 0 01.071.337v.008a.865.865 0 01-.081.382.82.82 0 01-.229.285 1.032 1.032 0 01-.353.18 1.606 1.606 0 01-.46.061 2.16 2.16 0 01-.71-.116 1.718 1.718 0 01-.593-.346l.43-.514c.277.223.578.335.9.335a.457.457 0 00.236-.05.157.157 0 00.082-.142v-.008a.15.15 0 00-.02-.077.204.204 0 00-.073-.066.753.753 0 00-.143-.062 2.45 2.45 0 00-.233-.062 5.036 5.036 0 01-.413-.113 1.26 1.26 0 01-.331-.16.72.72 0 01-.222-.243.73.73 0 01-.082-.36v-.008a.863.863 0 01.074-.359.794.794 0 01.214-.283 1.007 1.007 0 01.34-.185 1.423 1.423 0 01.448-.066 2.006 2.006 0 01.025 0zm-9.358.025h.742l1.183 2.81h-.825l-.203-.499H8.623l-.198.498h-.81zm2.197.02h.814l.663 1.08.663-1.08h.814v2.79h-.766v-1.602l-.711 1.091h-.016l-.707-1.083v1.593h-.754zm3.469 0h2.235v.658h-1.473v.422h1.334v.61h-1.334v.442h1.493v.658h-2.255zm-5.3.897l-.315.793h.624zm-1.145 5.19h8.014l-4.09 1.348z',
    playstation:'M8.984 2.596v17.547l3.915 1.261V6.688c0-.69.304-1.151.794-.991.636.18.76.814.76 1.505v5.875c2.441 1.193 4.362-.002 4.362-3.152 0-3.237-1.126-4.675-4.438-5.827-1.307-.448-3.728-1.186-5.39-1.502zm4.656 16.241l6.296-2.275c.715-.258.826-.625.246-.818-.586-.192-1.637-.139-2.357.123l-4.205 1.5V14.98l.24-.085s1.201-.42 2.913-.615c1.696-.18 3.785.03 5.437.661 1.848.601 2.04 1.472 1.576 2.072-.465.6-1.622 1.036-1.622 1.036l-8.544 3.107V18.86zM1.807 18.6c-1.9-.545-2.214-1.668-1.352-2.32.801-.586 2.16-1.052 2.16-1.052l5.615-2.013v2.313L4.205 17c-.705.271-.825.632-.239.826.586.195 1.637.15 2.343-.12L8.247 17v2.074c-.12.03-.256.044-.39.073-1.939.331-3.996.196-6.038-.479z',
    xbox:'M4.102 21.033C6.211 22.881 8.977 24 12 24c3.026 0 5.789-1.119 7.902-2.967 1.877-1.912-4.316-8.709-7.902-11.417-3.582 2.708-9.779 9.505-7.898 11.417zm11.16-14.406c2.5 2.961 7.484 10.313 6.076 12.912C23.002 17.48 24 14.861 24 12.004c0-3.34-1.365-6.362-3.57-8.536 0 0-.027-.022-.082-.042-.063-.022-.152-.045-.281-.045-.592 0-1.985.434-4.805 3.246zM3.654 3.426c-.057.02-.082.041-.086.042C1.365 5.642 0 8.664 0 12.004c0 2.854.998 5.473 2.661 7.533-1.401-2.605 3.579-9.951 6.08-12.91-2.82-2.813-4.216-3.245-4.806-3.245-.131 0-.223.021-.281.046v-.002zM12 3.551S9.055 1.828 6.755 1.746c-.903-.033-1.454.295-1.521.339C7.379.646 9.659 0 11.984 0H12c2.334 0 4.605.646 6.766 2.085-.068-.046-.615-.372-1.52-.339C14.946 1.828 12 3.545 12 3.545v.006z',
    nintendo:'M14.176 24h3.674c3.376 0 6.15-2.774 6.15-6.15V6.15C24 2.775 21.226 0 17.85 0H14.1c-.074 0-.15.074-.15.15v23.7c-.001.076.075.15.226.15zm4.574-13.199c1.351 0 2.399 1.125 2.399 2.398 0 1.352-1.125 2.4-2.399 2.4-1.35 0-2.4-1.049-2.4-2.4-.075-1.349 1.05-2.398 2.4-2.398zM11.4 0H6.15C2.775 0 0 2.775 0 6.15v11.7C0 21.226 2.775 24 6.15 24h5.25c.074 0 .15-.074.15-.149V.15c.001-.076-.075-.15-.15-.15zM9.676 22.051H6.15c-2.326 0-4.201-1.875-4.201-4.201V6.15c0-2.326 1.875-4.201 4.201-4.201H9.6l.076 20.102zM3.75 7.199c0 1.275.975 2.25 2.25 2.25s2.25-.975 2.25-2.25c0-1.273-.975-2.25-2.25-2.25s-2.25.977-2.25 2.25z',
    itch:'M3.13 1.338C2.08 1.96.02 4.328 0 4.95v1.03c0 1.303 1.22 2.45 2.325 2.45 1.33 0 2.436-1.102 2.436-2.41 0 1.308 1.07 2.41 2.4 2.41 1.328 0 2.362-1.102 2.362-2.41 0 1.308 1.137 2.41 2.466 2.41h.024c1.33 0 2.466-1.102 2.466-2.41 0 1.308 1.034 2.41 2.363 2.41 1.33 0 2.4-1.102 2.4-2.41 0 1.308 1.106 2.41 2.435 2.41C22.78 8.43 24 7.282 24 5.98V4.95c-.02-.62-2.082-2.99-3.13-3.612-3.253-.114-5.508-.134-8.87-.133-3.362 0-7.945.053-8.87.133zm6.376 6.477a2.74 2.74 0 0 1-.468.602c-.5.49-1.19.795-1.947.795a2.786 2.786 0 0 1-1.95-.795c-.182-.178-.32-.37-.446-.59-.127.222-.303.412-.486.59a2.788 2.788 0 0 1-1.95.795c-.092 0-.187-.025-.264-.052-.107 1.113-.152 2.176-.168 2.95v.005l-.006 1.167c.02 2.334-.23 7.564 1.03 8.85 1.952.454 5.545.662 9.15.663 3.605 0 7.198-.21 9.15-.664 1.26-1.284 1.01-6.514 1.03-8.848l-.006-1.167v-.004c-.016-.775-.06-1.838-.168-2.95-.077.026-.172.052-.263.052a2.788 2.788 0 0 1-1.95-.795c-.184-.178-.36-.368-.486-.59-.127.22-.265.412-.447.59a2.786 2.786 0 0 1-1.95.794c-.76 0-1.446-.303-1.948-.793a2.74 2.74 0 0 1-.468-.602 2.738 2.738 0 0 1-.463.602 2.787 2.787 0 0 1-1.95.794h-.16a2.787 2.787 0 0 1-1.95-.793 2.738 2.738 0 0 1-.464-.602zm-2.004 2.59v.002c.795.002 1.5 0 2.373.953.687-.072 1.406-.108 2.125-.107.72 0 1.438.035 2.125.107.873-.953 1.578-.95 2.372-.953.376 0 1.876 0 2.92 2.934l1.123 4.028c.832 2.995-.266 3.068-1.636 3.07-2.03-.075-3.156-1.55-3.156-3.025-1.124.184-2.436.276-3.748.277-1.312 0-2.624-.093-3.748-.277 0 1.475-1.125 2.95-3.156 3.026-1.37-.004-2.468-.077-1.636-3.072l1.122-4.027c1.045-2.934 2.545-2.934 2.92-2.934zM12 12.714c-.002.002-2.14 1.964-2.523 2.662l1.4-.056v1.22c0 .056.56.033 1.123.007.562.026 1.124.05 1.124-.008v-1.22l1.4.055C14.138 14.677 12 12.713 12 12.713z',
    play:'M22.018 13.298l-3.919 2.218-3.515-3.493 3.543-3.521 3.891 2.202a1.49 1.49 0 0 1 0 2.594zM1.337.924a1.486 1.486 0 0 0-.112.568v21.017c0 .217.045.419.124.6l11.155-11.087L1.337.924zm12.207 10.065l3.258-3.238L3.45.195a1.466 1.466 0 0 0-.946-.179l11.04 10.973zm0 2.067l-11 10.933c.298.036.612-.016.906-.183l13.324-7.54-3.23-3.21z',
    appstore:'M8.8086 14.9194l6.1107-11.0368c.0837-.1513.1682-.302.2437-.4584.0685-.142.1267-.2854.1646-.4403.0803-.3259.0588-.6656-.066-.9767-.1238-.3095-.3417-.5678-.6201-.7355a1.4175 1.4175 0 0 0-.921-.1924c-.3207.043-.6135.1935-.8443.4288-.1094.1118-.1996.2361-.2832.369-.092.1463-.175.2979-.259.4492l-.3864.6979-.3865-.6979c-.0837-.1515-.1667-.303-.2587-.4492-.0837-.1329-.1739-.2572-.2835-.369-.2305-.2353-.5233-.3857-.844-.429a1.4181 1.4181 0 0 0-.921.1926c-.2784.1677-.4964.426-.6203.7355-.1246.311-.1461.6508-.066.9767.038.155.0962.2984.1648.4403.0753.1564.1598.307.2437.4584l1.248 2.2543-4.8625 8.7825H2.0295c-.1676 0-.3351-.0007-.5026.0092-.1522.009-.3004.0284-.448.0714-.3108.0906-.5822.2798-.7783.548-.195.2665-.3006.5929-.3006.9279 0 .3352.1057.6612.3006.9277.196.2683.4675.4575.7782.548.1477.043.296.0623.4481.0715.1675.01.335.009.5026.009h13.0974c.0171-.0357.059-.1294.1-.2697.415-1.4151-.6156-2.843-2.0347-2.843zM3.113 18.5418l-.7922 1.5008c-.0818.1553-.1644.31-.2384.4705-.067.1458-.124.293-.1611.452-.0785.3346-.0576.6834.0645 1.0029.1212.3175.3346.583.607.7549.2727.172.5891.2416.9013.1975.3139-.044.6005-.1986.8263-.4402.1072-.1148.1954-.2424.2772-.3787.0902-.1503.1714-.3059.2535-.4612L6 19.4636c-.0896-.149-.9473-1.4704-2.887-.9218m20.5861-3.0056a1.4707 1.4707 0 0 0-.779-.5407c-.1476-.0425-.2961-.0616-.4483-.0705-.1678-.0099-.3352-.0091-.503-.0091H18.648l-4.3891-7.817c-.6655.7005-.9632 1.485-1.0773 2.1976-.1655 1.0333.0367 2.0934.546 3.0004l5.2741 9.3933c.084.1494.167.299.2591.4435.0837.131.1739.2537.2836.364.231.2323.5238.3809.8449.4232.3192.0424.643-.0244.9217-.1899.2784-.1653.4968-.4204.621-.7257.1246-.3072.146-.6425.0658-.9641-.0381-.1529-.0962-.2945-.165-.4346-.0753-.1543-.1598-.303-.2438-.4524l-1.216-2.1662h1.596c.1677 0 .3351.0009.5029-.009.1522-.009.3007-.028.4483-.0705a1.4707 1.4707 0 0 0 .779-.5407A1.5386 1.5386 0 0 0 24 16.452a1.539 1.539 0 0 0-.3009-.9158Z'};
  const GO = {next:'m9 5 7 7-7 7', out:'M14 5h5v5M19 5l-8 8M18 14v5H5V6h5', shut:'M6 6l12 12M18 6 6 18', pin:'M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Zm0-8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z', play:'M8 5.5v13l10.5-6.5z', lock:'M7 11V8a5 5 0 0 1 10 0v3M6 11h12v9H6z'};
  // the rarities: a game out on Steam is legendary, one still to come is locked, a business is rare; what I made myself (epic) shows no rarity
  const TIER = {gold:['Legendary', 'on Steam'], epic:null, rare:['Rare', 'a business'], soon:['Coming soon', 'not out yet']};
  const tier = (f, it) => f.id === 'game' ? (it.soon ? 'soon' : 'gold') : f.id === 'biz' ? 'rare' : 'epic';
  const pic = (it, big) => it.cover ? `<span class="pic cover ${it.cover}">${esc(it.name)}</span>` : `<img class="pic" src="work/${it.slug}${big ? '' : '-s'}.webp" alt="" loading="lazy" decoding="async">`;
  const bag = () => shelf.find(f => f.id === here), named = f => f.short || f.name;
  inv.querySelector('.n').textContent = `${shelf.reduce((n, f) => n+f.items.length, 0)} items`;
  bags.innerHTML = shelf.map(f => `<button type="button" role="tab" data-f="${f.id}" aria-controls="inv-slots" aria-label="${esc(f.name)}, ${f.items.length} ${f.unit}"><span>${esc(named(f))}</span><em>${f.items.length}</em></button>`).join('');
  const pouches = [...bags.children];
  // a bag's items as a list, each with its picture, name, what it is and its rarity, under the name of its kind where the bag has kinds (group; GameDev: the
  // year it came out, or Coming soon, with how many in it), and the
  // rarities this bag has. Its projects float round him as cards too, the equipped one brought forward (scene.bag, scene.focus)
  const fillBag = () => { const f = bag(); if (state === 'work') scene.bag?.(f.id, f.items.map(it => ({slug:it.slug, name:it.name, pic:`work/${it.slug}.webp`})), named(f));
    for (const b of pouches) { const on = b.dataset.f === here; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; }
    const grp = it => f.id === 'game' ? (it.date ? String(it.date).slice(0, 4) : 'Coming soon') : it.group, many = {}; for (const it of f.items) { const k = grp(it); if (k) many[k] = (many[k] || 0)+1; }
    slots.innerHTML = f.items.map((it, i) => { const t = tier(f, it), k = grp(it), head = k && (!i || k !== grp(f.items[i-1])) ? `<p class="grp">${esc(k)}${f.id === 'game' ? `<span>${many[k]}</span>` : ''}</p>` : ''; return `${head}<button type="button" class="slot ${t}" data-i="${i}" style="--i:${i}" tabindex="${i ? -1 : 0}" aria-pressed="${held?.f === here && held.i === i}" aria-label="${esc(it.name)}${TIER[t] ? `, ${TIER[t][0]}` : ''}"><span class="th"><img src="work/${it.slug}-s.webp" alt="" loading="lazy" decoding="async">${t === 'soon' ? icon(GO.lock) : ''}</span><span class="tx"><b>${esc(it.name)}</b><em>${esc(it.meta)}</em></span>${TIER[t] ? '<i aria-hidden="true"></i>' : ''}</button>`; }).join('');
    inv.querySelector('.legend').innerHTML = [...new Set(f.items.map(it => tier(f, it)))].filter(t => TIER[t]).map(t => `<span class="${t}"><i></i>${TIER[t][0]} · ${TIER[t][1]}</span>`).join(''); };
  const slotEls = () => [...slots.querySelectorAll('.slot')];
  const openBag = (id, focus) => { if (!id || id === here && slotEls().length) return; here = id; fillBag(); sound.cue('pick'); if (focus) pouches.find(b => b.dataset.f === id).focus(); };
  // an item's card: its rarity, name and maker, its picture (a game: its trailer, played from Steam, and its screenshots), what it is, where it is, and the way to it
  const TRAIL = 'https://video.akamai.steamstatic.com/store_trailers/';
  const media = (it, k) => { if (!it.steam) return `<div class="media">${pic(it, true)}</div>`;
    const s = it.steam, shot = n => `work/steam/${it.slug}-${n}`;
    return `<div class="media">${k ? `<img src="${shot(k)}.webp" alt="Screenshot ${k} of ${esc(it.name)}">` : `<img src="${shot(1)}.webp" alt=""><button type="button" class="go" aria-label="Play the trailer of ${esc(it.name)}"><span>${icon(GO.play)}Play trailer</span></button>`}</div>
      <div class="strip"><button type="button" class="sl" data-go="-1" aria-label="Earlier pictures" hidden>${icon('m15 5-7 7 7 7')}</button><div class="shots" role="group" aria-label="Trailer and screenshots"><button type="button" data-k="0" aria-pressed="${!k}" aria-label="Trailer"><img src="${shot(1)}s.webp" alt="">${icon(GO.play)}</button>${Array.from({length:s.shots}, (_, j) => `<button type="button" data-k="${j+1}" aria-pressed="${k === j+1}" aria-label="Screenshot ${j+1}"><img src="${shot(j+1)}s.webp" alt="" loading="lazy" decoding="async"></button>`).join('')}</div><button type="button" class="sl" data-go="1" aria-label="More pictures" hidden>${icon(GO.next)}</button></div>`; };
  // where to get a game: each store's mark, a link to the game's page there (greyed, without a link, where it is coming but has no page yet)
  const stores = it => it.stores ? `<ul class="stores" aria-label="Get ${esc(it.name)}">${Object.entries(it.stores).map(([k, u]) => `<li>${u ? `<a class="store" href="${esc(u)}" target="_blank" rel="noopener" title="${STORE[k]}" aria-label="${esc(it.name)} on ${STORE[k]}">` : `<span class="store none" title="${STORE[k]}, coming soon" aria-label="${STORE[k]}, coming soon">`}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${MARK[k]}"/></svg>${u ? '</a>' : '</span>'}</li>`).join('')}</ul>` : '';
  const spread = (f, i, k = 0) => { const it = f.items[i], t = tier(f, it), n = f.items.length, nx = f.items[(i+1)%n];
    sheetEl.innerHTML = `<div class="top">${TIER[t] ? `<span class="tier ${t}"><i></i>${TIER[t][0]} · ${TIER[t][1]}</span>` : '<span></span>'}<button type="button" class="x" aria-label="Put ${esc(it.name)} away">${icon(GO.shut)}</button></div>
      <h3 tabindex="-1">${esc(it.name)}</h3><p class="meta">${esc(it.meta)}</p>${media(it, k)}
      <ul class="chips">${it.chips.map(c => `<li>${esc(c)}</li>`).join('')}${it.role ? `<li class="role">${esc(it.role)}</li>` : ''}</ul>
      <p class="desc">${esc(it.desc)}</p>${it.about ? `<h4>About the work</h4><p class="about">${esc(it.about)}</p>` : ''}
      ${it.places ? `<h4>${it.places.length > 1 ? 'Where to find it' : 'Where'}</h4><ul class="places">${it.places.map(([p, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${icon(GO.pin)}${esc(p)}</a></li>`).join('')}</ul>` : ''}
      <div class="acts">${it.link ? `<a href="${esc(it.link[1])}" target="_blank" rel="noopener">${esc(it.link[0])}<i>${icon(GO.out)}</i></a>` : ''}${stores(it)}${n > 1 ? `<button type="button" class="next" aria-label="Next: ${esc(nx.name)}">Next${icon(GO.next)}</button>` : ''}</div>`; };
  // a screenshot or the trailer in the card's picture, without drawing the rest of the card again (the strip keeps where it was scrolled to)
  const frame = k => { const f = shelf.find(x => x.id === held.f), it = f.items[held.i], m = sheetEl.querySelector('.media'); quiet();
    const tmp = document.createElement('div'); tmp.innerHTML = media(it, k); m.replaceWith(tmp.firstElementChild); for (const b of sheetEl.querySelectorAll('.shots button')) b.setAttribute('aria-pressed', +b.dataset.k === k); };
  // the strip's arrows show while there are more pictures to that side; a press moves it on by most of its width
  const strip = () => { const sh = sheetEl.querySelector('.shots'); if (!sh) return; const [l, r] = sheetEl.querySelectorAll('.strip .sl'), set = () => { l.hidden = sh.scrollLeft < 4; r.hidden = sh.scrollLeft+sh.clientWidth > sh.scrollWidth-4; };
    sh.addEventListener('scroll', set, {passive:true}); requestAnimationFrame(set); for (const b of [l, r]) b.onclick = () => sh.scrollBy({left:+b.dataset.go*sh.clientWidth*.8, behavior:calm ? 'auto' : 'smooth'}); };
  // the trailer plays from Steam's own servers: as it is where the browser can, through hls.js where it cannot; where neither works, a link to it on Steam
  const play = async () => { const it = shelf.find(x => x.id === held.f).items[held.i], m = sheetEl.querySelector('.media'), src = `${TRAIL}${it.steam.trailer}/hls_264_master.m3u8`, mine = held;
    const v = Object.assign(document.createElement('video'), {controls:true, playsInline:true, poster:`work/steam/${it.slug}-1.webp`}); v.setAttribute('aria-label', `Trailer of ${it.name}`);
    const fail = () => { if (!v.isConnected) return; const a = Object.assign(document.createElement('a'), {className:'nov', href:`https://store.steampowered.com/app/${it.steam.app}/`, target:'_blank', rel:'noopener'}); a.innerHTML = `<img src="work/steam/${it.slug}-1.webp" alt=""><span>${icon(GO.play)}Watch the trailer on Steam</span>`; v.replaceWith(a); sound.duck(false); };
    v.addEventListener('error', fail); v.addEventListener('play', () => sound.duck(true)); for (const e of ['pause', 'ended']) v.addEventListener(e, () => sound.duck(false));
    m.replaceChildren(v);
    if (v.canPlayType('application/vnd.apple.mpegurl')) { v.src = src; v.play().catch(() => {}); return; }
    try { Hls ??= (await import('https://cdn.jsdelivr.net/npm/hls.js@1.7.5/dist/hls.mjs')).default; } catch { return fail(); }
    if (held !== mine || !v.isConnected) return; if (!Hls.isSupported()) return fail();
    const h = new Hls(); h.on(Hls.Events.ERROR, (_, d) => { if (d.fatal) { h.destroy(); fail(); } }); h.loadSource(src); h.attachMedia(v); v.hls = h; v.play().catch(() => {}); };
  const quiet = () => { const v = sheetEl.querySelector('video'); if (v) { v.pause(); v.hls?.destroy(); } sound.duck(false); };
  // where things are: the section's own pixels to the drawing's -1..1
  const drawn2 = (x, y) => { const v = look(), r = stage.getBoundingClientRect(), w = wk.getBoundingClientRect(); x += w.left; y += w.top; return [(x-r.left-v.ox)/v.dw*2-1, 1-(y-r.top-v.oy)/v.dh*2]; };
  const dirs = () => pouches.map(b => { const q = b.getBoundingClientRect(), w = wk.getBoundingClientRect(); return drawn2(q.left+q.width/2-w.left, q.top+q.height/2-w.top); });
  // where he stands on wide screens: a little right of the middle of the screen, halfway to the middle of the room the inventory leaves (free), and while an item's
  // card is open a little left of the middle of the room between the inventory and the card, so that the item's floating card has room on his right
  // (the card's width is read from its style even while it is hidden); reach: the point beside the card he touches when the item's floating card is not there
  const room = () => { const w = wk.getBoundingClientRect(), iv = inv.getBoundingClientRect(), x0 = iv.right-w.left, m = iv.left-w.left, cw = parseFloat(getComputedStyle(sheetEl).width) || w.width*.4, x1 = w.width-m-cw;
    return {cx:(x0+x1)/2, x0, x1, free:(w.width/2+(x0+w.width-m)/2)/2, reach:[x1-Math.min(70, (x1-x0)*.15), w.height*.46]}; };
  const stand = () => { if (state !== 'work') return; if (shape !== 'wide') { scene.fit?.(null); return scene.stand?.(0); } const L = room(); scene.stand?.(drawn2(held ? L.x0+(L.x1-L.x0)*.4 : L.free, 0)[0]); scene.fit?.(held ? drawn2(L.x1-18, 0)[0] : null); };
  // equip: the card opens; where the scene runs he turns towards it and moves over between the inventory and the card, the item's floating card comes to him
  // and he touches it (the air beside the card, while it is not there yet); on phones it only comes forward
  let moveAt = 0;
  const equip = (i, from) => { const f = bag(), it = f.items[i], same = held?.f === here && held.i === i; quiet(); held = {f:here, i};
    for (const b of slotEls()) b.setAttribute('aria-pressed', +b.dataset.i === i); spread(f, i); strip(); sheetEl.hidden = false; sheetEl.scrollTop = 0; root.classList.add('holding'); sound.cue('pick');
    if (same || state !== 'work' || calm) return; const wide = shape === 'wide'; scene.focus?.(it.slug, wide); stand(); clearTimeout(moveAt); if (!wide) return;
    scene.face?.(true); const mine = held; moveAt = setTimeout(() => { if (held === mine && !scene.touchCard?.(it.slug)) scene.touch(...drawn2(...room().reach)); }, 380); };
  const unequip = () => { if (!held) return; const was = held; quiet(); held = null; sheetEl.hidden = true; root.classList.remove('holding'); clearTimeout(moveAt); stand(); if (state === 'work') { scene.focus?.(null); scene.face?.(false); } for (const b of slotEls()) b.setAttribute('aria-pressed', false);
    if (was.f === here) slots.querySelector(`[data-i="${was.i}"]`)?.focus({preventScroll:true}); };
  addEventListener('resize', () => { stand(); strip(); });
  // the long way in (12 s): the inventory comes in as it always has once the scene's crate is open (wk-inv), each tab flashes as its folder lands on it (got),
  // and it can be used once he rests (work-in); without motion it all shows at once. The long way home (6 s, state work-down) takes the inventory away at once,
  // as it always has, while the crate takes the folders back; another part asked for meanwhile ends it at once (wkEnd).
  const wkClear = () => { root.classList.remove('work', 'work-in', 'wk-inv'); for (const b of pouches) b.classList.remove('got'); };
  const wkEnd = () => { if (state !== 'work-down') return; scene.work(false, null, true); scene.peek?.(false); sound.hush('chestout', .3); wkClear(); state = 'loop'; };
  const work = () => { if (state.startsWith('pl')) plLeave(); wkEnd(); if (!['loop', 'still'].includes(state)) { wanted = state === 'load' || state === 'intro'; return; } wanted = false;
    state = state === 'still' ? 'work-still' : 'work'; wk.inert = false; seer.setAttribute('aria-expanded', true); history.replaceState(null, '', '#work'); root.classList.add('work'); sound.more(); fillBag();
    if (state === 'work') { requestAnimationFrame(() => { scene.work(true, dirs()); stand(); if (shape !== 'wide') scene.peek?.(true); }); sound.cue('chest'); }
    else { root.classList.add('wk-inv'); requestAnimationFrame(() => root.classList.add('work-in')); setTimeout(() => slots.querySelector('.slot')?.focus({preventScroll:true}), 650); } };
  const shut = quick => { if (state !== 'work' && state !== 'work-still') return; unequip(); wk.inert = true; seer.setAttribute('aria-expanded', false); if (!quick) history.replaceState(null, '', location.pathname+location.search);
    if (state === 'work-still') { wkClear(); state = 'still'; return; }
    root.classList.remove('work-in', 'wk-inv'); for (const b of pouches) b.classList.remove('got'); scene.bag?.(null); scene.stand?.(0); scene.work(false, null, quick); sound.hush('chest', .3);
    if (scene.wk()?.part === 'back') { state = 'work-down'; sound.cue('chestout'); return; } scene.peek?.(false); wkClear(); state = 'loop'; };
  const wkFollow = () => { if (state !== 'work' && state !== 'work-down') return; const q = scene.wk();
    if (!q) { if (state === 'work-down') { wkClear(); state = 'loop'; } return; } if (state !== 'work') return;
    if (q.inv !== root.classList.contains('wk-inv')) root.classList.toggle('wk-inv', q.inv); pouches.forEach((b, j) => { if (!!q.got[j] !== b.classList.contains('got')) b.classList.toggle('got', !!q.got[j]); });
    if (q.ready && !root.classList.contains('work-in')) { root.classList.add('work-in'); if (!document.activeElement || document.activeElement === document.body || document.activeElement === seer) slots.querySelector('.slot')?.focus({preventScroll:true}); } };
  seer.addEventListener('click', work); seer.addEventListener('pointerenter', () => sound.more());
  btn.addEventListener('click', () => { if (state === 'work' || state === 'work-still') { shut(); seer.focus({preventScroll:true}); } });
  bags.addEventListener('click', e => openBag(e.target.closest('button')?.dataset.f));
  slots.addEventListener('click', e => { const b = e.target.closest('.slot'); if (b) equip(+b.dataset.i, b); });
  sheetEl.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !held) return; const f = shelf.find(x => x.id === held.f);
    if (b.classList.contains('x')) unequip(); else if (b.classList.contains('go')) play(); else if (b.dataset.k) { frame(+b.dataset.k); sheetEl.querySelector(`.shots [data-k="${b.dataset.k}"]`)?.focus({preventScroll:true}); sound.cue('pick'); }
    else if (b.classList.contains('next')) { const i = (held.i+1)%f.items.length; if (here !== f.id) { here = f.id; fillBag(); } equip(i, slotEls()[i]); sheetEl.querySelector('h3').focus({preventScroll:true}); } });
  // the keys: arrows move up and down the list and between the bags; Q and E switch bags; Escape puts the item away, then leaves
  slots.addEventListener('keydown', e => { const b = e.target.closest('.slot'); if (!b) return; const all = slotEls(), n = all.length, cols = 1, i = +b.dataset.i;
    const to = {ArrowRight:i+1, ArrowLeft:i-1, ArrowDown:i+cols, ArrowUp:i-cols, Home:0, End:n-1}[e.key]; if (to == null) return; e.preventDefault(); const t = all[Math.max(0, Math.min(n-1, to))]; b.tabIndex = -1; t.tabIndex = 0; t.focus(); });
  bags.addEventListener('keydown', e => { const d = {ArrowRight:1, ArrowLeft:-1}[e.key]; if (!d) return; e.preventDefault(); const i = pouches.findIndex(b => b.dataset.f === here); openBag(pouches[(i+d+pouches.length)%pouches.length].dataset.f, true); });
  addEventListener('keydown', e => { if (state !== 'work' && state !== 'work-still') return;
    if (e.key === 'Escape') { if (held) unequip(); else { shut(); seer.focus({preventScroll:true}); } return; } if (!root.classList.contains('work-in')) return;
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, textarea')) return; const d = {q:-1, e:1, '[':-1, ']':1}[e.key.toLowerCase()]; if (!d) return;
    const i = pouches.findIndex(b => b.dataset.f === here); openBag(pouches[(i+d+pouches.length)%pouches.length].dataset.f); slots.querySelector('.slot')?.focus({preventScroll:true}); });
  const before = settle; settle = () => { before(); if (wanted) work(); };

  // ---------- contact me: his curl pulses purple, faster and faster, he flies up dodging the cards and through a white portal into the empty space of About me
  // (studio/js/scene.js), whole again there beside the frequencies; he reaches for the one under the pointer, and a message folds into a paper plane that he throws
  // off into the space as the visitor's email app opens with it ----------
  const ct = $('#ct'), ctBtn = $('#contact'), freq = $('#ct .freq'), form = $('#ct .msg'), toast = $('#ct .toast'), plane = $('#ct svg.plane'), writer = $('#ct .write'), MAIL = 'krisnamughni24@gmail.com';
  let ctAsked = location.hash === '#contact', dropped = false, waved = false, aimAt = null;
  const ctOpen = on => { ctBtn.setAttribute('aria-expanded', on); ct.inert = !on; history.replaceState(null, '', on ? '#contact' : location.pathname+location.search); };
  // the drawing's -1..1 to the stage's CSS pixels and back, and an element's box on the stage
  const css = p => { const v = look(); return [v.ox+(p[0]+1)/2*v.dw, v.oy+(1-p[1])/2*v.dh]; }, toNdc = (x, y) => { const v = look(); return [(x-v.ox)/v.dw*2-1, 1-(y-v.oy)/v.dh*2]; };
  const spot = el => { const r = el.getBoundingClientRect(), s = stage.getBoundingClientRect(); return {l:r.left-s.left, t:r.top-s.top, w:r.width, h:r.height}; };
  const page = msg => { freq.hidden = msg; form.hidden = !msg; form.classList.remove('fold'); form.querySelector('.err').textContent = ''; };
  const contact = () => {
    if (state.startsWith('pl')) plLeave(); wkEnd();
    if (state === 'work' || state === 'work-still') shut(true);
    if (state === 'falling' || state === 'away') { ctAsked = true; return back(); }
    if (state === 'me-still') back();
    if (!['loop', 'still'].includes(state)) { ctAsked ||= ['load', 'intro', 'rising'].includes(state); return; }
    ctAsked = false; page(false); root.classList.remove('ctx');
    if (state === 'still') { state = 'ct-still'; ctOpen(true); rest.src = file('-contact', 'webp'); root.classList.add('ct', 'ct-away', 'ct-in'); $('#ct-title').focus({preventScroll:true}); return; }
    ctBoxSet(); if (!scene.contact(true)) return; ctOpen(true); state = 'ct-up'; dropped = waved = false; root.classList.add('ct', 'ct-away'); sound.more(); sound.cue('rise'); sound.away('fall');
  };
  const ctHome = () => {
    if (state === 'ct-still') { state = 'still'; ctOpen(false); root.classList.remove('ct', 'ct-away', 'ct-in'); rest.src = file('', 'webp'); return; }
    if (state !== 'ct' && state !== 'ct-up') return; point(null); toast.classList.remove('on'); if (!scene.contact(false)) return; ctOpen(false); root.classList.remove('ct-in');
    if (!scene.ct()) { state = 'loop'; root.classList.remove('ct', 'ct-away'); sound.hush('rise', .4); sound.away('home'); return; } state = 'ct-down';
  };
  // the heart in the header plays everything again: contact closes at once
  const ctReset = () => { if (!ct.inert) ctOpen(false); aimAt = null; toast.classList.remove('on'); root.classList.remove('ct', 'ct-away', 'ct-in', 'ctx'); ctAsked = false; };
  // each picture: the way up and down (its music starts as he lets go of the space: the way home may be asked for on the way up)
  const ctFollow = () => {
    if (ctAsked && state === 'loop') return contact();
    if (state === 'ct-up') { const q = scene.ct(); if (!q) return;
      if ((q.part === 'away' || q.part === 'in' && q.c > scene.CIN-.3) && !root.classList.contains('ct-in')) { root.classList.add('ct-in'); $('#ct-title').focus({preventScroll:true}); }
      if (q.part === 'away') state = 'ct'; }
    else if (state === 'ct-down') { const q = scene.ct(); if (q?.bye != null && !waved) { waved = true; sound.cue('bye'); } if (q?.part === 'back' && !dropped) { dropped = true; sound.hush('rise', .5); sound.cue('drop'); sound.away('home'); } if (!q || q.part === 'back' && q.c > 3.9) root.classList.remove('ct-away'); if (!q) { state = 'loop'; root.classList.replace('ct', 'ctx'); setTimeout(() => root.classList.remove('ctx'), 2100); } }
    if (state !== 'ct') return;
  };
  // a frequency under the pointer (or the keys): it lights up, he reaches for it and looks at it
  const point = el => { if (el === aimAt) return; aimAt?.classList.remove('on'); aimAt = el; if (!el) { if (state === 'ct') { scene.point(null); scene.lookAt(null); } return; }
    el.classList.add('on'); if (state !== 'ct' || calm) return; const b = spot(el), p = toNdc(b.l+24, b.t+b.h/2); scene.point(p); scene.lookAt(p); };
  ct.addEventListener('pointerover', e => { const c = e.target.closest('.ch'); if (c && e.pointerType !== 'touch' && c !== aimAt) { point(c); sound.cue('pick'); } });
  ct.addEventListener('pointerout', e => { const c = e.target.closest('.ch'); if (c && !c.contains(e.relatedTarget)) point(null); });
  ct.addEventListener('focusin', e => { const c = e.target.closest('.ch'); if (c) point(c); }); ct.addEventListener('focusout', e => { if (e.target.closest('.ch')) point(null); });
  ct.querySelector('.copy').addEventListener('click', async e => { const b = e.currentTarget; let ok = false; try { await navigator.clipboard.writeText(MAIL); ok = true; } catch { const t = document.createElement('textarea'); t.value = MAIL; document.body.append(t); t.select(); try { ok = document.execCommand('copy'); } catch {} t.remove(); }
    b.textContent = ok ? 'Copied' : 'Select it'; b.classList.add('done'); sound.cue('pick'); setTimeout(() => { b.textContent = 'Copy'; b.classList.remove('done'); }, 1800); });
  writer.addEventListener('click', () => { point(null); page(true); sound.cue('pick'); setTimeout(() => form.elements.body.focus({preventScroll:true}), 60); });
  form.querySelector('.back').addEventListener('click', () => { page(false); if (state === 'ct') scene.lookAt(null); writer.focus({preventScroll:true}); });
  // while the message is typed his eyes follow it, along the line and down the lines
  const typing = el => { if (state !== 'ct' || calm) return; const b = spot(el), n = el.value.length, long = el.tagName === 'TEXTAREA', per = Math.max(20, Math.round((b.w-28)/8.2)), k = long ? (n%per)/per : Math.min(1, n/per);
    scene.lookAt(toNdc(b.l+14+k*(b.w-28), b.t+(long ? Math.min(b.h-14, 20+Math.floor(n/per)*22) : b.h/2))); };
  form.addEventListener('input', e => { if (e.target.matches('input[name], textarea') && e.target.type !== 'radio') typing(e.target); });
  form.addEventListener('focusin', e => { if (e.target.matches('input[name=name], textarea')) typing(e.target); });
  // sent: the email app opens at once (while the press still counts as one), the message folds into a paper plane, and he throws it to the tower
  form.addEventListener('submit', e => { e.preventDefault(); const f = new FormData(form), body = String(f.get('body') || '').trim(), name = String(f.get('name') || '').trim(), topic = String(f.get('topic') || 'Hello');
    if (!body) { form.querySelector('.err').textContent = 'Write your message first.'; form.elements.body.focus(); return; }
    location.href = `mailto:${MAIL}?subject=${encodeURIComponent(name ? `${topic}, from ${name}` : topic)}&body=${encodeURIComponent(name ? `${body}\n\n${name}` : body)}`; send(); });
  const send = () => {
    form.classList.add('fold'); sound.cue('fly'); const was = state;
    const done = () => { if (state !== was) return; page(false); form.reset(); toast.textContent = 'Your email app is open with your message. Send it from there.'; toast.classList.add('on'); setTimeout(() => toast.classList.remove('on'), 5600); writer.focus({preventScroll:true}); };
    const tw = state === 'ct' && !calm ? scene.sendTo() : null; if (!tw) return setTimeout(done, 480);
    scene.lookAt(tw); scene.point(tw);
    setTimeout(() => { if (state !== 'ct') return; const h = scene.hands(), s = h.aim?.side || 'L', [hx, hy] = css([h[s].x, h[s].y]), [tx, ty] = css(tw), mx = (hx+tx)/2, my = Math.min(hy, ty)-110; scene.point(null);
      const at = k => [(1-k)**2*hx+2*(1-k)*k*mx+k*k*tx, (1-k)**2*hy+2*(1-k)*k*my+k*k*ty], keys = Array.from({length:13}, (_, i) => { const k = i/12, [x, y] = at(k), [x2, y2] = at(Math.min(1, k+.02)), [x1, y1] = at(Math.max(0, k-.02)), a = Math.atan2(y2-y1, x2-x1)*180/Math.PI+43;
        return {transform:`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${a.toFixed(1)}deg) scale(${(1-k*.7).toFixed(3)})`, opacity:k < .92 ? 1 : 0}; });
      plane.animate(keys, {duration:1150, easing:'cubic-bezier(.35,.1,.45,1)'}).finished.then(() => { if (state === 'ct') { scene.flash(); scene.lookAt(null); } sound.cue('pick'); done(); }, done); }, 540); };
  ctBtn.addEventListener('click', () => state.startsWith('ct') ? ctHome() : contact()); ctBtn.addEventListener('pointerenter', () => sound.more());
  btn.addEventListener('click', () => { if (state.startsWith('ct')) { ctHome(); ctBtn.focus({preventScroll:true}); } });
  addEventListener('keydown', e => { if (e.key !== 'Escape' || !['ct', 'ct-up', 'ct-still'].includes(state)) return; if (!form.hidden) { page(false); if (state === 'ct') scene.lookAt(null); writer.focus({preventScroll:true}); return; } ctHome(); ctBtn.focus({preventScroll:true}); });
  addEventListener('resize', () => point(null));

  // ---------- play: he turns to the right and flies off to the Arcade (studio/js/scene.js, PL), where three small games wait; each game is a module in play/
  // (see play/core.js) drawn on its own canvas, while the scene rests behind it ----------
  const pl = $('#pl'), plBtn = $('#play-open'), hubEl = pl.querySelector('.games'), view = pl.querySelector('.view'), pc = view.querySelector('canvas'), panel = view.querySelector('.panel'), count = view.querySelector('.count');
  const hudEl = {left:view.querySelector('.hud .l'), mid:view.querySelector('.hud .m'), right:view.querySelector('.hud .r'), hint:view.querySelector('.hint')};
  const KEY = k => `<kbd>${k}</kbd>`;
  const GAMES = {
    dash:{name:'Sky Dash', line:'Fly right as far as you can. My project windows come at you, cracked: touch one and the run ends.',
      how:[[KEY('Space'), 'or hold the mouse button to rise; let go to drift down. On a phone, hold the screen.'], ['<i class="hp"></i>', 'Pink pulses: ten in a row give a boost (twice the distance, and you smash through windows).']], best:v => `${v.toLocaleString('en-US')} m`},
    wave:{name:'Wave Rider', line:'A song of mine plays as a wave. Keep the ring on it, and the band joins in part by part; slip off, and it falls away again.',
      how:[[KEY('W')+KEY('S'), 'or move the mouse up and down; on a phone, drag. The ring follows.'], ['♪', 'Drums, strings, bass, brass and gamelan come in as you ride. All five: full orchestra.']], best:v => `${v}%`, sound:true},
    bugs:{name:'Bug Blaster', line:'The build is failing. Blast through six waves of bugs and beat the boss to ship it.',
      how:[[KEY('↑')+KEY('↓')+KEY('←')+KEY('→'), 'or W A S D, or the mouse; on a phone, drag. He fires by himself.'], ['✓', 'Power-ups: CI green (spread shot), Docker (shield), Cache (faster fire).']], best:v => v.toLocaleString('en-US')},
  };
  const works = (window.WORK || []).flatMap(f => f.items.filter(it => !it.cover).map(it => ({slug:it.slug, name:it.name, pic:`work/${it.slug}-s.webp`, tier:f.id === 'game' ? (it.soon ? 'soon' : 'gold') : f.id === 'biz' ? 'rare' : 'epic'})));
  const stored = () => { try { return JSON.parse(localStorage.getItem('km-arcade')) || {}; } catch { return {}; } };
  const bests = () => { const s = stored(); for (const b of hubEl.querySelectorAll('.game')) { const id = b.dataset.g, v = s[`best:${id}`]; b.querySelector('.best').textContent = v == null ? 'Not played yet' : `Best ${GAMES[id].best(v)}`; } };
  let plOut = false, plAsked = location.hash === '#play', game = null, gameId = null, gameMod = null, paused = false, ended = false, counting = 0;
  const plOpen = on => { plBtn.setAttribute('aria-expanded', on); pl.inert = !on; history.replaceState(null, '', on ? '#play' : location.pathname+location.search); };
  const playing2 = () => state === 'pl-game' || state === 'pl-still-game';
  // on a tall screen the scene frames him in the room between the Arcade's title and its games (as parts of the stage's height); elsewhere as it likes
  const plBoxSet = () => { if (!scene?.arcadeBox) return; if (!matchMedia('(max-aspect-ratio: 9/10)').matches) return scene.arcadeBox(null);
    const st = $('#stage').getBoundingClientRect(), h = $('#pl .head').getBoundingClientRect(), g = $('#pl .games').getBoundingClientRect(); scene.arcadeBox((h.bottom-st.top)/st.height, (g.top-st.top)/st.height); };
  addEventListener('resize', () => { if (state.startsWith('pl')) plBoxSet(); if (state.startsWith('ct')) ctBoxSet(); });
  // Contact me's room for him on tall screens: between its title and the frequencies, so that he is framed whole there as in Play
  const ctBoxSet = () => { if (!scene?.contactBox) return; if (!matchMedia('(max-aspect-ratio: 9/10)').matches) return scene.contactBox(null);
    const st = $('#stage').getBoundingClientRect(), h = $('#ct .head').getBoundingClientRect(), r = $('#ct .radio').getBoundingClientRect(); scene.contactBox((h.bottom-st.top)/st.height, (r.top-st.top)/st.height); };
  const arcade = () => {
    if (state === 'work' || state === 'work-still') shut(true); wkEnd();
    if (state.startsWith('ct')) { ctHome(); }
    if (state === 'falling' || state === 'away') { plAsked = true; return back(); }
    if (state === 'me-still') back();
    if (!['loop', 'still'].includes(state)) { plAsked ||= ['load', 'intro', 'rising', 'ct-down', 'pl-down'].includes(state); return; }
    plAsked = false; bests(); sound.morePlay();
    if (state === 'still') { state = 'pl-still'; plOpen(true); rest.src = file('-arcade', 'webp'); root.classList.add('pl', 'pl-away', 'pl-in', 'pl-still'); $('#pl-title').focus({preventScroll:true}); return; }
    plBoxSet(); if (!scene.arcade(true)) return; plOpen(true); state = 'pl-up'; root.classList.add('pl', 'pl-away'); sound.cue('pl-in');
  };
  const plHome = () => {
    if (playing2()) quitGame();
    if (state === 'pl-still') { state = 'still'; plOpen(false); rest.src = file('', 'webp'); root.classList.remove('pl', 'pl-away', 'pl-in', 'pl-still'); return; }
    if (state !== 'pl' && state !== 'pl-up') return; if (!scene.arcade(false)) return; plOpen(false); root.classList.remove('pl-in');
    if (!scene.pl()) { state = 'loop'; root.classList.remove('pl', 'pl-away'); return; } state = 'pl-down'; plOut = false; if (!scene.plHomeAt?.()) sound.hush('pl-in', .3);
  };
  // leaving for another part of the site at once, without the flight home
  const plLeave = () => { if (!state.startsWith('pl')) return; if (playing2()) quitGame(); const still = state.startsWith('pl-still'); if (still) rest.src = file('', 'webp'); scene?.arcadeOff?.(); plOpen(false); root.classList.remove('pl', 'pl-away', 'pl-in', 'pl-still', 'pl-game'); state = still ? 'still' : 'loop'; if (!still) go(); };
  const plReset = () => { if (playing2()) quitGame(); if (!pl.inert) plOpen(false); root.classList.remove('pl', 'pl-away', 'pl-in', 'pl-still', 'pl-game'); plAsked = false; };
  const plFollow = () => {
    if (plAsked && state === 'loop') return arcade();
    if (state === 'pl-up') { const q = scene.pl(); if (!q) return; if ((q.part === 'away' || q.part === 'in' && q.c > scene.PIN-.6) && !root.classList.contains('pl-in')) { root.classList.add('pl-in'); $('#pl-title').focus({preventScroll:true}); } if (q.part === 'away') state = 'pl'; }
    else if (state === 'pl-down') { const q = scene.pl();
      // the sound of the way home starts with it (it may wait for him to be off the screen, or to arrive), from the point it starts at
      if (q?.part === 'back' && !plOut) { plOut = true; sound.hush('pl-in', .15); sound.cue('pl-out', q.c); }
      if (!q || q.part === 'back' && q.c > 3.6 || q.part === 'undo' && q.c > .3) root.classList.remove('pl-away'); if (!q) { state = 'loop'; root.classList.remove('pl'); } }
  };

  // ---------- a game: its card of how to play, a count of three, the run, and its result ----------
  const hud = (slot, html) => { const el = hudEl[slot]; if (el && el._h !== html) { el._h = html; el.innerHTML = html; } };
  const env = id => ({canvas:pc, hud, works, calm,
    sfx:(n, o) => sound.cue(`pl-${n}`, 0, o), audio:() => sound.audio(), decode:url => sound.decode(url), duck() {},
    pause:() => pauseGame(), end:r => endGame(r)});
  // on a touch screen a game is played in landscape: full screen and turned there where the browser allows it (Android), and where it does not (an
  // iPhone held upright) the game is drawn turned a quarter round (.pl-turn in style.css), so that the phone is simply turned to play; back on leaving
  const turn = on => { if (!matchMedia('(pointer: coarse)').matches) return; root.classList.toggle('pl-turn', on);
    try { if (on) { const f = !document.fullscreenElement && root.requestFullscreen?.({navigationUI:'hide'}); Promise.resolve(f).then(() => screen.orientation?.lock?.('landscape')).catch(() => {}); }
      else { screen.orientation?.unlock?.(); if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {}); } } catch {} };
  const openGame = async id => {
    if (state !== 'pl' && state !== 'pl-still') return; turn(true); gameId = id; state = state === 'pl' ? 'pl-game' : 'pl-still-game'; root.classList.add('pl-game'); view.hidden = false; sound.cue('pick'); sound.mute(true);
    run = false; for (const k of Object.keys(hudEl)) hud(k, ''); howTo(); 
    try { gameMod = await import(`./play/${id}.js?v=1`); } catch { panel.innerHTML = '<p class="err">This game did not load. Check the connection and try again.</p><div class="acts"><button type="button" class="btn" data-a="hub">Back to Arcade</button></div>'; return; }
    if (gameId !== id) return; game?.stop(); game = gameMod.make(env(id)); game.preview?.();
  };
  const howTo = () => { const g = GAMES[gameId]; panel.hidden = false; panel.className = 'panel glass';
    const note = g.sound && !sound.audio() ? '<p class="note">Sound is off: turn it on to hear the music.</p>' : '';
    panel.innerHTML = `<p class="kick">How to play</p><h3 tabindex="-1">${g.name}</h3><p class="blurb">${g.line}</p><ul class="how">${g.how.map(([k, t]) => `<li><span class="keys">${k}</span><span>${t}</span></li>`).join('')}</ul>${note}
      <div class="acts"><button type="button" class="btn pink" data-a="start">Start ${shape === 'wide' ? KEY('Space') : ''}</button><button type="button" class="btn" data-a="hub">Back to Arcade</button></div>`;
    panel.querySelector('h3').focus({preventScroll:true}); };
  const startGame = () => { if (!game || counting) return; panel.hidden = true; ended = paused = false; let n = 3; sound.cue('pl-count');
    const tickN = () => { count.textContent = n; count.classList.remove('on'); void count.offsetWidth; count.classList.add('on'); };
    tickN(); counting = setInterval(() => { n--; if (n > 0) { tickN(); sound.cue('pl-count'); return; } clearInterval(counting); counting = 0; count.classList.remove('on'); count.textContent = ''; sound.cue('pl-go'); game.start(); pc.focus({preventScroll:true}); }, 620); };
  $('#pl .view .pause').addEventListener('click', () => pauseGame());
  const pauseGame = () => { if (!game || ended || paused || counting) return; paused = true; game.pause(); panel.hidden = false; panel.className = 'panel glass small';
    panel.innerHTML = `<p class="kick">Paused</p><h3 tabindex="-1">${GAMES[gameId].name}</h3><div class="acts col"><button type="button" class="btn pink" data-a="resume">Resume</button><button type="button" class="btn" data-a="restart">Start again</button><button type="button" class="btn" data-a="hub">Back to Arcade</button></div>`;
    panel.querySelector('[data-a=resume]').focus({preventScroll:true}); };
  const resumeGame = () => { if (!paused) return; paused = false; panel.hidden = true; game.resume(); pc.focus({preventScroll:true}); };
  const endGame = r => { ended = true; sound.cue(r.won === false ? 'pl-lose' : 'pl-win'); bests(); panel.hidden = false; panel.className = 'panel glass wide';
    const cards = r.cards?.length ? `<p class="lbl">${r.cardsLabel}</p><div class="cards">${r.cards.map(s => { const w = works.find(x => x.slug === s); return w ? `<button type="button" data-open="${s}" title="${esc(w.name)}"><img src="${w.pic}" alt="${esc(w.name)}"></button>` : ''; }).join('')}</div>` : '';
    const listen = r.listen ? `<button type="button" class="listen" data-listen="${r.listen.file}"><i>▶</i><span><b>${r.listen.title}</b><em>${r.listen.note}</em></span></button>` : '';
    const log = r.log ? `<pre class="log">${r.log}</pre>` : '', link = r.link ? `<p class="more">${r.link[0]} <a href="${r.link[2]}" target="_blank" rel="noopener">${r.link[1]}</a></p>` : '';
    panel.innerHTML = `<p class="kick">${r.title}${r.better ? '<span class="new">New best</span>' : ''}</p><p class="score">${r.big}</p><p class="lbl2">${r.label}</p>${r.grade ? `<span class="grade">${r.grade}</span>` : ''}
      <dl class="stats">${r.stats.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>${cards}${listen}${log}${link}
      <div class="acts"><button type="button" class="btn pink" data-a="again">Play again ${shape === 'wide' ? KEY('R') : ''}</button><button type="button" class="btn" data-a="hub">Back to Arcade</button><button type="button" class="btn share" data-a="share">Share score</button></div>`;
    panel._share = `${r.share || `${GAMES[gameId].name}: ${r.big}`} on krisnamughni.com`; panel._calm = performance.now()+800; panel.querySelector('[data-a=again]').focus({preventScroll:true}); };
  const quitGame = () => { turn(false); clearInterval(counting); counting = 0; count.textContent = ''; game?.stop(); game = null; gameId = null; ended = paused = false; listenStop(); sound.mute(false); view.hidden = true; panel.hidden = true; root.classList.remove('pl-game');
    if (state === 'pl-game') { state = 'pl'; go(); } else if (state === 'pl-still-game') state = 'pl-still'; bests(); };
  let listening = null; const listenStop = () => { listening?.stop(); listening = null; };
  panel.addEventListener('click', async e => { const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a; if (!e.detail && performance.now() < (panel._calm || 0)) return;
    if (b.dataset.open) { const s = b.dataset.open; plLeave(); return showItem(s); }
    if (b.dataset.listen) { if (listening) { listenStop(); b.classList.remove('on'); return; } const a2 = sound.audio(); if (!a2) return; b.classList.add('on'); try { const buf = await sound.decode(b.dataset.listen); const s = a2.ctx.createBufferSource(); s.buffer = buf; s.connect(a2.out); s.onended = () => { if (listening === s) { listening = null; b.classList.remove('on'); } }; s.start(); listening = s; } catch { b.classList.remove('on'); } return; }
    if (a === 'start') startGame(); else if (a === 'hub') { quitGame(); hubEl.querySelector(`[data-g="${gameIdLast}"]`)?.focus({preventScroll:true}); } else if (a === 'resume') resumeGame();
    else if (a === 'restart' || a === 'again') { listenStop(); game?.stop(); game = gameMod.make(env(gameId)); game.preview?.(); startGame(); }
    else if (a === 'share') { const t = panel._share; try { if (navigator.share) await navigator.share({text:t, url:location.origin+location.pathname+'#play'}); else { await navigator.clipboard.writeText(`${t} ${location.origin}${location.pathname}#play`); b.textContent = 'Copied'; } } catch {} } });
  let gameIdLast = null; hubEl.addEventListener('click', e => { const b = e.target.closest('.game'); if (b) { gameIdLast = b.dataset.g; openGame(b.dataset.g); } });
  hubEl.addEventListener('pointerover', e => { const b = e.target.closest('.game'); if (b && e.pointerType !== 'touch' && b !== hubEl._on) { hubEl._on = b; sound.cue('pl-tick'); } });
  // the keys: arrows move between the games; Space starts, R plays again, P or Escape pauses; Escape on the Arcade goes home
  hubEl.addEventListener('keydown', e => { const all = [...hubEl.querySelectorAll('.game')], i = all.indexOf(document.activeElement), d = {ArrowRight:1, ArrowDown:1, ArrowLeft:-1, ArrowUp:-1}[e.key]; if (i < 0 || !d) return; e.preventDefault(); all[(i+d+all.length)%all.length].focus(); });
  addEventListener('keydown', e => { if (!state.startsWith('pl') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (playing2()) {
      if (!panel.hidden && e.target.closest?.('.panel') && e.key !== 'Escape' && e.code !== 'Space' && e.code !== 'KeyR') return;
      if (e.key === 'Escape' || e.code === 'KeyP') { e.preventDefault(); if (paused) resumeGame(); else if (!panel.hidden && !ended) { quitGame(); } else if (ended) quitGame(); else pauseGame(); return; }
      if (e.code === 'Space' && !panel.hidden && !ended && !paused && panel.querySelector('[data-a=start]')) { e.preventDefault(); startGame(); return; }
      if (e.code === 'KeyR' && ended) { e.preventDefault(); panel.querySelector('[data-a=again]')?.click(); }
      return; }
    if (e.key === 'Escape') { plHome(); plBtn.focus({preventScroll:true}); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden && playing2()) pauseGame(); });
  // after a resize: a paused, counting or finished game drawn again as it was; behind its card, its preview
  addEventListener('resize', () => { if (!playing2() || !game) return; if (paused || counting || ended) game.redraw?.(); else if (!panel.hidden) game.preview?.(); });
  plBtn.addEventListener('click', () => { if (playing2()) { quitGame(); return; } state.startsWith('pl') && state !== 'pl-down' ? plHome() : arcade(); }); plBtn.addEventListener('pointerenter', () => sound.morePlay());
  btn.addEventListener('click', () => { if (state.startsWith('pl')) { plHome(); plBtn.focus({preventScroll:true}); } });
  // a card in a game's result opens in See my work
  const showItem = slug => { const f = shelf.find(x => x.items.some(it => it.slug === slug)); if (!f) return; work(); requestAnimationFrame(() => { openBag(f.id); const i = bag().items.findIndex(it => it.slug === slug); if (i >= 0) equip(i, slotEls()[i]); }); };

  if (calm) quit(); else { fx?.size(); enter(); }
})();
