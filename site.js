// krisnamughni.com: four short looping videos at the top, one per screen of scroll, then the portfolio.
(() => {
  const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)], root = document.documentElement, wait = ms => new Promise(r => setTimeout(r, ms));
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || !!navigator.connection?.saveData;

  // ---------- content that repeats ----------
  const STEPS = [['awal','Beranda'],['ai','Kokoro.AI'],['game','Game'],['alat','Alat belajar']], N = STEPS.length;
  const STACK = ['Node.js','React','Kafka','PostgreSQL','Docker','AWS','Redis','MongoDB','Angular','Jenkins'];
  const gh = 'https://github.com/krisnamughni24/';
  // [picture, name, text, kind, form, link, link text]
  const WORKS = [
    ['kokoro-ai','Kokoro.AI','Teman AI dengan wajah, suara, dan bahasa tubuh. Avatarnya bisa mengobrol, menemani belajar, dan memandu latihan napas.','Teman AI','Aplikasi web',gh+'kokoro.ai','Lihat kodenya'],
    ['mba-lab','MBA Lab','Simulasi bisnis singkat. Ubah angkanya, ambil keputusan, lalu lihat akibatnya.','Alat belajar','Aplikasi web','https://mba-lab.online','Buka MBA Lab'],
    ['nusantara-opera','Nusantara Opera','Paduan suara satwa Indonesia. Pilih penyanyi, lagu, dan panggungnya, lalu arahkan mereka bernyanyi bersama.','Mainan musik','Game peramban',gh+'Nusantara-Opera','Lihat kodenya'],
    ['mba-draw','MBA Draw','Editor diagram untuk bagan alur, SWOT, fishbone, dan Business Model Canvas, lengkap dengan templat siap pakai.','Alat kerja','Aplikasi web','https://mba-draw.online','Buka MBA Draw'],
    ['stronghold','Stronghold: Nusantara','Bangun benteng di zaman Majapahit, hidupi rakyatnya, dan bertahan dari serbuan.','Game strategi','Game peramban',gh+'Stronghold-Nusantara','Lihat kodenya'],
    ['nusantara-music','Nusantara Music','Gamelan yang dimainkan seperti piano. Ikuti lagunya, atau masukkan berkas MIDI Anda sendiri.','Game musik','Game peramban',gh+'Tabuh','Lihat kodenya'],
    ['natuna','Kampung Nusantara: Natuna','Cerita tentang kehidupan, laut, dan kekayaan Natuna, dari studio Kancil Putih.','Game cerita','Sedang dibuat'],
    ['laga-klenik','Laga Klenik','Adu pasukan di balik kelir. Prajuritnya hantu-hantu kampung, semuanya berwujud wayang.','Game adu pasukan','Game peramban'],
    ['perkembangan-ai','Perkembangan AI','Sejarah kecerdasan buatan dalam sepuluh jilid, untuk pembaca umum sampai yang paling teknis.','Seri buku','Sedang ditulis'],
  ];
  const el = (tag, o = {}, ...kids) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; };
  const stops = $('#stops'), stage = $('#stage'), rest = $('#rest'), texts = STEPS.map(([id]) => $(`article[data-step="${id}"]`)), top = i => stops.children[i].offsetTop+stops.offsetTop;
  const ticks = [...STEPS, ['tentang','Tentang saya']].map(([id, name]) => { const a = el('a', {href:'#'+id}); a.setAttribute('aria-label', name); $('#ticks').append(a); return a; });
  for (const h of $$('#stage article:not(.hero) h2')) { const words = h.textContent.split(' '); h.setAttribute('aria-label', h.textContent); h.textContent = ''; words.forEach((w, i) => { const u = el('u', {textContent:w}); u.style.setProperty('--i', i); h.append(el('b', {ariaHidden:'true'}, u), ' '); }); }
  for (let k = 0; k < 2; k++) for (const w of STACK) $('.stack span').append(el('i', {textContent:w}));
  for (const [id, name, text, kind, form, href, label] of WORKS) {
    const src = `karya/${id}.webp`, box = el('div', {}, el('h3', {textContent:name}), el('p', {textContent:text}), el('dl', {}, ...[['Jenis',kind],['Bentuk',form]].map(([a, b]) => el('div', {}, el('dt', {textContent:a}), el('dd', {textContent:b})))));
    if (href) box.append(el('a', {className:'pill', href, target:'_blank', rel:'noopener', textContent:label}));
    $('#cards').append(el('article', {}, el('figure', {}, el('img', {src, alt:'', loading:'lazy', decoding:'async'}), el('img', {src, alt:'Tampilan '+name, loading:'lazy', decoding:'async'})), box));
  }

  // ---------- theme: dark first; the toggle switches to light and is remembered ----------
  let saved; try { saved = localStorage.getItem('km-mode'); } catch {}
  let night = saved !== 'light';
  const paint = () => { root.classList.toggle('day', !night); $('#mode').setAttribute('aria-label', night ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'); $('#mode2').textContent = night ? 'Mode terang' : 'Mode gelap'; $('meta[name=theme-color]').content = night ? '#111111' : '#E4E4E8'; };
  const flip = () => { night = !night; try { localStorage.setItem('km-mode', night ? 'dark' : 'light'); } catch {} paint(); refresh(); };

  // ---------- files: one set per theme and screen shape, fetched one step ahead ----------
  const kind = () => `${innerWidth/innerHeight < .9 ? 'tall' : 'wide'}-${night ? 'dark' : 'light'}`, file = (i, ext) => `media/${kind()}/${STEPS[i][0]}.${ext}`, cache = new Map();
  const load = i => { const k = file(i, 'mp4'); if (!cache.has(k)) cache.set(k, fetch(k).then(r => { if (!r.ok) throw Error(r.status); return r.blob(); }).then(b => URL.createObjectURL(b)).catch(e => { cache.delete(k); throw e; })); return cache.get(k); };

  // ---------- glass cards: pinned to points of the picture, in percent of its width and height ----------
  const PINS = {wide:{ai:[[50,24],[88,72]], game:[[39,21],[85,20],[82,70]], alat:[[62,14],[70,86]]}, tall:{ai:[[24,20],[72,69]], game:[[29,51],[73,55],[34,66]], alat:[[70,11],[66,70]]}};
  const slide = () => kind().startsWith('wide') ? .62 : .5; // which part of the picture stays in view when the window is narrower than it (also object-position in style.css)
  const glass = $$('.glass'), pin = () => { const shape = kind().slice(0, 4), r = shape === 'wide' ? 16/9 : 9/16, W = innerWidth, H = stage.offsetHeight, w = Math.max(W, H*r), h = w/r, seen = {}; for (const g of glass) { const f = g.dataset.for, at = PINS[shape][f][seen[f] = (seen[f] ?? -1)+1], hw = g.offsetWidth/2+16, x = Math.min(W-hw, Math.max(hw, (W-w)*slide()+w*at[0]/100)), y = Math.min(H*.86, Math.max(shape === 'wide' ? 104 : 116, (H-h)/2+h*at[1]/100)); g.style.setProperty('--gx', x+'px'); g.style.setProperty('--gy', y+'px'); } };

  // ---------- dot screen: a tiny shader on one quad, used only for cuts, the opening and the pointer trail ----------
  const fx = (() => {
    const c = $('#dots'), gl = !calm && c.getContext('webgl', {alpha:true, antialias:false}); if (!gl) return null;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }')); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, `precision highp float; uniform sampler2D uA; uniform vec2 uR, uS, uO; uniform float uC, uP, uM, uK; uniform vec3 uB;
      vec2 cover(vec2 p){ return p/uR*uS+(1.-uS)*uO; }
      float wave(vec2 c){ vec2 q = c/uR; return uM < .5 ? q.x*.6+q.y*.4 : length((q-vec2(.5, .45))*vec2(min(1.8, uR.x/uR.y), 1.))*.95; }
      float disc(vec2 p, float o){ vec2 c = (floor(p/uC)+.5)*uC; float k = clamp((uP*1.5-wave(c)+o)/.42, 0., 1.), r = (1.-k)*uC*.8; return k <= 0. ? 1. : 1.-smoothstep(r-1.2, r+.6, length(p-c)); }
      void main(){ vec2 p = vec2(gl_FragCoord.x, uR.y-gl_FragCoord.y); if (uM > 1.5) { vec4 t = texture2D(uA, p/uR); vec2 g = fract(p/uC); float d = .86+.14*step(.16, length(g-.5)); gl_FragColor = vec4(t.rgb*d*t.a, t.a); return; }
        vec3 h = vec3(disc(p, -.05), disc(p, 0.), disc(p, .05)), col = texture2D(uA, cover(p)).rgb;
        if (uM > .5) { float s = uC*.46; vec2 c = (floor(p/s)+.5)*s; float l = pow(dot(texture2D(uA, cover(c)).rgb, vec3(.3,.59,.11)), .75)*uK, r = l*s*.66; col = mix(uB, vec3(.88), (1.-smoothstep(r-.7, r+.5, length(p-c)))*min(1., .2+l)); }
        gl_FragColor = vec4(col*h, max(h.r, max(h.g, h.b))); }`)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null; gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(p, 'a'), 2, gl.FLOAT, false, 0, 0);
    const u = {}; for (const n of ['uR','uS','uO','uC','uP','uM','uK','uB']) u[n] = gl.getUniformLocation(p, n); const tex = [0,1].map(i => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, i ? gl.NEAREST : gl.LINEAR); return t; });
    let W, H, q = 1, cell = 16, busy = 0; const size = () => { q = Math.min(devicePixelRatio || 1, 1.5); W = c.width = Math.round(innerWidth*q); H = c.height = Math.round(stage.offsetHeight*q); cell = Math.max(13, innerWidth/72)*q; gl.viewport(0, 0, W, H); };
    const draw = (mode, k, extra = 1) => { gl.uniform2f(u.uR, W, H); gl.uniform1f(u.uC, mode === 2 ? cell*.75 : cell); gl.uniform1f(u.uP, k); gl.uniform1f(u.uM, mode); gl.uniform1f(u.uK, extra); gl.drawArrays(gl.TRIANGLES, 0, 3); }, clear = () => { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); };
    const snap = src => { const sw = src.videoWidth || src.naturalWidth, sh2 = src.videoHeight || src.naturalHeight; if (!sw) return false; gl.bindTexture(gl.TEXTURE_2D, tex[0]); try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src); } catch { return false; } const a = sw/sh2, b = W/H; gl.uniform2f(u.uS, a > b ? b/a : 1, a > b ? 1 : a/b); gl.uniform2f(u.uO, slide(), .5); return true; };
    const run = (ms, f) => new Promise(done => { const me = ++busy, t0 = performance.now(); (function go(now) { if (me !== busy) return done(); const k = Math.min(1, Math.max(0, now-t0)/ms); gl.bindTexture(gl.TEXTURE_2D, tex[0]); f(k); if (k < 1) requestAnimationFrame(go); else { if (busy === me) busy = 0; done(); } })(t0); });
    // pointer trail: the picture turns into coarse pixels where the pointer passed
    const small = document.createElement('canvas'), sx = small.getContext('2d', {willReadFrequently:true}); let heat = null, gw = 0, gh = 0, hot = false;
    const trail = () => { if (busy || !hot) { hot = false; return; } const src = calm ? rest : live, sw = src.videoWidth || src.naturalWidth, s2 = src.videoHeight || src.naturalHeight; if (!sw) { hot = false; return; } const k = Math.max(gw/sw, gh/s2); sx.drawImage(src, (gw-sw*k)*slide(), (gh-s2*k)/2, sw*k, s2*k); const d = sx.getImageData(0, 0, gw, gh); let max = 0; for (let i = 0; i < heat.length; i++) { heat[i] *= .93; max = Math.max(max, heat[i]); d.data[i*4+3] = heat[i] > .3 ? 255 : 0; } clear(); if (max > .3) { gl.bindTexture(gl.TEXTURE_2D, tex[1]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, d); draw(2, 0); requestAnimationFrame(trail); } else hot = false; };
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) stage.addEventListener('pointermove', e => { const s = cell*.75/q, w = Math.ceil(innerWidth/s), h = Math.ceil(stage.offsetHeight/s); if (w !== gw || h !== gh) { gw = small.width = w; gh = small.height = h; heat = new Float32Array(w*h); } const x = e.clientX/innerWidth*gw, y = (e.clientY-stage.getBoundingClientRect().top)/stage.offsetHeight*gh; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const a = Math.floor(x+i), b = Math.floor(y+j), r = Math.hypot(i, j); if (a >= 0 && b >= 0 && a < gw && b < gh && Math.random() > r*.26) heat[b*gw+a] = Math.min(1, heat[b*gw+a]+.5); } if (!hot && !busy) { hot = true; requestAnimationFrame(trail); } }, {passive:true});
    return {size, snap, clear, wipe:ms => run(ms, k => { clear(); draw(0, k); }).then(() => { if (!busy) clear(); }), appear:(ms, bg) => { gl.uniform3f(u.uB, ...bg); return run(ms, k => { clear(); draw(1, 0, k*.62); }); }, open:ms => run(ms, k => { clear(); draw(1, k, .62+k*.5); }).then(() => { if (!busy) clear(); })};
  })();

  // ---------- the player: two video elements, so the next loop is ready before it is needed ----------
  let live = $('#va'), spare = $('#vb'), cur = -1, token = 0, first = true, gate, here = true;
  const once = (t, ...ev) => new Promise(r => ev.forEach(e => t.addEventListener(e, r, {once:true}))), start = v => v.play().catch(() => {});
  const prime = async (v, i) => { const src = await load(i); if (v.src !== src) { v.src = src; v.load(); } if (v.readyState < 2) await Promise.race([once(v, 'loadeddata', 'error'), wait(6000)]); };
  const swap = () => { spare.classList.add('on'); live.classList.remove('on'); live.pause(); [live, spare] = [spare, live]; };
  const shown = v => Promise.race([new Promise(r => v.requestVideoFrameCallback ? v.requestVideoFrameCallback(r) : v.addEventListener('playing', r, {once:true})), wait(500)]);
  async function show(i) {
    const my = ++token; cur = i; label(i);
    if (calm) { root.classList.add('open'); rest.src = file(i, 'webp'); rest.classList.add('on'); return; }
    const slow = setTimeout(() => { if (my === token) $('#load').classList.add('on'); }, 500);
    try { await prime(spare, i); } catch { clearTimeout(slow); if (my === token) { $('#load').textContent = 'Gambar ini gagal dimuat. Geser lagi untuk mencoba.'; $('#load').classList.add('on'); root.classList.add('open'); } return; }
    clearTimeout(slow); if (my !== token) return; $('#load').classList.remove('on'); $('#load').textContent = 'Memuat';
    const cut = !first && fx?.snap(live); swap(); if (here) start(live);
    if (first) { await Promise.all([gate, shown(live)]); fx?.open(1000); root.classList.add('open'); first = false; } else if (cut) fx.wipe(800);
    if (my === token && i+1 < N) prime(spare, i+1).catch(() => {});
  }
  const label = i => { root.classList.toggle('at0', i === 0); texts.forEach((t, q) => t.classList.toggle('on', q === i)); glass.forEach(g => g.classList.toggle('on', g.dataset.for === STEPS[i][0])); $$('#steps li').forEach((l, q) => l.classList.toggle('on', q === i-1)); mark(i); };
  const mark = i => ticks.forEach((t, q) => q === i ? t.setAttribute('aria-current', 'true') : t.removeAttribute('aria-current'));

  // ---------- scrolling: one swipe, one step ----------
  let aim = -1, idle, last = 0; const at = () => Math.min(N-1, Math.max(0, Math.round(scrollY/stops.children[0].offsetHeight)));
  const go = i => { aim = i; scrollTo({top:top(i), behavior:calm ? 'auto' : 'smooth'}); if (i !== cur) show(i); clearTimeout(idle); idle = setTimeout(() => aim = -1, 1400); };
  const read = () => { const i = at(); if (aim >= 0) { if (i === aim) { clearTimeout(idle); idle = setTimeout(() => aim = -1, 160); } return; } if (i === cur) return; clearTimeout(idle); if (Math.abs(i-cur) === 1 && performance.now()-last > 450) { last = performance.now(); show(i); } else idle = setTimeout(() => { const j = at(); if (j !== cur) show(j); }, 140); };
  addEventListener('scroll', read, {passive:true}); for (const e of ['wheel','touchmove']) addEventListener(e, () => { aim = -1; shut(); }, {passive:true});
  const shut = () => { $('#list').hidden = true; $('#menu').setAttribute('aria-expanded', 'false'); };
  document.addEventListener('click', e => { if (!e.target.closest('#menu')) shut(); const a = e.target.closest('a[href^="#"]'); if (!a) return; const i = STEPS.findIndex(s => '#'+s[0] === a.hash); if (i >= 0) { e.preventDefault(); go(i); } else { aim = 99; clearTimeout(idle); idle = setTimeout(() => { aim = -1; read(); }, 1800); } });
  addEventListener('keydown', e => { if (e.key === 'Escape') shut(); if (e.target.closest?.('#cards') || !here) return; const d = {ArrowRight:1, ArrowLeft:-1}[e.key]; if (d && cur+d >= 0 && cur+d < N) { e.preventDefault(); go(cur+d); } });
  $('#menu').onclick = () => { const l = $('#list'); l.hidden = !l.hidden; $('#menu').setAttribute('aria-expanded', !l.hidden); }; $('#mode').onclick = flip; $('#list').append(el('button', {id:'mode2', onclick:flip}));

  // ---------- start, resize, leave and return ----------
  let shape = ''; const refresh = () => { fx?.size(); $('#end').src = `media/penutup-${night ? 'gelap' : 'terang'}${kind().startsWith('tall') ? '-tegak' : ''}.webp`; pin(); if (kind() !== shape) { shape = kind(); if (cur >= 0) show(cur); } };
  let rs; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(refresh, 200); });
  new IntersectionObserver(([e]) => { here = e.isIntersecting; if (calm || first) return; if (here) start(live); else live.pause(); }, {threshold:.12}).observe(stage);
  document.addEventListener('visibilitychange', () => { if (calm || first) return; if (document.hidden) live.pause(); else if (here) start(live); });
  // over white pages the header switches to its light version and the step marks go away
  const head = $('#top'), foot = $('#kontak'), paper = () => { const b = head.getBoundingClientRect().bottom; $('header').classList.toggle('paper', b < 60 && foot.getBoundingClientRect().top > 60); $('#ticks').classList.toggle('gone', b < innerHeight*.75); }; addEventListener('scroll', paper, {passive:true});
  // the figures count up once
  $$('.sums b').forEach(b => { const o = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; o.disconnect(); const n = +b.dataset.n, t0 = performance.now(); if (!calm) (function go(t) { const k = Math.min(1, Math.max(0, t-t0)/1100); b.textContent = Math.round(n*(1-(1-k)**3)); if (k < 1) requestAnimationFrame(go); })(t0); }, {threshold:.6}); o.observe(b); });
  { const p = $('.roll p'); p.innerHTML += p.innerHTML; }
  paint(); refresh(); paper(); document.fonts?.ready.then(pin); $('#load').textContent = 'Memuat'; root.classList.add('at0');
  // opening: the portrait first appears as dots while its loop loads
  (async () => { const k = STEPS.findIndex(s => '#'+s[0] === location.hash), i = k >= 0 ? k : at(); if (fx) { const pic = new Image(); pic.src = file(i, 'webp'); await Promise.race([pic.decode().catch(() => {}), wait(5000)]); if (fx.snap(pic)) gate = fx.appear(800, night ? [.067,.067,.067] : [.89,.89,.91]); } show(i); })();
})();
