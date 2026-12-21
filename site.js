// krisnamughni.com: loading screen, entrance and landing page. Everything that moves is a short video; no 3D runs in the browser.
(() => {
  const $ = q => document.querySelector(q), root = document.documentElement, wait = ms => new Promise(r => setTimeout(r, ms)), clamp = v => Math.min(1, Math.max(0, v));
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || !!navigator.connection?.saveData;
  const stage = $('#stage'), intro = $('#enter'), loop = $('#clip'), rest = $('#rest'); let live = intro;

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

  // ---------- loading: the curl is drawn in one stroke as the entrance arrives, never faster than a hand would, and beats once when it is whole ----------
  const drawn = () => new Promise(done => { const line = $('#ink polyline'), t0 = performance.now(); let at = 0; (function pen() { const t = clamp((performance.now()-t0)/950), hand = t*t*(3-2*t); at += (Math.min(hand, arrived)-at)*.3; if (arrived === 1 && t === 1 && at > .985) at = 1; line.style.strokeDasharray = at*100+' 200'; if (at < 1) return requestAnimationFrame(pen); root.classList.add('whole'); setTimeout(done, 420); })(); });

  // ---------- the show: loading, entrance, loop ----------
  let shape = kind(), state = 'load', arrived = 0; const file = (n, ext) => `media/${shape}${n}.${ext}?v=2`; // raise v after a new render, so nobody keeps an old video beside a new page
  // the words; a wireframe that does not match its letters (say, the font did not load) is left out
  const words = () => { if (root.classList.contains('open')) return; for (const m of document.querySelectorAll('.mesh')) { const h = m.parentElement; if (getComputedStyle(m).display !== 'none' && Math.abs(h.offsetWidth/parseFloat(getComputedStyle(h).fontSize)-m.viewBox.baseVal.width/1000) > .04) m.remove(); } root.classList.add('open'); };
  const quit = () => { state = 'still'; rest.src = file('', 'webp'); rest.classList.add('on'); root.classList.add('start'); words(); };
  const frame = v => new Promise(r => v.requestVideoFrameCallback ? v.requestVideoFrameCallback(r) : v.addEventListener('timeupdate', r, {once:true}));
  // the loop takes over once its first frame is really on screen, so there is no gap
  const settle = async () => { if (state === 'loop') return; state = 'loop'; pan = REST; words(); try { const k = shape, src = await load(file('', 'mp4')); if (k !== shape) return; loop.src = src; loop.poster = file('', 'webp'); const seen = frame(loop); await loop.play(); await Promise.race([seen, wait(400)]); if (k !== shape) return; loop.classList.add('on'); live = loop; rest.classList.remove('on'); intro.classList.remove('on'); intro.pause(); } catch { quit(); } };
  const enter = async () => {
    const whole = drawn(); let src; try { src = await load(file('-intro', 'mp4'), n => arrived = n*.98); load(file('', 'mp4')).catch(() => {}); intro.src = src; await new Promise((ok, no) => { intro.addEventListener('canplay', ok, {once:true}); intro.addEventListener('error', no, {once:true}); }); arrived = 1; } catch { return quit(); }
    await whole; try { const seen = frame(intro); await intro.play(); await Promise.race([seen, wait(400)]); } catch { return quit(); }
    if (state !== 'load') return; state = 'intro'; intro.classList.add('on'); root.classList.add('start');
    (function watch() { if (state !== 'intro') return; aim(intro.currentTime); if (intro.currentTime >= WORDS) words(); if (intro.ended) return settle(); requestAnimationFrame(watch); })();
  };
  const skip = e => { if (state !== 'intro' || intro.currentTime >= SETTLED || e.target.closest?.('a')) return; intro.currentTime = SETTLED; }; addEventListener('pointerdown', skip); addEventListener('keydown', skip);
  let rs; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => { fx?.size(); if (kind() === shape) return; shape = kind(); if (state === 'still' || calm) return quit(); state = 'turn'; root.classList.add('start'); settle(); }, 200); });
  document.addEventListener('visibilitychange', () => { if (state !== 'intro' && state !== 'loop') return; if (document.hidden) live.pause(); else live.play().catch(() => {}); });

  if (calm) quit(); else { fx?.size(); enter(); }
})();
