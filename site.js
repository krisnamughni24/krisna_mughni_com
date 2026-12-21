// krisnamughni.com: loading screen, entrance and landing page. Everything that moves is a short video; no 3D runs in the browser.
(() => {
  const $ = q => document.querySelector(q), root = document.documentElement, wait = ms => new Promise(r => setTimeout(r, ms)), clamp = v => Math.min(1, Math.max(0, v));
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || !!navigator.connection?.saveData;
  const stage = $('#stage'), intro = $('#enter'), loop = $('#clip'), rest = $('#rest'); let live = intro;

  // the moving row of tools above the tagline
  const STACK = ['Node.js','React','Kafka','PostgreSQL','Docker','AWS','Redis','MongoDB','Angular','Jenkins'];
  for (let k = 0; k < 2; k++) for (const w of STACK) { const i = document.createElement('i'); i.textContent = w; $('.stack span').append(i); }

  // moments of the entrance, in seconds of its video (studio/js/scene.js): the dots turn into the picture between FROM and TO,
  // the words come in at WORDS, and SETTLED is where a click or a key skips to
  const FROM = .62, TO = 1.42, WORDS = 2.95, SETTLED = 3.8;

  // ---------- files: the entrance, the loop and a still of each, per screen shape ----------
  const kind = () => innerWidth/innerHeight < .9 ? 'tall' : 'wide', cache = new Map();
  const load = k => { if (!cache.has(k)) cache.set(k, fetch(k).then(r => { if (!r.ok) throw Error(r.status); return r.blob(); }).then(b => URL.createObjectURL(b)).catch(e => { cache.delete(k); throw e; })); return cache.get(k); };
  // which part of the picture stays in view when the window is narrower than it: the middle at first, a little to the right once the cards are out (also object-position in style.css)
  const REST = .62; let pan = .5; const slide = () => kind() === 'wide' ? pan : .5, aim = t => { const k = clamp((t-TO)/(SETTLED-TO)); pan = .5+(REST-.5)*k*k*(3-2*k); stage.style.setProperty('--pan', pan*100+'%'); };

  // ---------- dot matrix: one shader on one quad, for the loading screen, the entrance and the pointer trail ----------
  const fx = (() => {
    const c = $('#dots'), gl = !calm && c.getContext('webgl', {alpha:true, antialias:false}); if (!gl) return null;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }')); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, `precision highp float;
      uniform sampler2D uA; uniform vec2 uR, uS, uO; uniform float uC, uP, uM, uK, uT;
      vec2 cover(vec2 p){ return p/uR*uS+(1.-uS)*uO; }
      float hash(vec2 c){ return fract(sin(dot(c, vec2(12.9898, 78.233)))*43758.5453); }
      vec3 tap(vec2 c){ float s = uC*.25; return (texture2D(uA, cover(c+vec2(s, s))).rgb+texture2D(uA, cover(c+vec2(-s, s))).rgb+texture2D(uA, cover(c+vec2(s, -s))).rgb+texture2D(uA, cover(c-vec2(s, s))).rgb)*.25; }
      void main(){
        vec2 p = vec2(gl_FragCoord.x, uR.y-gl_FragCoord.y);
        // pointer trail: coarse pixels of the picture
        if (uM > .5) { vec4 t = texture2D(uA, p/uR); vec2 g = fract(p/uC); float d = .86+.14*step(.16, length(g-.5)); gl_FragColor = vec4(t.rgb*d*t.a, t.a); return; }
        // matrix: one dot per cell, as large as the picture is bright there. uK lights the dots one by one (0 to 1), then turns them up (1 to 2); uP grows them, gives them their colour and lets the picture through, from the middle outwards
        vec2 id = floor(p/uC), c = (id+.5)*uC, q = (c/uR-vec2(.5, .48))*vec2(min(1.8, uR.x/uR.y), 1.); float n = hash(id), d = length(p-c)/uC;
        float k = clamp((uP*1.62-length(q)*.95-n*.14)/.5, 0., 1.), lit = smoothstep(n*.8, n*.8+.2, min(uK, 1.)), up = mix(.5, 1., clamp(uK-1., 0., 1.));
        vec3 t = tap(c); float l = max(0., pow(dot(t, vec3(.3, .59, .11)), 1.35)*1.05-.012)*(1.+.2*sin(uT*2.8+n*44.)*(1.-k));
        vec3 r = vec3(mix(min(.52, .1+l*.8)*lit*mix(.8, 1., up), .82, smoothstep(0., .8, k)))+vec3(.12, 0., -.12)*sin(k*3.1416);
        vec3 col = mix(vec3(.0667), mix(vec3(.94)*min(1., .1+l*1.35)*up, t, smoothstep(.05, .55, k)), 1.-smoothstep(r-.1, r+.05, vec3(d)));
        float a = 1.-smoothstep(.7, 1., k); gl_FragColor = vec4(col*a, a);
      }`)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null; gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(p, 'a'), 2, gl.FLOAT, false, 0, 0);
    const u = {}; for (const n of ['uR','uS','uO','uC','uP','uM','uK','uT']) u[n] = gl.getUniformLocation(p, n); const tex = [0,1].map(i => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, i ? gl.NEAREST : gl.LINEAR); return t; });
    let W, H, q = 1, cell = 16, busy = true; const size = () => { q = Math.min(devicePixelRatio || 1, 1.5); W = c.width = Math.round(innerWidth*q); H = c.height = Math.round(stage.offsetHeight*q); cell = Math.max(13, innerWidth/72)*q; gl.viewport(0, 0, W, H); };
    const draw = (mode, k = 0, lit = 1) => { gl.uniform2f(u.uR, W, H); gl.uniform1f(u.uC, mode ? cell*.75 : Math.max(5, innerWidth/180)*q); gl.uniform1f(u.uP, k); gl.uniform1f(u.uM, mode); gl.uniform1f(u.uK, lit); gl.uniform1f(u.uT, performance.now()/1000%600); gl.drawArrays(gl.TRIANGLES, 0, 3); }, clear = () => { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); };
    const snap = src => { const sw = src.videoWidth || src.naturalWidth, s2 = src.videoHeight || src.naturalHeight; if (!sw) return false; gl.bindTexture(gl.TEXTURE_2D, tex[0]); try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src); } catch { return false; } const a = sw/s2, b = W/H; gl.uniform2f(u.uS, a > b ? b/a : 1, a > b ? 1 : a/b); gl.uniform2f(u.uO, slide(), .5); return true; };
    // the matrix runs from the first still until the picture is through; f gives {src, k, lit} for each frame, or null to stop
    const matrix = f => { busy = true; (function go() { const s = f(); if (!s) { clear(); busy = false; return; } if (s.src) snap(s.src); clear(); gl.bindTexture(gl.TEXTURE_2D, tex[0]); draw(0, s.k, s.lit); requestAnimationFrame(go); })(); };
    // pointer trail: the picture turns into coarse pixels where the pointer passed
    const small = document.createElement('canvas'), sx = small.getContext('2d', {willReadFrequently:true}); let heat = null, gw = 0, gh = 0, hot = false;
    const trail = () => { if (busy || !hot) { hot = false; return; } const src = live, sw = src.videoWidth || src.naturalWidth, s2 = src.videoHeight || src.naturalHeight; if (!sw) { hot = false; return; } const k = Math.max(gw/sw, gh/s2); sx.drawImage(src, (gw-sw*k)*slide(), (gh-s2*k)/2, sw*k, s2*k); const d = sx.getImageData(0, 0, gw, gh); let max = 0; for (let i = 0; i < heat.length; i++) { heat[i] *= .93; max = Math.max(max, heat[i]); d.data[i*4+3] = heat[i] > .3 ? 255 : 0; } clear(); if (max > .3) { gl.bindTexture(gl.TEXTURE_2D, tex[1]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, d); draw(2, 0); requestAnimationFrame(trail); } else hot = false; };
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) stage.addEventListener('pointermove', e => { const s = cell*.75/q, w = Math.ceil(innerWidth/s), h = Math.ceil(stage.offsetHeight/s); if (w !== gw || h !== gh) { gw = small.width = w; gh = small.height = h; heat = new Float32Array(w*h); } const x = e.clientX/innerWidth*gw, y = (e.clientY-stage.getBoundingClientRect().top)/stage.offsetHeight*gh; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const a = Math.floor(x+i), b = Math.floor(y+j), r = Math.hypot(i, j); if (a >= 0 && b >= 0 && a < gw && b < gh && Math.random() > r*.26) heat[b*gw+a] = Math.min(1, heat[b*gw+a]+.5); } if (!hot && !busy) { hot = true; requestAnimationFrame(trail); } }, {passive:true});
    return {size, matrix};
  })();

  // ---------- the show: matrix, entrance, loop ----------
  let shape = kind(), state = 'load', t0 = 0; const file = (n, ext) => `media/${shape}${n}.${ext}`;
  const words = () => root.classList.add('open'), quit = () => { state = 'still'; rest.src = file('', 'webp'); rest.classList.add('on'); root.classList.add('start'); words(); };
  const frame = v => new Promise(r => v.requestVideoFrameCallback ? v.requestVideoFrameCallback(r) : v.addEventListener('timeupdate', r, {once:true}));
  // the loop takes over once its first frame is really on screen, so there is no gap
  const settle = async () => { if (state === 'loop') return; state = 'loop'; pan = REST; words(); try { const k = shape, src = await load(file('', 'mp4')); if (k !== shape) return; loop.src = src; loop.poster = file('', 'webp'); const seen = frame(loop); await loop.play(); await Promise.race([seen, wait(400)]); if (k !== shape) return; loop.classList.add('on'); live = loop; rest.classList.remove('on'); intro.classList.remove('on'); intro.pause(); } catch { quit(); } };
  const enter = async () => {
    let src; try { src = await load(file('-intro', 'mp4')); load(file('', 'mp4')).catch(() => {}); intro.src = src; await new Promise((ok, no) => { intro.addEventListener('canplay', ok, {once:true}); intro.addEventListener('error', no, {once:true}); }); } catch { return quit(); }
    await wait(Math.max(0, 1150-(performance.now()-t0))); // long enough for every dot to light up
    try { const seen = frame(intro); await intro.play(); await Promise.race([seen, wait(400)]); } catch { return quit(); }
    if (state !== 'load') return; state = 'intro'; intro.classList.add('on'); root.classList.add('start');
    (function watch() { if (state !== 'intro') return; aim(intro.currentTime); if (intro.currentTime >= WORDS) words(); if (intro.ended) return settle(); requestAnimationFrame(watch); })();
  };
  const skip = e => { if (state !== 'intro' || intro.currentTime >= SETTLED || e.target.closest?.('a')) return; intro.currentTime = SETTLED; }; addEventListener('pointerdown', skip); addEventListener('keydown', skip);
  let rs; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => { fx?.size(); if (kind() === shape) return; shape = kind(); if (state === 'still' || calm) return quit(); state = 'turn'; root.classList.add('start'); settle(); }, 200); });
  document.addEventListener('visibilitychange', () => { if (state !== 'intro' && state !== 'loop') return; if (document.hidden) live.pause(); else live.play().catch(() => {}); });

  if (calm) quit(); else {
    fx?.size(); const pic = new Image(); pic.src = file('-intro', 'webp');
    (async () => { if (fx) { await Promise.race([pic.decode().catch(() => {}), wait(4000)]); t0 = performance.now(); let first = true; fx.matrix(() => { const lit = clamp((performance.now()-t0)/1000)+(state === 'intro' ? clamp(intro.currentTime/.4) : 0), moving = state === 'intro', k = moving ? clamp((intro.currentTime-FROM)/(TO-FROM)) : 0; if (k >= 1 || (state !== 'load' && !moving)) return null; const src = moving ? intro : first ? pic : null; first = false; return {src, k:k*k*(3-2*k), lit}; }); } enter(); })();
  }
})();
