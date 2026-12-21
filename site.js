// krisnamughni.com: loading screen and landing page. The portrait is a short looping video; no 3D runs in the browser.
(() => {
  const $ = q => document.querySelector(q), root = document.documentElement, wait = ms => new Promise(r => setTimeout(r, ms));
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || !!navigator.connection?.saveData;
  const stage = $('#stage'), live = $('#clip'), rest = $('#rest');

  // the moving row of tools above the tagline
  const STACK = ['Node.js','React','Kafka','PostgreSQL','Docker','AWS','Redis','MongoDB','Angular','Jenkins'];
  for (let k = 0; k < 2; k++) for (const w of STACK) { const i = document.createElement('i'); i.textContent = w; $('.stack span').append(i); }

  // ---------- theme: dark first; the toggle switches to light and is remembered ----------
  let saved; try { saved = localStorage.getItem('km-mode'); } catch {}
  let night = saved !== 'light';
  const paint = () => { root.classList.toggle('day', !night); $('#mode').setAttribute('aria-label', night ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'); $('meta[name=theme-color]').content = night ? '#111111' : '#E4E4E8'; };

  // ---------- files: one video and its first frame per theme and screen shape ----------
  const kind = () => `${innerWidth/innerHeight < .9 ? 'tall' : 'wide'}-${night ? 'dark' : 'light'}`, file = ext => `media/${kind()}/awal.${ext}`, cache = new Map();
  const load = k => { if (!cache.has(k)) cache.set(k, fetch(k).then(r => { if (!r.ok) throw Error(r.status); return r.blob(); }).then(b => URL.createObjectURL(b)).catch(e => { cache.delete(k); throw e; })); return cache.get(k); };
  const slide = () => kind().startsWith('wide') ? .62 : .5; // which part of the picture stays in view when the window is narrower than it (also object-position in style.css)

  // ---------- dot screen: a tiny shader on one quad, used only for the loading screen, the theme change and the pointer trail ----------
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
    return {size, snap, clear, hold:() => { ++busy; gl.bindTexture(gl.TEXTURE_2D, tex[0]); clear(); draw(0, 0); }, wipe:ms => run(ms, k => { clear(); draw(0, k); }).then(() => { if (!busy) clear(); }), appear:(ms, bg) => { gl.uniform3f(u.uB, ...bg); return run(ms, k => { clear(); draw(1, 0, k*.62); }); }, open:ms => run(ms, k => { clear(); draw(1, k, .62+k*.5); }).then(() => { if (!busy) clear(); })};
  })();

  // ---------- showing the portrait ----------
  let token = 0, ready = false, gate, shape = '';
  const shown = v => Promise.race([new Promise(r => v.requestVideoFrameCallback ? v.requestVideoFrameCallback(r) : v.addEventListener('playing', r, {once:true})), wait(600)]);
  const still = () => { paint(); rest.src = file('webp'); rest.classList.add('on'); fx?.clear(); ready = true; root.classList.add('open'); };
  async function show() {
    const my = ++token; shape = kind(); if (calm) return still();
    let src; try { src = await load(file('mp4')); } catch { if (my === token) still(); return; }
    if (my !== token) return; const cut = ready && fx?.snap(rest.classList.contains('on') ? rest : live); if (cut) fx.hold();
    paint(); live.poster = file('webp'); live.src = src; live.classList.add('on'); rest.classList.remove('on'); live.play().catch(() => {}); await shown(live); if (my !== token) return;
    if (!ready) { await gate; ready = true; fx?.open(1000); root.classList.add('open'); } else if (cut) fx.wipe(800);
  }
  $('#mode').onclick = () => { night = !night; try { localStorage.setItem('km-mode', night ? 'dark' : 'light'); } catch {} show(); };
  let rs; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => { fx?.size(); if (kind() !== shape) show(); }, 200); });
  document.addEventListener('visibilitychange', () => { if (calm || !ready) return; if (document.hidden) live.pause(); else live.play().catch(() => {}); });

  // ---------- loading screen: the portrait first appears as dots while its video loads ----------
  paint(); fx?.size();
  (async () => { if (fx) { const pic = new Image(); pic.src = file('webp'); await Promise.race([pic.decode().catch(() => {}), wait(5000)]); if (fx.snap(pic)) gate = fx.appear(800, night ? [.067,.067,.067] : [.89,.89,.91]); } show(); })();
})();
