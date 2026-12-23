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
    if (!Ctx) { btn.hidden = true; return {load: async () => {}, free: async () => true, cue() {}, hush() {}, rise() {}, more() {}, away() {}, reset() {}}; }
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
    show(); return {load, free, start, stop, cue, hush, rise, away, reset, more:() => { make(); fetchMore(); }};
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
  const quit = () => { run = false; state = 'still'; float(false); live = rest; rest.src = file('', 'webp'); rest.classList.add('on'); canvas.classList.remove('on'); root.classList.add('start'); words(); if (asked) setTimeout(() => about(), 0); else if (wanted) setTimeout(() => work(), 0); };
  // the drawing: its size in CSS pixels, in the shape the scene is framed for, and pixels per CSS pixel, at most about two million pixels in all
  const fit = () => { const a = shape === 'wide' ? 16/9 : 9/16, w = Math.max(innerWidth, stage.offsetHeight*a), h = w/a; return [Math.round(w), Math.round(h), Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(2.1e6/(w*h)))*quality]; };
  // a slow device draws fewer pixels: after each second that averages under 40 pictures a second, a fifth fewer per side, down to half
  const pace = dt => { slow.push(dt); if (slow.length < 60) return; const avg = slow.reduce((a, b) => a+b)/slow.length; slow = []; if (avg > 1/40 && quality > .55) { quality *= .8; scene.size(...fit()); } };
  const tick = t => { if (!run) return; const dt = last == null ? 0 : Math.min(.05, Math.max(0, (t-last)/1000)); last = t; scene.tick(dt); if (state !== 'intro') pace(dt); watch(); requestAnimationFrame(tick); };
  // the clock starts on the first picture: a picture that follows a long draw (the first one makes all the shaders) can carry a time stamp from before it was asked for
  const go = () => { if (run || !scene || document.hidden) return; run = true; last = null; requestAnimationFrame(tick); };
  // the scene, its avatar and its card pictures; the curl is drawn as they arrive
  let ready; const bring = () => ready ??= (async () => { if (fx) canvas.dataset.keep = ''; await import('./studio/js/scene.js'); scene = window.studio; await scene.live(...fit(), n => arrived = Math.max(arrived, n*.9)); scene.skin($('#skin')); await scene.windows(entries()).then(() => float(true), () => {}); })();
  const enter = async () => {
    const line = drawn(), cues = sound.load(); try { await bring(); await Promise.race([cues, wait(4000)]); arrived = 1; } catch { return quit(); }
    await line; await ask(); if (state !== 'load') return; root.classList.add('whole'); sound.cue('beat'); await wait(420); if (state !== 'load') return;
    try { scene.draw(); } catch { return quit(); }
    state = 'intro'; canvas.classList.add('on'); root.classList.add('start'); sound.cue('enter'); sound.rise(2.8, 5, 0); go();
  };
  // each picture: the entrance's moments, then the portrait loop, and the moments of the about part
  const watch = () => { const u = scene.time+scene.INTRO; if (state === 'intro') { aim(u); if (u >= WORDS) words(); if (u >= scene.INTRO) settle(); } else { follow(); touched(); } };
  let settle = () => { state = 'loop'; pan = REST; aim(99); words(); };
  // the whole entrance once more, from the empty screen
  const replay = () => { shut(true); state = 'load'; run = false; asked = later = false; sound.reset(); gather(null, true); root.classList.add('cut'); root.classList.remove('start', 'open', 'whole', 'me', 'me-in', 'aside'); open(false); canvas.classList.remove('on'); pan = .5; stage.style.setProperty('--pan', '50%'); void stage.offsetWidth; root.classList.remove('cut'); scene.play(); enter(); };
  // the heart in the header: everything again from the loading screen, in the page (a modified click still opens the link)
  $('header .dot').addEventListener('click', e => { if (calm || !scene || state === 'load' || state === 'still' || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); scrollTo(0, 0); replay(); });
  const skip = e => { if (state !== 'intro' || scene.time+scene.INTRO >= SETTLED || e.target.closest?.('a, button')) return; scene.skip(SETTLED-scene.INTRO-scene.time); sound.hush('enter', .6); sound.rise(0, 3); }; addEventListener('pointerdown', skip); addEventListener('keydown', skip);
  let rs; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => { fx?.size(); const k = kind(), turned = k !== shape; shape = k; if (scene) scene.size(...fit()); if (state === 'work') requestAnimationFrame(() => scene.work(true, dirs())); if (!turned) return; if (state === 'me-still') rest.src = file('-about', 'webp'); else if (state === 'still') rest.src = file('', 'webp'); }, 200); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) run = false; else if (['intro', 'loop', 'falling', 'away', 'rising', 'work'].includes(state)) go(); });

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

  // ---------- about me, live: four windows float round him, one for each part of his life (a band: the id of its card); pick one and it becomes the glass title of a table
  // of what is in it, or grab one and throw it ----------
  // what each window says, from the cards: its name, its icon, how many things are in it and the first of them
  const entries = () => {
    const doc = (svg, w, h, ink) => { const c = svg.cloneNode(true); c.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); c.setAttribute('width', w); c.setAttribute('height', h); c.removeAttribute('class');
      for (const n of c.querySelectorAll('.s')) { n.removeAttribute('class'); for (const [k, v] of Object.entries({fill:'none', stroke:ink, 'stroke-width':2, 'stroke-linecap':'round', 'stroke-linejoin':'round'})) n.setAttribute(k, v); } return new XMLSerializer().serializeToString(c); };
    const out = [];
    for (const card of me.querySelectorAll('.card')) {
      const label = card.querySelector('h3').textContent.trim(), band = card.id;
      if (card.id === 'speaks') { const icon = doc(card.querySelector('h3 svg'), 96, 96, '#F4F4F5'); out.push({band, label, icon, langs:[...card.querySelectorAll('.langs li')].map(li => ({flag:doc(li.querySelector('svg'), 120, 80), name:li.textContent.trim()}))}); out.push({band, label:card.querySelector('h4').textContent.trim(), icon, chips:[...card.querySelectorAll('.skills li')].map(li => li.textContent.trim())}); continue; }
      for (const li of card.querySelectorAll('li')) out.push({band, label, title:li.querySelector('b').textContent.trim(), sub:li.querySelector('span').textContent.trim(), year:li.querySelector('em').textContent.trim(), icon:doc(li.querySelector('svg'), 96, 96, card.id === 'now' ? '#FF3D7F' : '#F4F4F5'), hot:card.id === 'now'});
    }
    return [...me.querySelectorAll('.card')].map(card => { const mine = out.filter(it => it.band === card.id); return {band:card.id, cover:true, label:card.querySelector('h3').textContent.trim(), icon:doc(card.querySelector('h3 svg'), 96, 96, card.id === 'now' ? '#FF3D7F' : '#F4F4F5'), hot:card.id === 'now', count:tbCount(card), peek:mine.flatMap(it => it.langs ? it.langs.map(l => l.name) : [it.title ?? it.label])}; });
  };
  const float = on => { root.classList.toggle('float', on); for (const b of tabs) if (on) { b.removeAttribute('aria-current'); b.setAttribute('aria-pressed', 'false'); } else { b.removeAttribute('aria-pressed'); } if (!on) tabs[0]?.setAttribute('aria-current', 'true'); };
  let band = null, press = null;
  // open one band (null closes it); quiet and at once when the way back does it
  const gather = (b, hush) => { if (b === band) return; band = b; scene?.gather(b); for (const t of tabs) t.setAttribute('aria-pressed', t.getAttribute('aria-controls') === b); tbOpen(b, hush); if (b && !hush) sound.cue('fly'); };
  // the table of a band: the band's window flies from where it rests to be the glass title (its name, icon, how many, and a close button), and what is in it comes
  // in below as plain text, a row at a time: role, where and years (on phones where goes under the role); languages with their flags, then the skills.
  // Closing sends the title back to the window, which comes back as it goes. He looks at the title while it is open.
  const tbl = $('#me .table'), tbCap = tbl.querySelector('.gl'), tbHeads = [...tbl.querySelectorAll('th')], tbRows = tbl.querySelector('tbody'), TB_HEADS = {studied:['Study', 'Where', 'Years'], speaks:['Language', '', '']};
  const tbCount = card => card.querySelectorAll(card.id === 'speaks' ? '.langs li' : 'li').length;
  const tbFill = b => { const card = $('#'+b), t = q => q.textContent.trim(); tbl.classList.toggle('now', b === 'now'); tbCap.querySelector('.ic').innerHTML = card.querySelector('h3 svg').outerHTML; tbCap.querySelector('h3').textContent = t(card.querySelector('h3')); tbCap.querySelector('u').textContent = tbCount(card);
    tbCap.querySelector('.x').setAttribute('aria-label', `Close ${t(card.querySelector('h3'))}`); (TB_HEADS[b] ?? ['Role', 'Where', 'Years']).forEach((h, i) => tbHeads[i].textContent = h);
    tbRows.innerHTML = b === 'speaks' ? [...card.querySelectorAll('.langs li')].map(li => `<tr><td class="r" colspan="3">${li.querySelector('svg').outerHTML}${esc(t(li))}</td></tr>`).join('')+`<tr><td class="r">${esc(t(card.querySelector('h4')))}</td><td class="w all" colspan="2">${[...card.querySelectorAll('.skills li')].map(li => esc(t(li))).join(', ')}</td></tr>`
      : [...card.querySelectorAll('li')].map(li => `<tr><td class="r">${esc(t(li.querySelector('b')))}<span>${esc(t(li.querySelector('span')))}</span></td><td class="w">${esc(t(li.querySelector('span')))}</td><td class="y">${esc(t(li.querySelector('em')))}</td></tr>`).join('');
    [...tbRows.children].forEach((r, i) => r.style.setProperty('--i', i)); };
  // the title from (or back to) a window at rest: {x, y, w} on the stage
  const tbFly = (from, home) => { const r = tbCap.getBoundingClientRect(), st = stage.getBoundingClientRect(), far = `translate(${Math.round(st.left+from.x-r.left-r.width/2)}px,${Math.round(st.top+from.y-r.top-r.height/2)}px) scale(${(from.w/r.width).toFixed(3)})`;
    tbCap.style.transition = 'none'; tbCap.style.transform = home ? 'none' : far; tbCap.style.opacity = home ? 1 : .85; void tbCap.offsetWidth;
    tbCap.style.transition = `transform ${home ? .42 : .62}s cubic-bezier(.2,.8,.2,1),opacity ${home ? .42 : .3}s`; tbCap.style.transform = home ? far : 'none'; tbCap.style.opacity = home ? 0 : 1; };
  let tbWait = 0;
  const tbOpen = (b, hush) => { clearTimeout(tbWait); const was = !tbl.hidden;
    if (!b) { scene?.glance(null); root.classList.remove('picked'); tbl.classList.remove('on'); if (!was) return; const from = !hush && !calm && scene?.rest(tbl.dataset.b); if (!from) { tbl.hidden = true; return; } tbFly(from, true); tbWait = setTimeout(() => { tbl.hidden = true; tbCap.style.cssText = ''; }, 440); return; }
    tbFill(b); tbl.dataset.b = b; tbl.hidden = false; tbCap.style.cssText = ''; root.classList.add('picked'); tbl.classList.remove('on'); void tbl.offsetWidth; tbl.classList.add('on');
    const c = tbCap.getBoundingClientRect(), from = !hush && !calm && scene?.rest(b); scene?.glance(drawn2(c.left+c.width/2, c.top+c.height/2)); if (from) tbFly(from); };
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

  // ---------- see my work: the cards fly into four folders on a desktop; he floats to the one picked, touches it, floats back, and it opens as a window over him ----------
  // The folders and what is in them come from work.js. The scene (studio/js/scene.js) sends the cards into the folders and back (work), makes his touch (touch, touching, TOUCH)
  // and lowers the camera so that he looks over the top of the window (peek). Without the scene, over the still picture, a folder opens at once.
  const shelf = window.WORK || [], wk = $('#work'), desk = wk.querySelector('.desk'), win = wk.querySelector('.win'), side = win.querySelector('.side'), list = win.querySelector('.items'), page = win.querySelector('.page'), find = win.querySelector('input'), seer = $('#work-open');
  let wanted = location.hash === '#work', here = null, item = -1, shown = [], reach = null;
  const esc = t => String(t).replace(/[&<>"]/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;'})[c]), icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path class="s" d="${d}"/></svg>`;
  const GO = {back:'M15 5l-7 7 7 7', next:'m9 5 7 7-7 7', out:'M14 5h5v5M19 5l-8 8M18 14v5H5V6h5', shut:'M6 6l12 12M18 6 6 18', folder:'M3.5 7.5a2 2 0 0 1 2-2h4l2 2.2h7a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z', pin:'M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Zm0-8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z'};
  const pic = (it, big) => it.cover ? `<span class="pic cover ${it.cover}">${esc(it.name)}</span>` : `<img class="pic" src="work/${it.slug}${big ? '' : '-s'}.webp" alt="" loading="lazy" decoding="async">`;
  const named = f => f.short || f.name, count = f => `${f.items.length} ${f.unit}`;
  // the desktop: a folder for each part, with three of its pictures peeking out
  desk.innerHTML = shelf.map((f, i) => `<button class="ico" type="button" data-f="${f.id}" style="--i:${i}" aria-label="${esc(f.name)}, ${count(f)}"><span class="fold" aria-hidden="true"><span class="bk"></span><span class="pp">${f.items.slice(0, 3).map(it => it.cover ? `<span class="cover ${it.cover}"></span>` : `<img src="work/${it.slug}-s.webp" alt="" loading="lazy">`).join('')}</span><span class="fr"></span></span><b><span class="long">${esc(f.name)}</span><span class="short">${esc(named(f))}</span></b><em>${count(f)}</em></button>`).join('');
  side.innerHTML = '<p>Folders</p>'+shelf.map(f => `<button type="button" data-f="${f.id}">${icon(GO.folder)}<span>${esc(named(f))}</span><em>${f.items.length}</em></button>`).join('');
  const icons = [...desk.children], folders = [...side.querySelectorAll('button')];
  // where each folder is in the drawing's -1..1, for the cards to fly into, and the point of a folder for his hand: the side of it nearest him
  const drawn2 = (x, y) => { const v = look(), r = stage.getBoundingClientRect(); return [(x-r.left-v.ox)/v.dw*2-1, 1-(y-r.top-v.oy)/v.dh*2]; };
  const dirs = () => icons.map(b => { const q = b.firstElementChild.getBoundingClientRect(); return drawn2(q.left+q.width/2, q.top+q.height/2); });
  const touchAt = b => { const q = b.firstElementChild.getBoundingClientRect(), r = stage.getBoundingClientRect(), hx = r.left+r.width*.5, hy = r.top+r.height*.42; return drawn2(Math.min(q.right+4, Math.max(q.left-4, hx)), Math.min(q.bottom-10, Math.max(q.top+12, hy))); };
  // the folder's contents, as a grid or a list, sorted into its groups where it has them, and narrowed by the search box
  const fill = () => {
    const f = shelf.find(x => x.id === here), q = find.value.trim().toLowerCase(); shown = f.items.map((it, i) => [it, i]).filter(([it]) => !q || (it.name+' '+it.meta+' '+(it.group || '')).toLowerCase().includes(q));
    let out = '', grp = null; for (const [it, i] of shown) { if (it.group && it.group !== grp) { grp = it.group; out += `<p class="grp">${esc(grp)}</p>`; } out += `<button class="tile" type="button" data-i="${i}"${i === item ? ' aria-current="true"' : ''}>${pic(it)}<b>${esc(it.name)}</b><span>${esc(it.meta)}</span></button>`; }
    list.innerHTML = `<p class="n">${q ? `${shown.length} of ${count(f)}` : count(f)}</p>`+(shown.length ? `<div class="grid">${out}</div>` : `<p class="empty">Nothing here matches “${esc(find.value.trim())}”.</p>`);
  };
  // one project: its picture, what it is, what I did, and where to see it
  const read = i => {
    const f = shelf.find(x => x.id === here), it = f.items[i], n = f.items.length, nx = f.items[(i+1)%n]; item = i;
    page.innerHTML = `<div class="top"><button type="button" class="back" aria-label="Back to ${esc(named(f))}">${icon(GO.back)}</button><span>${esc(named(f))} · ${i+1} of ${n}</span><button type="button" class="prev" aria-label="Previous project">${icon(GO.back)}</button><button type="button" class="next" aria-label="Next project">${icon(GO.next)}</button></div>
      <div class="head"><div class="media">${pic(it, true)}</div><div><h3 tabindex="-1">${esc(it.name)}</h3><ul class="chips">${it.chips.map(c => `<li>${esc(c)}</li>`).join('')}${it.role ? `<li class="role">${esc(it.role)}</li>` : ''}</ul></div></div>
      <p class="desc">${esc(it.desc)}</p>${it.about ? `<h4>About the work</h4><p class="about">${esc(it.about)}</p>` : ''}
      ${it.places ? `<h4>${it.places.length > 1 ? 'Where to find it' : 'Where'}</h4><ul class="places">${it.places.map(([n, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${icon(GO.pin)}${esc(n)}</a></li>`).join('')}</ul>` : ''}
      <div class="acts">${it.link ? `<a href="${esc(it.link[1])}" target="_blank" rel="noopener">${esc(it.link[0])}<i>${icon(GO.out)}</i></a>` : ''}${n > 1 ? `<button type="button" class="next">Next: ${esc(nx.name)}${icon('M5 12h14M13 6l6 6-6 6')}</button>` : ''}</div>`;
    page.hidden = false; win.classList.add('reading'); fill(); page.scrollTop = 0; page.querySelector('h3').focus({preventScroll:true});
  };
  const unread = () => { item = -1; page.hidden = true; win.classList.remove('reading'); fill(); };
  // a folder opens as a window; he looks over the top of it
  const open2 = id => { here = id; item = -1; find.value = ''; page.hidden = true; win.classList.remove('reading'); const f = shelf.find(x => x.id === id); $('#win-title').textContent = f.name;
    for (const b of icons) b.classList.toggle('on', b.dataset.f === id); for (const b of folders) b.setAttribute('aria-current', b.dataset.f === id); fill(); win.hidden = false; scene?.peek?.(true); $('#win-title').focus({preventScroll:true}); };
  const close2 = () => { here = null; item = -1; win.hidden = true; for (const b of icons) b.classList.remove('on', 'hit'); scene?.peek?.(false); };
  // a folder on the desktop: where the scene runs, he floats over and touches it first, and it opens at his touch (touched, each frame)
  const pick2 = b => { if (reach || !b) return; const id = b.dataset.f;
    if (state === 'work' && scene?.touch?.(...touchAt(b))) { reach = {b, id, hit:false}; for (const x of icons) x.classList.toggle('on', x === b); sound.cue('fly'); return; }
    open2(id); sound.cue('pick'); };
  const touched = () => { if (!reach) return; const t = scene.touching(); if (!reach.hit && (t >= scene.TOUCH || t < 0)) { reach.hit = true; reach.b.classList.remove('hit'); void reach.b.offsetWidth; reach.b.classList.add('hit'); sound.cue('pick'); }
    // the folder opens as he lets go of it and floats back
    if (reach.hit && !reach.open && (t >= scene.TOUCH+.38 || t < 0)) { reach.open = true; open2(reach.id); } if (t < 0) reach = null; };
  // the desktop comes and goes: the name and the skills leave, the cards fly into the folders, and the folders come in as they arrive
  const work = () => { if (!['loop', 'still'].includes(state)) { wanted = state === 'load' || state === 'intro'; return; } wanted = false;
    state = state === 'still' ? 'work-still' : 'work'; wk.inert = false; seer.setAttribute('aria-expanded', true); history.replaceState(null, '', '#work'); root.classList.add('work'); sound.more();
    if (state === 'work') { requestAnimationFrame(() => scene.work(true, dirs())); sound.cue('fly'); } requestAnimationFrame(() => root.classList.add('work-in')); setTimeout(() => icons[0].focus({preventScroll:true}), 650); };
  const shut = quick => { if (state !== 'work' && state !== 'work-still') return; close2(); reach = null; wk.inert = true; seer.setAttribute('aria-expanded', false); root.classList.remove('work', 'work-in'); if (!quick) history.replaceState(null, '', location.pathname+location.search);
    if (state === 'work') { scene.work(false); if (!quick) sound.cue('fly'); } state = state === 'work' ? 'loop' : 'still'; };
  seer.addEventListener('click', work); seer.addEventListener('pointerenter', () => sound.more());
  btn.addEventListener('click', () => { if (state === 'work' || state === 'work-still') { shut(); seer.focus({preventScroll:true}); } });
  desk.addEventListener('click', e => pick2(e.target.closest('.ico')));
  side.addEventListener('click', e => { const b = e.target.closest('button'); if (b && b.dataset.f !== here) { open2(b.dataset.f); sound.cue('pick'); } });
  list.addEventListener('click', e => { const b = e.target.closest('.tile'); if (b) { read(+b.dataset.i); sound.cue('pick'); } });
  page.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const n = shelf.find(x => x.id === here).items.length;
    if (b.classList.contains('back')) { unread(); list.querySelector(`[data-i="${item}"]`)?.focus(); } else if (b.classList.contains('next')) read((item+1)%n); else if (b.classList.contains('prev')) read((item-1+n)%n); });
  win.querySelector('.shut').addEventListener('click', () => { const b = icons.find(x => x.dataset.f === here); close2(); b?.focus({preventScroll:true}); });
  for (const b of win.querySelectorAll('.views button')) b.addEventListener('click', () => { const v = b.dataset.view; win.classList.toggle('list', v === 'list'); for (const x of win.querySelectorAll('.views button')) x.setAttribute('aria-pressed', x === b); });
  find.addEventListener('input', fill);
  // Escape goes back one step: from a project to its folder, from the folder to the desktop, from the desktop to the landing page
  addEventListener('keydown', e => { if (e.key !== 'Escape' || (state !== 'work' && state !== 'work-still')) return; if (item >= 0) { const i = item; unread(); list.querySelector(`[data-i="${i}"]`)?.focus(); } else if (here) win.querySelector('.shut').click(); else { shut(); seer.focus({preventScroll:true}); } });
  const before = settle; settle = () => { before(); if (wanted) work(); };

  if (calm) quit(); else { fx?.size(); enter(); }
})();
