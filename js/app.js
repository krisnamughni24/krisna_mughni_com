// App: scroll journey, camera, interaction, theme and sound.
import * as T from 'three';
import {hero, lab, draw, kokoro, opera, music, fort, natuna, klenik, buku, about, kontak, glow, glassMats} from './world.js';

const $ = q => document.querySelector(q), root = document.documentElement, TEST = /[?&]test/.test(location.search);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SECT = [...document.querySelectorAll('main section')];
// background of each station: [day, night]
const BG = [['#8CCBF2','#0B1240'],['#F9C740','#231A4E'],['#F7A9BC','#2B1036'],['#B8A6F2','#1B1150'],['#F4754F','#3A0F22'],['#8FD8BF','#04251F'],['#F3CD92','#1C1D45'],['#62CBD9','#06263F'],['#F0953A','#190D1C'],['#D9E2EE','#111A2C'],['#FFC23C','#24184A'],['#8CCBF2','#0B1240']].map(p => p.map(c => new T.Color(c)));

// sound: gamelan-like partials, off until the first tap
const A = (() => { let ctx, out, on = true; const boot = () => { if (!on) return null; if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { on = false; return null; } out = ctx.createDynamicsCompressor(); const v = ctx.createGain(); v.gain.value = .5; out.connect(v).connect(ctx.destination); } ctx.resume?.(); return ctx; };
  const S = [0,240,480,720,960], f = n => 262*2**((S[((n%5)+5)%5]+1200*Math.floor(n/5))/1200);
  const tone = (fr, t0, d, a, type = 'sine') => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = fr; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(a, t0+.006); g.gain.exponentialRampToValueAtTime(.0001, t0+d); o.connect(g).connect(out); o.start(t0); o.stop(t0+d+.05); };
  return { get on() { return on; }, set on(v) { on = v; if (!v) ctx?.suspend(); else boot(); },
    gong(n) { if (!boot()) return; const t = ctx.currentTime, b = f(n), L = n < 0 ? 6 : 2.6; [[1,.34],[1.004,.2],[1.52,.13],[2.03,.12],[2.76,.07],[3.44,.04],[4.6,.025]].forEach(([r, a], i) => tone(b*r, t, L/(1+i*.42), a)); },
    chirp() { if (!boot()) return; const t = ctx.currentTime; [7,9,11].forEach((n, i) => tone(f(n), t+i*.09, .35, .16, 'triangle')); },
    boo() { if (!boot()) return; const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(520, t); o.frequency.exponentialRampToValueAtTime(190, t+.9); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.22, t+.08); g.gain.exponentialRampToValueAtTime(.0001, t+1); const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 9; lg.gain.value = 16; l.connect(lg).connect(o.frequency); o.connect(g).connect(out); o.start(t); l.start(t); o.stop(t+1.1); l.stop(t+1.1); },
    sing(n) { if (!boot()) return; const t = ctx.currentTime, b = f([-5,-2,0,3][n%4]), g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.5, t+.12); g.gain.setValueAtTime(.5, t+1); g.gain.linearRampToValueAtTime(0, t+1.5); g.connect(out); const v = ctx.createOscillator(), vg = ctx.createGain(); v.frequency.value = 5.5; vg.gain.value = b*.012; v.connect(vg); v.start(t); v.stop(t+1.6); for (const [fr, q, a] of [[730,9,1],[1090,10,.55],[2440,12,.2]]) { const o = ctx.createOscillator(), p = ctx.createBiquadFilter(), k = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = b; vg.connect(o.frequency); p.type = 'bandpass'; p.frequency.value = fr; p.Q.value = q; k.gain.value = a; o.connect(p).connect(k).connect(g); o.start(t); o.stop(t+1.6); } } }; })();

// theme: follow the viewer, let the visitor override
let saved; try { saved = localStorage.getItem('km-mode'); } catch {}
const dark0 = () => root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
let night = saved ? saved === 'dark' : dark0(), nk = night ? 1 : 0;
const paint = () => { root.classList.toggle('night', night); root.classList.toggle('day', !night); $('#mode').setAttribute('aria-label', night ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'); $('#mode').setAttribute('aria-pressed', night); }; paint();
$('#mode').onclick = () => { night = !night; try { localStorage.setItem('km-mode', night ? 'dark' : 'light'); } catch {} paint(); if (calm) nk = night ? 1 : 0; kick(); };
$('#snd').onclick = e => { A.on = !A.on; e.currentTarget.setAttribute('aria-pressed', A.on); e.currentTarget.setAttribute('aria-label', A.on ? 'Matikan suara' : 'Nyalakan suara'); root.classList.toggle('mute', !A.on); };
new MutationObserver(() => { if (!saved) { night = dark0(); paint(); kick(); } }).observe(root, {attributes:true, attributeFilter:['data-theme']});

// side index
const ticks = $('#idx'); SECT.forEach((s, i) => { const a = document.createElement('a'); a.href = '#'+s.id; a.innerHTML = `<span>${s.dataset.n}</span><i></i>`; ticks.append(a); });
const nav = [...ticks.children];

let R, kick = () => {};
try { R = new T.WebGLRenderer({canvas:$('#c'), antialias:true, powerPreference:'high-performance', preserveDrawingBuffer:TEST}); } catch { root.classList.add('flat'); }
if (R) {
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.toneMapping = T.NeutralToneMapping; R.toneMappingExposure = 1;
  const sc = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, .5, 90), bg = new T.Color(); sc.background = bg;
  // studio environment from soft boxes
  { const e = new T.Scene(), b = (c, k, p, s) => { const m = new T.Mesh(new T.PlaneGeometry(1,1), new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k), side:T.DoubleSide})); m.position.set(...p); m.scale.set(...s,1); m.lookAt(0,0,0); e.add(m); };
    e.add(new T.Mesh(new T.SphereGeometry(20,32,16), new T.MeshBasicMaterial({color:'#8d93a0', side:T.BackSide}))); b('#ffffff',9,[0,9,2],[9,5]); b('#fff1dc',6,[-9,4,5],[4,8]); b('#dfeaff',5,[9,3,3],[3,8]); b('#ffffff',3,[0,3,-10],[12,3]); b('#fffaf0',1.5,[-3,4.5,11],[13,6]); b('#3b3f4a',1,[0,-9,0],[24,24]);
    const pm = new T.PMREMGenerator(R); sc.environment = pm.fromScene(e, .02).texture; pm.dispose(); }
  const key = new T.DirectionalLight('#fff4e2', 2.4); key.castShadow = true; key.shadow.mapSize.set(2048,2048); Object.assign(key.shadow.camera, {left:-9,right:9,top:9,bottom:-5,near:1,far:40}); key.shadow.radius = 5; key.shadow.blurSamples = 16; key.shadow.bias = -.0004; key.shadow.normalBias = .03; sc.add(key, key.target);
  const rim = new T.DirectionalLight('#8fb4ff', .4), rim2 = new T.DirectionalLight('#ff7fb0', 0), hemi = new T.HemisphereLight('#ffffff', '#c9b79c', .5); sc.add(rim, rim.target, rim2, rim2.target, hemi);
  const shade = new T.ShadowMaterial({opacity:.3}), floor = new T.Mesh(new T.PlaneGeometry(400,120), shade); floor.rotation.x = -Math.PI/2; floor.position.y = -.002; floor.receiveShadow = true; sc.add(floor);
  const pt = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createRadialGradient(128,128,0,128,128,128); g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(.35,'rgba(255,255,255,.5)'); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0,0,256,256); return new T.CanvasTexture(c); })();

  const SP = 20, make = [hero, lab, draw, kokoro, opera, music, fort, natuna, klenik, buku, about, kontak], ST = [], pool = [];
  const POOL = ['#6D8CFF','#FFC35A','#FF7FB0','#A98BFF','#FF6A5A','#4FE0A8','#FFB86A','#4FD6FF','#FF9A3D','#8FB4FF','#FFC35A','#6D8CFF'];
  const build = i => { if (ST[i]) return ST[i]; const s = make[i](A); const holder = new T.Group(); holder.position.x = i*SP; holder.add(s.g); sc.add(holder); s.holder = holder; s.lay?.(port); s.pops = []; s.g.traverse(o => { if (o.userData.pop !== undefined) s.pops.push({o, s:o.scale.clone(), n:o.userData.pop, k:0, v:0}); }); s.on = 0; s.since = 0; s.spin = 0; s.vs = 0; s.hitObj = s.hits.map(h => { h[0].traverse(m => m.userData.fire = m.userData.fire || h[1]); return h[0]; });
    const m = new T.Mesh(new T.PlaneGeometry(19,19), new T.MeshBasicMaterial({map:pt, color:POOL[i], transparent:true, opacity:0, depthWrite:false, blending:T.AdditiveBlending})); m.rotation.x = -Math.PI/2; m.position.y = -.01; m.renderOrder = -1; holder.add(m); pool[i] = m; return ST[i] = s; };

  let W = 1, H = 1, asp = 1, port = false, pr = Math.min(devicePixelRatio || 1, 2);
  const view = i => { const s = ST[i] || build(i), first = i === 0 || i === 11, tf = Math.tan(cam.fov*Math.PI/360), aw = port ? .95 : first ? .88 : W < 1100 ? .54 : .6, ah = port ? (first ? .5 : .47) : first ? (H < 560 ? .5 : .7) : H < 560 ? .72 : .84, d = Math.max(s.need[0]/(2*tf*asp*aw), s.need[1]/(2*tf*ah)); return {d, el:s.el, az:s.az, y:s.y, sx:port || first ? 0 : W < 1100 ? .18 : .16, sy:port ? (first ? .12 : .2) : first ? (H < 560 ? .1 : .06) : H < 560 ? -.05 : 0}; };
  const size = () => { W = innerWidth; H = innerHeight; asp = W/H; port = asp < .95; R.setPixelRatio(pr); R.setSize(W, H, false); cam.aspect = asp; ST[0]?.lay?.(port); kick(); };
  addEventListener('resize', size);

  const P = {x:0, y:0, tx:0, ty:0}; let cur = 0, want = 0, act = -1, T0 = 0, last = 0;
  const read = () => { const m = innerHeight*.5; let p = 0; for (let i = 0; i < SECT.length; i++) { const r = SECT[i].getBoundingClientRect(), c = r.top+r.height/2-m; if (c <= 0) p = i+Math.min(1, -c/r.height); else { if (!i) p = 0; break; } } want = Math.min(SECT.length-1, Math.max(0, p)); };
  addEventListener('scroll', () => { read(); kick(); }, {passive:true});
  const ease = f => { const u = Math.min(1, Math.max(0, (f-.18)/.64)); return u*u*u*(u*(u*6-15)+10); }, mix = (a, b, k) => a+(b-a)*k;

  // pointer: hover, tap and drag to turn a model
  const ray = new T.Raycaster(), nd = new T.Vector2(), cv = $('#c'); let down = null, hov = 0;
  const pick = e => { nd.set(e.clientX/W*2-1, -(e.clientY/H)*2+1); ray.setFromCamera(nd, cam); const s = ST[act]; if (!s) return; const h = ray.intersectObjects(s.hitObj, true)[0]; return h && h.object.userData.fire; };
  addEventListener('pointermove', e => { P.tx = e.clientX/W*2-1; P.ty = -(e.clientY/H)*2+1; if (down) { const dx = e.clientX-down.x; if (Math.abs(dx) > 6) down.moved = true; if (down.moved && ST[act]) { ST[act].vs = (e.clientX-down.lx)*.006; ST[act].spin += ST[act].vs; down.lx = e.clientX; } } else if (e.target === cv && performance.now()-hov > 60) { hov = performance.now(); cv.style.cursor = pick(e) ? 'pointer' : 'grab'; } kick(); }, {passive:true});
  cv.addEventListener('pointerdown', e => { down = {x:e.clientX, y:e.clientY, lx:e.clientX, moved:false}; cv.style.cursor = 'grabbing'; });
  addEventListener('pointerup', e => { if (down && !down.moved && Math.abs(e.clientY-down.y) < 8 && e.target === cv) { const f = pick(e); if (f) f(); } down = null; cv.style.cursor = 'grab'; kick(); }); addEventListener('pointercancel', () => down = null);
  addEventListener('keydown', e => { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; const n = 'asdfghjkl;'.indexOf(e.key.toLowerCase()); if (n >= 0 && act === 5) { ST[5].rg[n](); kick(); } });

  const tmp = new T.Color(), frame = (t, dt, settle) => {
    cur = calm || settle ? want : cur+(want-cur)*(1-Math.exp(-dt*7)); if (Math.abs(want-cur) < .0005) cur = want; nk += ((night ? 1 : 0)-nk)*(settle ? 1 : 1-Math.exp(-dt*5));
    const i = Math.min(ST.length ? make.length-1 : 0, Math.floor(cur)), j = Math.min(make.length-1, i+1), k = ease(cur-i), a = view(i), b = view(j), now = k < .5 ? i : j;
    if (now !== act) { act = now; nav.forEach((n, q) => q === act ? n.setAttribute('aria-current','true') : n.removeAttribute('aria-current')); SECT.forEach((s, q) => s.classList.toggle('on', q === act)); }
    P.x += (P.tx-P.x)*(1-Math.exp(-dt*5)); P.y += (P.ty-P.y)*(1-Math.exp(-dt*5));
    const hop = Math.sin(k*Math.PI), d = mix(a.d,b.d,k)*(1+hop*.16), el = mix(a.el,b.el,k)+hop*.1+P.y*.035, az = mix(a.az,b.az,k)-P.x*.07, x = (i+k)*SP, y = mix(a.y,b.y,k);
    cam.position.set(x+Math.sin(az)*Math.cos(el)*d, y+Math.sin(el)*d, Math.cos(az)*Math.cos(el)*d); cam.lookAt(x, y, 0); cam.setViewOffset(W, H, -mix(a.sx,b.sx,k)*W, mix(a.sy,b.sy,k)*H, W, H);
    // colours and light
    bg.copy(tmp.copy(BG[i][0]).lerp(BG[i][1], nk)); const c2 = new T.Color().copy(BG[j][0]).lerp(BG[j][1], nk); bg.lerp(c2, k); root.style.setProperty('--bg', '#'+bg.getHexString()); shade.color.copy(bg).multiplyScalar(.16); shade.opacity = mix(.42,.6,nk);
    key.intensity = mix(2.7,2.25,nk); key.color.set('#fff4e2').lerp(tmp.set('#dfe6ff'), nk); sc.environmentIntensity = mix(.9,.36,nk); hemi.intensity = mix(.62,.12,nk); rim.intensity = mix(.3,2.4,nk); rim2.intensity = mix(0,1.7,nk); for (const [m, q, w] of glow) m.emissiveIntensity = mix(q, w, nk);
    key.position.set(x-5.5, 12, 8); key.target.position.set(x, 0, 0); rim.position.set(x+8, 5, -7); rim.target.position.set(x,1.5,0); rim2.position.set(x-8, 4, -7); rim2.target.position.set(x,1.5,0); floor.position.x = x;
    // stations
    for (let n = 0; n < make.length; n++) { const s = ST[n], near = Math.abs(cur-n) < 1; if (!s) continue; s.holder.visible = near && Math.abs((i+k)-n) < .97; if (!s.holder.visible) { if (Math.abs(cur-n) > 1.02) { s.on = 0; s.since = 0; s.pops.forEach(p => { p.k = 0; p.v = 0; }); } continue; }
      if (Math.abs((i+k)-n) < .72 || settle) s.on = 1; if (s.on) s.since += dt; s.vs *= Math.exp(-dt*3); if (!down) { s.spin += s.vs*dt*30; s.spin *= Math.exp(-dt*.55); } s.g.rotation.y = s.spin+(n === 0 ? 0 : ((i+k)-n)*-.7);
      for (const p of s.pops) { if (settle || calm) { p.k = 1; p.v = 0; } else if (s.on && s.since > p.n*.055) { const h = Math.min(dt, .033); p.v += (-(p.k-1)*210-p.v*17)*h; p.k += p.v*h; } p.o.scale.copy(p.s).multiplyScalar(Math.max(.0001, p.k)); }
      for (const f of s.tick) f(calm ? 1.2 : t, dt, P); pool[n].material.opacity = mix(.10,.34,nk)*(1-Math.min(1, Math.abs((i+k)-n)*1.6)); }
    R.render(sc, cam); };

  // adaptive quality: step down if frames are slow
  let slow = 0, n = 0, tier = 0; const adapt = dt => { if (++n < 20) return; slow = slow*.95+dt*.05; if (slow > .03 && n > 70) { n = 0; slow = .016; tier++; if (tier === 1) pr = Math.min(pr, 1.25); else if (tier === 2) { glassMats.forEach(m => { m.transmission = 0; m.transparent = true; m.opacity = .55; m.needsUpdate = true; }); pr = 1; } else if (tier === 3) { key.shadow.mapSize.set(1024,1024); key.shadow.map?.dispose(); key.shadow.map = null; pr = .8; } if (tier < 4) size(); } };
  let raf = 0, idle = 0, ready = false; const loop = ms => { raf = 0; const t = ms/1000, dt = Math.min(.1, t-last || .016); last = t; if (document.hidden) return; frame(t-T0, Math.min(dt,.05)); if (!calm) adapt(dt); if (!calm || (idle -= dt) > 0) raf = requestAnimationFrame(loop); };
  kick = () => { idle = 1.2; if (!raf && !TEST && ready) { last = performance.now()/1000; raf = requestAnimationFrame(loop); } };
  document.addEventListener('visibilitychange', () => kick());
  size(); read(); cur = want; build(Math.round(cur));
  if (TEST) { window.shot = (i, nt, t = 1.7) => { for (const q of [i, Math.min(i+1,11)]) build(Math.max(0,q)); night = nt; paint(); want = cur = i; P.tx = P.ty = P.x = P.y = 0; frame(t, .001, true); return act; }; window.probe = () => ({bg:R.info.render.triangles, calls:R.info.render.calls}); ready = true; root.classList.add('ready'); }
  else { ready = true; T0 = performance.now()/1000; root.classList.add('ready'); kick();
    // build the remaining stations in idle slices, nearest first
    const q = make.map((_, i) => i).sort((a, b) => Math.abs(a-cur)-Math.abs(b-cur)), next = () => { const i = q.shift(); if (i === undefined) return; if (!ST[i]) { build(i); ST[i].holder.visible = false; } setTimeout(next, 60); }; setTimeout(next, 900); }
}
