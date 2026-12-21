// Offline renderer: plays the film frame by frame so it can be saved as video. Visitors never load this file.
import * as T from 'three';
import {hero, kokoro, opera, music, fort, natuna, klenik, lab, draw, buku, about, kontak, wasteland, kancil, screens, scoped, scopes, U} from './world.js';
import {SHOTS, CLIPS, LAST, SP, makeHeart, makePulse, makeSwarm, swarmAt} from './film.js';
import {loadBuddy} from './buddy.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {SMAAPass} from 'three/addons/postprocessing/SMAAPass.js';

// the same film every time: Math.random is seeded
let seed = 20261221; Math.random = () => (seed = seed*16807%2147483647)/2147483647;
const BG = SHOTS.map(s => s.bg.map(c => new T.Color(c))), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a+(b-a)*k, smooth = u => u*u*(3-2*u);
let now = 0; // film time in seconds

// ---------- score: synthesised into an offline audio buffer ----------
const RATE = 32000, A = (() => { let ctx, out, bed, low; const boot = () => ctx;
  const S = [0,240,480,720,960], f = n => 262*2**((S[((n%5)+5)%5]+1200*Math.floor(n/5))/1200);
  const tone = (fr, t0, d, a, type = 'sine') => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = fr; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(a, t0+.006); g.gain.exponentialRampToValueAtTime(.0001, t0+d); o.connect(g).connect(out); o.start(t0); o.stop(t0+d+.05); };
  const atmosphere = () => { const N = ctx.sampleRate*4, b = ctx.createBuffer(1, N, ctx.sampleRate), d = b.getChannelData(0); let q = 0; for (let i = 0; i < N; i++) { q = q*.985+(Math.random()*2-1)*.05; d[i] = q; } for (let i = 0; i < 4000; i++) { const k = i/4000; d[i] = d[i]*k+d[N-4000+i]*(1-k); } const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(); s.buffer = b; s.loop = true; s.loopEnd = (N-4000)/ctx.sampleRate; f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = .5; bed = ctx.createGain(); bed.gain.value = .32; s.connect(f).connect(bed).connect(out); s.start();
    low = ctx.createGain(); low.gain.value = 0; const lf = ctx.createBiquadFilter(); lf.type = 'lowpass'; lf.frequency.value = 190; for (const fr of [41, 43.4, 61.7]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fr; o.connect(lf); o.start(); } lf.connect(low).connect(out); };
  return { start(sec) { ctx = new OfflineAudioContext(1, Math.ceil(sec*RATE), RATE); out = ctx.createDynamicsCompressor(); const v = ctx.createGain(); v.gain.value = .5; out.connect(v).connect(ctx.destination); atmosphere(); }, stop() { const c = ctx; ctx = null; return c; },
    mood(swarm) { if (ctx) low.gain.setTargetAtTime(swarm*.34, now, .4); },
    beat(k = 1) { if (!ctx) return; const t = now; for (const [d, a] of [[0,.5],[.23,.34]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(92, t+d); o.frequency.exponentialRampToValueAtTime(38, t+d+.13); g.gain.setValueAtTime(0, t+d); g.gain.linearRampToValueAtTime(a*k, t+d+.012); g.gain.exponentialRampToValueAtTime(.0001, t+d+.22); o.connect(g).connect(out); o.start(t+d); o.stop(t+d+.25); } },
    wake() { if (!boot()) return; const t = now; this.beat(1.6); [0,2,4,5,7].forEach((n, i) => tone(f(n), t+.05+i*.09, 2.2, .13)); },
    growl() { if (!boot()) return; const t = now, o = ctx.createOscillator(), l = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(58, t); o.frequency.exponentialRampToValueAtTime(34, t+1.6); l.type = 'lowpass'; l.frequency.setValueAtTime(520, t); l.frequency.exponentialRampToValueAtTime(110, t+1.6); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.4, t+.2); g.gain.exponentialRampToValueAtTime(.0001, t+1.8); o.connect(l).connect(g).connect(out); o.start(t); o.stop(t+1.9); },
    finale() { if (!boot()) return; const t = now; this.gong(-9); [0,2,4,5,7,9,10,12,10,9,12,14].forEach((n, i) => tone(f(n), t+.7+i*.24, 2.4, .15)); [-5,-2,0].forEach(n => tone(f(n), t+.7, 5, .12, 'triangle')); },
    gong(n) { if (!boot()) return; const t = now, b = f(n), L = n < 0 ? 6 : 2.6; [[1,.34],[1.004,.2],[1.52,.13],[2.03,.12],[2.76,.07],[3.44,.04],[4.6,.025]].forEach(([r, a], i) => tone(b*r, t, L/(1+i*.42), a)); },
    chirp() { if (!boot()) return; const t = now; [7,9,11].forEach((n, i) => tone(f(n), t+i*.09, .35, .16, 'triangle')); },
    boo() { if (!boot()) return; const t = now, o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(520, t); o.frequency.exponentialRampToValueAtTime(190, t+.9); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.22, t+.08); g.gain.exponentialRampToValueAtTime(.0001, t+1); const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 9; lg.gain.value = 16; l.connect(lg).connect(o.frequency); o.connect(g).connect(out); o.start(t); l.start(t); o.stop(t+1.1); l.stop(t+1.1); },
    sing(n) { if (!boot()) return; const t = now, b = f([-5,-2,0,3][n%4]), g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.5, t+.12); g.gain.setValueAtTime(.5, t+1); g.gain.linearRampToValueAtTime(0, t+1.5); g.connect(out); const v = ctx.createOscillator(), vg = ctx.createGain(); v.frequency.value = 5.5; vg.gain.value = b*.012; v.connect(vg); v.start(t); v.stop(t+1.6); for (const [fr, q, a] of [[730,9,1],[1090,10,.55],[2440,12,.2]]) { const o = ctx.createOscillator(), p = ctx.createBiquadFilter(), k = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = b; vg.connect(o.frequency); p.type = 'bandpass'; p.frequency.value = fr; p.Q.value = q; k.gain.value = a; o.connect(p).connect(k).connect(g); o.start(t); o.stop(t+1.6); } } }; })();
const R = new T.WebGLRenderer({canvas:document.querySelector('#c'), antialias:false, preserveDrawingBuffer:true});
R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.12;
  const sc = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, .5, 220), bg = new T.Color(); sc.fog = new T.Fog(bg, 24, 74);
  // studio environment from soft boxes
  { const e = new T.Scene(), b = (c, k, p, s) => { const m = new T.Mesh(new T.PlaneGeometry(1,1), new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k), side:T.DoubleSide})); m.position.set(...p); m.scale.set(...s,1); m.lookAt(0,0,0); e.add(m); };
    e.add(new T.Mesh(new T.SphereGeometry(20,32,16), new T.MeshBasicMaterial({color:'#8d93a0', side:T.BackSide}))); b('#ffffff',9,[0,9,2],[9,5]); b('#fff1dc',6,[-9,4,5],[4,8]); b('#dfeaff',5,[9,3,3],[3,8]); b('#ffffff',3,[0,3,-10],[12,3]); b('#fffaf0',1.5,[-3,4.5,11],[13,6]); b('#3b3f4a',1,[0,-9,0],[24,24]);
    const pm = new T.PMREMGenerator(R); sc.environment = pm.fromScene(e, .02).texture; pm.dispose(); }
  const key = new T.DirectionalLight('#fff4e2', 2.4); key.castShadow = true; key.shadow.mapSize.set(2048,2048); Object.assign(key.shadow.camera, {left:-10,right:10,top:10,bottom:-6,near:1,far:44}); key.shadow.radius = 5; key.shadow.bias = -.0004; key.shadow.normalBias = .03; sc.add(key, key.target);
  const rim = new T.DirectionalLight('#8fb4ff', .4), rim2 = new T.DirectionalLight('#ff7fb0', 0), hemi = new T.HemisphereLight('#ffffff', '#c9b79c', .5); sc.add(rim, rim.target, rim2, rim2.target, hemi);
  const accent = new T.PointLight('#FF3D7F', 0, 14, 1.6), ember = new T.PointLight('#FF3D7F', 0, 9, 1.7); sc.add(accent, ember);
  const pt = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createRadialGradient(128,128,0,128,128,128); g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(.35,'rgba(255,255,255,.5)'); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0,0,256,256); return new T.CanvasTexture(c); })();

  // ---------- stations ----------
  const make = [hero, kokoro, opera, music, fort, natuna, klenik, lab, draw, buku, about, kontak], ST = [], pool = [], NS = make.length;
  const POOL = ['#FF3D7F','#FF3D7F','#FFB45A','#FFA62B','#3FEFE2','#3FC8E8','#FF8A2B','#3FEFE2','#FF3D7F','#3FEFE2','#FF9A3A','#FF3D7F'], PC = POOL.map(c => new T.Color(c));
  let W = 1, H = 1, asp = 1, port = false, night = true, nk = 1;
  const build = i => { if (ST[i]) return ST[i]; const s = scoped('s'+i, () => make[i](A)), holder = new T.Group(); holder.position.x = i*SP; holder.add(s.g); sc.add(holder); s.holder = holder; s.lay?.(port); s.pops = []; s.g.traverse(o => { if (o.userData.pop !== undefined) s.pops.push({o, s:o.scale.clone(), n:o.userData.pop, k:0, v:0}); }); Object.assign(s, {on:0, since:0, wk:0, wt:0});
    const m = new T.Mesh(new T.PlaneGeometry(19,19), new T.MeshBasicMaterial({map:pt, color:POOL[i], transparent:true, opacity:0, depthWrite:false, blending:T.AdditiveBlending})); m.rotation.x = -Math.PI/2; m.position.y = .05; m.renderOrder = 1; m.material.fog = false; holder.add(m); pool[i] = m; return ST[i] = s; };
  const world = wasteland(sc, SP*(NS-1)), heart = makeHeart(sc, pt), pulse = makePulse(sc), swarm = makeSwarm(sc), panels = scoped('panels', screens); sc.add(panels.g);
  const comp = new EffectComposer(R, new T.WebGLRenderTarget(4, 4, {type:T.HalfFloatType, samples:0})), bloom = new UnrealBloomPass(new T.Vector2(4, 4), .6, .5, 1.0); comp.addPass(new RenderPass(sc, cam)); comp.addPass(bloom); comp.addPass(new OutputPass()); const smaa = new SMAAPass(4, 4); comp.addPass(smaa);
  bloom.separableBlurMaterials.forEach((m, i) => { const K = [3,5,7,9,11][i], s = K/2.2; m.uniforms.gaussianCoefficients.value = Array.from({length:K}, (_, q) => Math.exp(-.5*q*q/(s*s))); }); // rounder halos than the stock kernel

  // ---------- film clock and camera ----------
  const clk = SHOTS.map(() => 0); let act = -1, cur = 0, want = 0, shake = 0, life = 0, beatN = -1, focus = 0, blind = false, log = [];
  const size = (w, h, ratio) => { W = w; H = h; asp = W/H; port = asp < .95; R.setPixelRatio(ratio); R.setSize(W, H, false); comp.setPixelRatio(ratio); comp.setSize(W, H); cam.aspect = asp; ST[0]?.lay?.(port); };
  const ease = f => { const u = clamp((f-.1)/.8); return u*u*u*(u*(u*6-15)+10); };
  const F = ['need0','need1','y','el','az','cx','f'], flat = (s, o) => ({need0:s.need[0], need1:s.need[1], y:s.y, el:s.el, az:s.az, cx:s.cx || 0, f:0, ...o, ...(o?.need ? {need0:o.need[0], need1:o.need[1]} : 0)});
  // the lower quarter of every frame is left calm for the words that the page puts there
  const view = i => { const q = SHOTS[i], s = build(q.st), o = port ? {...q.cam, ...q.port} : q.cam, b = flat(s, o), a = q.from ? flat(s, {...o, ...q.from, ...(port ? q.portFrom : 0)}) : b, e = q.from ? smooth(clamp((clk[i]-(q.hold || 0))/(q.push || 3))) : 1, v = {}; for (const k of F) v[k] = mix(a[k], b[k], e); const tf = Math.tan(cam.fov*Math.PI/360), ah = q.full ? .98 : port ? .6 : .8, aw = q.full ? 1 : port ? 1.12 : .94; v.d = Math.max(v.need0/(2*tf*asp*aw), v.need1/(2*tf*ah))*(1+.05*(1-smooth(Math.min(1, clk[i]/(q.len || 4))))); v.x = q.st*SP; v.sy = q.full ? 0 : port ? .108 : .08; v.sx = q.full ? (port ? 0 : .055) : port ? 0 : .03; return v; };

  // ---------- the cast ----------
  const cast = {k:{b:null, face:0}, i:{b:null, face:0}, d:{face:0}}; let ph = 0;
  const deer = scoped('deer', () => { const g = new T.Group(), stand = kancil(false), run = kancil(true); g.add(stand, run); sc.add(g); return {g, stand, run}; }); cast.d.g = deer.g; deer.g.visible = false;
  const pose = (c, i) => { const q = SHOTS[i], v = typeof q[c] === 'function' ? q[c](clk[i], port) : q[c]; let [x, y, z, h, r, m] = v; if (q.sail) { const b = q.sail(clk[i]), bob = Math.sin(U.t.value*1.5)*.06; x += b[0]; y += b[1]+bob-.62; z += b[2]; } return [x+q.st*SP, y, z, h, r, m || 0]; };
  function move(c, i, j, f, dt, t, settle) {
    const o = cast[c], g = c === 'd' ? o.g : o.b?.g; if (!g) return; const k = ease(c === 'k' ? f : c === 'i' ? clamp(f*1.08-.08) : clamp(f*1.05)), a = pose(c, i), b = pose(c, j), x = mix(a[0], b[0], k), z = mix(a[2], b[2], k), h = mix(a[3], b[3], k), gap = Math.abs(b[0]-a[0]) > 3, y = mix(a[1], b[1], k)+(Math.abs(a[1]-b[1]) > .3 && gap ? Math.sin(k*Math.PI)*1.1 : 0);
    const v = settle || o.x === undefined || dt <= 0 ? 0 : (x-o.x)/dt, vz = settle || o.z === undefined || dt <= 0 ? 0 : (z-o.z)/dt; o.x = x; o.z = z; const q = SHOTS[act], tall = c === 'd' ? h*3 : h, go = clamp(Math.hypot(v, vz)/(tall*1.5)), run = q.rush && k < .5 ? Math.max(go, .85) : go > .1 ? go : 0;
    const want = run && !(q.rush && k < .5) ? Math.atan2(v, vz || .0001) : mix(a[4], b[4], k); let df = c === 'd' ? 0 : ((want-o.face+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI; o.face = settle ? want : o.face+df*(1-Math.exp(-dt*9)); g.visible = Math.abs(x-focus) < 17;
    if (c === 'd') { ph += dt*9*run; const leap = k < .5 ? a[5] : b[5], r = run || leap; deer.run.visible = !!r; deer.stand.visible = !r; const turn = run ? (v < 0 ? Math.PI : 0) : mix(a[4], b[4], k); o.face = settle ? turn : o.face+(turn-o.face)*(1-Math.exp(-dt*9)); g.scale.setScalar(h); g.position.set(x, y+h*(leap ? 0 : r ? .95+Math.abs(Math.sin(ph))*.75 : 1.18)+(leap ? Math.sin(t*1.7)*.1 : 0), z); g.rotation.set(0, o.face, run ? Math.cos(ph)*.22 : 0); deer.stand.userData.head.rotation.z = -.04+Math.sin(t*1.3)*.08; return; }
    g.position.set(x, y, z); g.rotation.y = o.face; g.scale.setScalar(h/o.b.h); if (!g.visible) return; const gaze = q.swarm && !q.swarm.then?.[1].lantern ? .35 : 0; o.b.update(dt, {px:q.look?.[0] || 0, py:q.look ? q.look[1] : gaze, run, still:settle, sleep:c === 'i' && ST[1] ? (cur < 3.6 ? 1-smooth(ST[1].wk) : 0) : 0, sit:q.sit ? smooth(clamp(1-Math.abs(cur-act)*3)) : 0});
  }
  const play = (e, s, q) => { const [, name, a, b, c] = e, x = q.st*SP; if (name === 'k' || name === 'i') cast[name].b?.gesture(a); else if (name === 'km' || name === 'im') cast[name[0]].b?.feel(a, 4); else if (name === 'hit') s.hits[a]?.[1](); else if (name === 'bonang') s.rg[a](); else if (name === 'strike') s.strike(); else if (name === 'pulse') pulse.fire(a[0]+x, a[1], a[2], b, c); else if (name === 'shake') shake = Math.max(shake, a); else if (name === 'gong') A.gong(a); else A[name]?.(a); };

  // ---------- one frame ----------
  const tmp = new T.Color(), tmp2 = new T.Color(), tmp3 = new T.Color(), c2 = new T.Color(), P = {x:0, y:0};
  // when a shot wakes its station, colour and light change with the wake, not with the cut
  const woken = q => { const s = SHOTS[q], p = SHOTS[q-1]; return s.on && p?.st === s.st ? ST[s.st]?.wk ?? 1 : 1; }, toneOf = q => mix(SHOTS[q-1]?.lum ?? 1, SHOTS[q].lum, woken(q)), shade = (out, q) => { out.copy(BG[q][0]).lerp(tmp2.copy(BG[q][1]), nk); const w = woken(q); if (w < 1) out.lerp(tmp2.copy(BG[q-1][0]).lerp(tmp3.copy(BG[q-1][1]), nk), 1-w); return out; };
  const frame = (t, dt, settle) => {
    if (settle) cur = want; else { const gap = want-cur, v = .9*dt; cur = Math.abs(gap) <= v ? want : cur+Math.sign(gap)*v; }
    const i = Math.min(LAST, Math.floor(cur)), j = Math.min(LAST, i+1), f = cur-i, k = ease(f), here = k < .5 ? i : j; if (here !== act) { act = here; log.push([SHOTS[act].id, +now.toFixed(3)]); }
    const shot = SHOTS[act], x0 = shot.st*SP, portrait = shot.id === 'awal'; build(shot.st); SHOTS.forEach((_, q) => { if (q !== act && Math.abs(cur-q) > .97) clk[q] = 0; });
    if (!settle && Math.abs(cur-act) < .3) { const was = clk[act]; clk[act] += dt; for (const e of shot.ev || []) if (was < e[0] && clk[act] >= e[0]) play(e, ST[shot.st], shot); } const tau = clk[act];
    for (let n = 0; n < NS; n++) { const s = ST[n]; if (!s) continue; let to = 0; SHOTS.forEach((q, m) => { if (q.st === n && q.on !== undefined && (act > m || (act === m && tau >= q.on))) to = 1; }); const dim = SHOTS[act].st === n ? SHOTS[act].dim : undefined; s.dm = settle ? dim ?? 1 : mix(s.dm ?? 1, dim ?? 1, 1-Math.exp(-dt*3)); s.wk = settle ? to : s.wk+(to-s.wk)*(1-Math.exp(-dt*(to ? 3.2 : 9))); s.wt = to ? s.wt+dt : 0; const e = scopes['s'+n], q = Math.max(.035, s.wk*s.dm); for (const [m, a, b] of e.glow) m.emissiveIntensity = mix(a, b, nk)*q; for (const [u, a] of e.holo) u.value = a*Math.max(.12, s.wk*s.dm); }
    for (const n of ['world','heart','deer','panels']) for (const [m, a, b] of scopes[n]?.glow || []) m.emissiveIntensity = mix(a, b, nk);
    // camera
    const a = view(i), b = view(j), far = Math.abs(a.x-b.x) > 1, hop = far ? Math.sin(k*Math.PI) : 0, m = q => mix(a[q], b[q], k), d = m('d')*(1+hop*.12), el = Math.max(-.02, m('el')+hop*.05), az = m('az')+(portrait ? Math.sin(t*Math.PI/3)*.035 : 0), x = mix(a.x, b.x, k), lum = mix(toneOf(i), toneOf(j), k);
    const flash = pulse.update(dt, nk); shake = Math.max((shot.shake || 0)*(Math.abs(cur-act) < .5 ? 1 : 0), shake*Math.exp(-dt*2.6)); const sh = settle ? 0 : shake, nx = (Math.sin(t*31)+Math.sin(t*47.3+1))*.5*sh, ny = (Math.sin(t*37.7+2)+Math.sin(t*53.1))*.5*sh;
    focus = x; { const cx = m('cx'), ff = m('f'), tx = x+cx*Math.cos(az)+ff*Math.sin(az), tz = -cx*Math.sin(az)+ff*Math.cos(az), y = m('y'); cam.position.set(tx+Math.sin(az)*Math.cos(el)*d+nx, Math.max(.35, y+Math.sin(el)*d+ny), tz+Math.cos(az)*Math.cos(el)*d); cam.lookAt(tx+nx*.5, y+ny*.5, tz); cam.rotateZ(sh*.12*Math.sin(t*29)); cam.setViewOffset(W, H, -m('sx')*W, m('sy')*H, W, H); }
    // colours and light
    const lit = ST[shot.st], wk = lit.wk*(lit.dm ?? 1), up = shot.life ? lit.wk : 0; life = settle ? (shot.life ? up : act/LAST*.22) : life+((shot.life ? up : act/LAST*.22)-life)*(1-Math.exp(-dt*.9));
    shade(bg, i).lerp(shade(c2, j), k); U.t.value = t; U.night.value = nk; sc.fog.color.copy(bg); sc.fog.near = d+mix(1,3,nk); sc.fog.far = d+mix(37,44,nk); world(x, t, nk, bg, life);
    const L = lum*(.72+.28*wk)*(1+flash*.25); key.intensity = mix(4.3,1.5,nk)*L; key.color.set('#FFE3BE').lerp(tmp.set('#CFE0F2'), nk); sc.environmentIntensity = mix(.33,.26,nk)*(.35+.65*L); hemi.intensity = mix(.62,.4,nk)*(.4+.6*L); hemi.color.copy(bg).lerp(tmp.set('#ffffff'), .5); rim.intensity = mix(1.5,1.9,nk)*(.5+.5*L); rim.color.set('#FFD09A').lerp(tmp.set('#54D8F0'), nk);
    const danger = swarm.n; rim2.color.set('#ff7fb0').lerp(tmp.set('#FF2030'), danger); rim2.intensity = mix(danger*2.2, 1+danger*1.6, nk); accent.color.copy(PC[shot.st]); accent.intensity = mix(1.5,12,nk)*wk+flash*mix(10,18,nk); const lamp = shot.lamp || [.6,1.7,3.4]; accent.position.set(x0+lamp[0], lamp[1], lamp[2]);
    key.position.set(x-5.5, 12, 8); key.target.position.set(x, 0, 0); rim.position.set(x-7+nk*15, 6, -9); rim.target.position.set(x,1.5,0); rim2.position.set(x-8, 4, -7); rim2.target.position.set(x,1.5,0);
    if (portrait) { key.position.set(x-9, 6.5, 2.4); key.color.set('#FFD9B8').lerp(tmp.set('#FFC6D6'), nk); key.intensity *= mix(1.05,2.0,nk); hemi.intensity *= mix(.75,.55,nk); rim.position.set(x+13, 5, -2); rim.intensity = mix(1.6,2.6,nk); rim2.intensity = 0; accent.intensity *= .35; }
    // stations
    for (let n = 0; n < NS; n++) { const s = ST[n]; if (!s) continue; const off = Math.abs(x-n*SP); s.holder.visible = off < SP*.97; if (!s.holder.visible) continue; if (off < SP*.72 || settle) s.on = 1; if (s.on) s.since += dt;
      for (const p of s.pops) { const late = s.late !== undefined && p.n >= s.late, go = late ? s.wt > (p.n-s.late)*s.gap : s.on && s.since > p.n*.055, to = late && !go ? 0 : 1; if (settle) { p.k = to; p.v = 0; } else if (go || (late && p.k > .001)) { const h = Math.min(dt, .033); p.v += (-(p.k-to)*210-p.v*17)*h; p.k = Math.max(0, p.k+p.v*h); } p.o.scale.copy(p.s).multiplyScalar(Math.max(.0001, p.k)); }
      for (const g of s.tick) g(t, dt, P); pool[n].material.opacity = portrait ? 0 : mix(.05,.42,nk)*s.wk*(s.dm ?? 1)*(1-clamp(off/SP*1.6)); }
    { const s = ST[5], q = SHOTS.findIndex(q => q.sail), v = SHOTS[q].sail(clk[q]); if (s) { s.boat.position.set(v[0], v[1]+Math.sin(t*1.5)*.06, v[2]); s.boat.rotation.z = Math.sin(t*1.2)*.035; } }
    { const s = ST[NS-1]; if (s) { const u = smooth(s.wk); s.cz.position.set(-6.3, mix(-1.5,4.0,u), -11); s.cz.rotation.set(mix(.55,-.1,u), mix(-.3,.3,u), mix(-.4,.03,u)); } }
    // opening portrait: seven screens sway around him, one per project
    panels.g.visible = portrait; if (portrait) { const K = pose('k', act), h = K[3], cy = h*.74, rx = h*(port ? .43 : .66), rz = h*.42; panels.g.position.set(K[0], cy, K[2]); panels.out.forEach((s, n) => { const u = n/7*Math.PI*2+.45+Math.sin(t*Math.PI/3)*.16, y = [.62,-.5,.18,.95,-.62,port ? .42 : -1.0,-.2][n]*h*(port ? .27 : .19); s.position.set(Math.sin(u)*rx, y+Math.sin(t*Math.PI/3+n*1.7)*.09, Math.cos(u)*rz); s.rotation.set(0, Math.sin(u)*.75, Math.sin(n*2.1)*.09); s.scale.setScalar(h*.135*(Math.cos(u) > .55 ? .8 : 1)); }); }
    // cast, heart, swarm
    ember.position.copy(heart.pos); ember.intensity = portrait ? 0 : (.35+heart.beat)*mix(5,9,nk)*Math.max(.4, heart.g.scale.x);
    for (const c of ['k','i','d']) move(c, i, j, f, dt, t, settle); if (portrait) deer.g.visible = false;
    { const K = pose('k', act), face = cast.k.face, h = K[3], kx = cast.k.x ?? K[0], kz = cast.k.z ?? K[2], ky = cast.k.b?.g.position.y ?? K[1]; let tg = [kx+Math.sin(face)*h*.36+Math.cos(face)*h*.12, ky+h*.5, kz+Math.cos(face)*h*.36-Math.sin(face)*h*.12], sz = h*.105;
      const at = p => [p[0]+x0, p[1], p[2]]; if (shot.heart && !(shot.lift && tau > shot.lift)) { tg = at(shot.heart); sz = .5; } else if (shot.go && tau > shot.goAt && (shot.stay || tau < shot.back)) { tg = at(shot.go); sz = shot.stay && tau > (shot.on || 0) ? shot.stay*.55 : .5; } heart.update(t, dt, tg, sz, settle, nk); heart.g.visible = !portrait; }
    { const n = Math.floor(t*1.05); if (n !== beatN) { beatN = n; if (!settle) A.beat(shot.life && lit.wk > .5 ? 1.1 : .55); } }
    swarm.update(t, dt, swarmAt(shot, tau), x0, cam.position, settle); A.mood(danger);
    if (blind) return; bloom.enabled = nk > .04; bloom.strength = .62+flash*.35; comp.render();
  };

  // ---------- driving it: one clip after another, 24 frames a second, two physics steps each ----------
  const FPS = 24, holds = CLIPS.flatMap(c => c.shots.map(s => [SHOTS.findIndex(q => q.id === s[0]), s[1], c.id])); let ptr = 0, done = false, n = 0;
  holds.forEach(([i, len]) => SHOTS[i].len = len);
  const tick = dt => { now += dt; const [i, len] = holds[ptr]; if (cur === i && clk[i] >= len) { if (ptr < holds.length-1) want = holds[++ptr][0]; else done = true; } frame(now, dt); };
  const advance = draw => { blind = true; tick(1/48); blind = !draw; tick(1/48); blind = false; n++; return {n, clip:holds[ptr][2], done}; };
  // softer, darker shading and a neon rim, so the avatars sit in the light of the scene
  const shadeAvatar = b => b.vrm.scene.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.isMToonMaterial && !m.isOutline) { m.shadeColorFactor.copy(m.color).multiply(tmp.set(night ? '#54406E' : '#A07C6C')); m.shadingToonyFactor = .35; m.shadingShiftFactor = -.08; m.parametricRimColorFactor.set(night ? '#2FB8C4' : '#FFE0B0').multiplyScalar(night ? .7 : .35); m.parametricRimFresnelPowerFactor = 3.6; m.parametricRimLiftFactor = .04; m.rimLightingMixFactor = 0; m.giEqualizationFactor = .5; } });
  window.film = {
    async load(w, h, ratio, dark) { night = dark; nk = dark ? 1 : 0; size(w, h, ratio); for (const [c, f, boy] of [['k','krisna',true],['i','irelin',false]]) { const b = await loadBuddy(`models/${f}.glb`, boy); sc.add(b.g); b.t = 0; cast[c].b = b; shadeAvatar(b); } for (let i = 0; i < NS; i++) build(i); seed = 20261221; },
    // the story, from the heart in the sand onward
    start() { act = -1; cur = want = holds[0][0]; now = 0; n = 0; ptr = 0; done = false; blind = true; frame(0, .001, true); blind = false; clk[cur] = 0; log = []; },
    advance, shot:() => canvas.toDataURL('image/jpeg', .94),
    still(k) { const r = R.getPixelRatio(); size(W, H, k); blind = false; const c = [cur, act]; frame(now, 0); const u = canvas.toDataURL('image/jpeg', .95); size(W, H, r); return u; },
    // timing of every clip and shot, and the score
    async plan(sound) { if (sound) A.start(120); this.start(); const marks = []; let clip = null, f = 0; while (!done && f < 4000) { const r = advance(false); if (r.clip !== clip) { marks.push({id:r.clip, from:r.n-1}); clip = r.clip; } f = r.n; } marks.forEach((m, i) => m.to = marks[i+1]?.from ?? f); let pcm = null; if (sound) { const buf = await A.stop().startRendering(), d = buf.getChannelData(0), len = Math.min(d.length, Math.ceil(f/FPS*RATE)), o = new Int16Array(len); for (let i = 0; i < len; i++) o[i] = clamp(d[i], -1, 1)*32767; const u = new Uint8Array(o.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i+32768)); pcm = btoa(s); } return {frames:f, marks, log, pcm}; },
    // the opening portrait, a loop of six seconds
    portrait() { 
      act = -1; cur = want = 0; now = 0; blind = true; frame(0, .001, true); for (let i = 0; i < 96; i++) { now += 1/24; frame(now, 1/24); } blind = false; }, portraitStep(draw = true) { blind = true; now += 1/48; frame(now, 1/48); blind = !draw; now += 1/48; frame(now, 1/48); blind = false; },
    dbg:{sc, R, cam, cast, panels, ST, comp, key}
  };
  const canvas = R.domElement;
