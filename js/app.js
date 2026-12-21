// App: turns scroll and swipes into film time, and handles camera, light, sound and chat.
import * as T from 'three';
import {hero, kokoro, opera, music, fort, natuna, klenik, lab, draw, buku, about, kontak, wasteland, kancil, scoped, scopes, U} from './world.js';
import {SHOTS, LAST, SP, makeHeart, makePulse, makeSwarm, swarmAt} from './film.js';
import {loadBuddy} from './buddy.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';

const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)], root = document.documentElement, TEST = /[?&]test/.test(location.search);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SECT = $$('main section'), BG = SHOTS.map(s => s.bg.map(c => new T.Color(c)));
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a+(b-a)*k, smooth = u => u*u*(3-2*u);

// ---------- sound: everything is synthesised; nothing plays before the first tap or key ----------
const A = (() => { let ctx, out, bed, low, on = true, ok = false; const boot = () => { if (!on || !ok) return null; if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { on = false; return null; } out = ctx.createDynamicsCompressor(); const v = ctx.createGain(); v.gain.value = .5; out.connect(v).connect(ctx.destination); atmosphere(); } ctx.resume?.(); return ctx; };
  const S = [0,240,480,720,960], f = n => 262*2**((S[((n%5)+5)%5]+1200*Math.floor(n/5))/1200);
  const tone = (fr, t0, d, a, type = 'sine') => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = fr; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(a, t0+.006); g.gain.exponentialRampToValueAtTime(.0001, t0+d); o.connect(g).connect(out); o.start(t0); o.stop(t0+d+.05); };
  // wind, plus a growl that rises with the swarm
  const atmosphere = () => { const N = ctx.sampleRate*4, b = ctx.createBuffer(1, N, ctx.sampleRate), d = b.getChannelData(0); let q = 0; for (let i = 0; i < N; i++) { q = q*.985+(Math.random()*2-1)*.05; d[i] = q; } for (let i = 0; i < 4000; i++) { const k = i/4000; d[i] = d[i]*k+d[N-4000+i]*(1-k); } const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(); s.buffer = b; s.loop = true; s.loopEnd = (N-4000)/ctx.sampleRate; f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = .5; bed = ctx.createGain(); bed.gain.value = .32; s.connect(f).connect(bed).connect(out); s.start();
    low = ctx.createGain(); low.gain.value = 0; const lf = ctx.createBiquadFilter(); lf.type = 'lowpass'; lf.frequency.value = 190; for (const fr of [41, 43.4, 61.7]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fr; o.connect(lf); o.start(); } lf.connect(low).connect(out); };
  return { get on() { return on; }, set on(v) { on = v; if (!v) ctx?.suspend(); else boot(); }, unlock() { ok = true; boot(); },
    mood(swarm) { if (ctx && on) low.gain.setTargetAtTime(swarm*.34, ctx.currentTime, .4); },
    beat(k = 1) { if (!ctx || !on) return; const t = ctx.currentTime; for (const [d, a] of [[0,.5],[.23,.34]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(92, t+d); o.frequency.exponentialRampToValueAtTime(38, t+d+.13); g.gain.setValueAtTime(0, t+d); g.gain.linearRampToValueAtTime(a*k, t+d+.012); g.gain.exponentialRampToValueAtTime(.0001, t+d+.22); o.connect(g).connect(out); o.start(t+d); o.stop(t+d+.25); } },
    wake() { if (!boot()) return; const t = ctx.currentTime; this.beat(1.6); [0,2,4,5,7].forEach((n, i) => tone(f(n), t+.05+i*.09, 2.2, .13)); },
    growl() { if (!boot()) return; const t = ctx.currentTime, o = ctx.createOscillator(), l = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(58, t); o.frequency.exponentialRampToValueAtTime(34, t+1.6); l.type = 'lowpass'; l.frequency.setValueAtTime(520, t); l.frequency.exponentialRampToValueAtTime(110, t+1.6); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.4, t+.2); g.gain.exponentialRampToValueAtTime(.0001, t+1.8); o.connect(l).connect(g).connect(out); o.start(t); o.stop(t+1.9); },
    finale() { if (!boot()) return; const t = ctx.currentTime; this.gong(-9); [0,2,4,5,7,9,10,12,10,9,12,14].forEach((n, i) => tone(f(n), t+.7+i*.24, 2.4, .15)); [-5,-2,0].forEach(n => tone(f(n), t+.7, 5, .12, 'triangle')); },
    gong(n) { if (!boot()) return; const t = ctx.currentTime, b = f(n), L = n < 0 ? 6 : 2.6; [[1,.34],[1.004,.2],[1.52,.13],[2.03,.12],[2.76,.07],[3.44,.04],[4.6,.025]].forEach(([r, a], i) => tone(b*r, t, L/(1+i*.42), a)); },
    chirp() { if (!boot()) return; const t = ctx.currentTime; [7,9,11].forEach((n, i) => tone(f(n), t+i*.09, .35, .16, 'triangle')); },
    boo() { if (!boot()) return; const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(520, t); o.frequency.exponentialRampToValueAtTime(190, t+.9); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.22, t+.08); g.gain.exponentialRampToValueAtTime(.0001, t+1); const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 9; lg.gain.value = 16; l.connect(lg).connect(o.frequency); o.connect(g).connect(out); o.start(t); l.start(t); o.stop(t+1.1); l.stop(t+1.1); },
    sing(n) { if (!boot()) return; const t = ctx.currentTime, b = f([-5,-2,0,3][n%4]), g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.5, t+.12); g.gain.setValueAtTime(.5, t+1); g.gain.linearRampToValueAtTime(0, t+1.5); g.connect(out); const v = ctx.createOscillator(), vg = ctx.createGain(); v.frequency.value = 5.5; vg.gain.value = b*.012; v.connect(vg); v.start(t); v.stop(t+1.6); for (const [fr, q, a] of [[730,9,1],[1090,10,.55],[2440,12,.2]]) { const o = ctx.createOscillator(), p = ctx.createBiquadFilter(), k = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = b; vg.connect(o.frequency); p.type = 'bandpass'; p.frequency.value = fr; p.Q.value = q; k.gain.value = a; o.connect(p).connect(k).connect(g); o.start(t); o.stop(t+1.6); } } }; })();
addEventListener('pointerdown', () => A.unlock(), {once:true, capture:true}); addEventListener('keydown', () => A.unlock(), {once:true, capture:true});

// ---------- theme: follow the viewer, let the visitor override ----------
let saved; try { saved = localStorage.getItem('km-mode'); } catch {}
const dark0 = () => root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
let night = saved ? saved === 'dark' : dark0(), nk = night ? 1 : 0;
const paint = () => { root.classList.toggle('night', night); root.classList.toggle('day', !night); $('#mode').setAttribute('aria-label', night ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'); $('#mode').setAttribute('aria-pressed', night); }; paint();
$('#mode').onclick = () => { night = !night; try { localStorage.setItem('km-mode', night ? 'dark' : 'light'); } catch {} paint(); if (calm) nk = night ? 1 : 0; kick(); };
$('#snd').onclick = e => { A.on = !A.on; e.currentTarget.setAttribute('aria-pressed', A.on); e.currentTarget.setAttribute('aria-label', A.on ? 'Matikan suara' : 'Nyalakan suara'); root.classList.toggle('mute', !A.on); };
new MutationObserver(() => { if (!saved) { night = dark0(); paint(); kick(); } }).observe(root, {attributes:true, attributeFilter:['data-theme']});

// ---------- film bar: one mark per shot, plus play ----------
let act = -1, kick = () => {}, playing = false, tween = null;
const reel = $('#reel'); SECT.forEach(s => { const a = document.createElement('a'); a.href = '#'+s.id; a.setAttribute('aria-label', s.dataset.n); a.innerHTML = `<i></i><span>${s.dataset.n}</span>`; reel.append(a); }); const marks = [...reel.children];
const glide = i => { const y0 = scrollY, y1 = SECT[i].offsetTop, t0 = performance.now(); tween = calm ? null : now => { const u = clamp((now-t0)/900); scrollTo({top:y0+(y1-y0)*smooth(u), behavior:'instant'}); return u < 1; }; if (calm) scrollTo({top:y1, behavior:'instant'}); };
const setPlay = v => { if (v === playing) return; playing = v; root.classList.toggle('playing', v); if (!v) tween = null; const l = v ? 'Jeda film' : 'Putar film'; $('#play').setAttribute('aria-label', l); $('#play span').textContent = v ? 'Jeda' : 'Putar'; if (v) { A.unlock(); if (act >= LAST) glide(0); else if (act <= 0) glide(1); } kick(); };
$('#play').onclick = () => setPlay(!playing); $$('[data-play]').forEach(b => b.onclick = () => { if (act >= LAST) { playing = false; scrollTo({top:0, behavior:'instant'}); act = 0; } setPlay(true); });
for (const e of ['wheel','touchmove']) addEventListener(e, () => setPlay(false), {passive:true});
addEventListener('keydown', e => { if (e.target.closest?.('input')) return; if (['ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].includes(e.key) && !e.target.closest?.('button,a')) setPlay(false); const d = {ArrowRight:1, ArrowLeft:-1}[e.key]; if (d) { setPlay(false); SECT[clamp(act+d, 0, LAST)].scrollIntoView(); } });
reel.addEventListener('click', () => setPlay(false));

let R;
try { R = new T.WebGLRenderer({canvas:$('#c'), antialias:true, powerPreference:'high-performance', preserveDrawingBuffer:TEST}); } catch { root.classList.add('flat'); }
if (R) {
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.12;
  const sc = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, .5, 220), bg = new T.Color(); sc.fog = new T.Fog(bg, 24, 74);
  // studio environment from soft boxes
  { const e = new T.Scene(), b = (c, k, p, s) => { const m = new T.Mesh(new T.PlaneGeometry(1,1), new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k), side:T.DoubleSide})); m.position.set(...p); m.scale.set(...s,1); m.lookAt(0,0,0); e.add(m); };
    e.add(new T.Mesh(new T.SphereGeometry(20,32,16), new T.MeshBasicMaterial({color:'#8d93a0', side:T.BackSide}))); b('#ffffff',9,[0,9,2],[9,5]); b('#fff1dc',6,[-9,4,5],[4,8]); b('#dfeaff',5,[9,3,3],[3,8]); b('#ffffff',3,[0,3,-10],[12,3]); b('#fffaf0',1.5,[-3,4.5,11],[13,6]); b('#3b3f4a',1,[0,-9,0],[24,24]);
    const pm = new T.PMREMGenerator(R); sc.environment = pm.fromScene(e, .02).texture; pm.dispose(); }
  const key = new T.DirectionalLight('#fff4e2', 2.4); key.castShadow = true; key.shadow.mapSize.set(2048,2048); Object.assign(key.shadow.camera, {left:-10,right:10,top:10,bottom:-6,near:1,far:44}); key.shadow.radius = 5; key.shadow.blurSamples = 16; key.shadow.bias = -.0004; key.shadow.normalBias = .03; sc.add(key, key.target);
  const rim = new T.DirectionalLight('#8fb4ff', .4), rim2 = new T.DirectionalLight('#ff7fb0', 0), hemi = new T.HemisphereLight('#ffffff', '#c9b79c', .5); sc.add(rim, rim.target, rim2, rim2.target, hemi);
  const accent = new T.PointLight('#FF3D7F', 0, 14, 1.6), ember = new T.PointLight('#FF3D7F', 0, 9, 1.7); sc.add(accent, ember);
  const pt = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createRadialGradient(128,128,0,128,128,128); g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(.35,'rgba(255,255,255,.5)'); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0,0,256,256); return new T.CanvasTexture(c); })();

  // ---------- stations ----------
  const make = [hero, kokoro, opera, music, fort, natuna, klenik, lab, draw, buku, about, kontak], ST = [], pool = [], NS = make.length;
  const POOL = ['#FF3D7F','#FF3D7F','#FFB45A','#FFA62B','#3FEFE2','#3FC8E8','#FF8A2B','#3FEFE2','#FF3D7F','#3FEFE2','#FF9A3A','#FF3D7F'], PC = POOL.map(c => new T.Color(c));
  let W = 1, H = 1, asp = 1, port = false, pr = Math.min(devicePixelRatio || 1, 1.75), BAR = 64;
  const build = i => { if (ST[i]) return ST[i]; const s = scoped('s'+i, () => make[i](A)), holder = new T.Group(); holder.position.x = i*SP; holder.add(s.g); sc.add(holder); s.holder = holder; s.lay?.(port); s.pops = []; s.g.traverse(o => { if (o.userData.pop !== undefined) s.pops.push({o, s:o.scale.clone(), n:o.userData.pop, k:0, v:0}); }); Object.assign(s, {on:0, since:0, spin:0, vs:0, wk:0, wt:0}); s.hitObj = s.hits.map(h => { h[0].traverse(m => m.userData.fire = m.userData.fire || h[1]); return h[0]; });
    const m = new T.Mesh(new T.PlaneGeometry(19,19), new T.MeshBasicMaterial({map:pt, color:POOL[i], transparent:true, opacity:0, depthWrite:false, blending:T.AdditiveBlending})); m.rotation.x = -Math.PI/2; m.position.y = .05; m.renderOrder = 1; m.material.fog = false; holder.add(m); pool[i] = m; return ST[i] = s; };
  const first = SHOTS.map((s, i) => SHOTS.findIndex(q => q.st === s.st)), world = wasteland(sc, SP*(NS-1)), heart = makeHeart(sc, pt), pulse = makePulse(sc), swarm = makeSwarm(sc);

  // neon bloom at night; the first thing to go when frames are slow
  let tier = 0; const comp = new EffectComposer(R, new T.WebGLRenderTarget(4, 4, {type:T.HalfFloatType, samples:4})), bloom = new UnrealBloomPass(new T.Vector2(4, 4), .6, .5, 1.0); comp.addPass(new RenderPass(sc, cam)); comp.addPass(bloom); comp.addPass(new OutputPass());
  bloom.separableBlurMaterials.forEach((m, i) => { const K = [3,5,7,9,11][i], s = K/2.2; m.uniforms.gaussianCoefficients.value = Array.from({length:K}, (_, q) => Math.exp(-.5*q*q/(s*s))); }); // rounder halos than the stock kernel

  // ---------- film clock ----------
  const clk = SHOTS.map(() => 0), P = {x:0, y:0, tx:0, ty:0}; let cur = 0, want = 0, T0 = 0, last = 0, shake = 0, life = 0, beatN = -1;
  const read = () => { want = clamp(scrollY/innerHeight, 0, LAST); }; addEventListener('scroll', () => { read(); kick(); }, {passive:true});
  const size = () => { W = innerWidth; H = innerHeight; asp = W/H; port = asp < .95; BAR = $('header').offsetHeight; R.setPixelRatio(pr); R.setSize(W, H, false); comp.setPixelRatio(pr); comp.setSize(W, H); cam.aspect = asp; ST[0]?.lay?.(port); read(); kick(); }; addEventListener('resize', size);
  const ease = f => { const u = clamp((f-.1)/.8); return u*u*u*(u*(u*6-15)+10); };
  const F = ['need0','need1','y','el','az','cx','f'], flat = (s, o) => ({need0:s.need[0], need1:s.need[1], y:s.y, el:s.el, az:s.az, cx:s.cx || 0, f:0, ...o, ...(o?.need ? {need0:o.need[0], need1:o.need[1]} : 0)});
  const view = i => { const q = SHOTS[i], s = build(q.st), o = port ? {...q.cam, ...q.port} : q.cam, b = flat(s, o), a = q.from ? flat(s, {...o, ...q.from, ...(port ? q.portFrom : 0)}) : b, e = q.from ? smooth(clamp((clk[i]-(q.hold || 0))/(q.push || 3))) : 1, v = {}; for (const k of F) v[k] = mix(a[k], b[k], e); const ends = i === 0 || i === LAST, tf = Math.tan(cam.fov*Math.PI/360), room = 1-2*BAR/H, ah = room*(port ? (ends ? .62 : .72) : i === 0 ? .74 : .94), aw = port ? 1.16 : .96; v.d = Math.max(v.need0/(2*tf*asp*aw), v.need1/(2*tf*ah))*(1+.05*(1-Math.min(1, clk[i]/9))); v.x = q.st*SP; v.sy = port ? (ends ? .1 : .085) : i === 0 ? .055 : .01; return v; };

  // ---------- the cast ----------
  const cast = {k:{b:null, face:0}, i:{b:null, face:0}, d:{face:0}}, E = {k:'k', i:'i'}; let ph = 0, focus = 0, blind = false;
  const deer = scoped('deer', () => { const g = new T.Group(), stand = kancil(false), run = kancil(true); g.add(stand, run); sc.add(g); return {g, stand, run}; }); cast.d.g = deer.g; deer.g.visible = false;
  const pose = (c, i) => { const q = SHOTS[i], v = typeof q[c] === 'function' ? q[c](clk[i], port) : q[c]; let [x, y, z, h, r, m] = v; if (q.sail) { const b = q.sail(clk[i]), bob = Math.sin(U.t.value*1.5)*.06; x += b[0]; y += b[1]+bob-.62; z += b[2]; } return [x+q.st*SP, y, z, h, r, m || 0]; };
  function move(c, i, j, f, dt, t, settle) {
    const o = cast[c], g = c === 'd' ? o.g : o.b?.g; if (!g) return; const k = ease(c === 'k' ? f : c === 'i' ? clamp(f*1.08-.08) : clamp(f*1.05)), a = pose(c, i), b = pose(c, j), x = mix(a[0], b[0], k), z = mix(a[2], b[2], k), h = mix(a[3], b[3], k), gap = Math.abs(b[0]-a[0]) > 3, y = mix(a[1], b[1], k)+(Math.abs(a[1]-b[1]) > .3 && gap ? Math.sin(k*Math.PI)*1.1 : 0);
    const v = settle || o.x === undefined || dt <= 0 ? 0 : (x-o.x)/dt, vz = settle || o.z === undefined || dt <= 0 ? 0 : (z-o.z)/dt; o.x = x; o.z = z; const q = SHOTS[act], tall = c === 'd' ? h*3 : h, go = clamp(Math.hypot(v, vz)/(tall*1.5)), run = q.rush && k < .5 ? Math.max(go, .85) : go > .1 ? go : 0;
    const want = run && !(q.rush && k < .5) ? Math.atan2(v, vz || .0001) : mix(a[4], b[4], k); let df = c === 'd' ? 0 : ((want-o.face+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI; o.face = settle ? want : o.face+df*(1-Math.exp(-dt*9)); g.visible = Math.abs(x-focus) < 17;
    if (c === 'd') { ph += dt*9*run; const leap = k < .5 ? a[5] : b[5], r = run || leap; deer.run.visible = !!r; deer.stand.visible = !r; const turn = run ? (v < 0 ? Math.PI : 0) : mix(a[4], b[4], k); o.face = settle ? turn : o.face+(turn-o.face)*(1-Math.exp(-dt*9)); g.scale.setScalar(h); g.position.set(x, y+h*(leap ? 0 : r ? .95+Math.abs(Math.sin(ph))*.75 : 1.18)+(leap ? Math.sin(t*1.7)*.1 : 0), z); g.rotation.set(0, o.face, run ? Math.cos(ph)*.22 : 0); deer.stand.userData.head.rotation.z = -.04+Math.sin(t*1.3)*.08; return; }
    g.position.set(x, y, z); g.rotation.y = o.face; g.scale.setScalar(h/o.b.h); if (!g.visible) return; const gaze = q.swarm && !q.swarm.then?.[1].lantern ? .35 : 0; o.b.update(dt, {px:run ? 0 : P.x*.5, py:run ? 0 : P.y*.5+gaze, run, still:settle, sleep:c === 'i' && ST[1] ? (cur < 3.6 ? 1-smooth(ST[1].wk) : 0) : 0, sit:q.sit ? smooth(clamp(1-Math.abs(cur-act)*3)) : 0});
  }
  const bub = $('#bub'), hv = new T.Vector3(); let bubEnd = 0, chatOpen = false;
  const speak = (text, ges, mood = 'relaxed') => { const b = cast.k.b; if (!b) return; b.say(text); b.feel(mood, 4); if (ges) b.gesture(ges); bub.textContent = text; bub.classList.add('on'); bubEnd = b.sayEnd+1.4; };
  function placeBubble() { if (!bub.classList.contains('on')) return; const b = cast.k.b; if (b.t > bubEnd || (chatOpen && (port || H < 560))) return bub.classList.remove('on'); b.headTop(hv); hv.y += b.g.scale.x*b.h*.42; hv.project(cam); const w = bub.offsetWidth, h = bub.offsetHeight; bub.style.transform = `translate(${clamp((hv.x*.5+.5)*W-w/2, 12, W-w-12)}px, ${clamp((-hv.y*.5+.5)*H-6-h, BAR+10, H-BAR-h-10)}px)`; }

  // ---------- story events ----------
  const play = (e, s, q) => { const [, name, a, b, c, d] = e, x = q.st*SP; if (name === 'k' || name === 'i') cast[name].b?.gesture(a); else if (name === 'km' || name === 'im') cast[name[0]].b?.feel(a, 4); else if (name === 'hit') s.hits[a]?.[1](); else if (name === 'bonang') s.rg[a](); else if (name === 'strike') s.strike(); else if (name === 'pulse') pulse.fire(a[0]+x, a[1], a[2], b, c); else if (name === 'shake') shake = Math.max(shake, a); else if (name === 'gong') A.gong(a); else A[name]?.(a); };

  // ---------- pointer: hover, tap and drag to turn a model ----------
  const ray = new T.Raycaster(), nd = new T.Vector2(), cv = $('#c'); let down = null, hov = 0; const turns = new Set([2,3,4,7,8,9]);
  const pick = e => { nd.set(e.clientX/W*2-1, -(e.clientY/H)*2+1); ray.setFromCamera(nd, cam); const s = ST[SHOTS[act]?.st]; if (!s) return; const h = ray.intersectObjects([...s.hitObj, ...['k','i'].map(c => cast[c].b?.g).filter(g => g?.visible)], true)[0]; return h && h.object.userData.fire; };
  addEventListener('pointermove', e => { P.tx = e.clientX/W*2-1; P.ty = -(e.clientY/H)*2+1; if (down) { const dx = e.clientX-down.x, s = ST[SHOTS[act].st]; if (Math.abs(dx) > 6) down.moved = true; if (down.moved && s && turns.has(SHOTS[act].st)) { s.vs = (e.clientX-down.lx)*.006; s.spin += s.vs; down.lx = e.clientX; } } else if (e.target === cv && performance.now()-hov > 60) { hov = performance.now(); cv.style.cursor = pick(e) ? 'pointer' : 'default'; } kick(); }, {passive:true});
  cv.addEventListener('pointerdown', e => { down = {x:e.clientX, y:e.clientY, lx:e.clientX, moved:false}; });
  addEventListener('pointerup', e => { if (down && !down.moved && Math.abs(e.clientY-down.y) < 8 && e.target === cv) { const f = pick(e); if (f) f(); } down = null; kick(); }); addEventListener('pointercancel', () => down = null);
  addEventListener('keydown', e => { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input')) return; const n = 'asdfghjkl;'.indexOf(e.key.toLowerCase()); if (n >= 0 && SHOTS[act]?.st === 3) { ST[3].rg[n](); kick(); } });

  // ---------- one frame ----------
  // when a shot wakes its station, colour and light change with the wake, not with the swipe
  const woken = q => { const s = SHOTS[q], p = SHOTS[q-1]; return s.on && p?.st === s.st ? ST[s.st]?.wk ?? 1 : 1; }, tone = q => mix(SHOTS[q-1]?.lum ?? 1, SHOTS[q].lum, woken(q)), shade = (out, q) => { out.copy(BG[q][0]).lerp(tmp2.copy(BG[q][1]), nk); const w = woken(q); if (w < 1) out.lerp(tmp2.copy(BG[q-1][0]).lerp(tmp3.copy(BG[q-1][1]), nk), 1-w); return out; };
  const tmp2 = new T.Color(), tmp3 = new T.Color(), c2 = new T.Color(), tmp = new T.Color(), hp = new T.Vector3(); let hs = .5;
  const frame = (t, dt, settle) => {
    if (calm || settle) cur = want; else { const gap = want-cur, v = Math.max(.82, gap*gap*1.6, Math.abs(gap)*1.1)*dt; cur = Math.abs(gap) <= v ? want : cur+Math.sign(gap)*v; }
    nk += ((night ? 1 : 0)-nk)*(settle ? 1 : 1-Math.exp(-dt*5));
    const i = Math.min(LAST, Math.floor(cur)), j = Math.min(LAST, i+1), f = cur-i, k = ease(f), now = k < .5 ? i : j, tm = calm ? 1.2 : t;
    if (now !== act) { act = now; marks.forEach((n, q) => { n.classList.toggle('past', q < act); q === act ? n.setAttribute('aria-current','true') : n.removeAttribute('aria-current'); }); SECT.forEach((s, q) => s.classList.toggle('on', q === act)); }
    const shot = SHOTS[act], x0 = shot.st*SP; build(shot.st); SHOTS.forEach((_, q) => { if (q !== act && Math.abs(cur-q) > .97) clk[q] = 0; });
    if (!settle && Math.abs(cur-act) < .3) { const was = clk[act]; clk[act] += dt; for (const e of shot.ev || []) if (was < e[0] && clk[act] >= e[0]) play(e, ST[shot.st], shot); } if (calm) clk[act] = 20; const tau = clk[act]; marks[act].style.setProperty('--p', playing ? clamp(tau/shot.dur) : 1);
    // which places are awake
    for (let n = 0; n < NS; n++) { const s = ST[n]; if (!s) continue; let to = 0, dim = 1; SHOTS.forEach((q, m) => { if (q.st === n && q.on !== undefined && (act > m || (act === m && tau >= q.on))) to = 1; }); if (act === SHOTS.findLastIndex(q => q.st === n)) dim = 1; const here = SHOTS[act].st === n ? SHOTS[act].dim : undefined; s.dm = settle ? here ?? 1 : mix(s.dm ?? 1, here ?? 1, 1-Math.exp(-dt*3)); s.wk = settle || calm ? to : s.wk+(to-s.wk)*(1-Math.exp(-dt*(to ? 3.2 : 9))); s.wt = to ? (settle ? tau-(SHOTS[act].on || 0) || 9 : calm ? 99 : s.wt+dt) : 0; const e = scopes['s'+n], q = Math.max(.035, s.wk*s.dm); for (const [m, a, b] of e.glow) m.emissiveIntensity = mix(a, b, nk)*q; for (const [u, a] of e.holo) u.value = a*Math.max(.12, s.wk*s.dm); }
    for (const n of ['world','heart','deer']) for (const [m, a, b] of scopes[n]?.glow || []) m.emissiveIntensity = mix(a, b, nk);
    // camera
    P.x += (P.tx-P.x)*(1-Math.exp(-dt*5)); P.y += (P.ty-P.y)*(1-Math.exp(-dt*5)); const a = view(i), b = view(j), far = Math.abs(a.x-b.x) > 1, hop = far ? Math.sin(k*Math.PI) : 0, m = q => mix(a[q], b[q], k), d = m('d')*(1+hop*.12), el = Math.max(-.02, m('el')+hop*.05+P.y*.03), az = m('az')-P.x*.055, x = mix(a.x, b.x, k), lum = mix(tone(i), tone(j), k);
    const flash = pulse.update(dt, nk); shake = Math.max((shot.shake || 0)*(Math.abs(cur-act) < .5 ? 1 : 0), shake*Math.exp(-dt*2.6)); const sh = calm || settle ? 0 : shake, nx = (Math.sin(t*31)+Math.sin(t*47.3+1))*.5*sh, ny = (Math.sin(t*37.7+2)+Math.sin(t*53.1))*.5*sh;
    focus = x; { const cx = m('cx'), ff = m('f'), tx = x+cx*Math.cos(az)+ff*Math.sin(az), tz = -cx*Math.sin(az)+ff*Math.cos(az), y = m('y'); cam.position.set(tx+Math.sin(az)*Math.cos(el)*d+nx, Math.max(.35, y+Math.sin(el)*d+ny), tz+Math.cos(az)*Math.cos(el)*d); cam.lookAt(tx+nx*.5, y+ny*.5, tz); cam.rotateZ(sh*.12*Math.sin(t*29)); cam.setViewOffset(W, H, 0, m('sy')*H, W, H); }
    // colours and light
    const lit = ST[shot.st], wk = lit.wk*(lit.dm ?? 1), up = shot.life ? lit.wk : 0; life = settle ? (shot.life ? up : act/LAST*.22) : life+((shot.life ? up : act/LAST*.22)-life)*(1-Math.exp(-dt*.9));
    shade(bg, i).lerp(shade(c2, j), k); root.style.setProperty('--bg', '#'+bg.getHexString()); U.t.value = tm; U.night.value = nk; sc.fog.color.copy(bg); sc.fog.near = d+mix(1,3,nk); sc.fog.far = d+mix(37,44,nk); world(x, tm, nk, bg, life);
    const L = lum*(.72+.28*wk)*(1+flash*.25); key.intensity = mix(4.3,1.5,nk)*L; key.color.set('#FFE3BE').lerp(tmp.set('#CFE0F2'), nk); sc.environmentIntensity = mix(.33,.26,nk)*(.35+.65*L); hemi.intensity = mix(.42,.22,nk)*(.35+.65*L); hemi.color.copy(bg).lerp(tmp.set('#ffffff'), .5); rim.intensity = mix(1.5,1.9,nk)*(.5+.5*L); rim.color.set('#FFD09A').lerp(tmp.set('#54D8F0'), nk); rim2.intensity = nk;
    const danger = swarm.n; rim2.color.set('#ff7fb0').lerp(tmp.set('#FF2030'), danger); rim2.intensity = mix(danger*2.2, 1+danger*1.6, nk); accent.color.copy(PC[shot.st]); accent.intensity = mix(1.5,12,nk)*wk+flash*mix(10,18,nk); const lamp = shot.lamp || [.6,1.7,3.4]; accent.position.set(x0+lamp[0], lamp[1], lamp[2]);
    key.position.set(x-5.5, 12, 8); key.target.position.set(x, 0, 0); rim.position.set(x-7+nk*15, 6, -9); rim.target.position.set(x,1.5,0); rim2.position.set(x-8, 4, -7); rim2.target.position.set(x,1.5,0);
    // stations
    for (let n = 0; n < NS; n++) { const s = ST[n]; if (!s) continue; const off = Math.abs(x-n*SP); s.holder.visible = off < SP*.97; if (!s.holder.visible) { if (off > SP*1.02) { s.on = 0; s.since = 0; s.spin = 0; s.pops.forEach(p => { p.k = 0; p.v = 0; }); } continue; }
      if (off < SP*.72 || settle) s.on = 1; if (s.on) s.since += dt; s.vs *= Math.exp(-dt*3); if (!down) { s.spin += s.vs*dt*30; s.spin *= Math.exp(-dt*.55); } s.g.rotation.y = s.spin;
      for (const p of s.pops) { const late = s.late !== undefined && p.n >= s.late, go = late ? s.wt > (p.n-s.late)*s.gap : s.on && s.since > p.n*.055, to = late && !go ? 0 : 1; if (settle || calm) { p.k = to; p.v = 0; } else if (go || (late && p.k > .001)) { const h = Math.min(dt, .033); p.v += (-(p.k-to)*210-p.v*17)*h; p.k = Math.max(0, p.k+p.v*h); } p.o.scale.copy(p.s).multiplyScalar(Math.max(.0001, p.k)); }
      for (const g of s.tick) g(tm, dt, P); pool[n].material.opacity = mix(.05,.42,nk)*s.wk*(s.dm ?? 1)*(1-clamp(off/SP*1.6)); }
    { const s = ST[5], q = SHOTS.findIndex(q => q.sail), v = SHOTS[q].sail(clk[q]); if (s) { s.boat.position.set(v[0], v[1]+Math.sin(tm*1.5)*.06, v[2]); s.boat.rotation.z = Math.sin(tm*1.2)*.035; } }
    { const s = ST[NS-1]; if (s) { const u = smooth(s.wk); s.cz.position.set(-6.3, mix(-1.5,4.0,u), -11); s.cz.rotation.set(mix(.55,-.1,u), mix(-.3,.3,u), mix(-.4,.03,u)); } }
    // cast, heart, swarm
    ember.position.copy(heart.pos); ember.intensity = (.35+heart.beat)*mix(5,9,nk)*Math.max(.4, heart.g.scale.x);
    for (const c of ['k','i','d']) move(c, i, j, f, dt, t, settle);
    { const K = pose('k', act), face = cast.k.face, h = K[3], kx = cast.k.x ?? K[0], kz = cast.k.z ?? K[2], ky = cast.k.b?.g.position.y ?? K[1]; let tg = [kx+Math.sin(face)*h*.36+Math.cos(face)*h*.12, ky+h*.5, kz+Math.cos(face)*h*.36-Math.sin(face)*h*.12], sz = h*.105, went = false;
      const at = p => [p[0]+x0, p[1], p[2]]; if (shot.heart && !(shot.lift && tau > shot.lift)) { tg = at(shot.heart); sz = .5; went = true; } else if (shot.go && tau > shot.goAt && (shot.stay || tau < shot.back)) { tg = at(shot.go); sz = shot.stay && tau > (shot.on || 0) ? shot.stay*.55 : .5; went = true; } if (act < LAST && cur-act > .25 && i === act && SHOTS[act+1].st !== shot.st) went = false; heart.update(t, dt, tg, sz, settle, nk); }
    { const n = Math.floor(t*1.05); if (n !== beatN) { beatN = n; if (!settle) A.beat(shot.life && lit.wk > .5 ? 1.1 : .55); } }
    swarm.update(t, dt, swarmAt(shot, tau), x0, cam.position, settle); A.mood(danger);
    if (blind) return; if (nk > .04 && tier < 1) { bloom.strength = (.62+flash*.35)*nk; comp.render(); } else R.render(sc, cam); if (cast.k.b) placeBubble();
    // autoplay
    if (playing) { if (tween) { if (!tween(performance.now())) tween = null; } else if (tau > shot.dur && Math.abs(cur-act) < .02 && !chatOpen) { if (act >= LAST) setPlay(false); else glide(act+1); } }
  };

  // ---------- load the avatars ----------
  const low = () => { n = 0; slow = .016; }, wire = (b, f) => b.g.traverse(m => m.userData.fire = f), any = a => a[Math.floor(Math.random()*a.length)];
  const greet = () => { speak(any(['Iya? Mau tanya sesuatu? Tekan tombol Tanya Krisna.','Hei, awas rompinya!','Ceritanya belum selesai. Geser lagi.','Dengar? Hatinya masih berdetak.']), any(['wave','cheer','tilt','heart','nod']), 'happy'); A.chirp(); };
  const arrive = async () => { const ld = $('#ld'), bar = p => { ld.firstChild.textContent = `Krisna sedang bersiap ${Math.round(p*100)}%`; };
    try { ld.classList.add('on'); const b = await loadBuddy('models/krisna.glb', true, bar); sc.add(b.g); wire(b, greet); cast.k.b = b; low(); } catch (e) { console.warn(e); } ld.classList.remove('on'); if (act === 0) cast.k.b?.gesture('wave'); kick();
    try { const b = await loadBuddy('models/irelin.glb', false); sc.add(b.g); wire(b, () => { if (ST[1]?.wk < .5 && cur < 3.6) return; b.gesture(any(['wave','heart','tilt','cheer'])); b.feel('happy', 3); A.chirp(); }); cast.i.b = b; low(); kick(); } catch (e) { console.warn(e); } root.classList.add('cast'); };

  // ---------- ask Krisna: a small scripted brain, no AI calls ----------
  const QA = [
    [/\b(halo|hai|hei|hi|pagi|siang|sore|malam)\b/i, 'Halo juga, penyintas! Mau lihat game, gamelan, atau Kokoro.AI dulu?', 'wave'],
    [/irelin/i, 'Irelin avatar bawaan Kokoro.AI, sama seperti saya. Hati itu yang membangunkannya.', 'point', 'kokoro-ai'],
    [/kokoro|avatar|teman ai|vrm|vtuber/i, 'Kokoro.AI itu teman AI dengan avatar 3D. Bisa mengobrol, menemani belajar, latihan napas, sampai menulis jurnal.', 'heart', 'kokoro-ai'],
    [/musik|music|gamelan|bonang|lagu|midi/i, 'Nusantara Music mengubah gamelan jadi semudah piano. Bonangnya bisa langsung Anda ketuk.', 'cheer', 'nusantara-music'],
    [/opera|satwa|hewan|nyanyi|paduan/i, 'Nusantara Opera berisi paduan suara satwa Indonesia. Pilih penyanyi, lagu, dan panggungnya.', 'cheer', 'nusantara-opera'],
    [/natuna|kancil/i, 'Kancil Putih studio game saya. Game pertamanya bercerita tentang Natuna dan masih dibuat.', 'nod', 'natuna'],
    [/klenik|hantu|pocong|wayang/i, 'Laga Klenik: adu pasukan hantu kampung dalam wujud wayang. Berani lihat?', 'shock', 'laga-klenik'],
    [/game|benteng|stronghold|main/i, 'Ada Stronghold: Nusantara, Kampung Nusantara: Natuna, dan Laga Klenik. Kita mulai dari benteng, ya.', 'cheer', 'stronghold'],
    [/draw|diagram|swot|fishbone|bagan/i, 'MBA Draw papan diagram untuk SWOT, fishbone, Business Model Canvas, dan bagan alur.', 'point', 'mba-draw'],
    [/mba|bisnis|belajar|simulasi/i, 'MBA Lab berisi simulasi bisnis singkat. Anda boleh salah berkali-kali di sana.', 'nod', 'mba-lab'],
    [/buku|sejarah|jilid|baca/i, 'Saya sedang menulis sejarah AI dalam sepuluh jilid. Judulnya Perkembangan AI.', 'think', 'perkembangan-ai'],
    [/kontak|hubungi|pesan|kerja sama|kerjasama|email|linkedin|instagram/i, 'Paling gampang lewat LinkedIn atau Instagram. Saya antar ke tombolnya.', 'bow', 'kontak'],
    [/teknologi|unity|kode|coding|program|three|bahasa/i, 'Unity dan C# untuk game, web untuk yang lain, ditambah audio, MIDI, dan model 3D.', 'think', 'tentang'],
    [/siapa|krisna|kamu|anda|tentang/i, 'Saya avatar Krisna Mughni dari Kokoro.AI. Krisna yang asli full-cycle developer: kode, suara, sampai model 3D.', 'wave', 'tentang'],
    [/makasih|terima kasih|thanks/i, 'Sama-sama. Hati-hati di jalan pulang, banyak puing.', 'heart']];
  const log = $('#log'), put = (t, me) => { const p = document.createElement('p'); p.textContent = t; if (me) p.className = 'me'; log.append(p); log.scrollTop = log.scrollHeight; return p; };
  const voice = text => { const S = window.speechSynthesis, b = cast.k.b; if (!S || !A.on) return; const v = S.getVoices().find(v => /^id/i.test(v.lang)); if (!v) return; S.cancel(); const u = new SpeechSynthesisUtterance(text); u.voice = v; u.lang = v.lang; u.rate = 1.05; u.pitch = 1.05; u.onend = () => b?.hush(); if (b) b.sayEnd = b.t+20; S.speak(u); };
  const ask = q => { q = q.trim(); if (!q) return; setPlay(false); put(q, true); const r = QA.find(x => x[0].test(q)) || [0, 'Itu belum ada di catatan saya. Coba tanya soal game, gamelan, atau Kokoro.AI.', 'tilt']; cast.k.b?.gesture('think'); setTimeout(() => { put(r[1]); speak(r[1], r[2], 'happy'); voice(r[1]); if (r[3]) document.getElementById(r[3]).scrollIntoView(); kick(); }, calm ? 0 : 420); };
  const chat = v => { chatOpen = v; $('#chat').hidden = !v; $('#ask').setAttribute('aria-expanded', v); if (v) { if (!log.children.length) put('Halo! Mau tanya apa soal Krisna dan karyanya?'); $('#q').focus({preventScroll:true}); cast.k.b?.gesture('welcome'); } else { window.speechSynthesis?.cancel(); $('#ask').focus({preventScroll:true}); } kick(); };
  $('#ask').onclick = () => chat(!chatOpen); $('#shut').onclick = () => chat(false); $('#form').onsubmit = e => { e.preventDefault(); ask($('#q').value); $('#q').value = ''; }; $('#chips').onclick = e => { const b = e.target.closest('button'); if (b) ask(b.textContent); };
  addEventListener('keydown', e => { if (e.key === 'Escape' && chatOpen) chat(false); });

  // ---------- loop, with quality that steps down if frames are slow ----------
  let slow = 0, n = 0; const adapt = dt => { if (++n < 20) return; slow = slow*.95+dt*.05; if (slow > .03 && n > 70) { n = 0; slow = .016; tier++; if (tier === 1) pr = Math.min(pr, 1.25); else if (tier === 2) pr = 1; else if (tier === 3) { key.shadow.mapSize.set(1024,1024); key.shadow.map?.dispose(); key.shadow.map = null; pr = .8; } if (tier < 4) size(); } };
  let raf = 0, idle = 0, ready = false; const loop = ms => { raf = 0; const t = ms/1000, dt = Math.min(.1, t-last || .016); last = t; if (document.hidden) return; frame(t-T0, dt); if (!calm) adapt(dt); if (!calm || (idle -= dt) > 0) raf = requestAnimationFrame(loop); };
  kick = () => { idle = 1.2; if (!raf && !TEST && ready) { last = performance.now()/1000; raf = requestAnimationFrame(loop); } };
  document.addEventListener('visibilitychange', () => kick());
  size(); cur = want; build(SHOTS[Math.round(cur)].st);
  if (TEST) { // stills: shot(index, night, seconds into the shot)
    window.shot = (i, nt, tau = SHOTS[i].dur) => { SHOTS.forEach((s, q) => { if (Math.abs(q-i) < 2) build(s.st); clk[q] = q < i ? 99 : 0; }); night = nt; paint(); want = cur = i; clk[i] = tau; P.tx = P.ty = P.x = P.y = 0; const q = SHOTS[i]; for (const c of ['k','i']) { const b = cast[c].b; if (!b) continue; const last = n => (q.ev || []).filter(e => e[1] === n && e[0] <= tau).pop(), g = last(c), m = last(c+'m'); b.vrm.springBoneManager?.reset(); b.ges = null; b.mood = 'relaxed'; b.moodUntil = 0; b.sayEnd = 0; if (g) { b.gesture(g[2]); b.t += Math.min(1.05, Math.max(.5, tau-g[0])); } if (m) b.feel(m[2], 4); } frame(tau, .001, true); frame(tau, .016, true); return act; };
    // moving pictures: go(from, to) then step(seconds) plays the film without drawing until the last frame
    window.go = (a, b, tau = 0) => { SHOTS.forEach((s, q) => { if (Math.abs(q-a) < 3) build(s.st); clk[q] = 0; }); act = -1; cur = a; want = a; frame(0, .001, true); clk[a] = tau; want = b; T0 = 0; }; window.step = (sec, dt = 1/30) => { const n = Math.max(1, Math.round(sec/dt)); for (let q = 0; q < n; q++) { blind = q < n-1; T0 += dt; frame(T0, dt); } blind = false; return [act, +cur.toFixed(2), +clk[act].toFixed(2)]; };
    window.meet = arrive; window.probe = () => ({bg:R.info.render.triangles, calls:R.info.render.calls}); ready = true; root.classList.add('ready'); }
  else { ready = true; T0 = performance.now()/1000; root.classList.add('ready'); kick(); setTimeout(arrive, 350);
    // build the remaining stations in idle slices, nearest first
    const q = make.map((_, i) => i), next = () => { const i = q.shift(); if (i === undefined) return; if (!ST[i]) { build(i); ST[i].holder.visible = false; low(); } setTimeout(next, 60); }; setTimeout(next, 900); }
}
