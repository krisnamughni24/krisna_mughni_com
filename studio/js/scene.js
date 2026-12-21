// Studio for the four moving pictures at the top of the site. It runs offline, frame by frame;
// visitors only get the finished loops. The screens show real screenshots from ../karya.
import * as T from 'three';
import {loadBuddy} from './buddy.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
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
const key = new T.DirectionalLight('#FFF1E4', 2), rim = new T.DirectionalLight('#DDE6FF', 1), hemi = new T.HemisphereLight('#FFFFFF', '#8A8A90', .4), glow = new T.PointLight('#FFFFFF', 0, 9, 1.4);
sc.add(key, key.target, rim, rim.target, hemi, glow);

// ---------- drawing helpers ----------
const pictures = {}, load = n => new Promise((ok, no) => { const i = new Image(); i.onload = () => { pictures[n] = i; ok(); }; i.onerror = () => no(new Error(n)); i.src = `../karya/${n}.webp`; });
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

const metal = new T.MeshStandardMaterial({color:'#8C8D93', metalness:1, roughness:.3}), face = new T.MeshStandardMaterial({color:'#050506', metalness:.2, roughness:.2});
// a phone (or a wall screen) with a picture on it
const device = (img, w, h, {bezel = .045, r = .17, deep = .1} = {}) => {
  const g = new T.Group(), body = new T.Mesh(new RoundedBoxGeometry(w+bezel*2.6, h+bezel*2.6, deep, 5, Math.min(deep*.49, .06)), metal); // the corners come from the screen shape, so the body is an extruded outline
  const S = (a, b, c) => { const s = new T.Shape(), x = -a/2, y = -b/2; s.moveTo(x+c, y); s.lineTo(x+a-c, y); s.absarc(x+a-c, y+c, c, -Math.PI/2, 0); s.lineTo(x+a, y+b-c); s.absarc(x+a-c, y+b-c, c, 0, Math.PI/2); s.lineTo(x+c, y+b); s.absarc(x+c, y+b-c, c, Math.PI/2, Math.PI); s.lineTo(x, y+c); s.absarc(x+c, y+c, c, Math.PI, Math.PI*1.49); return s; };
  body.geometry.dispose(); body.geometry = new T.ExtrudeGeometry(S(w+bezel*2.7, h+bezel*2.7, r+bezel*1.35), {depth:deep, bevelEnabled:true, bevelSize:.018, bevelThickness:.018, bevelSegments:4, curveSegments:18}); body.position.z = -deep-.02;
  const front = new T.Mesh(new T.ShapeGeometry(S(w+bezel*2, h+bezel*2, r+bezel), 18), face); front.position.z = .002;
  const px = Math.round(1500*Math.min(1, w/h)), py = Math.round(px*h/w), screen = sheet(canvas(px, py, x => { round(x, 0, 0, px, py, r/w*px); x.clip(); cover(x, img, 0, 0, px, py); }), w, h); screen.position.z = .008;
  const shine = sheet(canvas(256, 256, x => { const q = x.createLinearGradient(0, 0, 256, 256); q.addColorStop(0, 'rgba(255,255,255,.16)'); q.addColorStop(.34, 'rgba(255,255,255,.03)'); q.addColorStop(.36, 'rgba(255,255,255,0)'); x.fillStyle = q; round(x, 0, 0, 256, 256, 24); x.fill(); }), w, h); shine.position.z = .012;
  g.add(body, front, screen, shine); return g;
};

// ---------- backdrop: the neutral tone curve deepens dark greys, so these are lighter than they look ----------
const back = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({depthWrite:false})); back.renderOrder = -9; sc.add(back);
const backdrop = (base, light, at, tint = 0) => canvas(960, 960, (x, w, h) => { x.fillStyle = base; x.fillRect(0, 0, w, h); const g = x.createRadialGradient(w*at[0], h*at[1], 0, w*at[0], h*at[1], w*at[2]); g.addColorStop(0, light); g.addColorStop(1, light+'00'); x.fillStyle = g; x.fillRect(0, 0, w, h); });

// ---------- him ----------
let boy, dark = true, port = false, W = 1, H = 1; const HIGH = 3, him = {x:0, y:0, z:0, face:0, px:0, py:0};
const shadeAvatar = () => boy.vrm.scene.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.isMToonMaterial && !m.isOutline) { m.shadeColorFactor.copy(m.color).multiply(new T.Color(dark ? '#3C3A42' : '#9A97A2')); m.shadingToonyFactor = .25; m.shadingShiftFactor = -.1; m.parametricRimColorFactor.set(dark ? '#C9D2E6' : '#FFFFFF').multiplyScalar(dark ? .42 : .3); m.parametricRimFresnelPowerFactor = 4; m.parametricRimLiftFactor = .02; m.rimLightingMixFactor = 0; m.giEqualizationFactor = .6; } });

// out of focus when he stands close to the lens: he is drawn on his own, blurred, then laid over the picture
const lens = new T.WebGLRenderTarget(4, 4, {type:T.HalfFloatType}), veil = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({transparent:true, depthTest:false, depthWrite:false, premultipliedAlpha:true, blending:T.CustomBlending, blendSrc:T.OneFactor, blendDst:T.OneMinusSrcAlphaFactor, uniforms:{t:{value:lens.texture}, r:{value:new T.Vector2()}}, vertexShader:'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader:'varying vec2 v; uniform sampler2D t; uniform vec2 r; void main(){ vec4 s = vec4(0.); for (int i = 0; i < 36; i++) { float a = float(i)*2.39996, q = sqrt((float(i)+.5)/36.); s += texture2D(t, v+vec2(cos(a), sin(a))*q*r); } gl_FragColor = s/36.; }'}));
veil.frustumCulled = false; veil.renderOrder = 99; veil.visible = false; sc.add(veil);

// ---------- the four pictures: [wide, tall] values side by side ----------
const pick = (a, b) => port ? b : a, stage = new T.Group(); sc.add(stage); let step = () => {}, blur = 0, name = '';
const view = (x, y, d) => { cam.position.set(x, y, d); cam.lookAt(x, y, 0); };
const WORKS = [['kokoro-ai','Kokoro.AI','Teman AI'],['nusantara-opera','Nusantara Opera','Mainan musik'],['stronghold','Stronghold: Nusantara','Game strategi'],['nusantara-music','Nusantara Music','Game musik'],['mba-lab','MBA Lab','Simulasi bisnis'],['mba-draw','MBA Draw','Editor diagram'],['natuna','Kampung Nusantara','Game cerita'],['laga-klenik','Laga Klenik','Game adu pasukan'],['perkembangan-ai','Perkembangan AI','Seri buku']];
const SET = {
  // his portrait with every project floating around him
  awal() {
    view(pick(-.18, 0), pick(1.98, 1.93), pick(5.5, 7.1)); Object.assign(him, {x:0, y:0, z:0, face:-.34, px:-.25, py:.02}); blur = 0;
    // [angle from the front, height, size]
    const at = pick([[.7,2.6,.94],[-.78,2.24,.94],[.6,1.42,.96],[-.7,1.32,.86],[1.4,2.02,1],[1.75,1.22,.94],[-1.66,1.72,.94],[-2.2,2.74,.94],[2.25,2.86,.94]], [[.6,2.72,.66],[-.86,2.3,.66],[.5,1.44,.7],[-.62,1.5,.66],[1.5,2.1,.7],[1.8,1.5,.7],[-1.6,1.86,.7],[-2.3,2.95,.72],[2.3,3.05,.72]]), rx = pick(1.72, .98), rz = pick(1.2, 1.05);
    const cards = WORKS.map(([id, n, k], i) => { const c = card(pictures[id], n, k, dark); c.scale.setScalar(at[i][2]); stage.add(c); return c; });
    step = t => cards.forEach((c, i) => { const u = at[i][0]+wave(t, 1, i*.2)*.13; c.position.set(Math.sin(u)*rx, at[i][1]+wave(t, 1, i*1.7)*.045, Math.cos(u)*rz); c.rotation.set(wave(t, 1, i)*.03, Math.sin(u)*.72, Math.sin(i*2.1)*.1+.05); });
    key.position.set(-5, 4, 4.2); key.intensity = dark ? 3 : 3.4; rim.position.set(5, 3.4, -4); rim.intensity = dark ? 2.2 : 1.4; hemi.intensity = dark ? .22 : 1.1; glow.intensity = 0;
    back.material.map = dark ? backdrop('#313131', '#4C4C4D', [.62, .3, .55]) : backdrop('#D9D9DE', '#F6F6F8', [.6, .32, .55]);
  },
  // he looks at Kokoro.AI on a phone
  ai() {
    const p = device(pictures['kokoro-ai-ponsel'], 1.06, 2.294); p.scale.setScalar(pick(1.06, 1)); stage.add(p); view(0, 0, pick(6.5, 9)); beside(pick([.95, .12], [.3, .5]), p, -.2);
    glow.color.set('#8E7BFF'); tone(dark ? '#313133' : '#DEDCE8', dark ? '#4B4954' : '#F7F6FB');
  },
  // the same phone on its side, with a game on it
  game() {
    const p = device(pictures['nusantara-opera-ponsel'], 2.294, 1.29); p.scale.setScalar(pick(1.04, .88)); stage.add(p); view(0, 0, pick(6.5, 9)); beside(pick([.72, .24], [.1, .62]), p, -.12);
    glow.color.set('#5FD0A0'); tone(dark ? '#303231' : '#D9E3DE', dark ? '#46514C' : '#F4F8F6');
  },
  // in front of a wall of tools
  alat() {
    const a = device(pictures['mba-draw'], 4.6, 2.875, {bezel:.03, r:.13, deep:.08}), b = device(pictures['mba-lab'], 2.2, 1.375, {bezel:.02, r:.1, deep:.05}); stage.add(a, b); view(0, 0, pick(6.5, 9));
    Object.assign(him, {x:pick(-1.55, -.8), y:pick(-2.06, -2.62), z:pick(1.5, 1.9), face:2.35, px:.2, py:.05}); blur = 0;
    const A = pick([.95, .42, -1.5], [.75, .95, -1.6]), B = pick([1.5, -.62, .55], [.4, -.42, .3]); a.scale.setScalar(pick(1, .74)); b.scale.setScalar(pick(.82, .8));
    step = t => { a.position.set(A[0], A[1]+wave(t)*.02, A[2]); a.rotation.set(.02, -.3+wave(t)*.02, .035); b.position.set(B[0], B[1]+wave(t, 1, 2)*.035, B[2]); b.rotation.set(0, -.22+wave(t, 1, 1)*.04, .07); };
    key.position.set(3, 3, 1.4); key.intensity = dark ? 2 : 2.6; rim.position.set(-4, 3, -3); rim.intensity = dark ? 1.6 : 1.2; hemi.intensity = dark ? .35 : 1.1; glow.color.set('#DDEBFF'); glow.position.set(.4, .5, .8); glow.intensity = dark ? 9 : 4;
    back.material.map = dark ? backdrop('#33373A', '#5C6A73', [.62, .4, .6]) : backdrop('#D3DDE4', '#F7FAFC', [.62, .4, .6]);
  },
};
const beside = ([x, y], p, tilt) => {
  Object.assign(him, {x:pick(-1.42, -.98), y:pick(-1.98, -2.12), z:pick(2.3, 3.5), face:1.3, px:.3, py:-.1}); blur = pick(.0062, .005);
  step = t => { p.position.set(x, y+wave(t)*.03, 0); p.rotation.set(-.04+wave(t, 1, .8)*.015, -.3+wave(t, 1, 1.6)*.05, tilt+wave(t, 1, .4)*.012); };
  key.position.set(-3.2, 5, 1.2); key.intensity = dark ? 1.25 : 2.4; rim.position.set(3.4, 2.4, -1.6); rim.intensity = dark ? 3 : 2; hemi.intensity = dark ? .16 : 1; glow.position.set(.5, .2, 2.1); glow.intensity = dark ? 5 : 2;
}, tone = (base, light) => { back.material.map = backdrop(base, light, [.7, .4, .5]); };

// ---------- frames ----------
const comp = new EffectComposer(R, new T.WebGLRenderTarget(4, 4, {type:T.HalfFloatType, samples:0})), bloom = new UnrealBloomPass(new T.Vector2(4, 4), .14, .5, .82), smaa = new SMAAPass(4, 4);
comp.addPass(new RenderPass(sc, cam)); comp.addPass(bloom); comp.addPass(new OutputPass()); comp.addPass(smaa);
let now = 0;
const frame = (dt, draw = true) => {
  now += dt; step(now); boy.g.position.set(him.x, him.y, him.z); boy.g.rotation.y = him.face+wave(now)*.025; boy.g.scale.setScalar(HIGH/boy.h); boy.update(dt, {px:him.px+wave(now, 1, 1)*.06, py:him.py}); if (!draw) return;
  const far = 9, h = 2*far*Math.tan(cam.fov*Math.PI/360)*1.1; back.position.set(cam.position.x, cam.position.y, cam.position.z-far-cam.position.z*.6); { const d = cam.position.z-back.position.z, q = 2*d*Math.tan(cam.fov*Math.PI/360); back.scale.set(Math.max(q*cam.aspect, q), Math.max(q*cam.aspect, q), 1); }
  veil.visible = false; boy.g.visible = true;
  if (blur) { stage.visible = back.visible = false; R.setRenderTarget(lens); R.setClearColor(0, 0); R.clear(); R.render(sc, cam); R.setRenderTarget(null); stage.visible = back.visible = true; boy.g.visible = false; veil.visible = true; veil.material.uniforms.r.value.set(blur/cam.aspect, blur); }
  comp.render();
};
window.studio = {
  LOOP, names:Object.keys(SET),
  async load(w, h, ratio, night) {
    W = w; H = h; dark = night; port = w < h; R.setPixelRatio(ratio); R.setSize(w, h, false); comp.setPixelRatio(ratio); comp.setSize(w, h); lens.setSize(w*ratio, h*ratio); cam.aspect = w/h; cam.updateProjectionMatrix(); sc.environmentIntensity = dark ? .55 : .9;
    await Promise.all([...WORKS.map(q => q[0]), 'kokoro-ai-ponsel', 'nusantara-opera-ponsel'].map(load)); await Promise.all(['400','500'].map(q => document.fonts.load(q+' 40px "Host Grotesk"').catch(() => {})));
    boy = await loadBuddy('models/krisna.glb', true); sc.add(boy.g); shadeAvatar();
  },
  // sets one picture up and lets the breathing settle
  open(n) { name = n; stage.clear(); seed = 7; now = 0; SET[n](); for (let i = 0; i < 36; i++) frame(1/24, false); now = 0; },
  next(dt = 1/24) { frame(dt/2, false); frame(dt/2, true); }, shot:q => R.domElement.toDataURL('image/jpeg', q || .94), him, cam, sc
};
