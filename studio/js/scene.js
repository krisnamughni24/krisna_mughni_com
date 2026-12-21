// Studio for the moving portrait on the landing page. It runs offline, frame by frame;
// visitors only get the finished loop. The cards show the pictures in karya/.
import * as T from 'three';
import {loadBuddy} from './buddy.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {SMAAPass} from 'three/addons/postprocessing/SMAAPass.js';

export const LOOP = 6; // seconds; everything except the breathing repeats exactly after this
let seed = 7; Math.random = () => (seed = seed*16807%2147483647)/2147483647;
const TAU = Math.PI*2, wave = (t, n = 1, p = 0) => Math.sin(TAU*n*t/LOOP+p);

const R = new T.WebGLRenderer({canvas:document.querySelector('#c'), antialias:false, preserveDrawingBuffer:true});
R.toneMapping = T.NeutralToneMapping; R.toneMappingExposure = 1;
const sc = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, .1, 60);
{ // soft boxes for reflections
  const e = new T.Scene(), box = (c, k, p, s) => { const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k), side:T.DoubleSide})); m.position.set(...p); m.scale.set(...s, 1); m.lookAt(0, 0, 0); e.add(m); };
  e.add(new T.Mesh(new T.SphereGeometry(20, 24, 12), new T.MeshBasicMaterial({color:'#3a3b40', side:T.BackSide}))); box('#ffffff', 8, [-8, 5, 5], [3, 9]); box('#ffffff', 5, [9, 3, 1], [2, 9]); box('#ffffff', 4, [0, 9, 0], [8, 3]);
  const pm = new T.PMREMGenerator(R); sc.environment = pm.fromScene(e, .02).texture; pm.dispose();
}
const key = new T.DirectionalLight('#FFF1E4', 2), rim = new T.DirectionalLight('#DDE6FF', 1), hemi = new T.HemisphereLight('#FFFFFF', '#8A8A90', .4);
sc.add(key, key.target, rim, rim.target, hemi);

// ---------- drawing helpers ----------
const pictures = {}, load = n => new Promise((ok, no) => { const i = new Image(); i.onload = () => { pictures[n] = i; ok(); }; i.onerror = () => no(new Error(n)); i.src = `karya/${n}.webp`; });
const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
const cover = (x, img, a, b, w, h) => { const k = Math.max(w/img.width, h/img.height), sw = w/k, sh = h/k; x.drawImage(img, (img.width-sw)/2, (img.height-sh)/2, sw, sh, a, b, w, h); };
const round = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); };
const sheet = (map, w, h, o = {}) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({map, transparent:true, side:T.DoubleSide, depthWrite:false, ...o})); return m; };

// a pane of tinted glass that holds one project
const card = (img, name, kind, dark) => sheet(canvas(800, 600, (x, w, h) => {
  round(x, 6, 6, w-12, h-12, 62); const g = x.createLinearGradient(0, 0, w, h); if (dark) { g.addColorStop(0, 'rgba(120,120,130,.62)'); g.addColorStop(1, 'rgba(52,52,58,.6)'); } else { g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,.62)'); }
  x.fillStyle = g; x.fill(); x.lineWidth = 3; x.strokeStyle = dark ? 'rgba(255,255,255,.26)' : 'rgba(20,20,26,.14)'; x.stroke();
  x.fillStyle = dark ? '#FFFFFF' : '#141318'; x.font = '500 50px Host Grotesk'; x.letterSpacing = '-2px'; x.fillText(name, 44, 84); x.font = '400 32px Host Grotesk'; x.letterSpacing = '-.6px'; x.globalAlpha = .66; x.fillText(kind, 44, 128); x.globalAlpha = 1;
  x.save(); round(x, 32, 158, w-64, h-190, 40); x.clip(); cover(x, img, 32, 158, w-64, h-190); x.restore();
}), 1, .75);

// ---------- backdrop: the neutral tone curve deepens dark greys, so these are lighter than they look ----------
const back = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({depthWrite:false})); back.renderOrder = -9; sc.add(back);
const backdrop = (base, light, at, tint = 0) => canvas(960, 960, (x, w, h) => { x.fillStyle = base; x.fillRect(0, 0, w, h); const g = x.createRadialGradient(w*at[0], h*at[1], 0, w*at[0], h*at[1], w*at[2]); g.addColorStop(0, light); g.addColorStop(1, light+'00'); x.fillStyle = g; x.fillRect(0, 0, w, h); });

// ---------- him ----------
let boy, dark = true, port = false, W = 1, H = 1; const HIGH = 3, him = {x:0, y:0, z:0, face:0, px:0, py:0};
const shadeAvatar = () => boy.vrm.scene.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.isMToonMaterial && !m.isOutline) { m.shadeColorFactor.copy(m.color).multiply(new T.Color(dark ? '#3C3A42' : '#9A97A2')); m.shadingToonyFactor = .25; m.shadingShiftFactor = -.1; m.parametricRimColorFactor.set(dark ? '#C9D2E6' : '#FFFFFF').multiplyScalar(dark ? .42 : .3); m.parametricRimFresnelPowerFactor = 4; m.parametricRimLiftFactor = .02; m.rimLightingMixFactor = 0; m.giEqualizationFactor = .6; } });

// ---------- the picture: [wide, tall] values side by side ----------
const pick = (a, b) => port ? b : a, stage = new T.Group(); sc.add(stage); let step = () => {};
const view = (x, y, d) => { cam.position.set(x, y, d); cam.lookAt(x, y, 0); };
const WORKS = [['kokoro-ai','Kokoro.AI','Teman AI'],['nusantara-opera','Nusantara Opera','Mainan musik'],['stronghold','Stronghold: Nusantara','Game strategi'],['nusantara-music','Nusantara Music','Game musik'],['mba-lab','MBA Lab','Simulasi bisnis'],['mba-draw','MBA Draw','Editor diagram'],['natuna','Kampung Nusantara','Game cerita'],['laga-klenik','Laga Klenik','Game adu pasukan'],['perkembangan-ai','Perkembangan AI','Seri buku']];
const SET = {
  // his portrait with every project floating around him
  awal() {
    view(pick(-.18, 0), pick(1.98, 1.93), pick(5.5, 7.1)); Object.assign(him, {x:0, y:0, z:0, face:-.34, px:-.25, py:.02});
    // [angle from the front, height, size]
    const at = pick([[.7,2.6,.94],[-.78,2.24,.94],[.6,1.42,.96],[-.7,1.32,.86],[1.4,2.02,1],[1.75,1.22,.94],[-1.66,1.72,.94],[-2.2,2.74,.94],[2.25,2.86,.94]], [[.6,2.72,.66],[-.86,2.3,.66],[.5,1.44,.7],[-.62,1.5,.66],[1.5,2.1,.7],[1.8,1.5,.7],[-1.6,1.86,.7],[-2.3,2.95,.72],[2.3,3.05,.72]]), rx = pick(1.72, .98), rz = pick(1.2, 1.05);
    const cards = WORKS.map(([id, n, k], i) => { const c = card(pictures[id], n, k, dark); c.scale.setScalar(at[i][2]); stage.add(c); return c; });
    step = t => cards.forEach((c, i) => { const u = at[i][0]+wave(t, 1, i*.2)*.13; c.position.set(Math.sin(u)*rx, at[i][1]+wave(t, 1, i*1.7)*.045, Math.cos(u)*rz); c.rotation.set(wave(t, 1, i)*.03, Math.sin(u)*.72, Math.sin(i*2.1)*.1+.05); });
    key.position.set(-5, 4, 4.2); key.intensity = dark ? 3 : 3.4; rim.position.set(5, 3.4, -4); rim.intensity = dark ? 2.2 : 1.4; hemi.intensity = dark ? .22 : 1.1;
    back.material.map = dark ? backdrop('#313131', '#4C4C4D', [.62, .3, .55]) : backdrop('#D9D9DE', '#F6F6F8', [.6, .32, .55]);
  },
};

// ---------- frames ----------
const comp = new EffectComposer(R, new T.WebGLRenderTarget(4, 4, {type:T.HalfFloatType, samples:0})), bloom = new UnrealBloomPass(new T.Vector2(4, 4), .14, .5, .82), smaa = new SMAAPass(4, 4);
comp.addPass(new RenderPass(sc, cam)); comp.addPass(bloom); comp.addPass(new OutputPass()); comp.addPass(smaa);
let now = 0;
const frame = (dt, draw = true) => {
  now += dt; step(now); boy.g.position.set(him.x, him.y, him.z); boy.g.rotation.y = him.face+wave(now)*.025; boy.g.scale.setScalar(HIGH/boy.h); boy.update(dt, {px:him.px+wave(now, 1, 1)*.06, py:him.py}); if (!draw) return;
  const far = 9, h = 2*far*Math.tan(cam.fov*Math.PI/360)*1.1; back.position.set(cam.position.x, cam.position.y, cam.position.z-far-cam.position.z*.6); { const d = cam.position.z-back.position.z, q = 2*d*Math.tan(cam.fov*Math.PI/360); back.scale.set(Math.max(q*cam.aspect, q), Math.max(q*cam.aspect, q), 1); }
  comp.render();
};
window.studio = {
  LOOP, names:Object.keys(SET),
  async load(w, h, ratio, night) {
    W = w; H = h; dark = night; port = w < h; R.setPixelRatio(ratio); R.setSize(w, h, false); comp.setPixelRatio(ratio); comp.setSize(w, h); cam.aspect = w/h; cam.updateProjectionMatrix(); sc.environmentIntensity = dark ? .55 : .9;
    await Promise.all(WORKS.map(q => load(q[0]))); await Promise.all(['400','500'].map(q => document.fonts.load(q+' 40px "Host Grotesk"').catch(() => {})));
    boy = await loadBuddy('models/krisna.glb', true); sc.add(boy.g); shadeAvatar();
  },
  // sets one picture up and lets the breathing settle
  open(n) { stage.clear(); seed = 7; now = 0; SET[n](); for (let i = 0; i < 36; i++) frame(1/24, false); now = 0; },
  next(dt = 1/24) { frame(dt/2, false); frame(dt/2, true); }, shot:q => R.domElement.toDataURL('image/jpeg', q || .94), him, cam, sc
};
