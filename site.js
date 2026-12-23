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
    const CUES = {draw:[0, 1.6], beat:[2, 2.6], enter:[5, 10.5], words:[16, 4.5], fall:[0, 12.5, 1], home:[13, 7.5, 1], pick:[21, .7, 1], fly:[22, 1.4, 1]}, ROUND = 25.6, LEVEL = .9, BED = .42, btn = $('#sound'), Ctx = window.AudioContext || window.webkitAudioContext, now = {}; let ctx, out, cues, extra, more, space, bed, late, loading, on = false, fresh = true;
    if (!Ctx) { btn.hidden = true; return {load: async () => {}, free: async () => true, cue() {}, hush() {}, rise() {}, more() {}, away() {}, reset() {}, duck() {}}; }
    const heard = () => on && ctx?.state === 'running' && !!cues, keep = v => { try { localStorage.setItem('krisna-sound', v); } catch {} }, last = () => { try { return localStorage.getItem('krisna-sound'); } catch { return null; } };
    // fresh: the entrance has not been heard yet, so the button offers to play it again
    const show = () => { const l = on && ctx?.state === 'running'; root.classList.toggle('loud', l); btn.setAttribute('aria-pressed', l); btn.lastElementChild.textContent = l ? 'Sound on' : fresh && !calm ? 'Play with sound' : 'Sound off'; };
    const make = () => { if (ctx) return; ctx = new Ctx(); const cap = ctx.createDynamicsCompressor(); cap.threshold.value = -5; cap.knee.value = 4; cap.ratio.value = 12; cap.attack.value = .002; cap.release.value = .16; out = ctx.createGain(); out.gain.value = LEVEL; out.connect(cap).connect(ctx.destination); ctx.onstatechange = show; };
    const file = async n => { const r = await fetch(`media/${n}.mp3?v=${n === 'about' ? 5 : 4}`); if (!r.ok) throw Error(r.status); return ctx.decodeAudioData(await r.arrayBuffer()); };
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
    // everything quiet at once, for the entrance to start again: every cue, and the loop under the page (rise starts it again)
    const reset = () => { if (!ctx) return; for (const n of Object.keys(now)) hush(n, .1); late = null; if (bed) { const t = ctx.currentTime, g = bed.g.gain; g.cancelScheduledValues(t); g.setTargetAtTime(0, t, .04); bed.s.stop(t+.3); bed = null; } };
    // the loop under the page drops back while a trailer plays with its own sound, and comes back when it stops
    const duck = low => { if (!bed) return; const t = ctx.currentTime, g = bed.g.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.setTargetAtTime(low ? BED*.1 : BED, t, .2); };
    show(); return {load, free, start, stop, cue, hush, rise, away, reset, duck, more:() => { make(); fetchMore(); }};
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
  const file = (n, ext) => `media/${shape}${n}.${ext}?v=${n ? 4 : 5}`; // the still pictures
  // the words; a wireframe that does not match its letters (say, the font did not load) is left out
  const words = () => { if (root.classList.contains('open')) return; for (const m of document.querySelectorAll('.mesh')) { const h = m.parentElement; if (getComputedStyle(m).display !== 'none' && Math.abs(h.offsetWidth/parseFloat(getComputedStyle(h).fontSize)-m.viewBox.baseVal.width/1000) > .04) m.remove(); } root.classList.add('open'); if (state === 'intro') sound.cue('words'); };
  const quit = () => { run = false; state = 'still'; float(false); live = rest; rest.src = file('', 'webp'); rest.classList.add('on'); canvas.classList.remove('on'); root.classList.add('start'); words(); if (asked) setTimeout(() => about(), 0); else if (wanted) setTimeout(() => work(), 0); else if (ctAsked) setTimeout(() => contact(), 0); };
  // the drawing: its size in CSS pixels, in the shape the scene is framed for, and pixels per CSS pixel, at most about two million pixels in all
  const fit = () => { const a = shape === 'wide' ? 16/9 : 9/16, w = Math.max(innerWidth, stage.offsetHeight*a), h = w/a; return [Math.round(w), Math.round(h), Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(2.1e6/(w*h)))*quality]; };
  // a slow device draws fewer pixels: after each second that averages under 40 pictures a second, a fifth fewer per side, down to half
  const pace = dt => { slow.push(dt); if (slow.length < 60) return; const avg = slow.reduce((a, b) => a+b)/slow.length; slow = []; if (avg > 1/40 && quality > .55) { quality *= .8; scene.size(...fit()); } };
  const tick = t => { if (!run) return; const dt = last == null ? 0 : Math.min(.05, Math.max(0, (t-last)/1000)); last = t; scene.tick(dt); if (state !== 'intro') pace(dt); watch(); requestAnimationFrame(tick); };
  // the clock starts on the first picture: a picture that follows a long draw (the first one makes all the shaders) can carry a time stamp from before it was asked for
  const go = () => { if (run || !scene || document.hidden) return; run = true; last = null; requestAnimationFrame(tick); };
  // the scene, its avatar and its card pictures; the curl is drawn as they arrive
  let ready; const bring = () => ready ??= (async () => { if (fx) canvas.dataset.keep = ''; await import('./studio/js/scene.js'); scene = window.studio; await scene.live(...fit(), n => arrived = Math.max(arrived, n*.9)); scene.skin($('#skin')); float(true); })();
  const enter = async () => {
    const line = drawn(), cues = sound.load(); try { await bring(); await Promise.race([cues, wait(4000)]); arrived = 1; } catch { return quit(); }
    await line; await ask(); if (state !== 'load') return; root.classList.add('whole'); sound.cue('beat'); await wait(420); if (state !== 'load') return;
    try { scene.draw(); } catch { return quit(); }
    state = 'intro'; canvas.classList.add('on'); root.classList.add('start'); sound.cue('enter'); sound.rise(2.8, 5, 0); go();
  };
  // each picture: the entrance's moments, then the portrait loop, and the moments of the about part
  const watch = () => { const u = scene.time+scene.INTRO; if (state === 'intro') { aim(u); if (u >= WORDS) words(); if (u >= scene.INTRO) settle(); } else { follow(); ctFollow(); } };
  let settle = () => { state = 'loop'; pan = REST; aim(99); words(); };
  // the whole entrance once more, from the empty screen
  const replay = () => { shut(true); ctReset(); state = 'load'; run = false; asked = later = false; sound.reset(); gather(null, true); root.classList.add('cut'); root.classList.remove('start', 'open', 'whole', 'me', 'me-in', 'aside'); open(false); canvas.classList.remove('on'); pan = .5; stage.style.setProperty('--pan', '50%'); void stage.offsetWidth; root.classList.remove('cut'); scene.play(); enter(); };
  // the heart in the header: everything again from the loading screen, in the page (a modified click still opens the link)
  $('header .dot').addEventListener('click', e => { if (calm || !scene || state === 'load' || state === 'still' || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); scrollTo(0, 0); replay(); });
  const skip = e => { if (state !== 'intro' || scene.time+scene.INTRO >= SETTLED || e.target.closest?.('a, button')) return; scene.skip(SETTLED-scene.INTRO-scene.time); sound.hush('enter', .6); sound.rise(0, 3); }; addEventListener('pointerdown', skip); addEventListener('keydown', skip);
  let rs; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => { fx?.size(); const k = kind(), turned = k !== shape; shape = k; if (scene) scene.size(...fit()); if (state === 'work') requestAnimationFrame(() => scene.work(true, dirs())); if (!turned) return; if (state === 'me-still') rest.src = file('-about', 'webp'); else if (state === 'still') rest.src = file('', 'webp'); }, 200); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) run = false; else if (['intro', 'loop', 'falling', 'away', 'rising', 'work', 'ct-up', 'ct', 'ct-down'].includes(state)) go(); });

  // ---------- about me: the cards burst, he falls on his back, steadies himself, turns into a mesh through a portal, it closes and opens again above him, and he rises whole through it to swim among the windows of his life ----------
  // Seconds into the about part (studio/js/scene.js): the words come in at TEXT, once he is whole again past the portal; on the way back the cards are whole again at HOME.
  // The scene starts each part from wherever it is, at once. Back during the fall closes the text at once, and he turns back as soon as he swims.
  const TEXT = 8.6, HOME = 5, me = $('#me'), btn = $('#about'), opener = $('#me-open'); let asked = location.hash === '#about', later = false;
  const open = on => { btn.setAttribute('aria-expanded', on); opener.setAttribute('aria-expanded', on); me.inert = !on; history.replaceState(null, '', on ? '#about' : location.pathname+location.search); };
  const about = () => {
    if (!['loop', 'still'].includes(state)) { asked = state === 'load' || state === 'intro'; return; } asked = false; open(true);
    if (state === 'still') { state = 'me-still'; rest.src = file('-about', 'webp'); root.classList.add('me', 'me-in'); $('#me-title').focus({preventScroll:true}); return; }
    if (!scene.fall()) return; state = 'falling'; later = false; root.classList.add('me', 'aside'); sound.more(); sound.cue('fall'); sound.away('fall');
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
    if (state === 'falling') { if (A?.k >= TEXT && !later && !root.classList.contains('me-in')) { root.classList.add('me-in'); $('#me-title').focus({preventScroll:true}); } if (A?.part === 'away') { state = 'away'; if (later) up(); } }
    else if (state === 'rising') { if (A?.part === 'back' && A.k >= HOME) root.classList.remove('me'); if (!A) { state = 'loop'; root.classList.remove('me'); } }
  };
  // About me beside See my work opens it; the home icon in the header or Escape closes it; a link to #about opens it once the entrance is over
  for (const b of [btn, opener]) { b.addEventListener('click', () => ['falling', 'away', 'me-still'].includes(state) ? back() : about()); b.addEventListener('pointerenter', () => sound.more()); }
  addEventListener('keydown', e => { if (e.key !== 'Escape' || !['falling', 'away', 'me-still'].includes(state)) return; if (band) return gather(null); back(); opener.focus({preventScroll:true}); });
  const after = settle; settle = () => { after(); if (asked) about(); else setTimeout(() => sound.more(), 1800); };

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
  const GO = {next:'m9 5 7 7-7 7', out:'M14 5h5v5M19 5l-8 8M18 14v5H5V6h5', shut:'M6 6l12 12M18 6 6 18', pin:'M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Zm0-8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z', play:'M8 5.5v13l10.5-6.5z', lock:'M7 11V8a5 5 0 0 1 10 0v3M6 11h12v9H6z'};
  // the rarities: a game out on Steam is legendary, one still to come is locked, a business is rare; what I made myself (epic) shows no rarity
  const TIER = {gold:['Legendary', 'on Steam'], epic:null, rare:['Rare', 'a business'], soon:['Coming soon', 'not out yet']};
  const tier = (f, it) => f.id === 'game' ? (it.soon ? 'soon' : 'gold') : f.id === 'biz' ? 'rare' : 'epic';
  const pic = (it, big) => it.cover ? `<span class="pic cover ${it.cover}">${esc(it.name)}</span>` : `<img class="pic" src="work/${it.slug}${big ? '' : '-s'}.webp" alt="" loading="lazy" decoding="async">`;
  const bag = () => shelf.find(f => f.id === here), named = f => f.short || f.name;
  inv.querySelector('.n').textContent = `${shelf.reduce((n, f) => n+f.items.length, 0)} items`;
  bags.innerHTML = shelf.map(f => `<button type="button" role="tab" data-f="${f.id}" aria-controls="inv-slots" aria-label="${esc(f.name)}, ${f.items.length} ${f.unit}"><span>${esc(named(f))}</span><em>${f.items.length}</em></button>`).join('');
  const pouches = [...bags.children];
  // a bag's items as a list, each with its picture, name, what it is and its rarity, under the name of its kind where the bag has kinds (group), and the
  // rarities this bag has. Its projects float round him as cards too, the equipped one brought forward (scene.bag, scene.focus)
  const fillBag = () => { const f = bag(); if (state === 'work') scene.bag?.(f.id, f.items.map(it => ({slug:it.slug, name:it.name, pic:`work/${it.slug}.webp`})), named(f));
    for (const b of pouches) { const on = b.dataset.f === here; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; }
    slots.innerHTML = f.items.map((it, i) => { const t = tier(f, it), head = it.group && it.group !== f.items[i-1]?.group ? `<p class="grp">${esc(it.group)}</p>` : ''; return `${head}<button type="button" class="slot ${t}" data-i="${i}" style="--i:${i}" tabindex="${i ? -1 : 0}" aria-pressed="${held?.f === here && held.i === i}" aria-label="${esc(it.name)}${TIER[t] ? `, ${TIER[t][0]}` : ''}"><span class="th"><img src="work/${it.slug}-s.webp" alt="" loading="lazy" decoding="async">${t === 'soon' ? icon(GO.lock) : ''}</span><span class="tx"><b>${esc(it.name)}</b><em>${esc(it.meta)}</em></span>${TIER[t] ? '<i aria-hidden="true"></i>' : ''}</button>`; }).join('');
    inv.querySelector('.legend').innerHTML = [...new Set(f.items.map(it => tier(f, it)))].filter(t => TIER[t]).map(t => `<span class="${t}"><i></i>${TIER[t][0]} · ${TIER[t][1]}</span>`).join(''); };
  const slotEls = () => [...slots.querySelectorAll('.slot')];
  const openBag = (id, focus) => { if (!id || id === here && slotEls().length) return; here = id; fillBag(); sound.cue('pick'); if (focus) pouches.find(b => b.dataset.f === id).focus(); };
  // an item's card: its rarity, name and maker, its picture (a game: its trailer, played from Steam, and its screenshots), what it is, where it is, and the way to it
  const TRAIL = 'https://video.akamai.steamstatic.com/store_trailers/';
  const media = (it, k) => { if (!it.steam) return `<div class="media">${pic(it, true)}</div>`;
    const s = it.steam, shot = n => `work/steam/${it.slug}-${n}`;
    return `<div class="media">${k ? `<img src="${shot(k)}.webp" alt="Screenshot ${k} of ${esc(it.name)}">` : `<img src="${shot(1)}.webp" alt=""><button type="button" class="go" aria-label="Play the trailer of ${esc(it.name)}"><span>${icon(GO.play)}Play trailer</span></button>`}</div>
      <div class="strip"><button type="button" class="sl" data-go="-1" aria-label="Earlier pictures" hidden>${icon('m15 5-7 7 7 7')}</button><div class="shots" role="group" aria-label="Trailer and screenshots"><button type="button" data-k="0" aria-pressed="${!k}" aria-label="Trailer"><img src="${shot(1)}s.webp" alt="">${icon(GO.play)}</button>${Array.from({length:s.shots}, (_, j) => `<button type="button" data-k="${j+1}" aria-pressed="${k === j+1}" aria-label="Screenshot ${j+1}"><img src="${shot(j+1)}s.webp" alt="" loading="lazy" decoding="async"></button>`).join('')}</div><button type="button" class="sl" data-go="1" aria-label="More pictures" hidden>${icon(GO.next)}</button></div>`; };
  const spread = (f, i, k = 0) => { const it = f.items[i], t = tier(f, it), n = f.items.length, nx = f.items[(i+1)%n];
    sheetEl.innerHTML = `<div class="top">${TIER[t] ? `<span class="tier ${t}"><i></i>${TIER[t][0]} · ${TIER[t][1]}</span>` : '<span></span>'}<button type="button" class="x" aria-label="Put ${esc(it.name)} away">${icon(GO.shut)}</button></div>
      <h3 tabindex="-1">${esc(it.name)}</h3><p class="meta">${esc(it.meta)}</p>${media(it, k)}
      <ul class="chips">${it.chips.map(c => `<li>${esc(c)}</li>`).join('')}${it.role ? `<li class="role">${esc(it.role)}</li>` : ''}</ul>
      <p class="desc">${esc(it.desc)}</p>${it.about ? `<h4>About the work</h4><p class="about">${esc(it.about)}</p>` : ''}
      ${it.places ? `<h4>${it.places.length > 1 ? 'Where to find it' : 'Where'}</h4><ul class="places">${it.places.map(([p, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${icon(GO.pin)}${esc(p)}</a></li>`).join('')}</ul>` : ''}
      <div class="acts">${it.link ? `<a href="${esc(it.link[1])}" target="_blank" rel="noopener">${esc(it.link[0])}<i>${icon(GO.out)}</i></a>` : ''}${n > 1 ? `<button type="button" class="next" aria-label="Next: ${esc(nx.name)}">Next${icon(GO.next)}</button>` : ''}</div>`; };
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
  // card is open in the middle of the room between the inventory and the card
  // (the card's width is read from its style even while it is hidden); reach: the point beside the card he touches when the item's floating card is not there
  const room = () => { const w = wk.getBoundingClientRect(), iv = inv.getBoundingClientRect(), x0 = iv.right-w.left, m = iv.left-w.left, cw = parseFloat(getComputedStyle(sheetEl).width) || w.width*.4, x1 = w.width-m-cw;
    return {cx:(x0+x1)/2, free:(w.width/2+(x0+w.width-m)/2)/2, reach:[x1-Math.min(70, (x1-x0)*.15), w.height*.46]}; };
  const stand = () => { if (state !== 'work') return; if (shape !== 'wide') return scene.stand?.(0); const L = room(); scene.stand?.(drawn2(held ? L.cx : L.free, 0)[0]); };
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
  // the inventory comes and goes: the name and the skills leave, the cards fly into the bags, and the inventory comes in as they arrive
  const work = () => { if (!['loop', 'still'].includes(state)) { wanted = state === 'load' || state === 'intro'; return; } wanted = false;
    state = state === 'still' ? 'work-still' : 'work'; wk.inert = false; seer.setAttribute('aria-expanded', true); history.replaceState(null, '', '#work'); root.classList.add('work'); sound.more(); fillBag();
    if (state === 'work') { requestAnimationFrame(() => { scene.work(true, dirs()); stand(); if (shape !== 'wide') scene.peek?.(true); }); sound.cue('fly'); } requestAnimationFrame(() => root.classList.add('work-in'));
    setTimeout(() => slots.querySelector('.slot')?.focus({preventScroll:true}), 650); };
  const shut = quick => { if (state !== 'work' && state !== 'work-still') return; unequip(); wk.inert = true; seer.setAttribute('aria-expanded', false); root.classList.remove('work', 'work-in'); if (!quick) history.replaceState(null, '', location.pathname+location.search);
    if (state === 'work') { scene.work(false); scene.bag?.(null); scene.stand?.(0); scene.peek?.(false); if (!quick) sound.cue('fly'); } state = state === 'work' ? 'loop' : 'still'; };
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
    if (e.key === 'Escape') { if (held) unequip(); else { shut(); seer.focus({preventScroll:true}); } return; }
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, textarea')) return; const d = {q:-1, e:1, '[':-1, ']':1}[e.key.toLowerCase()]; if (!d) return;
    const i = pouches.findIndex(b => b.dataset.f === here); openBag(pouches[(i+d+pouches.length)%pouches.length].dataset.f); slots.querySelector('.slot')?.focus({preventScroll:true}); });
  const before = settle; settle = () => { before(); if (wanted) work(); };

  // ---------- contact me: the curl on his head sends a signal, he shoots up out of the city into the night sky and floats beside the frequencies (studio/js/scene.js);
  // he reaches for the frequency under the pointer, and a message folds into a paper plane that he throws to the signal tower as the visitor's email app opens with it ----------
  const ct = $('#ct'), ctBtn = $('#contact'), freq = $('#ct .freq'), form = $('#ct .msg'), say = $('#ct .say'), toast = $('#ct .toast'), beam = $('#ct .beam'), plane = $('#ct svg.plane'), writer = $('#ct .write'), MAIL = 'krisnamughni24@gmail.com';
  let ctAsked = location.hash === '#contact', flew = false, sayEnd = 0, aimAt = null;
  const ctOpen = on => { ctBtn.setAttribute('aria-expanded', on); ct.inert = !on; history.replaceState(null, '', on ? '#contact' : location.pathname+location.search); };
  // the drawing's -1..1 to the stage's CSS pixels and back, and an element's box on the stage
  const css = p => { const v = look(); return [v.ox+(p[0]+1)/2*v.dw, v.oy+(1-p[1])/2*v.dh]; }, toNdc = (x, y) => { const v = look(); return [(x-v.ox)/v.dw*2-1, 1-(y-v.oy)/v.dh*2]; };
  const spot = el => { const r = el.getBoundingClientRect(), s = stage.getBoundingClientRect(); return {l:r.left-s.left, t:r.top-s.top, w:r.width, h:r.height}; };
  // what he says: a bubble by his head while his mouth moves
  const talk = (text, sec = 4.2) => { say.textContent = text; say.classList.add('on'); sayEnd = performance.now()+sec*1000; if (state === 'ct') scene.say(text, Math.min(sec, .6+text.length*.058)); };
  const page = msg => { freq.hidden = msg; form.hidden = !msg; form.classList.remove('fold'); form.querySelector('.err').textContent = ''; };
  const contact = () => {
    if (state === 'work' || state === 'work-still') shut(true);
    if (state === 'falling' || state === 'away') { ctAsked = true; return back(); }
    if (state === 'me-still') back();
    if (!['loop', 'still'].includes(state)) { ctAsked ||= ['load', 'intro', 'rising'].includes(state); return; }
    ctAsked = false; page(false); root.classList.remove('ctx');
    if (state === 'still') { state = 'ct-still'; ctOpen(true); rest.src = file('-contact', 'webp'); root.classList.add('ct', 'ct-away', 'ct-in'); $('#ct-title').focus({preventScroll:true}); return; }
    if (!scene.contact(true)) return; ctOpen(true); state = 'ct-up'; flew = false; root.classList.add('ct', 'ct-away'); sound.more(); sound.cue('pick');
  };
  const ctHome = () => {
    if (state === 'ct-still') { state = 'still'; ctOpen(false); root.classList.remove('ct', 'ct-away', 'ct-in'); rest.src = file('', 'webp'); return; }
    if (state !== 'ct' && state !== 'ct-up') return; point(null); say.classList.remove('on'); toast.classList.remove('on'); if (!scene.contact(false)) return; ctOpen(false); root.classList.remove('ct-in');
    if (!scene.ct()) { state = 'loop'; root.classList.remove('ct', 'ct-away'); return; } state = 'ct-down'; sound.cue('fly');
  };
  // the heart in the header plays everything again: contact closes at once
  const ctReset = () => { if (!ct.inert) ctOpen(false); aimAt = null; beam.classList.remove('on'); say.classList.remove('on'); toast.classList.remove('on'); root.classList.remove('ct', 'ct-away', 'ct-in', 'ctx'); ctAsked = false; };
  // each picture: the way up and down, the bubble by his head and the line from his hand to the frequency he reaches for
  const ctFollow = () => {
    if (ctAsked && state === 'loop') return contact();
    if (state === 'ct-up') { const q = scene.ct(); if (!q) return; if (q.part !== 'sig' && !flew) { flew = true; sound.cue('fly'); }
      if ((q.part === 'sky' || q.part === 'up' && q.c > scene.RISE-.6) && !root.classList.contains('ct-in')) { root.classList.add('ct-in'); $('#ct-title').focus({preventScroll:true}); }
      if (q.part === 'sky') { state = 'ct'; talk(shape === 'wide' ? 'Hi! Pick a frequency, or send me a message.' : 'Hi! Tap a frequency, or send me a message.'); } }
    else if (state === 'ct-down') { const q = scene.ct(); if (!q || q.up < .3) root.classList.remove('ct-away'); if (!q) { state = 'loop'; root.classList.replace('ct', 'ctx'); setTimeout(() => root.classList.remove('ctx'), 2100); } }
    if (state !== 'ct') return;
    if (say.classList.contains('on')) { if (performance.now() > sayEnd) say.classList.remove('on'); const hd = scene.headAt(); if (hd) { const [x, y] = css(hd); say.style.setProperty('--sx', `${Math.round(x)}px`); say.style.setProperty('--sl', `${Math.round(x)}px`); say.style.setProperty('--sy', `${Math.round(y-say.offsetHeight)}px`); } }
    const h = aimAt && scene.hands(), s = h?.aim?.side; beam.classList.toggle('on', !!s && scene.touching() > .25);
    if (s) { const [hx, hy] = css([h[s].x, h[s].y]), b = spot(aimAt), tx = b.l+6, ty = b.t+b.h/2, mx = (hx+tx)/2, my = Math.min(hy, ty)-50; beam.firstChild.setAttribute('d', `M${hx.toFixed(1)} ${hy.toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)}`); beam.lastChild.setAttribute('cx', tx); beam.lastChild.setAttribute('cy', ty); }
  };
  // a frequency under the pointer (or the keys): it lights up, he reaches for it and looks at it
  const point = el => { if (el === aimAt) return; aimAt?.classList.remove('on'); aimAt = el; if (!el) { beam.classList.remove('on'); if (state === 'ct') { scene.point(null); scene.lookAt(null); } return; }
    el.classList.add('on'); if (state !== 'ct' || calm) return; const b = spot(el), p = toNdc(b.l+24, b.t+b.h/2); scene.point(p); scene.lookAt(p); };
  ct.addEventListener('pointerover', e => { const c = e.target.closest('.ch'); if (c && e.pointerType !== 'touch' && c !== aimAt) { point(c); sound.cue('pick'); } });
  ct.addEventListener('pointerout', e => { const c = e.target.closest('.ch'); if (c && !c.contains(e.relatedTarget)) point(null); });
  ct.addEventListener('focusin', e => { const c = e.target.closest('.ch'); if (c) point(c); }); ct.addEventListener('focusout', e => { if (e.target.closest('.ch')) point(null); });
  ct.querySelector('.copy').addEventListener('click', async e => { const b = e.currentTarget; let ok = false; try { await navigator.clipboard.writeText(MAIL); ok = true; } catch { const t = document.createElement('textarea'); t.value = MAIL; document.body.append(t); t.select(); try { ok = document.execCommand('copy'); } catch {} t.remove(); }
    b.textContent = ok ? 'Copied' : 'Select it'; b.classList.add('done'); sound.cue('pick'); setTimeout(() => { b.textContent = 'Copy'; b.classList.remove('done'); }, 1800); });
  writer.addEventListener('click', () => { point(null); page(true); talk('What would you like to talk about?'); sound.cue('pick'); setTimeout(() => form.elements.body.focus({preventScroll:true}), 60); });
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
    const done = () => { if (state !== was) return; page(false); form.reset(); toast.textContent = 'Your email app is open with your message. Send it from there.'; toast.classList.add('on'); setTimeout(() => toast.classList.remove('on'), 5600); if (shape === 'wide') talk('Thank you! I will get back to you soon.', 3.6); writer.focus({preventScroll:true}); };
    const tw = state === 'ct' && !calm ? scene.tower() : null; if (!tw) return setTimeout(done, 480);
    scene.lookAt(tw); scene.point(tw);
    setTimeout(() => { if (state !== 'ct') return; const h = scene.hands(), s = h.aim?.side || 'L', [hx, hy] = css([h[s].x, h[s].y]), [tx, ty] = css(scene.tower() ?? tw), mx = (hx+tx)/2, my = Math.min(hy, ty)-110; scene.point(null);
      const at = k => [(1-k)**2*hx+2*(1-k)*k*mx+k*k*tx, (1-k)**2*hy+2*(1-k)*k*my+k*k*ty], keys = Array.from({length:13}, (_, i) => { const k = i/12, [x, y] = at(k), [x2, y2] = at(Math.min(1, k+.02)), [x1, y1] = at(Math.max(0, k-.02)), a = Math.atan2(y2-y1, x2-x1)*180/Math.PI+43;
        return {transform:`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${a.toFixed(1)}deg) scale(${(1-k*.7).toFixed(3)})`, opacity:k < .92 ? 1 : 0}; });
      plane.animate(keys, {duration:1150, easing:'cubic-bezier(.35,.1,.45,1)'}).finished.then(() => { if (state === 'ct') { scene.flash(); scene.lookAt(null); } sound.cue('pick'); done(); }, done); }, 540); };
  ctBtn.addEventListener('click', () => state.startsWith('ct') ? ctHome() : contact()); ctBtn.addEventListener('pointerenter', () => sound.more());
  btn.addEventListener('click', () => { if (state.startsWith('ct')) { ctHome(); ctBtn.focus({preventScroll:true}); } });
  addEventListener('keydown', e => { if (e.key !== 'Escape' || !['ct', 'ct-up', 'ct-still'].includes(state)) return; if (!form.hidden) { page(false); if (state === 'ct') scene.lookAt(null); writer.focus({preventScroll:true}); return; } ctHome(); ctBtn.focus({preventScroll:true}); });
  addEventListener('resize', () => point(null));

  if (calm) quit(); else { fx?.size(); enter(); }
})();
