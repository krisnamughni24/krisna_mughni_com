// Studio for the landing page: an entrance of about six seconds that runs straight into a looping portrait.
// It runs offline, frame by frame; visitors only get the finished videos. The cards show the pictures in cards/.
import * as T from 'three';
import {loadBuddy} from './buddy.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {SMAAPass} from 'three/addons/postprocessing/SMAAPass.js';
import {Pass, FullScreenQuad} from 'three/addons/postprocessing/Pass.js';

export const LOOP = 6, INTRO = 146/24; // seconds. Time 0 is the first frame of the loop; the entrance runs from -INTRO to 0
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
const ember = new T.PointLight('#FF7FA8', 0, 0, 1.6); // the light of what he holds in his hands
sc.add(key, key.target, rim, rim.target, hemi, ember);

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
// He is made. Out of the heart-shaped curl of the loading screen a line draws his wireframe; curled up in empty space, eyes closed,
// he gathers light in his hands; it spreads through him as clay, then colour; he opens his eyes, lets go, and the cards fly out while the camera circles him once.
const MADE = 2.05, BURST = 2.8; // from MADE on there is only the finished picture; at BURST he lets go
const shots = () => ({
  dist:track(pick([[0,2.6],[.12,2.6],[.8,7],[1.3,6.7],[1.95,3.9],[2.35,2.45],[2.7,2.1],[3.12,4.5],[3.7,5.5],[4.5,5.9],[5.25,5.85]], [[0,4.5],[.12,4.5],[.8,7.4],[1.3,7.1],[1.95,5.4],[2.35,4.6],[2.7,4.15],[3.12,6.9],[3.7,7.9],[4.5,7.5],[5.25,7.1]])),
  y:track([[0,2.83],[.12,2.83],[.8,1.62],[1.3,1.62],[1.95,1.78],[2.35,1.84],[2.7,1.86],[3.2,1.72],[3.8,1.66],[4.5,1.8],[5.25,pick(1.88, 1.93)]]), x:track(pick([[0,-.045],[.12,-.045],[.8,0],[3.9,0],[5.25,-.18]], [[0,-.045],[.12,-.045],[.8,.1],[1.15,.17],[1.6,.14],[2.2,0]])),
  az:track([[0,0],[.12,0],[1,-.44],[1.65,-.36],[2.3,0],[2.7,0],[3.05,.5],[3.55,2.35],[4.1,4.45],[4.65,5.8],[5.25,TAU]]), el:track([[0,0],[1.6,0],[2.7,-.05],[3.1,-.2],[3.8,.26],[4.5,.08],[5.25,0]]), roll:track([[0,0],[2.6,0],[3.05,-.15],[3.85,.09],[4.7,.01],[5.25,0]]), fov:track([[0,26],[2.35,26],[2.68,23],[3.05,37],[3.7,32],[4.7,26.5],[5.25,26]]),
  follow:track([[0,0],[1.3,0],[2.2,1],[2.75,1],[3.25,0]]), lids:track([[0,1],[2.3,1],[2.46,0]]), nod:track([[0,0],[.15,0],[1,-.4],[1.7,-.4],[2.2,2.7],[2.7,3],[2.98,.2],[4.5,0],[5.1,.02]]), px:track([[0,0],[4.2,0],[5,-.25]]), face:track([[0,0],[4,0],[5.1,-.34]]),
  rise:track([[0,0],[2.35,0],[2.75,-.07],[3.2,.36],[3.95,.1],[4.95,0]]), tuck:track([[0,0],[.15,0],[1,.95],[1.9,.95],[2.4,.8],[2.72,1],[3.02,0]]), hold:track([[0,1],[2.75,1],[2.87,0]]), lean:track([[0,0],[.15,0],[1,.1],[1.9,.1],[2.4,.02],[2.7,.06],[3.1,-.16],[4.05,.05],[5.05,0]]),
  // the line that draws the wireframe (its height), how far life has spread from his hands (in picture heights), and the light he holds
  line:track([[0,2.6],[.14,2.6],[.8,-.4]]), glow:track([[0,0],[.1,0],[.2,1],[.72,1],[.8,0]]), life:track([[0,0],[1.12,0],[1.4,.24],[2,1.75]]), light:track([[0,0],[.72,0],[1,.5],[2,.8],[2.45,.6],[2.72,.34],[BURST+.05,1.1],[BURST+.22,0]]),
  day:track([[0,.46],[2.7,.46],[BURST+.1,1]]), flash:track([[0,0],[BURST-.08,0],[BURST+.06,1],[BURST+.75,0]]),
});
const EVENTS = [[BURST-.06,'open']], BEATS = [1.12, 1.52, 1.92, 2.32], beat = u => BEATS.reduce((m, b) => u < b ? m : Math.max(m, Math.exp(-(u-b)*9)), 0);

// ---------- the scene: his portrait with every project floating around him ----------
let S, dust, gather, core; const PINK = new T.Color('#FF3D7F'), hands = new T.Vector3(0, 1.2, .5); const setup = () => {
  S = shots();
  // [angle from the front, height, size]
  const at = pick([[.7,2.6,.94],[-.78,2.24,.94],[.6,1.42,.96],[-.7,1.32,.86],[1.4,2.02,1],[1.75,1.22,.94],[-1.66,1.72,.94],[-2.2,2.74,.94],[2.25,2.86,.94]], [[.6,2.72,.66],[-.86,2.3,.66],[.5,1.44,.7],[-.62,1.5,.66],[1.5,2.1,.7],[1.8,1.5,.7],[-1.6,1.86,.7],[-2.3,2.95,.72],[2.3,3.05,.72]]), rx = pick(1.72, .98), rz = pick(1.2, 1.05);
  const cards = WORKS.map(([id, n, k], i) => { const c = card(pictures[id], n, k); stage.add(c); return c; });
  // his outline breaks into specks of light when the cards leave
  const N = 900, home = new Float32Array(N*3), go = new Float32Array(N*3); for (let i = 0; i < N; i++) { const a = Math.random()*TAU, y = Math.random(), w = y > .5 ? .72 : .4, up = (Math.random()-.35)*1.5, v = .5+Math.random()**2*3.2; home.set([Math.sin(a)*w, .3+y*2.6, Math.cos(a)*w*.8], i*3); go.set([Math.sin(a)*v, up, Math.cos(a)*v], i*3); }
  dust = new T.Points(new T.BufferGeometry(), new T.PointsMaterial({color:'#FFD3E0', map:canvas(32, 32, x => { x.fillStyle = '#fff'; x.beginPath(); x.arc(16, 16, 14, 0, TAU); x.fill(); }), alphaTest:.3, size:.042, transparent:true, depthWrite:false})); dust.geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(N*3), 3)); dust.frustumCulled = false; stage.add(dust);
  // the light in his hands, and what streams into it
  const halo = canvas(256, 256, (x, w) => { const g = x.createRadialGradient(w/2, w/2, 0, w/2, w/2, w/2); for (const [k, o] of [[0,1],[.08,.9],[.2,.42],[.45,.12],[1,0]]) g.addColorStop(k, `rgba(255,255,255,${o})`); x.fillStyle = g; x.fillRect(0, 0, w, w); });
  core = new T.Group(); for (const [c, k, z] of [[PINK,1.1,1.15],['#FFD9E6',2.2,.36]]) { const m = new T.Sprite(new T.SpriteMaterial({map:halo, color:new T.Color(c).multiplyScalar(k), blending:T.AdditiveBlending, transparent:true, depthWrite:false})); m.scale.setScalar(z); core.add(m); } stage.add(core);
  const G = 420, seeds = Array.from({length:G}, () => ({at:.62+Math.random()**.8*1.45, dur:.55+Math.random()*.5, a:Math.random()*TAU, e:(Math.random()-.5)*2.6, r:1.1+Math.random()*2.2, pale:Math.random()}));
  gather = new T.Points(new T.BufferGeometry(), new T.PointsMaterial({map:halo, size:.13, vertexColors:true, blending:T.AdditiveBlending, transparent:true, depthWrite:false})); gather.geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(G*3), 3)); gather.geometry.setAttribute('color', new T.BufferAttribute(new Float32Array(G*3), 3)); gather.frustumCulled = false; stage.add(gather);
  step = t => {
    const u = t+INTRO, az = S.az(u);
    cards.forEach((c, i) => { const k = clamp((u-BURST-i*.045)/1.75), e = 1-(1-k)**4, over = 1+Math.sin(k*Math.PI)*.32*(1-k), a = at[i][0]+wave(t, 1, i*.2)*.13-(1-e)*2.7, y = mix(1.5, at[i][1], e)+wave(t, 1, i*1.7)*.045; c.visible = k > 0; c.scale.setScalar(Math.max(.001, at[i][2]*Math.min(1, e*1.12))); c.position.set(Math.sin(a)*rx*e*over, y, Math.cos(a)*rz*e*over); c.rotation.set(wave(t, 1, i)*.03, az+Math.sin(at[i][0]+wave(t, 1, i*.2)*.13)*.72, Math.sin(i*2.1)*.1+.05+(1-e)*(i%2 ? 1.1 : -1.1)); });
    const q = u-BURST+.03; dust.visible = q > 0 && q < 1.5; if (dust.visible) { const p = dust.geometry.attributes.position, m = (1-Math.exp(-q*2.6))/2.6*2.2; for (let i = 0; i < N*3; i++) p.array[i] = home[i]+go[i]*m-(i%3 === 1 ? q*q*.25 : 0); p.needsUpdate = true; dust.material.opacity = (1-q/1.5)**1.5; }
    gather.visible = u > .6 && u < BURST; if (gather.visible) { const p = gather.geometry.attributes.position, c = gather.geometry.attributes.color, at = [.0, .0, .0]; seeds.forEach((s, i) => { const k = clamp((u-s.at)/s.dur), d = s.r*(1-k)**1.5, a = s.a+k*k*2.6, b = k <= 0 || k >= 1 ? 0 : Math.min(1, k*4)*(.35+k*1.3); p.setXYZ(i, hands.x+Math.sin(a)*Math.cos(s.e)*d, hands.y+Math.sin(s.e)*d, hands.z+Math.cos(a)*Math.cos(s.e)*d); c.setXYZ(i, ...at.map((_, j) => mix(PINK.toArray()[j], 1, s.pale*.8)*b)); }); p.needsUpdate = c.needsUpdate = true; }
    const l = S.light(u), z = l*(1+beat(u)*.45); core.visible = z > .01; core.position.copy(hands); core.scale.setScalar(Math.max(.001, z)); ember.position.set(hands.x, hands.y+.1, hands.z+.25); ember.intensity = z*.8;
    const f = S.flash(u), day = S.day(u); key.position.set(-5, 4, 4.2); key.intensity = 3*day+f*3; rim.position.set(5, 3.4, -4); rim.intensity = 2.2*mix(.7, 1, day)+f*4; hemi.intensity = .22*day+f*.5; sc.environmentIntensity = .55*mix(.35, 1, day); bloom.strength = .14+f*.5+(1-day)*.35;
  };
  back.material.map = backdrop('#313131', '#4C4C4D', [.62, .3, .55]);
};

// ---------- making him: wireframe, clay and colour are three pictures, laid over each other until MADE ----------
const FLAT = new T.Color('#313131'), GREY = new T.Color('#7C7C88'), look = {
  solid:new T.MeshBasicMaterial({color:FLAT, polygonOffset:true, polygonOffsetFactor:2, polygonOffsetUnits:2}), wire:new T.MeshBasicMaterial({wireframe:true}),
  curl:new T.MeshBasicMaterial({color:PINK, depthTest:false, depthWrite:false}), clay:new T.MeshStandardMaterial({color:'#8A8A92', roughness:.62}),
};
// the pink curl: the two strands of hair that rise well above the crown, marked vertex by vertex so they stay whole in every pose
look.curl.onBeforeCompile = m => { m.vertexShader = m.vertexShader.replace('void main() {', 'attribute float curl; varying float on; void main() { on = curl;'); m.fragmentShader = m.fragmentShader.replace('void main() {', 'varying float on; void main() { if (on < .5) discard;'); };
const markCurl = (hair, crown) => {
  const p = hair.geometry.attributes.position, ix = hair.geometry.index.array, up = Int32Array.from({length:p.count}, (_, i) => i), top = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, join = (a, b) => up[top(a)] = top(b), seen = new Map(), high = new Set();
  for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(5)).join(); if (seen.has(k)) join(i, seen.get(k)); else seen.set(k, i); }
  for (let i = 0; i < ix.length; i += 3) { join(ix[i], ix[i+1]); join(ix[i], ix[i+2]); } for (const i of ix) if (p.getY(i) > crown) high.add(top(i));
  hair.geometry.setAttribute('curl', new T.BufferAttribute(Float32Array.from({length:p.count}, (_, i) => +high.has(top(i))), 1));
};
let lens = [];
class Making extends Pass {
  constructor() {
    super(); this.needsSwap = false; this.to = [0,1,2].map(() => new T.WebGLRenderTarget(4, 4, {type:T.HalfFloatType})); this.u = {a:{value:this.to[0].texture}, b:{value:this.to[1].texture}, c:{value:this.to[2].texture}, flat_:{value:FLAT}, pink:{value:PINK}, at:{value:new T.Vector2()}, size:{value:new T.Vector2()}, line:{value:0}, glow:{value:0}, life:{value:0}};
    this.quad = new FullScreenQuad(new T.ShaderMaterial({uniforms:this.u, depthTest:false, depthWrite:false, vertexShader:'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader:`
      varying vec2 v; uniform sampler2D a, b, c; uniform vec3 flat_, pink; uniform vec2 at, size; uniform float line, glow, life;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)))*43758.5453); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f *= f*(3.-2.*f); return mix(mix(hash(i), hash(i+vec2(1, 0)), f.x), mix(hash(i+vec2(0, 1)), hash(i+vec2(1, 1)), f.x), f.y); }
      void main(){
        vec2 q = (v-at)*vec2(size.x/size.y, 1.); float d = length(q)+(noise(q*9.)-.5)*.07+(noise(q*31.)-.5)*.02, h = abs(v.y-line)*size.y;
        vec3 o = mix(flat_, texture2D(a, v).rgb, smoothstep(-.5, .5, (v.y-line)*size.y)), done = texture2D(c, v).rgb; vec4 clay = texture2D(b, v); clay.a = min(clay.a, 1.); float on = step(.002, life);
        o = mix(o, done, (1.-smoothstep(life-.9, life, d))*(1.-clay.a)*on); // empty space
        o = mix(o, clay.rgb, (1.-smoothstep(life-.012, life, d))*clay.a*on); o = mix(o, done, (1.-smoothstep(life-.22, life-.13, d))*clay.a*on);
        float e = (d-life)/.007, g = h/(size.y*.0016), w = 1.-smoothstep(glow*.62-.16, glow*.62, abs(v.x-.5));
        o += pink*(2.6*exp(-e*e)+.5*exp(-abs(d-life)/.035))*clay.a*on+((pink*2.2+.5)*exp(-g*g)+pink*.34*exp(-h/(size.y*.018)))*w*glow;
        gl_FragColor = vec4(o, 1.);
      }`}));
  }
  setSize(w, h) { for (const t of this.to) t.setSize(w, h); this.u.size.value.set(w, h); }
  render(R, _, out) {
    const u = now+INTRO, was = R.autoClear; R.autoClear = false; const draw = (t, bg, alpha) => { R.setRenderTarget(t); R.setClearColor(bg, alpha); R.clear(); };
    if (u >= MADE) { draw(out, '#000000', 1); R.render(sc, cam); R.autoClear = was; return; }
    const only = (him, rest, wall) => { boy.g.visible = him; stage.visible = rest; back.visible = wall; }, cast = m => { sc.overrideMaterial = m; R.render(sc, cam); sc.overrideMaterial = null; };
    for (const m of lens) m.visible = false;
    draw(this.to[0], FLAT, 1); only(true, false, false); look.wire.color.lerpColors(FLAT, GREY, clamp((u-.08)/.14)); cast(look.solid); cast(look.wire); cast(look.curl); only(false, true, false); R.render(sc, cam);
    draw(this.to[1], FLAT, 0); only(true, false, false); cast(look.clay); only(false, true, false); R.render(sc, cam); for (const m of lens) m.visible = true;
    only(true, true, true); draw(this.to[2], '#000000', 1); R.render(sc, cam);
    const p = new T.Vector3(0, S.line(u), 0).project(cam); this.u.line.value = p.y*.5+.5; this.u.glow.value = S.glow(u); p.copy(hands).project(cam); this.u.at.value.set(p.x*.5+.5, p.y*.5+.5); this.u.life.value = S.life(u);
    R.setRenderTarget(out); this.quad.render(R); R.autoClear = was;
  }
}

// ---------- frames ----------
const comp = new EffectComposer(R, new T.WebGLRenderTarget(4, 4, {type:T.HalfFloatType, samples:0})), bloom = new UnrealBloomPass(new T.Vector2(4, 4), .14, .5, .82), smaa = new SMAAPass(4, 4);
comp.addPass(new Making()); comp.addPass(bloom); comp.addPass(new OutputPass()); comp.addPass(smaa);
let now = 0, rest = 0; const spot = new T.Vector3(), head = () => boy.vrm.humanoid.getRawBoneNode('head').getWorldPosition(spot);
const frame = (dt, draw = true) => {
  const was = now+INTRO; now += dt; const u = now+INTRO; for (const [at, name] of EVENTS) if (was < at && u >= at) boy.gesture(name);
  if (u < 5) { boy.nextBlink = Math.max(boy.nextBlink, .5); boy.glance.next = Math.max(boy.glance.next, 1); } // no stray blink or glance during the entrance
  step(now); boy.g.position.set(0, S.rise(u)+wave(now, 1, .6)*.07, 0); boy.g.rotation.set(S.lean(u), S.face(u)+wave(now)*.04, wave(now, 1, 2)*.022); boy.g.scale.setScalar(HIGH/boy.h); boy.update(dt, {px:S.px(u)+wave(now, 1, 1)*.06, py:S.nod(u), lids:S.lids(u), air:1, tuck:S.tuck(u), hold:S.hold(u), sway:TAU*now/LOOP});
  if (u < BURST) { boy.g.updateWorldMatrix(true, true); const h = n => boy.vrm.humanoid.getRawBoneNode(n).getWorldPosition(new T.Vector3()); hands.addVectors(h('leftHand'), h('rightHand')).multiplyScalar(.5); hands.z += .06; }
  if (!draw) return;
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
    boy.vrm.scene.traverse(o => { if (o.name === 'Hair') markCurl(o, 2.8*boy.h/HIGH); }); boy.vrm.scene.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) if (/HiLens/.test(m.name)) lens.push(m); });
  },
  // back to the first frame of the entrance, after the breathing and the hair have settled
  open() { stage.clear(); seed = 7; setup(); now = -INTRO-2; for (let i = 0; i < 48; i++) frame(1/24, false); now = -INTRO; boy.g.updateWorldMatrix(true, true); rest = head().y; },
  // one frame further; with blur > 1 the result is several pictures spread over half a frame, to be averaged
  next(draw = true, blur = 1) { const out = [], dt = 1/24; if (blur > 1 && draw) { frame(dt/2, false); for (let i = 0; i < blur; i++) { frame(dt/2/blur, true); out.push(R.domElement.toDataURL('image/jpeg', .94)); } return out; } frame(dt/2, false); frame(dt/2, draw); return draw ? [R.domElement.toDataURL('image/jpeg', .94)] : out; },
};
