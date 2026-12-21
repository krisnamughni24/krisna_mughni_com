// Studio for the landing page: an entrance of about five seconds that runs straight into a looping portrait.
// It runs offline, frame by frame; visitors only get the finished videos. The cards show the pictures in cards/.
import * as T from 'three';
import {loadBuddy} from './buddy.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {SMAAPass} from 'three/addons/postprocessing/SMAAPass.js';

export const LOOP = 6, INTRO = 110/24; // seconds. Time 0 is the first frame of the loop; the entrance runs from -INTRO to 0
let seed = 7; Math.random = () => (seed = seed*16807%2147483647)/2147483647;
const TAU = Math.PI*2, wave = (t, n = 1, p = 0) => Math.sin(TAU*n*t/LOOP+p);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a+(b-a)*k;
// a smooth curve through [second, value] points that never overshoots them
const track = pts => { const n = pts.length, d = pts.slice(1).map((p, i) => (p[1]-pts[i][1])/(p[0]-pts[i][0])), m = pts.map((_, i) => !i || i === n-1 || d[i-1]*d[i] <= 0 ? 0 : 2*d[i-1]*d[i]/(d[i-1]+d[i])); return u => { if (u <= pts[0][0]) return pts[0][1]; if (u >= pts[n-1][0]) return pts[n-1][1]; let i = 0; while (u > pts[i+1][0]) i++; const h = pts[i+1][0]-pts[i][0], k = (u-pts[i][0])/h, a = k*k*(3-2*k), b = k*(1-k)*(1-k), c = k*k*(k-1); return pts[i][1]+(pts[i+1][1]-pts[i][1])*a+h*(m[i]*b+m[i+1]*c); }; };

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
const pictures = {}, load = n => new Promise((ok, no) => { const i = new Image(); i.onload = () => { pictures[n] = i; ok(); }; i.onerror = () => no(new Error(n)); i.src = `cards/${n}.webp`; });
const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
const cover = (x, img, a, b, w, h) => { const k = Math.max(w/img.width, h/img.height), sw = w/k, sh = h/k; x.drawImage(img, (img.width-sw)/2, (img.height-sh)/2, sw, sh, a, b, w, h); };
const round = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); };
const sheet = (map, w, h, o = {}) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({map, transparent:true, side:T.DoubleSide, depthWrite:false, ...o})); return m; };

// a pane of tinted glass that holds one project
const card = (img, name, kind) => sheet(canvas(800, 600, (x, w, h) => {
  round(x, 6, 6, w-12, h-12, 62); const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, 'rgba(120,120,130,.62)'); g.addColorStop(1, 'rgba(52,52,58,.6)');
  x.fillStyle = g; x.fill(); x.lineWidth = 3; x.strokeStyle = 'rgba(255,255,255,.26)'; x.stroke();
  x.fillStyle = '#FFFFFF'; x.font = '500 50px Host Grotesk'; x.letterSpacing = '-2px'; x.fillText(name, 44, 84); x.font = '400 32px Host Grotesk'; x.letterSpacing = '-.6px'; x.globalAlpha = .66; x.fillText(kind, 44, 128); x.globalAlpha = 1;
  x.save(); round(x, 32, 158, w-64, h-190, 40); x.clip(); cover(x, img, 32, 158, w-64, h-190); x.restore();
}), 1, .75);

// ---------- backdrop: the neutral tone curve deepens dark greys, so these are lighter than they look ----------
const back = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({depthWrite:false})); back.renderOrder = -9; sc.add(back);
const backdrop = (base, light, at, tint = 0) => canvas(960, 960, (x, w, h) => { x.fillStyle = base; x.fillRect(0, 0, w, h); const g = x.createRadialGradient(w*at[0], h*at[1], 0, w*at[0], h*at[1], w*at[2]); g.addColorStop(0, light); g.addColorStop(1, light+'00'); x.fillStyle = g; x.fillRect(0, 0, w, h); });

// ---------- him ----------
let boy, port = false; const HIGH = 3;
const shadeAvatar = () => boy.vrm.scene.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.isMToonMaterial && !m.isOutline) { m.shadeColorFactor.copy(m.color).multiply(new T.Color('#3C3A42')); m.shadingToonyFactor = .25; m.shadingShiftFactor = -.1; m.parametricRimColorFactor.set('#C9D2E6').multiplyScalar(.42); m.parametricRimFresnelPowerFactor = 4; m.parametricRimLiftFactor = .02; m.rimLightingMixFactor = 0; m.giEqualizationFactor = .6; } });

// ---------- the picture: [wide, tall] values side by side ----------
const pick = (a, b) => port ? b : a, stage = new T.Group(); sc.add(stage); let step;
const WORKS = [['kokoro-ai','Kokoro.AI','AI companion'],['nusantara-opera','Nusantara Opera','Music toy'],['stronghold','Stronghold: Nusantara','Strategy game'],['nusantara-music','Nusantara Music','Music game'],['mba-lab','MBA Lab','Business simulations'],['mba-draw','MBA Draw','Diagram editor'],['natuna','Kampung Nusantara','Story game'],['laga-klenik','Laga Klenik','Battle game'],['perkembangan-ai','Perkembangan AI','Book series']];
// ---------- the entrance, in seconds from its first frame ----------
// front view with closed eyes, eyes open, he gathers himself, then opens his arms: the cards fly out and the camera circles him once
const BURST = 1.3;
const shots = () => ({
  dist:track(pick([[0,4.75],[.6,4.55],[1.2,1.72],[1.62,4.5],[2.2,5.5],[3,5.6],[3.75,5.5]], [[0,6.1],[.6,5.8],[1.2,3.7],[1.62,6.9],[2.2,7.9],[3,7.5],[3.75,7.1]])),
  y:track([[0,2.12],[.75,2.12],[1.2,2.04],[1.7,1.72],[2.3,1.66],[3,1.86],[3.75,pick(1.98, 1.93)]]), x:track([[0,0],[2.4,0],[3.75,pick(-.18, 0)]]),
  az:track([[0,0],[1.22,0],[1.55,.5],[2.05,2.35],[2.6,4.45],[3.15,5.8],[3.75,TAU]]), el:track([[0,0],[.7,0],[1.25,-.06],[1.6,-.2],[2.3,.26],[3,.08],[3.75,0]]), roll:track([[0,0],[1.1,0],[1.55,-.15],[2.35,.09],[3.2,.01],[3.75,0]]), fov:track([[0,26],[.9,26],[1.18,23],[1.55,37],[2.2,32],[3.2,26.5],[3.75,26]]),
  follow:track([[0,1],[1.25,1],[1.75,0]]), lids:track([[0,1],[.56,1],[.7,0]]), nod:track([[0,-.5],[.5,-.5],[.8,.15],[1.15,.8],[1.4,0],[3,0],[3.6,.02]]), px:track([[0,0],[2.7,0],[3.5,-.25]]), face:track([[0,0],[2.5,0],[3.6,-.34]]),
  hop:track([[0,0],[.85,0],[1.15,-.16],[1.55,.34],[1.95,0],[2.1,-.07],[2.35,0]]), knee:track([[0,0],[.85,0],[1.15,.3],[1.45,.05],[1.7,.16],[1.98,.1],[2.1,.2],[2.4,0]]), flash:track([[0,0],[BURST-.08,0],[BURST+.06,1],[BURST+.75,0]]),
});
const EVENTS = [[.82,'curl'],[BURST-.06,'open']];

// ---------- the scene: his portrait with every project floating around him ----------
let S, dust; const setup = () => {
  S = shots();
  // [angle from the front, height, size]
  const at = pick([[.7,2.6,.94],[-.78,2.24,.94],[.6,1.42,.96],[-.7,1.32,.86],[1.4,2.02,1],[1.75,1.22,.94],[-1.66,1.72,.94],[-2.2,2.74,.94],[2.25,2.86,.94]], [[.6,2.72,.66],[-.86,2.3,.66],[.5,1.44,.7],[-.62,1.5,.66],[1.5,2.1,.7],[1.8,1.5,.7],[-1.6,1.86,.7],[-2.3,2.95,.72],[2.3,3.05,.72]]), rx = pick(1.72, .98), rz = pick(1.2, 1.05);
  const cards = WORKS.map(([id, n, k], i) => { const c = card(pictures[id], n, k); stage.add(c); return c; });
  // his outline breaks into specks of light when the cards leave
  const N = 900, home = new Float32Array(N*3), go = new Float32Array(N*3); for (let i = 0; i < N; i++) { const a = Math.random()*TAU, y = Math.random(), w = y > .5 ? .72 : .4, up = (Math.random()-.35)*1.5, v = .5+Math.random()**2*3.2; home.set([Math.sin(a)*w, .3+y*2.6, Math.cos(a)*w*.8], i*3); go.set([Math.sin(a)*v, up, Math.cos(a)*v], i*3); }
  dust = new T.Points(new T.BufferGeometry(), new T.PointsMaterial({color:'#FFFFFF', map:canvas(32, 32, x => { x.fillStyle = '#fff'; x.beginPath(); x.arc(16, 16, 14, 0, TAU); x.fill(); }), alphaTest:.3, size:.042, transparent:true, depthWrite:false})); dust.geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(N*3), 3)); dust.frustumCulled = false; stage.add(dust);
  step = t => {
    const u = t+INTRO, az = S.az(u);
    cards.forEach((c, i) => { const k = clamp((u-BURST-i*.045)/1.75), e = 1-(1-k)**4, over = 1+Math.sin(k*Math.PI)*.32*(1-k), a = at[i][0]+wave(t, 1, i*.2)*.13-(1-e)*2.7, y = mix(1.5, at[i][1], e)+wave(t, 1, i*1.7)*.045; c.visible = k > 0; c.scale.setScalar(Math.max(.001, at[i][2]*Math.min(1, e*1.12))); c.position.set(Math.sin(a)*rx*e*over, y, Math.cos(a)*rz*e*over); c.rotation.set(wave(t, 1, i)*.03, az+Math.sin(at[i][0]+wave(t, 1, i*.2)*.13)*.72, Math.sin(i*2.1)*.1+.05+(1-e)*(i%2 ? 1.1 : -1.1)); });
    const q = u-BURST+.03; dust.visible = q > 0 && q < 1.5; if (dust.visible) { const p = dust.geometry.attributes.position, m = (1-Math.exp(-q*2.6))/2.6*2.2; for (let i = 0; i < N*3; i++) p.array[i] = home[i]+go[i]*m-(i%3 === 1 ? q*q*.25 : 0); p.needsUpdate = true; dust.material.opacity = (1-q/1.5)**1.5; }
    const f = S.flash(u); key.position.set(-5, 4, 4.2); key.intensity = 3+f*3; rim.position.set(5, 3.4, -4); rim.intensity = 2.2+f*4; hemi.intensity = .22+f*.5; bloom.strength = .14+f*.5;
  };
  back.material.map = backdrop('#313131', '#4C4C4D', [.62, .3, .55]);
};

// ---------- frames ----------
const comp = new EffectComposer(R, new T.WebGLRenderTarget(4, 4, {type:T.HalfFloatType, samples:0})), bloom = new UnrealBloomPass(new T.Vector2(4, 4), .14, .5, .82), smaa = new SMAAPass(4, 4);
comp.addPass(new RenderPass(sc, cam)); comp.addPass(bloom); comp.addPass(new OutputPass()); comp.addPass(smaa);
let now = 0, rest = 0; const spot = new T.Vector3(), head = () => boy.vrm.humanoid.getRawBoneNode('head').getWorldPosition(spot);
const frame = (dt, draw = true) => {
  const was = now+INTRO; now += dt; const u = now+INTRO; for (const [at, name] of EVENTS) if (was < at && u >= at) boy.gesture(name);
  step(now); boy.g.position.set(0, S.hop(u), 0); boy.g.rotation.y = S.face(u)+wave(now)*.025; boy.g.scale.setScalar(HIGH/boy.h); boy.update(dt, {px:S.px(u)+wave(now, 1, 1)*.06, py:S.nod(u), lids:S.lids(u), sit:S.knee(u)}); if (!draw) return;
  const d = S.dist(u), a = S.az(u), e = S.el(u), at = head(), x = S.x(u)+at.x*S.follow(u), y = S.y(u)+(at.y-rest)*S.follow(u); cam.fov = S.fov(u); cam.updateProjectionMatrix(); cam.position.set(x+Math.sin(a)*Math.cos(e)*d, y+Math.sin(e)*d, Math.cos(a)*Math.cos(e)*d); cam.lookAt(x, y, 0); cam.rotateZ(S.roll(u));
  { const far = 14, q = 2*far*Math.tan(cam.fov*Math.PI/360)*Math.max(cam.aspect, 1); back.quaternion.copy(cam.quaternion); back.position.set(0, 0, -far).applyQuaternion(cam.quaternion).add(cam.position); back.scale.set(q, q, 1); }
  comp.render();
};
window.studio = {
  LOOP, INTRO,
  async load(w, h, ratio) {
    port = w < h; R.setPixelRatio(ratio); R.setSize(w, h, false); comp.setPixelRatio(ratio); comp.setSize(w, h); cam.aspect = w/h; cam.updateProjectionMatrix(); sc.environmentIntensity = .55;
    await Promise.all(WORKS.map(q => load(q[0]))); await Promise.all(['400','500'].map(q => document.fonts.load(q+' 40px "Host Grotesk"').catch(() => {})));
    boy = await loadBuddy('models/krisna.glb', true); sc.add(boy.g); shadeAvatar();
  },
  // back to the first frame of the entrance, after the breathing and the hair have settled
  open() { stage.clear(); seed = 7; setup(); now = -INTRO-2; for (let i = 0; i < 48; i++) frame(1/24, false); now = -INTRO; boy.g.updateWorldMatrix(true, true); rest = head().y; },
  // one frame further; with blur > 1 the result is several pictures spread over half a frame, to be averaged
  next(draw = true, blur = 1) { const out = [], dt = 1/24; if (blur > 1 && draw) { frame(dt/2, false); for (let i = 0; i < blur; i++) { frame(dt/2/blur, true); out.push(R.domElement.toDataURL('image/jpeg', .94)); } return out; } frame(dt/2, false); frame(dt/2, draw); return draw ? [R.domElement.toDataURL('image/jpeg', .94)] : out; },
};
