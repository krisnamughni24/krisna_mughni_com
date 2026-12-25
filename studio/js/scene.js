// The scene of the landing page: an entrance of about six seconds that runs straight into a looping portrait, and the about part.
// The page runs it live (`studio.live`, `studio.tick`); studio/index.html runs it frame by frame for the still pictures. The cards show the pictures in cards/.
import * as T from 'three';
import {loadBuddy} from './buddy.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {SMAAPass} from 'three/addons/postprocessing/SMAAPass.js';
import {Pass, FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

export const LOOP = 6, INTRO = 146/24; // seconds. Time 0 is the first frame of the loop; the entrance runs from -INTRO to 0
// once it is over he waves to the visitor, for WAVE seconds before the page counts him as resting
export const WAVE = 1.9;
let seed = 7; Math.random = () => (seed = seed*16807%2147483647)/2147483647;
// three.js draws a random id for every object it makes; objects added later are made with `quiet`, so they leave the random numbers of everything else as they were
const quiet = make => { const was = seed, made = make(); seed = was; return made; };
const TAU = Math.PI*2, wave = (t, n = 1, p = 0) => Math.sin(TAU*n*t/LOOP+p);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a+(b-a)*k, smooth = (u, a, b) => { const k = clamp((u-a)/(b-a)); return k*k*(3-2*k); };
// a smooth curve through [second, value] points that never overshoots them
const track = pts => { const n = pts.length, d = pts.slice(1).map((p, i) => (p[1]-pts[i][1])/(p[0]-pts[i][0])), m = pts.map((_, i) => !i || i === n-1 || d[i-1]*d[i] <= 0 ? 0 : 2*d[i-1]*d[i]/(d[i-1]+d[i])); return u => { if (u <= pts[0][0]) return pts[0][1]; if (u >= pts[n-1][0]) return pts[n-1][1]; let i = 0; while (u > pts[i+1][0]) i++; const h = pts[i+1][0]-pts[i][0], k = (u-pts[i][0])/h, a = k*k*(3-2*k), b = k*(1-k)*(1-k), c = k*k*(k-1); return pts[i][1]+(pts[i+1][1]-pts[i][1])*a+h*(m[i]*b+m[i+1]*c); }; };

// the page marks its canvas data-live; it keeps each picture after it is shown (data-keep) only when the pointer trail reads it
const C = document.querySelector('#c'), R = new T.WebGLRenderer({canvas:C, antialias:false, preserveDrawingBuffer:!C.hasAttribute('data-live') || C.hasAttribute('data-keep'), powerPreference:'high-performance'});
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
const pictures = {}, load = n => new Promise((ok, no) => { const i = new Image(); i.onload = () => { pictures[n] = i; ok(); }; i.onerror = () => no(new Error(n)); i.src = new URL(`../cards/${n}.webp`, import.meta.url).href; });
const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = R.capabilities.getMaxAnisotropy(); t.paint = {w, h, draw}; return t; };
const cover = (x, img, a, b, w, h) => { const k = Math.max(w/img.width, h/img.height), sw = w/k, sh = h/k; x.drawImage(img, (img.width-sw)/2, (img.height-sh)/2, sw, sh, a, b, w, h); };
// a sci-fi box, as the page's panels: no rounded corners, the top right and bottom left cut instead (the cut a little smaller than the radius r it replaces)
const round = (x, a, b, w, h, r) => { const c = Math.min(r*.62, w/2, h/2); x.beginPath(); x.moveTo(a, b); x.lineTo(a+w-c, b); x.lineTo(a+w, b+c); x.lineTo(a+w, b+h); x.lineTo(a+c, b+h); x.lineTo(a, b+h-c); x.closePath(); };
// and the marks of a panel: pink brackets on its two whole corners and a short pink stroke on its top edge, left of the cut (k: their size, c: the cut)
const marks = (x, a, b, w, h, c, k = 1) => { x.save(); x.strokeStyle = '#FF3D7F'; x.lineWidth = 4*k; x.lineCap = 'butt'; const L = 30*k, o = 2*k;
  x.beginPath(); x.moveTo(a+o, b+o+L); x.lineTo(a+o, b+o); x.lineTo(a+o+L, b+o); x.moveTo(a+w-o, b+h-o-L); x.lineTo(a+w-o, b+h-o); x.lineTo(a+w-o-L, b+h-o); x.moveTo(a+w-c-90*k, b+o); x.lineTo(a+w-c-40*k, b+o); x.stroke(); x.restore(); };
const sheet = (map, w, h, o = {}) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({map, transparent:true, side:T.DoubleSide, depthWrite:false, ...o})); return m; };

// a window of tinted glass that holds one project, like the windows of See my work: three lights, its name and its folder in the title bar, cut corners and pink
// marks like the page's panels
const card = (img, name, folder) => sheet(canvas(800, 600, (x, w, h) => {
  round(x, 6, 6, w-12, h-12, 46); const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, 'rgba(120,120,130,.62)'); g.addColorStop(1, 'rgba(52,52,58,.6)');
  x.fillStyle = g; x.fill(); x.lineWidth = 3; x.strokeStyle = 'rgba(255,255,255,.26)'; x.stroke(); marks(x, 6, 6, w-12, h-12, 46*.62);
  [['#FF3D7F', 1], ['#FFFFFF', .32], ['#FFFFFF', .32]].forEach(([c, a], i) => { x.globalAlpha = a; x.fillStyle = c; round(x, 39+i*36, 46, 22, 22, 10); x.fill(); }); x.globalAlpha = 1;
  // the name gets smaller until it fits beside the folder's label
  x.font = '500 28px Host Grotesk'; x.letterSpacing = '-.4px'; const room = w-42-x.measureText(folder).width-26-156; let px = 40;
  x.fillStyle = '#FFFFFF'; x.letterSpacing = '-1.4px'; do x.font = `500 ${px}px Host Grotesk`; while (x.measureText(name).width > room && (px -= 2) > 22); x.fillText(name, 156, 71);
  x.font = '500 28px Host Grotesk'; x.letterSpacing = '-.4px'; x.textAlign = 'right'; x.globalAlpha = .6; x.fillText(folder, w-42, 67); x.globalAlpha = 1; x.textAlign = 'left';
  x.fillStyle = 'rgba(255,255,255,.14)'; x.fillRect(6, 106, w-12, 2);
  x.save(); round(x, 26, 124, w-52, h-150, 30); x.clip(); cover(x, img, 26, 124, w-52, h-150); x.restore();
}), 1, .75);

// ---------- backdrop: the neutral tone curve deepens dark greys, so these are lighter than they look ----------
const back = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({depthWrite:false})); back.renderOrder = -9; sc.add(back);
const backdrop = (base, light, at, tint = 0) => canvas(960, 960, (x, w, h) => { x.fillStyle = base; x.fillRect(0, 0, w, h); const g = x.createRadialGradient(w*at[0], h*at[1], 0, w*at[0], h*at[1], w*at[2]); g.addColorStop(0, light); g.addColorStop(1, light+'00'); x.fillStyle = g; x.fillRect(0, 0, w, h); });

// ---------- him ----------
let boy, port = false; const HIGH = 3;
const shadeAvatar = () => boy.vrm.scene.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.isMToonMaterial && !m.isOutline) { m.shadeColorFactor.copy(m.color).multiply(new T.Color('#3C3A42')); m.shadingToonyFactor = .25; m.shadingShiftFactor = -.1; m.parametricRimColorFactor.set('#C9D2E6').multiplyScalar(.42); m.parametricRimFresnelPowerFactor = 4; m.parametricRimLiftFactor = .02; m.rimLightingMixFactor = 0; m.giEqualizationFactor = .6; } });

// ---------- the picture: [wide, tall] values side by side ----------
const pick = (a, b) => port ? b : a, stage = new T.Group(); sc.add(stage); let step;
// [picture in cards/, name, folder's label, folder] for each card of the landing page: the two courses, Nusantara Music and the six newest games (the order of
// GameDev in See my work), mixed so that each kind has cards in front; the folders are those of See my work in site.js and work.js, in their order
const WORKS = [['ahoy','Ahoy','GameDev','game'],['mba-lab','MBA Lab','E-Learning','learn'],['stronghold-nusantara','Stronghold: Nusantara','R&D','rnd'],['rumatada','Rumatada','Gurita Bisnis','biz'],['fourteen-years-of-flames','Fourteen Years of Flames','GameDev','game'],['mba-draw','MBA Draw','E-Learning','learn'],['sunny-side-crossing','Sunny Side Crossing','GameDev','game'],['project-jurit','Project: Jurit','GameDev','game'],['ugly-within','Ugly Within','GameDev','game'],['tanasurga','Tanasurga','GameDev','game'],['disable-wardrobe','Disable Wardrobe','Gurita Bisnis','biz']], FOLDERS = ['biz','game','rnd','learn'];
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
const EVENTS = [[BURST-.06,'open'], [INTRO-.1,'wave']], BEATS = [1.12, 1.52, 1.92, 2.32], beat = u => BEATS.reduce((m, b) => u < b ? m : Math.max(m, Math.exp(-(u-b)*9)), 0);

// ---------- about me: he falls away from the cards, through a portal, into an empty space where he swims ----------
// In seconds after the loop's last frame: IN he falls in, AWAY is the swimming loop, BACK takes him up again to the loop's first frame.
// Falling in: the cards crack and burst at BLAST, the blast throws him on his back, he looks behind him, then swings round to steady himself, arms and legs spread.
// At PASS he falls through the portal and turns into a white wireframe mesh, part by part; he stops just below it (STOP) and it closes over him;
// then it opens again above him and he rises through it, whole again from the head down, into the empty space where he swims.
// The way back does the same the other way round: down through the portal as a mesh, it closes and opens again, and he rises through it whole and on up to the cards.
// About me: PRE seconds first (a pink portal opens under his feet, he looks down and hangs there, legs going, as in a cartoon), then IN seconds of the fall in,
// AWAY of each round of swimming in the space, BACK of the way home
export const PRE = 1.6, IN = 10.4, AWAY = 6, BACK = 6;
const G = 6, TOP = 8, FALL = .3, PASS = 5, STOP = 6.05, CEN = 1.45, STROKE = 3, DRAG = 3.2, BLAST = .18, KEND = 5.15, VC = 2.8, VR = 2.1;
// how far he has fallen: a fall through air that soon stops speeding up (TOP is the fastest he goes); the first portal slows him down to VC, and he comes to rest
// at STOP; once the portal has opened again he rises at VR and slows down where he swims. Before 4.2 s this is the plain fall, which the short starts rely on.
const freefall = a => -TOP*TOP/G*Math.log(Math.cosh(G*Math.max(0, a-FALL)/TOP)), fast = a => a < FALL ? 0 : TOP*Math.tanh(G*(a-FALL)/TOP);
const speed = a => (a < 5.2 ? -mix(fast(a), VC, smooth(a, 4.2, 4.95)) : -VC*(1-smooth(a, 5.2, STOP)))+VR*smooth(a, 6.85, 7.4)*(1-smooth(a, 8.3, 10));
const PATH = (() => { const dt = 1/960, y = [freefall(4.2)]; for (let a = 4.2; a < 16; a += dt) y.push(y[y.length-1]+(speed(a)+4*speed(a+dt/2)+speed(a+dt))/6*dt); return {dt, y}; })();
const drop = a => { if (a <= 4.2) return freefall(a); const x = (a-4.2)/PATH.dt, i = Math.min(PATH.y.length-2, Math.floor(x)), f = x-i; return PATH.y[i]*(1-f)+PATH.y[i+1]*f; };
// heights: the portal (YG; YE is where it opens again, the same place), where he rests below it (YB, his middle), and where he swims (YW, from his middle at rest on the ground); YS0 is where the dust was laid out before
const YG = CEN+drop(PASS), YB = CEN+drop(STOP), YE = YG, YW = drop(IN), YS0 = freefall(PASS)-TOP*Math.tanh(G*(PASS-FALL)/TOP)/DRAG;

// The page starts the fall at any half second of the portrait loop, and the way back at any half second of the swimming loop, so it never has to fade between them.
// START is when the fall starts (LOOP: at the end of the loop) and BACKAT how long after it the way back starts; each loop's own clock runs on from there and is pulled back within the first second or two, so every start ends up in the same picture.
let START = LOOP, PH = 0, BACKAT = IN+AWAY, PB = 0, PN = AWAY; const short = x => { const d = (x%LOOP+LOOP)%LOOP; return d > LOOP/2 ? d-LOOP : d; };
let AB, SW;
// the cards break: each is cut into a jittered grid of triangles, drawn with the card's own picture, that fly apart in the blast and come together again on the way back
let deck = [], broken = [], sparks, shells = [];
const W3 = new T.Vector3(), C3 = new T.Vector3(), D3 = new T.Vector3(), Q4 = new T.Quaternion(), M3 = new T.Matrix3(), MID = new T.Vector3(0, 1.75, 0), PALE = [1, .62, .78];
const shellLook = quiet(() => new T.ShaderMaterial({uniforms:{o:{value:0}}, blending:T.AdditiveBlending, transparent:true, depthWrite:false, side:T.DoubleSide,
  vertexShader:'varying vec3 n, e; void main(){ vec4 p = modelViewMatrix*vec4(position, 1.); e = normalize(-p.xyz); n = normalize(normalMatrix*normal); gl_Position = projectionMatrix*p; }',
  fragmentShader:'uniform float o; varying vec3 n, e; void main(){ float f = 1.-abs(dot(normalize(n), normalize(e))); gl_FragColor = vec4(vec3(1., .55, .72)*(pow(f, 4.)*1.1+pow(f, 14.)*2.4)*o, 1.); }'}));
const shatter = c => {
  const nx = 7, ny = 5, pt = [], tris = [];
  for (let y = 0; y <= ny; y++) for (let x = 0; x <= nx; x++) { const ex = x === 0 || x === nx, ey = y === 0 || y === ny; pt.push([x/nx-.5+(ex ? 0 : (Math.random()-.5)*.7/nx), (y/ny-.5+(ey ? 0 : (Math.random()-.5)*.7/ny))*.75]); }
  const at = (x, y) => pt[y*(nx+1)+x];
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const a = at(x, y), b = at(x+1, y), d = at(x, y+1), e = at(x+1, y+1); if (Math.random() < .5) tris.push([a, b, e], [a, e, d]); else tris.push([a, b, d], [b, e, d]); }
  const n = tris.length, g = new T.BufferGeometry(), uv = new Float32Array(n*6);
  const info = tris.map((t, j) => { t.forEach(([x, y], k) => uv.set([x+.5, y/.75+.5], j*6+k*2)); return {t, cx:(t[0][0]+t[1][0]+t[2][0])/3, cy:(t[0][1]+t[1][1]+t[2][1])/3, axis:new T.Vector3(Math.random()-.5, Math.random()-.5, Math.random()-.5).normalize(), spin:(3+Math.random()*9)*(Math.random() < .5 ? -1 : 1), speed:1.4+Math.random()**.7*4.4, out:new T.Vector3(Math.random()-.5, Math.random()-.5, Math.random()-.5).multiplyScalar(1.2)}; });
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(n*9), 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(n*12), 4));
  const mesh = new T.Mesh(g, new T.MeshBasicMaterial({map:c.material.map, vertexColors:true, transparent:true, side:T.DoubleSide, depthWrite:false})); mesh.material.onBeforeCompile = m => { m.vertexShader = m.vertexShader.replace('void main() {', 'varying float near; void main() {').replace('#include <project_vertex>', '#include <project_vertex>\n near = smoothstep(1.4, 3.2, -mvPosition.z);'); m.fragmentShader = m.fragmentShader.replace('void main() {', 'varying float near; void main() {').replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.a *= near;'); }; mesh.frustumCulled = false; mesh.visible = false; stage.add(mesh);
  // the cracks that run over the card just before it breaks, and glow on it once it is whole again
  const lines = sheet(canvas(512, 384, (x, w, h) => { x.lineCap = x.lineJoin = 'round'; for (const [px, py] of pt) { if (Math.random() < .55) continue; x.strokeStyle = 'rgba(255,255,255,1)'; x.lineWidth = 4+Math.random()*3; x.beginPath(); let qx = (px+.5)*w, qy = (.5-py/.75)*h; x.moveTo(qx, qy); for (let k = 0; k < 4; k++) { qx += (Math.random()-.5)*w/5; qy += (Math.random()-.5)*h/4; x.lineTo(qx, qy); } x.stroke(); } }), 1, .75, {blending:T.AdditiveBlending, color:new T.Color('#FF7FA8').multiplyScalar(2.4), opacity:0});
  lines.position.z = .002; c.add(lines);
  return {mesh, info, card:c, lines};
};
// tau: seconds since the blast, 0 being the whole card; the shards drift apart, turning, and fade, their broken edges bright at first
const fly = (s, tau) => {
  const M = s.card.matrixWorld, p = s.mesh.geometry.attributes.position, col = s.mesh.geometry.attributes.color, go = (1-Math.exp(-2.2*tau))/2.2, fade = 1-smooth(tau, .38, .9), hot = 1+1.6*Math.exp(-tau*7), pink = smooth(tau, 0, .3)*.7; M3.setFromMatrix4(M);
  s.info.forEach((f, j) => {
    C3.set(f.cx, f.cy, 0).applyMatrix4(M); D3.copy(C3).sub(MID).normalize().add(f.out).normalize().multiplyScalar(f.speed*go); Q4.setFromAxisAngle(f.axis, f.spin*go);
    f.t.forEach(([x, y], k) => { W3.set(x-f.cx, y-f.cy, 0).applyMatrix3(M3).applyQuaternion(Q4).add(C3).add(D3); p.setXYZ(j*3+k, W3.x, W3.y, W3.z); col.setXYZW(j*3+k, mix(1, PALE[0], pink)*hot, mix(1, PALE[1], pink)*hot, mix(1, PALE[2], pink)*hot, fade); });
  });
  p.needsUpdate = col.needsUpdate = true; s.mesh.visible = fade > .002;
};
// About me's way in: the cards crack one after another from the start of PRE (abCrack, each crack spreading over .3 s), then burst one after another, the last
// at BLAST, the blast that throws him on his back (abBurst); alternately right and left of him (AB_ORDER: the cards' places in WORKS, in the order they go)
const AB_ORDER = [0, 1, 2, 3, 4, 6, 5, 7, 8, 10, 9], abRank = i => { const r = AB_ORDER.indexOf(i); return r < 0 ? i : r; };
const abCrack = i => -PRE+.05+abRank(i)*.06, abBurst = i => BLAST-(deck.length-1-abRank(i))*.098;
const abCards = (k, draw) => { for (const c of deck) c.updateMatrixWorld(true);
  broken.forEach((s, i) => { const t = k-abBurst(i), cr = smooth(k, abCrack(i), abCrack(i)+.3), c = s.card;
    if (t <= 0) { c.rotation.z += Math.sin(k*80+i*2)*.014*cr; s.lines.material.opacity = cr*(.55+.45*Math.sin(k*95+i)); s.mesh.visible = false; }
    else { c.visible = false; s.lines.material.opacity = 0; if (draw) fly(s, t); else s.mesh.visible = false; } });
  if (draw && deck.some((_, i) => k-abBurst(i) > 0 && k-abBurst(i) < 1.4)) burst(i => k-abBurst(i)); else { sparks.visible = false; for (const m of shells) m.visible = false; } };
// the sparks and shock bubbles of the blast, tau as above
// (tau may be a function of the card's index, for cards that burst one after another)
const burst = at => {
  const T0 = typeof at === 'function' ? at : () => at, p = sparks.geometry.attributes.position, c = sparks.geometry.attributes.color; let any = false;
  sparks.userData.seeds.forEach((q, i) => { const tau = T0(q.card), go = (1-Math.exp(-3*tau))/3, M = deck[q.card].matrixWorld, k = tau/q.life, b = tau <= 0 || k >= 1 ? 0 : (1-k)**1.6*Math.min(1, tau*40); C3.set(q.x, q.y, 0).applyMatrix4(M); D3.copy(C3).sub(MID).normalize().multiplyScalar(.6).add(q.dir).normalize().multiplyScalar(q.speed*go); p.setXYZ(i, C3.x+D3.x, C3.y+D3.y, C3.z+D3.z); c.setXYZ(i, mix(1, PINK.r, 1-q.pale*.7)*b*1.4, mix(1, PINK.g, 1-q.pale*.7)*b*1.4, mix(1, PINK.b, 1-q.pale*.7)*b*1.4); any ||= b > 0; });
  p.needsUpdate = c.needsUpdate = true; sparks.visible = any;
  shells.forEach((m, i) => { const tau = T0(i), o = smooth(tau, 0, .03)*(1-smooth(tau, .04, .38))*.75; m.visible = o > .002; m.position.setFromMatrixPosition(deck[i].matrixWorld); m.scale.setScalar(.12+1.15*(1-Math.exp(-7*Math.max(0, tau)))); m.material.uniforms.o.value = o; });
};

// ---------- the scene: his portrait with every project floating around him ----------
let S, dust, gather, core; const PINK = new T.Color('#FF3D7F'), hands = new T.Vector3(0, 1.2, .5); const setup = () => {
  S = shots();
  // [angle from the front, height, size]
  // (eleven cards: a little smaller than when there were nine, so that they all have room)
  const at = pick([[.7,2.6,.86],[-.78,2.3,.86],[.6,1.42,.88],[-.7,1.38,.8],[1.4,2.08,.88],[-1.75,1.05,.8],[-1.66,1.78,.84],[-2.2,2.74,.84],[2.25,2.86,.84],[-1.75,2.8,.66],[1.12,1,.66]], [[.6,2.72,.6],[-.86,2.3,.6],[.5,1.44,.64],[-.62,1.5,.6],[1.5,2.1,.64],[-1.75,1.15,.6],[-1.6,1.86,.64],[-2.3,2.95,.66],[2.3,3.05,.66],[-1.75,3.05,.5],[1.12,1.05,.5]]), rx = pick(1.72, .98), rz = pick(1.2, 1.05);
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
    cards.forEach((c, i) => { const k = clamp((u-BURST-i*.045)/1.75), e = 1-(1-k)**4, over = 1+Math.sin(k*Math.PI)*.32*(1-k), a = at[i][0]+wave(t, 1, i*.2)*.13-(1-e)*2.7, y = mix(1.5, at[i][1], e)+wave(t, 1, i*1.7)*.045; c.visible = k > 0; c.scale.setScalar(Math.max(.001, at[i][2]*Math.min(1, e*1.12))); c.position.set(Math.sin(a)*rx*e*over, y, Math.cos(a)*rz*e*over); c.rotation.set(wave(t, 1, i)*.03, az+Math.sin(at[i][0]+wave(t, 1, i*.2)*.13)*.72, Math.sin(i*2.1)*.1+.05+(1-e)*(i%2 ? 1.1 : -1.1));
      // See my work: once the chest is open the cards stream into it one after another, getting smaller and spinning, and burst back out of it on the way home
      const f = WK.s ? WK.s.card(i) : 0; c.material.opacity = 1-smooth(f, .78, 1);
      if (f > 0) { const e = f*f*(3-2*f); c.position.lerp(WCM, e); c.position.y += Math.sin(f*Math.PI)*.35; c.scale.multiplyScalar(mix(1, .08, e)); c.rotation.z += e*2.4; c.visible = c.visible && f < .999; } });
    const q = u-BURST+.03; dust.visible = q > 0 && q < 1.5; if (dust.visible) { const p = dust.geometry.attributes.position, m = (1-Math.exp(-q*2.6))/2.6*2.2; for (let i = 0; i < N*3; i++) p.array[i] = home[i]+go[i]*m-(i%3 === 1 ? q*q*.25 : 0); p.needsUpdate = true; dust.material.opacity = (1-q/1.5)**1.5; }
    gather.visible = u > .6 && u < BURST; if (gather.visible) { const p = gather.geometry.attributes.position, c = gather.geometry.attributes.color, at = [.0, .0, .0]; seeds.forEach((s, i) => { const k = clamp((u-s.at)/s.dur), d = s.r*(1-k)**1.5, a = s.a+k*k*2.6, b = k <= 0 || k >= 1 ? 0 : Math.min(1, k*4)*(.35+k*1.3); p.setXYZ(i, hands.x+Math.sin(a)*Math.cos(s.e)*d, hands.y+Math.sin(s.e)*d, hands.z+Math.cos(a)*Math.cos(s.e)*d); c.setXYZ(i, ...at.map((_, j) => mix(PINK.toArray()[j], 1, s.pale*.8)*b)); }); p.needsUpdate = c.needsUpdate = true; }
    const l = S.light(u), z = l*(1+beat(u)*.45); ember.color.set('#FF7FA8'); core.visible = z > .01; core.position.copy(hands); core.scale.setScalar(Math.max(.001, z)); ember.position.set(hands.x, hands.y+.1, hands.z+.25); ember.intensity = z*.8;
    const f = S.flash(u), day = S.day(u); key.position.set(-5, 4, 4.2); key.intensity = 3*day+f*3; rim.position.set(5, 3.4, -4); rim.intensity = 2.2*mix(.7, 1, day)+f*4; hemi.intensity = .22*day+f*.5; sc.environmentIntensity = .55*mix(.35, 1, day); bloom.strength = .14+f*.5+(1-day)*.35;
  };
  back.material.map = backdrop('#313131', '#4C4C4D', [.62, .3, .55]);
  const was = seed;
  // where he swims, and how the camera sees him there: near the middle, with room all round him for the windows
  SW = pick({yaw:.62, pitch:1.12, d:8.6, tx:.3, ty:.2, el:.1, az:.1, fov:24}, {yaw:.62, pitch:.86, d:11, tx:.05, ty:-.1, el:.1, az:.08, fov:26});
  const D0 = S.dist(99), Y0 = S.y(99), X0 = S.x(99), F = S.face(99), P = PASS, YR = YB-CEN; AB = {D0, Y0, X0, in:{
    // the camera: shaken and pushed back by the blast, above him while he lies on his back, round to his side as he looks behind him, level with him as he steadies,
    // above again to see the portal, still while it closes over him, a little below him to see it open again over him, then beside him
    dist:track([[0,D0],[BLAST,D0],[.6,D0+.45],[1.6,D0+.8],[3,D0+.9],[4,D0+.7],[4.7,D0+1.3],[5.5,D0+1.2],[STOP,D0+.9],[7.1,D0+.9],[7.7,D0+1.05],[8.6,SW.d+.5],[9.9,SW.d],[IN,SW.d]]),
    el:track([[0,0],[.3,0],[1.3,pick(.5, .38)],[2.7,pick(.38, .28)],[3.7,pick(-.04, 0)],[4.6,pick(.26, .22)],[5.4,.3],[5.95,.04],[6.4,-.16],[7.1,-.16],[7.7,-.08],[8.8,SW.el],[IN,SW.el]]),
    az:track([[0,0],[.4,0],[1.6,.18],[2.8,.42],[4,.38],[5,.32],[STOP,.28],[7.1,.24],[8.1,.16],[9.7,SW.az],[IN,SW.az]]), roll:track([[0,0],[1,0],[2.5,.05],[4,-.04],[5,0],[IN,0]]),
    ahead:track([[0,0],[3.9,0],[4.6,1],[5.2,.6],[5.9,0],[6.3,-.3],[6.7,-.3],[7.1,-.75],[7.7,-.3],[8.5,0],[IN,0]]), fov:track([[0,26],[BLAST,26],[.55,30],[1.6,28],[3,29],[4.6,33],[5.3,32],[STOP,30],[7.1,30],[7.7,31],[9.2,SW.fov],[IN,SW.fov]]),
    tx:track([[0,X0],[.6,X0],[1.8,0],[7.6,0],[9.1,SW.tx],[IN,SW.tx]]),
    // his body: thrown on his back, rolled a little to the side he looks to, swung round face down and spread out, still while the portal closes and opens, then into swimming
    yaw:track([[0,F],[1.2,F+.1],[2.8,F+.3],[4,F+.45],[5,F+.5],[7.3,F+.62],[8.3,(F+.62+SW.yaw)/2],[9.4,SW.yaw],[IN,SW.yaw]]),
    pitch:track([[0,0],[.3,0],[.55,-.36],[1,-1.05],[1.6,-1.3],[2.7,-1.34],[3,-1.2],[3.5,-.1],[4,.76],[4.4,.95],[5,.95],[7.4,.95],[8.4,SW.pitch+.1],[9.4,SW.pitch],[IN,SW.pitch]]),
    roll2:track([[0,0],[1.5,0],[2.1,.3],[2.7,.25],[3.3,0]]), lift:track([[0,0],[.3,0],[.52,.14],[.95,0]]),
    fall:track([[0,0],[.3,0],[.8,.45],[2.8,.45],[3.6,0]]), blown:track([[0,0],[.26,0],[.46,1],[2.7,.85],[3.5,0]]), box:track([[0,0],[3,0],[3.9,1],[7.6,1],[8.8,0]]), swim:track([[0,0],[7.9,0],[9.3,1]]),
    look:track([[0,0],[1.5,0],[2.1,1],[2.7,1],[3.3,0]]), reach:track([[0,0]]), shock:track([[0,0],[.22,0],[.34,1],[.9,.5],[1.5,0]]),
    gaze:track([[0,0],[.3,0],[.6,.2],[1.5,.25],[2.7,.1],[3.3,-.2],[4.2,-.5],[5,-.45],[6,-.2],[7.2,-.45],[9,-.55],[IN,-.55]]),
    // the space, the light, the blast, and the portal: open and white on the side of the cards (portal), closed over him, and open again above him, pink, on the side of the empty space (exit)
    about:track([[0,0],[7.3,0],[7.7,1]]), dark:track([[0,1],[.4,1],[4.6,.45],[IN,.45]]), portal:track([[0,0],[4.1,0],[4.7,1],[6,1],[6.5,0]]), exit:track([[0,0],[6.7,0],[7.2,1],[8.3,1],[9,0]]),
    flash:track([[0,0],[4.9,0],[5.05,.35],[5.6,0],[6.3,0],[6.47,.22],[6.85,0],[7.25,0],[7.4,.6],[8,0]]), blast:track([[0,0],[BLAST-.02,0],[BLAST+.03,1],[BLAST+.55,0]]), crack:track([[0,0],[.02,0],[BLAST,1]]),
    rain:track([[0,0],[.3,0],[.9,1],[7.3,1],[7.7,0]]), drift:track([[0,0],[7.3,0],[7.7,1]]), wind:track([[0,0],[.28,0],[.45,.6],[1.1,.35],[5,.35],[6,0],[7.2,-.2],[8.6,0],[IN,0]]),
  }, back:{
    // down through the portal, still while it closes over him and opens again above him, then up through it and on up, fast, to the cards
    y:track([[0,YW],[.35,YW+.08],[.9,YW-.7],[1.6,YW-2.5],[2.1,YR+.35],[2.45,YR],[3.25,YR],[3.7,YR+.9],[4.1,YR+2.6],[4.5,YR+7.5],[5,-6.5],[5.5,-.8],[5.9,0],[BACK,0]]),
    yaw:track([[0,SW.yaw],[.3,SW.yaw],[1.6,F+.6],[3.3,F+.4],[5.2,F],[BACK,F]]), pitch:track([[0,SW.pitch],[.3,SW.pitch],[1.2,.95],[2.45,.9],[3.25,.5],[3.9,-.1],[5.2,-.05],[5.9,0],[BACK,0]]),
    fall:track([[0,0],[3.6,0],[4.1,1],[5.3,1],[5.9,0]]), swim:track([[0,1],[.7,0]]), box:track([[0,0],[.3,0],[1.1,1],[3.4,1],[4,0]]), gaze:track([[0,-.55],[.5,-.3],[2.4,-.4],[3.4,-.6],[4.6,-.4],[5.9,0]]),
    dist:track([[0,SW.d],[.4,SW.d],[1.3,D0+1.5],[2.45,D0+1],[3.3,D0+1],[3.9,D0+1.6],[4.5,D0+3.6],[5.2,D0+3],[5.9,D0],[BACK,D0]]), el:track([[0,SW.el],[.4,SW.el],[1.2,.3],[1.95,.12],[2.4,-.14],[3.3,-.14],[4.2,-.35],[5.2,-.2],[5.9,0],[BACK,0]]),
    az:track([[0,SW.az],[1.2,.3],[2.45,.25],[3.3,.2],[4.6,-.3],[5.9,0],[BACK,0]]), roll:track([[0,0],[1,-.03],[2.4,.03],[4.5,.04],[5.9,0],[BACK,0]]),
    fov:track([[0,SW.fov],[1.2,30],[2.45,30],[3.3,31],[4.4,33],[5.3,28],[5.9,26],[BACK,26]]), tx:track([[0,SW.tx],[1,0],[5.2,0],[5.9,X0],[BACK,X0]]), ahead:track([[0,0],[.4,0],[1.1,.8],[2,.3],[2.6,0],[3.2,-.7],[3.8,-.4],[4.4,0],[BACK,0]]),
    frame:track([[0,0],[.5,0],[2.4,1]]), home:track([[0,0],[5.2,0],[5.9,1]]),
    about:track([[0,1],[1.75,1],[2.1,0]]), dark:track([[0,.45],[2.1,.45],[5.9,1]]), portal:track([[0,0],[2.8,0],[3.25,1],[4,1],[4.6,0]]), exit:track([[0,0],[.1,0],[.6,1],[2.25,1],[2.75,0]]),
    flash:track([[0,0],[1.85,0],[2,.4],[2.5,0],[2.6,0],[2.74,.2],[3.05,0],[3.5,0],[3.65,.6],[4.2,0]]), rain:track([[0,0],[1.7,0],[2.1,1],[5.2,1],[5.7,0]]), drift:track([[0,1],[1.6,1],[2,0]]),
    wind:track([[0,0],[.5,0],[1.1,.3],[2.2,.3],[2.6,0],[3.6,0],[4.2,-.6],[5.3,-.6],[5.9,0]]),
    blown:track([[0,0]]), look:track([[0,0]]), reach:track([[0,0]]), shock:track([[0,0]]), roll2:track([[0,0]]), lift:track([[0,0]]), blast:track([[0,0]]), crack:track([[0,0]]),
  }};
  // where he is whole and where he is a mesh: whole above the height scan(part, k) returns (-1e9: whole, 1e9: all mesh)
  AB.scan = (part, k) => part === 'in' ? (k < 4 ? -1e9 : k < 5.98 ? YG : k < 6.9 ? 1e9 : k < 9.6 ? YE : -1e9) : part === 'back' ? (k < 2.3 ? YE : k < 3.3 ? 1e9 : k < 4.4 ? YG : -1e9) : -1e9;
  // every card breaks into shards, with sparks and a shock bubble of its own
  deck = cards; broken = cards.map(shatter);
  const NS = 760; sparks = new T.Points(new T.BufferGeometry(), new T.PointsMaterial({map:halo, size:.07, vertexColors:true, blending:T.AdditiveBlending, transparent:true, depthWrite:false})); sparks.geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(NS*3), 3)); sparks.geometry.setAttribute('color', new T.BufferAttribute(new Float32Array(NS*3), 3)); sparks.frustumCulled = false; sparks.visible = false; stage.add(sparks);
  sparks.userData.seeds = Array.from({length:NS}, (_, i) => ({card:i%cards.length, x:Math.random()-.5, y:(Math.random()-.5)*.75, dir:new T.Vector3(Math.random()-.5, Math.random()-.5, Math.random()-.5).normalize(), speed:2.5+Math.random()**.6*7, life:.3+Math.random()*.55, pale:Math.random()}));
  shells = cards.map(() => { const m = new T.Mesh(new T.SphereGeometry(1, 40, 20), shellLook.clone()); m.visible = false; m.frustumCulled = false; stage.add(m); return m; });
  // specks of dust he falls past, and the slower ones of the space he swims in
  const dot = canvas(32, 32, x => { x.fillStyle = '#fff'; x.beginPath(); x.arc(16, 16, 14, 0, TAU); x.fill(); }), specks = (n, at) => { const p = new T.Points(new T.BufferGeometry(), new T.PointsMaterial({color:'#EDE6F2', map:dot, alphaTest:.02, size:.04, transparent:true, opacity:0, depthWrite:false})); p.geometry.setAttribute('position', new T.BufferAttribute(Float32Array.from({length:n*3}, (_, i) => at(i/3|0, i%3)), 3)); p.frustumCulled = false; p.visible = false; stage.add(p); return p; };
  const fallen = Array.from({length:3200}, () => { const a = Math.random()*TAU, r = 1.8+Math.random()**1.5*5.5; return [Math.sin(a)*r, YS0-8+Math.random()*(12-YS0+8), Math.cos(a)*r*.9]; });
  // the dark world he falls through: its dust and the portal
  old = quiet(() => new T.Group()); stage.add(old);
  rain = specks(fallen.length, (i, k) => fallen[i][k]); rain.material.size = .06; old.add(rain);
  const space = Array.from({length:700}, () => { const z = -9+Math.random()*12, near = z > -2, far = SW.d-z, half = far*Math.tan(SW.fov*Math.PI/360)*pick(1.78, .5625)+1.2; return {x:(Math.random()*2-1)*half, y:YW+CEN+(Math.random()*2-1)*7, z, span:half*2, m:near ? 2 : 1}; });
  drift = specks(space.length, (i, k) => [space[i].x, space[i].y, space[i].z][k]); drift.userData.space = space; drift.material.size = .03;
  // the portal: a ring of light lying flat below him, and a swirl inside it
  const ring = canvas(512, 512, (x, w) => { const c = w/2, g = x.createRadialGradient(c, c, 0, c, c, c); for (const [k, o] of [[0,0],[.7,0],[.82,.1],[.9,.85],[.93,1],[.96,.45],[1,0]]) g.addColorStop(k, `rgba(255,255,255,${o})`); x.fillStyle = g; x.fillRect(0, 0, w, w); });
  const swirl = canvas(512, 512, (x, w) => { const c = w/2; x.translate(c, c); x.lineCap = 'round'; for (let a = 0; a < 7; a++) for (let i = 0; i < 60; i++) { const k = i/60, r = c*.86*(1-k)**.7, t = a*TAU/7+k*4.2; x.strokeStyle = `rgba(255,255,255,${.08*(1-k)})`; x.lineWidth = 10*(1-k)+2; x.beginPath(); x.arc(0, 0, r, t, t+.35); x.stroke(); } });
  const hole = canvas(256, 256, (x, w) => { const c = w/2, g = x.createRadialGradient(c, c, 0, c, c, c); for (const [k, o] of [[0,.9],[.6,.75],[.88,.25],[.93,0],[1,0]]) g.addColorStop(k, `rgba(18,8,22,${o})`); x.fillStyle = g; x.fillRect(0, 0, w, w); });
  // white on the side of the cards (gate), pink on the side of the empty space (exit)
  const portal = (edge, k, curl, kc) => { const g = new T.Group(); for (const [map, c, q, add] of [[hole, '#FFFFFF', 1, false], [ring, edge, k, true], [swirl, curl, kc, true]]) { const m = sheet(map, 1, 1, {color:new T.Color(c).multiplyScalar(q), ...(add ? {blending:T.AdditiveBlending} : {})}); m.rotation.x = -Math.PI/2; g.add(m); } return g; };
  gate = portal('#FFFFFF', 1.15, '#E6E6F0', .55); gate.position.set(0, YG, 0); gate.visible = false; old.add(gate);
  deep.material.map = backdrop('#28232F', '#4C2C49', pick([.3, .44, .62], [.5, .3, .7]));
  // the portal once more, where it opens again over him
  exit = portal(PINK, 1.6, '#FFB8D0', .7); exit.position.set(0, YE, 0); exit.visible = false; stage.add(exit);
  // and for Contact me: white above him on the way up, pink below him on the way home
  ctGate = portal('#FFFFFF', 1.15, '#E6E6F0', .55); ctGate.visible = false; stage.add(ctGate); ctHome = portal(PINK, 1.6, '#FFB8D0', .7); ctHome.visible = false; stage.add(ctHome);
  seed = was;
};
let rain, drift, gate, exit, old, ctGate, ctHome; const deep = quiet(() => new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({depthWrite:false, transparent:true, opacity:0}))); deep.renderOrder = -8; sc.add(deep);

// ---------- about me: the windows of his life, floating round him in the empty space ----------
// site.js hands over what they say (studio.windows) and where the pointer is. A window can be grabbed and thrown; it drifts back to its place.
// A click gathers the windows of one part of his life (a band: Now, Before, ...) into a ring round his waist, the others step back; a click on empty space lets them go.
const float = quiet(() => new T.Group()); float.visible = false; sc.add(float);
let wins = [], aim = -1, held = null, band = null, view = null, startle = 0; const gazeAt = {x:0, y:0};
// See my work: k goes 0..1 as the cards fly into the folders (to: where it is going); dirs are the folders on the screen, in the drawing's -1..1, and at the points the cards fly to;
// peek goes 0..1 as the camera lowers so that he looks over the top of the open folder's window; reach is his touch of a folder, while it lasts
const WK = {k:0, dirs:[], at:[], peek:0, peekTo:0, cx:0, sx:0, fk:0, faceTo:0, t0:1e12, b0:1e12, qs:1e12, cb:0, q0:null, s:null, lc:-1, lp:''}, V6 = new T.Vector3(); let reach = null;
const toward = (nx, ny, d, out = new T.Vector3()) => { ray.setFromCamera(P2.set(nx, ny), cam); return out.copy(ray.ray.direction).multiplyScalar(d).add(ray.ray.origin); };
// He floats to the folder, touches it and floats back to where he was, in seconds from the click: there by .9, the touch at TOUCH, home again by 2.3.
// Which hand, how far and which way the arm points are worked out once, at the first frame: the hand on the folder's side reaches for a point on the folder's line of sight,
// a little in front of his shoulder, and his body moves so that the outstretched arm just gets there; he turns part of the way towards it.
export const TOUCH = .95;
const touchNow = (dt, tl) => {
  // pointing (Contact me) holds the arm out while on, and lets it down when off; he does not move over for it
  const r = reach; r.t += dt; if (r.point) r.lv = clamp((r.lv || 0)+dt*(r.on ? 2.4 : -2)); const t = r.t, e = r.point ? r.lv*r.lv*(3-2*r.lv) : 0, go = r.point ? e : smooth(t, 0, .9)*(1-smooth(t, 1.25, 2.3)), w = r.point ? e : smooth(t, .3, .88)*(1-smooth(t, 1.12, 1.75));
  // a card he touches may still be on its way to its spot (it shrinks and slides to stay clear of the page's panel): his reach follows it
  if (r.card && BAG.show) { const y = bagYaw(); E5.copy(BAG.at).add(V6.set(Math.sin(y)*.05, -.06, Math.cos(y)*.05)); if (r.world.distanceToSquared(E5) > 4e-4) { r.world.copy(E5); r.D = null; } }
  if (!r.D) { boy.g.updateWorldMatrix(true, true); const bone = n => boy.vrm.humanoid.getRawBoneNode(n), at = n => bone(n).getWorldPosition(new T.Vector3());
    if (r.world) { const q = r.world.clone().project(cam); r.at = [q.x, q.y]; } // a point in the scene (a card brought to him) rather than one on the screen
    const p0 = toward(r.at[0], r.at[1], 1), near = new T.Vector3(); cam.getWorldDirection(V5);
    // the hand on the folder's side of him, as the screen shows it
    const mid = at('hips').project(cam); r.side = r.hand ?? (r.at[0] < mid.x ? 'R' : 'L'); const sd = r.side === 'R' ? 'right' : 'left', S0 = at(sd+'UpperArm');
    const L = [[sd+'UpperArm', sd+'LowerArm'], [sd+'LowerArm', sd+'Hand'], [sd+'Hand', sd+'MiddleDistal']].reduce((m, [a, b]) => m+(bone(b) ? at(a).distanceTo(at(b)) : 0), 0);
    // the point: where the line of sight through the folder passes the plane just in front of his shoulder
    plane.setFromNormalAndCoplanarPoint(V5, near.copy(S0).addScaledVector(V5, -pick(.28, .32))); ray.setFromCamera(P2.set(r.at[0], r.at[1]), cam); const P = r.world ? r.world.clone() : ray.ray.intersectPlane(plane, new T.Vector3()) ?? p0;
    // he goes most of the way sideways, but only a little up, down or nearer, so that he stays in the picture; the arm makes up the rest
    let dir = P.clone().sub(S0).normalize(); const D = r.point || P.distanceTo(S0) < L*.9 ? new T.Vector3() : P.clone().addScaledVector(dir, -L*.9).sub(S0), cr = new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), cu = new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
    const dx = r.card ? clamp(D.dot(cr), -.18, .18) : D.dot(cr), dy = clamp(D.dot(cu), -pick(.45, .55), pick(.1, .2)), dz = clamp(D.dot(V5), -.1, .1); r.D = cr.multiplyScalar(dx).addScaledVector(cu, dy).addScaledVector(V5, dz); dir = P.clone().sub(S0).sub(r.D).normalize();
    const face = boy.g.rotation.y, fl = Math.atan2(dir.x, dir.z); r.yaw = clamp((fl-face)*.4, -.55, .55); r.roll = clamp(-dir.x*.08, -.08, .08);
    // the arm in his own frame, facing +z with his left at +x: down below the shoulder, then swung forward (buddy.js)
    const dl = dir.clone().applyAxisAngle(V6.set(0, 1, 0), -(face+r.yaw)), lat = r.side === 'R' ? -dl.x : dl.x, down = Math.acos(clamp(lat, -1, 1)), fwd = Math.atan2(dl.z, -dl.y);
    r.aim = {side:r.side, down, fwd, turn:clamp(-r.yaw, -.6, .6)}; r.look = [clamp(dl.x*1.3, -1, 1), clamp(dl.y*1.2, -.8, .8)]; }
  boy.g.position.addScaledVector(r.D, go); boy.g.rotation.y += r.yaw*go; boy.g.rotation.z += r.roll*go;
  if (r.point ? !r.on && r.lv <= 0 : t > 2.45) reach = null; return {w, go, aim:r.aim, look:r.look};
};
const ray = new T.Raycaster(), plane = new T.Plane(), P2 = new T.Vector2(), V5 = new T.Vector3(), SIDE = new T.Vector3(), UP = new T.Vector3(), AHEAD = new T.Vector3(), Q6 = new T.Quaternion(), E6 = new T.Euler(0, 0, 0, 'YXZ');
// the glass of a window, as on the cards; text shrinks to fit, then is cut short
const pane = (x, w, h) => { round(x, 6, 6, w-12, h-12, 46); const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, 'rgba(120,120,130,.68)'); g.addColorStop(1, 'rgba(52,52,58,.66)'); x.fillStyle = g; x.fill(); x.lineWidth = 3; x.strokeStyle = 'rgba(255,255,255,.26)'; x.stroke(); marks(x, 6, 6, w-12, h-12, 46*.62); };
const say = (x, text, at, y, max, px, least, weight = 500) => { let k = px; do x.font = `${weight} ${k}px Host Grotesk`; while (x.measureText(text).width > max && --k > least); let t = text; while (x.measureText(t).width > max && t.length > 1) t = t.slice(0, -2)+'…'; x.fillText(t, at, y); };
const tag = (x, text) => { x.letterSpacing = '0px'; x.fillStyle = '#FF7FA8'; x.font = '500 32px Host Grotesk'; x.fillText(text, 40, 62); };
const drawWindow = (it, pics) => {
  if (it.langs) return [canvas(1024, 280, (x, w, h) => { pane(x, w, h); tag(x, it.label ?? it.band); const cell = (w-80)/it.langs.length;
    it.langs.forEach((l, i) => { const cx = 40+cell*(i+.5), f = pics[l.flag]; x.save(); round(x, cx-64, 92, 128, 86, 12); x.clip(); if (f) x.drawImage(f, cx-64, 92, 128, 86); x.restore(); round(x, cx-64, 92, 128, 86, 12); x.lineWidth = 2; x.strokeStyle = 'rgba(255,255,255,.18)'; x.stroke();
      x.textAlign = 'center'; x.fillStyle = '#F4F4F5'; say(x, l.name, cx, 232, cell-12, 36, 26); x.textAlign = 'left'; }); }), 280/1024];
  if (it.chips) { const m = document.createElement('canvas').getContext('2d'); m.font = '500 36px Host Grotesk'; let rows = 1, at = 40; for (const c of it.chips) { const cw = m.measureText(c).width+44; if (at+cw > 984) { rows++; at = 40; } at += cw+12; } const H = 96+rows*62+(rows-1)*12+36;
    return [canvas(1024, H, (x, w, h) => { pane(x, w, h); tag(x, it.label ?? it.band); let cx = 40, cy = 92; x.font = '500 36px Host Grotesk';
      for (const c of it.chips) { const cw = x.measureText(c).width+44; if (cx+cw > w-40) { cx = 40; cy += 74; } round(x, cx, cy, cw, 62, 20); x.fillStyle = 'rgba(255,255,255,.1)'; x.fill(); x.lineWidth = 2; x.strokeStyle = 'rgba(255,255,255,.16)'; x.stroke(); x.fillStyle = '#F4F4F5'; x.fillText(c, cx+22, cy+43); cx += cw+12; } }), H/1024]; }
  return [canvas(1024, 260, (x, w, h) => { pane(x, w, h); tag(x, it.label ?? it.band);
    if (it.year) { x.font = '500 30px Host Grotesk'; const tw = x.measureText(it.year).width; round(x, w-40-tw-28, 28, tw+28, 46, 14); x.lineWidth = 2; x.strokeStyle = 'rgba(255,255,255,.22)'; x.stroke(); x.fillStyle = 'rgba(244,244,245,.78)'; x.fillText(it.year, w-40-tw-14, 61); }
    round(x, 40, 92, 124, 124, 30); x.fillStyle = it.hot ? 'rgba(255,61,127,.24)' : 'rgba(255,255,255,.1)'; x.fill(); const i = pics[it.icon]; if (i) x.drawImage(i, 70, 122, 64, 64);
    x.fillStyle = '#F4F4F5'; x.letterSpacing = '-1.4px'; say(x, it.title, 196, 146, w-236, 54, 40); x.fillStyle = 'rgba(244,244,245,.66)'; x.letterSpacing = '-.5px'; say(x, it.sub, 196, 204, w-236, 44, 32, 400); }), 260/1024];
};
// a small square of glass with only the window's icon: what a window looks like at rest on a phone, where there is no room for its words
const drawMini = (it, pics) => canvas(256, 256, (x, w) => { round(x, 8, 8, w-16, w-16, 64); const g = x.createLinearGradient(0, 0, w, w); g.addColorStop(0, 'rgba(120,120,130,.7)'); g.addColorStop(1, 'rgba(52,52,58,.68)'); x.fillStyle = g; x.fill(); x.lineWidth = 4; x.strokeStyle = 'rgba(255,255,255,.26)'; x.stroke(); marks(x, 8, 8, w-16, w-16, 64*.62, .7);
  round(x, 60, 60, 136, 136, 38); x.fillStyle = it.hot ? 'rgba(255,61,127,.26)' : 'rgba(255,255,255,.1)'; x.fill(); const i = pics[it.icon]; if (i) x.drawImage(i, 84, 84, 88, 88); });
// the window that holds a band, at rest: the edges of the windows in it behind it, its icon, its name, how many there are and (full, on wide screens) the first of them
const drawCover = (it, pics, full) => { const W = full ? 1024 : 640, H = full ? 266 : 204, y0 = full ? 42 : 34, s = full ? 1 : .78;
  return [canvas(W, H, (x, w, h) => {
    for (const [i, a] of [[2, .28], [1, .44]]) { round(x, 6+i*26*s+20*s, y0-i*15*s-4, w-12-i*52*s-40*s, 70*s, 34*s); x.fillStyle = `rgba(110,110,122,${a})`; x.fill(); x.lineWidth = 2.5; x.strokeStyle = `rgba(255,255,255,${a*.42})`; x.stroke(); }
    round(x, 6, y0, w-12, h-y0-6, 46*s); const g = x.createLinearGradient(0, y0, w, h); g.addColorStop(0, 'rgba(128,128,140,.74)'); g.addColorStop(1, 'rgba(54,54,62,.72)'); x.fillStyle = g; x.fill(); x.lineWidth = 3; x.strokeStyle = it.hot ? 'rgba(255,140,180,.5)' : 'rgba(255,255,255,.3)'; x.stroke(); marks(x, 6, y0, w-12, h-y0-6, 46*s*.62, s);
    const b = full ? 136 : 106, bx = full ? 40 : 30, by = y0+(full ? 40 : 32); round(x, bx, by, b, b, b*.25); x.fillStyle = it.hot ? 'rgba(255,61,127,.26)' : 'rgba(255,255,255,.1)'; x.fill(); const i = pics[it.icon], is = b*.54; if (i) x.drawImage(i, bx+(b-is)/2, by+(b-is)/2, is, is);
    const tx = bx+b+(full ? 32 : 24), room = w-tx-(full ? 40 : 30); x.font = `500 ${full ? 34 : 32}px Host Grotesk`; const n = String(it.count), nw = x.measureText(n).width+(full ? 34 : 30), ph = full ? 52 : 48;
    x.fillStyle = '#F4F4F5'; x.letterSpacing = full ? '-1.6px' : '-1.2px'; say(x, it.label, tx, full ? y0+106 : y0+82, room-(full ? nw+18 : 0), full ? 74 : 64, 44); x.letterSpacing = '0px';
    const px = full ? w-40-nw : tx, py = full ? y0+56 : y0+100; round(x, px, py, nw, ph, ph*.3); x.fillStyle = it.hot ? 'rgba(255,61,127,.3)' : 'rgba(255,255,255,.1)'; x.fill(); x.lineWidth = 2; x.strokeStyle = 'rgba(255,255,255,.2)'; x.stroke();
    x.font = `500 ${full ? 34 : 32}px Host Grotesk`; x.fillStyle = '#F4F4F5'; x.textAlign = 'center'; x.fillText(n, px+nw/2, py+ph*.7); x.textAlign = 'left';
    if (full) { x.fillStyle = 'rgba(244,244,245,.64)'; x.letterSpacing = '-.4px'; say(x, it.peek.join(', '), tx, y0+168, room, 40, 32, 400); x.letterSpacing = '0px'; } }), H/W]; };
// a soft pink light round the window under the pointer or in the hand
const glint = quiet(() => sheet(canvas(512, 160, (x, w, h) => { x.shadowColor = '#FF3D7F'; x.shadowBlur = 26; x.strokeStyle = 'rgba(255,140,180,.9)'; x.lineWidth = 7; round(x, 30, 30, w-60, h-60, 26); x.stroke(); }), 1, 1, {blending:T.AdditiveBlending, opacity:0, color:new T.Color('#FF6A9A').multiplyScalar(1.3)})); float.add(glint);
// At rest, four windows: one for each part of his life (a band), floating round him clear of his face; pick one and its windows come out of it into the ring.
// They are laid out in the picture: on wide screens each one's place from his middle, as fractions of the drawing's height (at, in the order of the page: now, before,
// studied, languages), and its width (w, the same, at least least and at most most CSS pixels); on tall screens two by two in the free part between him and the buttons
const REST = () => pick({at:[[.44, -.2], [.48, .14], [-.45, .15], [-.42, -.2]], w:.46, least:280, most:400, deep:.6}, {w:.21, deep:.5});
// Picked, the ring: the band's windows come out of its window into one flat ring round his waist, seen a little from above. It is laid out in the picture, in CSS pixels
// as fractions of the drawing's height (rx, ry; dx, dy from his middle), and in depth round him (deep, metres each way), so it looks the same on any screen. The window
// at the front is big enough to read (front, CSS pixels wide); the others ride round behind him, smaller and dimmer. spin is which one is at the front (turnTo where it is going).
const RING = () => pick({rx:.65, ry:.164, dx:.082, dy:.145, deep:1.3, front:360, near:230, far:140}, {rx:.21, ry:.066, dx:.022, dy:.142, deep:.9, front:300, near:150, far:96});
let spin = 0, turnTo = 0, ringAt = null, bands = [];
const RINGPTS = 160, unit = n => { const g = new T.BufferGeometry().setFromPoints(Array.from({length:n}, (_, i) => new T.Vector3(Math.cos(i/n*TAU), Math.sin(i/n*TAU), 0))); return g; };
const loop = () => new T.LineLoop(unit(RINGPTS), new T.LineBasicMaterial({color:'#FFFFFF', transparent:true, opacity:0, depthWrite:false}));
const hoop = quiet(() => { const l = loop(); float.add(l); return l; });
let opened = 0, eye = null; const rests = {};
const ASIDE = .17, LOWER = .09;
const fresh = () => { held = null; band = null; aim = -1; spin = turnTo = 0; ringAt = null; for (const w of wins) { w.pos.set(0, YW+CEN, 0); w.vel.set(0, 0, 0); w.size = 0; w.fade = 0; w.out = false; w.obj.visible = false; } };
// CSS pixels to metres, at a distance from the camera, from the drawing's height on the page (view, from site.js)
const perPx = dist => 2*dist*Math.tan(cam.fov*Math.PI/360)/(view?.dh ?? innerHeight);
// each picture of the about part: az is where the camera looks from, y his middle
const glide = (A, y, dt, az) => {
  const on = !A ? 0 : A.part === 'in' ? smooth(A.k, 8.1, 8.5) : A.part === 'away' ? 1 : 1-smooth(A.k, .05, .8);
  float.visible = on > 0 && wins.length > 0; if (layer) layer.hidden = !float.visible; if (!float.visible) { aim = -1; glint.material.opacity = 0; ringAt = null; return; }
  if (A.part === 'back') { band = null; held = null; aim = -1; }
  cam.updateMatrixWorld(); const t = now, k = 1-Math.exp(-dt*7), ahead = cam.getWorldDirection(AHEAD), ring = RING(), rest = REST();
  const crew = band ? wins.filter(w => !w.cover && w.band === band).sort((a, b) => a.at-b.at) : [], n = crew.length; spin += (turnTo-spin)*(1-Math.exp(-dt*6));
  const front = ((Math.round(spin)%Math.max(1, n))+n)%Math.max(1, n); ringAt = null;
  // the picture: where his middle is, and a point in it (CSS pixels of the stage) at a distance from the camera as a point in the world
  const v = view ?? {dw:innerWidth, dh:innerHeight, ox:0, oy:0, free:[16, 70, innerWidth-16, innerHeight-80], dock:innerHeight-80}; if (layer && (layer.dw !== v.dw || layer.dh !== v.dh)) { layer.dw = v.dw; layer.dh = v.dh; layer.style.width = v.dw+'px'; layer.style.height = v.dh+'px'; }
  const mid = new T.Vector3(0, y, 0), far = cam.position.distanceTo(mid), c = mid.clone().project(cam), tn = Math.tan(cam.fov*Math.PI/360);
  const right = SIDE.setFromMatrixColumn(cam.matrixWorld, 0), upv = UP.setFromMatrixColumn(cam.matrixWorld, 1), mx = v.ox+(c.x+1)/2*v.dw, my = v.oy+(1-c.y)/2*v.dh;
  const at = (px, py, D, out) => { const hh = D*tn, hw = hh*cam.aspect; return out.copy(cam.position).addScaledVector(right, ((px-v.ox)/v.dw*2-1)*hw).addScaledVector(upv, (1-(py-v.oy)/v.dh*2)*hh).addScaledVector(ahead, D); };
  // the ring: its size and middle, and a point of it at angle th
  const rx = Math.min(ring.rx*v.dh, (v.free[2]-v.free[0])/2-12), ry = ring.ry*v.dh, cx = mx+ring.dx*v.dh, fh = ring.front*.254, cy = Math.min(my+ring.dy*v.dh, (v.dock ?? v.dh)-56-fh/2-ry);
  const spot = (th, out) => { const z = Math.sin(th); return at(cx+rx*Math.cos(th), cy+ry*z, far-ring.deep*z, out); };
  // where each band's window rests: CSS pixels of the stage and its width
  const home = b => { const f = v.free; if (!port) { const w = clamp(rest.w*v.dh, rest.least, rest.most), h = w*.26, [ax, ay] = rest.at[b] ?? [0, 0];
      return {x:clamp(mx+ax*v.dh, f[0]+w/2+8, f[2]-w/2-8), y:clamp(my+ay*v.dh, f[1]+h/2+6, (v.dock ?? v.dh)-18-h/2), w}; }
    const w = Math.min((f[2]-f[0]-14)/2, rest.w*v.dh), h = w*.32, east = b < 2; return {x:east ? f[2]-w/2-2 : f[0]+w/2+2, y:f[3]-h/2-(b === 0 || b === 3 ? h+20 : 0), w}; };
  hoop.material.opacity += ((n ? .24 : 0)*on-hoop.material.opacity)*k; hoop.visible = hoop.material.opacity > .005;
  if (hoop.visible && n) { const pa = hoop.geometry.attributes.position; for (let q = 0; q < RINGPTS; q++) { spot(q/RINGPTS*TAU, V5); pa.setXYZ(q, V5.x, V5.y, V5.z); } pa.needsUpdate = true; hoop.geometry.computeBoundingSphere(); hoop.matrixAutoUpdate = false; hoop.matrix.identity(); }
  const coverOf = {}; for (const w of wins) if (w.cover) coverOf[w.band] = w;
  wins.forEach((w, i) => {
    const b = Math.max(0, bands.indexOf(w.band)), j = crew.indexOf(w), on_ = held?.w === w || aim === i ? 1 : 0, to = new T.Vector3(), look = new T.Quaternion(); let size, fade = 1, mini = port ? 1 : 0, born = on;
    if (w.cover) {
      // at rest, bobbing a little and turned a little towards him; when its band is picked it gives way to the ring, and so do the others
      born = A.part === 'in' ? smooth(A.k, 8.15+b*.12, 8.95+b*.12) : on; const p = home(b), D = far-rest.deep, open = band === w.band, other = band && !open; rests[w.band] = p;
      const sw = port ? .4 : 1; at(p.x+Math.sin(t*.5+b*1.7)*5*sw, p.y+Math.sin(t*.7+b*2.3)*7*sw, D, to); size = p.w*perPx(D)*(open ? .7 : other ? .82 : 1); fade = open || other ? 0 : 1;
      look.copy(cam.quaternion).multiply(Q6.setFromEuler(E6.set(Math.sin(t*.4+b)*.05*sw, -Math.sign(p.x-mx)*.14*sw+Math.sin(t*.33+b*2)*.08*sw, Math.sin(t*.27+b*3)*.025*sw)));
    } else if (j >= 0) {
      // on the ring: billboards, sized in pixels by how near the front they are; they come out of their band's window one after another
      const th = Math.PI/2+(j-spin)*TAU/n, z = Math.sin(th), lead = Math.max(0, Math.cos(th-Math.PI/2))**10, wpx = mix(mix(ring.far, ring.near, (z+1)/2), ring.front, lead); spot(th, to);
      size = wpx*perPx(far-ring.deep*z); fade = mix(.45, 1, (z+1)/2); mini = 0; look.copy(cam.quaternion);
      const home_ = coverOf[w.band]; if (home_ && t-opened < j*.045) { to.copy(home_.pos); size = home_.size*.5; fade = 0; }
      w.out = true; if (j === front) ringAt = {x:cx+rx*Math.cos(th), y:cy+ry*z+wpx*w.k/2};
    } else {
      // put away in its band's window: it flies back in and fades as it gets there
      // (out: it has been on the ring; until then it stays unseen inside it)
      const home_ = coverOf[w.band]; if (home_) to.copy(home_.pos); else to.set(0, y, 0); const near = smooth(w.pos.distanceTo(to), .03, .7); if (near < .02) w.out = false;
      size = (home_?.size ?? .5)*mix(.3, .85, near); fade = w.out ? near*.9 : 0; mini = 0; look.copy(cam.quaternion); }
    if (born < .01) to.set(0, y, 0);
    if (held?.w === w) { const v = V5.clone().copy(held.to).sub(w.pos).divideScalar(Math.max(dt, 1/120)).clampLength(0, 9); w.vel.lerp(v, .5); w.pos.copy(held.to);
      const turn = new T.Vector3().crossVectors(ahead, w.vel), nn = turn.length(); look.copy(cam.quaternion); if (nn > 1e-4) look.premultiply(Q6.setFromAxisAngle(turn.divideScalar(nn), Math.min(.55, w.vel.length()*.07))); }
    // a spring towards its place, in steps of at most 1/60 s so it moves the same at any frame rate
    else { const K = 24, Cd = 8.2, s = Math.ceil(dt*60-1e-6), h = dt/Math.max(1, s); for (let q = 0; q < s; q++) { w.vel.addScaledVector(V5.copy(to).sub(w.pos), K*h).multiplyScalar(1-Cd*h); w.pos.addScaledVector(w.vel, h); } }
    w.size += (size*born*(1+on_*.07)-w.size)*k; w.fade += (fade*born-w.fade)*(fade < w.fade && (w.cover || !w.out) ? 1-Math.exp(-dt*12) : k); w.m += (mini-w.m)*k; w.obj.quaternion.slerp(look, held?.w === w ? .5 : k); w.obj.position.copy(w.pos);
    w.full.scale.setScalar(Math.max(.001, w.size)); w.mini.scale.setScalar(Math.max(.001, w.size*w.ms)); w.full.material.opacity = w.fade*(1-w.m); w.mini.material.opacity = w.fade*w.m; w.full.visible = w.full.material.opacity > .01; w.mini.visible = w.mini.material.opacity > .01;
    w.full.material.color.setScalar(mix(.94, 1.08, on_)); w.mini.material.color.setScalar(mix(.94, 1.1, on_)); w.obj.visible = w.fade > .01; w.full.renderOrder = w.mini.renderOrder = j >= 0 ? 2+(j === front ? 1 : 0) : w.cover ? 1 : 0;
    // in front of him, the window is shown in the page, sharp; it stays in the scene for the pointer, unseen
    const page = !!layer && w.obj.visible && V6.copy(w.pos).sub(cam.position).dot(ahead) < far-.04, mesh = w.m > .5 ? w.mini : w.full; w.full.material.visible = w.mini.material.visible = !page;
    if (page) { w.obj.updateMatrixWorld(true); show(w, mesh, mesh === w.mini ? w.km : w.k, v, on_ > 0, w.full.renderOrder*2+on_); } else hide(w);
    // thrown at him: he flinches
    if (held?.w !== w && w.vel.length() > 2.6 && t > startle && boy && w.pos.distanceTo(head()) < .75) { boy.feel('surprised', 1.4); startle = t+2.5; }
  });
  // the light round the window in the hand or under the pointer, and where he looks
  const g = held?.w ?? (aim >= 0 && wins[aim].fade > .25 ? wins[aim] : null); glint.material.opacity += ((g && !g.dom?.on ? .85 : 0)-glint.material.opacity)*k;
  if (g) { const mm = g.m > .5, gw = mm ? g.size*g.ms : g.size, gk = mm ? g.km : g.k; glint.position.copy(g.pos).addScaledVector(ahead, .01); glint.quaternion.copy(g.obj.quaternion); glint.scale.set(gw*1.1, gw*(gk+.08)*1.1, 1); glint.renderOrder = (mm ? g.mini : g.full).renderOrder-1; }
  const see = g ?? (n ? crew[front] : null); let gx = 0, gy = 0; if ((see || eye) && boy) { const p = see ? see.pos.clone().project(cam) : {x:eye[0], y:eye[1]}, h = head().project(cam); gx = clamp((p.x-h.x)*1.4, -1, 1); gy = clamp((p.y-h.y)*1.4, -1, 1); }
  gazeAt.x += (gx-gazeAt.x)*(1-Math.exp(-dt*3)); gazeAt.y += (gy-gazeAt.y)*(1-Math.exp(-dt*3));
};
// ---------- sharp windows ----------
// A slow device draws the scene with fewer pixels than the screen, and that blurs the small type of the windows. So a window in front of him is shown instead
// as a canvas in the page (layer, laid over the scene and the size of its drawing), in the same place, size and tilt (a matrix3d from its four corners), painted
// at the screen's own resolution; behind him, where he hides it, it stays in the scene.
let layer = null; const CORNERS = [[-.5, .5], [.5, .5], [.5, -.5], [-.5, -.5]], V7 = new T.Vector3();
// the four corners of a sheet on the drawing, in CSS pixels; then the matrix3d that takes a w x h box to them (a square to a quad, after Heckbert)
const quad = (mesh, k, dw, dh) => CORNERS.map(([u, v]) => { V7.set(u, v*k, 0).applyMatrix4(mesh.matrixWorld).project(cam); return [(V7.x+1)/2*dw, (1-V7.y)/2*dh]; });
const warp = (w, h, [[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) => { const dx1 = x1-x2, dx2 = x3-x2, sx = x0-x1+x2-x3, dy1 = y1-y2, dy2 = y3-y2, sy = y0-y1+y2-y3, det = dx1*dy2-dx2*dy1 || 1e-9;
  const g = (sx*dy2-dx2*sy)/det, hh = (dx1*sy-sx*dy1)/det, a = x1-x0+g*x1, b = x3-x0+hh*x3, d = y1-y0+g*y1, e = y3-y0+hh*y3;
  return `matrix3d(${a/w},${d/w},0,${g/w},${b/h},${e/h},0,${hh/h},0,0,1,0,${x0},${y0},0,1)`; };
// a window's canvas in the page, painted again when it is shown much bigger or much smaller than it was painted
const show = (w, mesh, k, v, lit, order) => {
  const t = mesh.material.map, p = t.paint; let d = w.dom; if (!d) { const el = document.createElement('canvas'); el.style.cssText = 'position:absolute;left:0;top:0;transform-origin:0 0;pointer-events:none'; layer.append(el); d = w.dom = {el, t:null, s:0}; }
  const q = quad(mesh, k, v.dw, v.dh), need = Math.min(1.5, Math.max(.2, Math.hypot(q[1][0]-q[0][0], q[1][1]-q[0][1])*(devicePixelRatio || 1)/p.w));
  if (d.t !== t || need > d.s || need < d.s*.5) { const s = Math.min(1.5, need*1.25), el = d.el; el.width = Math.round(p.w*s); el.height = Math.round(p.h*s); el.style.width = p.w+'px'; el.style.height = p.h+'px'; const x = el.getContext('2d'); x.setTransform(s, 0, 0, s, 0, 0); p.draw(x, p.w, p.h); d.t = t; d.s = s; }
  const st = d.el.style; st.transform = warp(p.w, p.h, q); st.opacity = Math.min(1, w.fade).toFixed(3); st.zIndex = order; st.filter = lit ? 'brightness(1.1) drop-shadow(0 0 30px rgba(255,61,127,.8))' : ''; st.display = ''; d.on = true; };
const hide = w => { if (w.dom?.on) { w.dom.el.style.display = 'none'; w.dom.on = false; } };
const hitWin = (nx, ny) => { if (!float.visible) return -1; ray.setFromCamera(P2.set(nx, ny), cam); const meshes = wins.flatMap(w => w.fade > .25 ? [w.full, w.mini].filter(m => m.visible && m.material.opacity > .2) : []), hits = ray.intersectObjects(meshes, false); if (!hits.length) return -1; const top = hits.sort((a, b) => b.object.renderOrder-a.object.renderOrder || a.distance-b.distance)[0]; return wins.findIndex(w => w.full === top.object || w.mini === top.object); };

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
let lens = [], skin = [], scanH = -1e9, scanDir = 1;
// where he is a mesh: the coloured model keeps what is above scanH, the mesh what is below (scanDir -1: the other way round, for going up through a portal)
const wholeCut = new T.Plane(new T.Vector3(0, 1, 0), 1e9), meshCut = new T.Plane(new T.Vector3(0, -1, 0), -1e9);
const scanLook = quiet(() => ({solid:new T.MeshBasicMaterial({color:'#232328', polygonOffset:true, polygonOffsetFactor:2, polygonOffsetUnits:2, clippingPlanes:[meshCut]}), wire:new T.MeshBasicMaterial({wireframe:true, color:'#E8E8F0', clippingPlanes:[meshCut]}), curl:new T.MeshBasicMaterial({color:PINK, depthTest:false, depthWrite:false, clippingPlanes:[meshCut]})}));
scanLook.curl.onBeforeCompile = (...a) => look.curl.onBeforeCompile(...a); scanLook.curl.customProgramCacheKey = () => 'scan-curl';
const glowCurl = quiet(() => new T.MeshBasicMaterial({color:PINK, transparent:true, opacity:0, depthWrite:false, depthFunc:T.LessEqualDepth}));
// Play: his afterimages, flat pink and violet copies of him added to the picture, fainter the further back they are
const ghostLook = quiet(() => new T.MeshBasicMaterial({color:PINK, transparent:true, opacity:0, depthWrite:false, depthFunc:T.LessEqualDepth, blending:T.AdditiveBlending})), ghostDepth = quiet(() => new T.MeshBasicMaterial({colorWrite:false, depthFunc:T.LessDepth}));
const GHOSTS = [[.045, '#FF3D7F', .42], [.09, '#B05CFF', .32], [.14, '#FF3D7F', .22], [.2, '#B05CFF', .13]];
glowCurl.onBeforeCompile = (...a) => look.curl.onBeforeCompile(...a); glowCurl.customProgramCacheKey = () => 'glow-curl';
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
    if (u >= MADE) { draw(out, '#000000', 1); R.render(sc, cam);
      // the mesh part of him, over the picture: a dark fill, white wires and the pink curl, as in the entrance
      if (scanDir > 0 ? scanH > -1e8 : scanH < 1e8) { const kept = [stage.visible, back.visible, deep.visible, ctFx.visible, bagG.visible]; stage.visible = back.visible = deep.visible = ctFx.visible = bagG.visible = false; for (const m of lens) m.visible = false; for (const m of [scanLook.solid, scanLook.wire, scanLook.curl]) { sc.overrideMaterial = m; R.render(sc, cam); } sc.overrideMaterial = null; [stage.visible, back.visible, deep.visible, ctFx.visible, bagG.visible] = kept; for (const m of lens) m.visible = true; }
      if (PL.ghost > .01 && PL.trail.length > 2) { const kept = [stage.visible, back.visible, deep.visible, ctFx.visible, bagG.visible], p0 = boy.g.position.clone(), q0 = boy.g.quaternion.clone();
        stage.visible = back.visible = deep.visible = ctFx.visible = bagG.visible = false; for (const m of lens) m.visible = false; sc.overrideMaterial = ghostLook;
        for (const [ago, col, a] of GHOSTS) { const t = now-ago, h = PL.trail.find(e => e.t >= t) || PL.trail[0], gap = h.p.distanceTo(p0); if (now-h.t < ago*.6 || gap < .35) continue;
          boy.g.position.copy(h.p); boy.g.quaternion.copy(h.q); sc.overrideMaterial = ghostDepth; R.render(sc, cam); ghostLook.color.set(col); ghostLook.opacity = a*PL.ghost*clamp(gap/1.4); sc.overrideMaterial = ghostLook; R.render(sc, cam); }
        sc.overrideMaterial = null; boy.g.position.copy(p0); boy.g.quaternion.copy(q0); boy.g.updateMatrixWorld(); [stage.visible, back.visible, deep.visible, ctFx.visible, bagG.visible] = kept; for (const m of lens) m.visible = true; }
      // Contact me: his curl, purple and pulsing
      if (CT.glow > .003) { const kept = [stage.visible, back.visible, deep.visible, ctFx.visible, bagG.visible]; stage.visible = back.visible = deep.visible = ctFx.visible = bagG.visible = false; glowCurl.opacity = Math.min(1, CT.glow); sc.overrideMaterial = glowCurl; R.render(sc, cam); sc.overrideMaterial = null; [stage.visible, back.visible, deep.visible, ctFx.visible, bagG.visible] = kept; }
      R.autoClear = was; return; }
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
let now = 0, rest = 0, drawn = false; const spot = new T.Vector3(), head = () => boy.vrm.humanoid.getRawBoneNode('head').getWorldPosition(spot);
// where the about part is at time t: null in the entrance and the portrait; otherwise which part, how far into it, and the portrait's own clock
let loop0 = 0; // the portrait loop's clock is now-loop0: it starts again from its first picture when he is back from the about part
const away = t => { const a = t-START; if (a < 0 || a >= BACKAT+BACK) return null; const part = a < IN ? 'in' : a < BACKAT ? 'away' : 'back', k = part === 'in' ? a : part === 'away' ? a-IN : a-BACKAT; return {part, k, tl:((part === 'back' ? k-BACK : a+PH*(1-smooth(a, 0, .9)))%LOOP+LOOP)%LOOP}; };
const centre = new T.Vector3(), up = new T.Vector3();
// while he falls the air streams up past him, so his hair is pulled up instead of down
let hair; const wind = w => { if (!hair) hair = [...(boy.vrm.springBoneManager?.joints ?? [])].map(j => [j, j.settings.gravityDir.clone(), j.settings.gravityPower]); for (const [j, dir, power] of hair) { const g = dir.clone().multiplyScalar(power*(1-w)).add(new T.Vector3(0, 1.3*w, 0)); j.settings.gravityPower = g.length(); if (g.length() > 1e-6) j.settings.gravityDir.copy(g.normalize()); else j.settings.gravityDir.copy(dir); } };
// See my work: the open bag's projects float round him as cards, like the cards of the landing page. They fly out of the bag's button once the landing's cards are
// in the bags; another bag sends them back into their own button, shrinking and fading, and its own fly out. The equipped item's card comes forward and the others dim;
// on wide screens it comes to a spot beside him, on the side of the item's card (BAG.show), turned to the camera, for him to touch.
// A bag's pictures are loaded when it is first opened (and kept); its cards are drawn while it is open and let go of when it is shut.
// the brought card faces the way he looks: as he turns towards it (WK.fk) it turns with him, parallel to his body
const BN = new T.Vector3(), bagYaw = () => S.face(99)+WK.fk*(.42-S.face(99));
const BAG = {name:null, cards:[], focus:null, show:null, at:new T.Vector3(), lim:null, q:0, fs:1.3}, bagPics = {}, bagG = new T.Group(); sc.add(bagG);
const bagPic = src => bagPics[src] ??= new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
// where the cards float: round him on the landing's ellipse, both sides in turn, the far ones behind him, higher and lower in turn; smaller when there are many
const bagSpots = n => Array.from({length:n}, (_, i) => { const side = i%2 ? -1 : 1, j = i >> 1, m = Math.max(1, Math.ceil(n/2)-1), a = side*(.6+j*(1.95/m)*(n > 2 ? 1 : 0)), y = [2.55, 1.4, 2.05, 2.9, 1.15, 1.75][(j+(side < 0 ? 3 : 0))%6];
  return [a, pick(1+(y-1.15)*.83, y*.9+.3), (n > 9 ? .74 : n > 6 ? .82 : .92)*pick(1, .74)]; });
// the brought card stays clear of the page's panel on its right (BAG.lim, the drawing's -1..1 where the panel starts): first it is brought smaller (BAG.fs, down
// from 1.3 times its size to .95), then, if that is not enough, its spot (BAG.at) slides left along the camera's right, forward and down, in front of his chest;
// both go back as the room comes back.
// BAG.q is how far it is squeezed: 0..1 shrinks it, beyond 1 moves it
const HAIR = 2.6, R5 = new T.Vector3(), F5 = new T.Vector3(), E5 = new T.Vector3(), FS = q => 1.3-.35*Math.min(1, q), SLIDE = q => -.85*Math.max(0, q-1);
const bagFit = (dt, sz) => {
  if (!BAG.show) { BAG.q = 0; } else { const yaw = bagYaw(), cy = Math.abs(Math.cos(yaw)); R5.setFromMatrixColumn(cam.matrixWorld, 0); F5.set(cam.position.x-BAG.show.x, 0, cam.position.z-BAG.show.z).normalize();
    if (BAG.lim == null) BAG.q *= Math.max(0, 1-dt*7);
    else { const hw = .5*sz*FS(BAG.q), hh = .375*sz*FS(BAG.q); let x = -9;
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) { E5.copy(BAG.show).addScaledVector(R5, SLIDE(BAG.q)).addScaledVector(F5, -SLIDE(BAG.q)*.6).add(V5.set(0, SLIDE(BAG.q)*.45, 0)).add(V6.set(Math.cos(yaw)*hw*sx, hh*sy, -Math.sin(yaw)*hw*sx)).project(cam); x = Math.max(x, E5.x); }
      const d = V6.copy(BAG.show).sub(cam.position).dot(V5.set(0, 0, -1).applyQuaternion(cam.quaternion)), need = (x-BAG.lim)*d*Math.tan(cam.fov*Math.PI/360)*cam.aspect, slope = BAG.q < 1 ? .5*sz*.35*cy : .85;
      BAG.q = clamp(BAG.q+need/Math.max(.02, slope)*Math.min(1, dt*7), 0, Math.abs(WK.cx-WK.sx) < .02 ? 2 : Math.max(1, BAG.q)); } } // it slides only once the camera has settled
  BAG.fs = FS(BAG.q); if (BAG.show) { BAG.at.copy(BAG.show).addScaledVector(R5, SLIDE(BAG.q)).addScaledVector(F5, -SLIDE(BAG.q)*.6); BAG.at.y += SLIDE(BAG.q)*.45; } };
const bagTick = (dt, t) => {
  const az = S.az(99), rx = pick(1.78, 1.02), rz = pick(1.24, 1.05), ready = !!WK.s?.ready; bagFit(dt, BAG.cards.find(c => c.mine && c.slug === BAG.focus)?.at[2] ?? .74);
  // on wide screens none of them shows higher than the top of his hair (his curl aside, HAIR above his feet): where a top corner of a card would be above it on
  // the picture, the card comes down
  const hairY = port ? 9 : E5.set(0, S.rise(99)+HAIR, 0).project(cam).y, below = m => { if (hairY > 8) return; m.updateMatrixWorld(); let p = -9; for (const x of [-.5, .5]) p = Math.max(p, E5.set(x, .375, 0).applyMatrix4(m.matrixWorld).project(cam).y); if (p <= hairY) return;
    m.position.y -= (p-hairY)*V6.copy(m.position).sub(cam.position).dot(V5.set(0, 0, -1).applyQuaternion(cam.quaternion))*Math.tan(cam.fov*Math.PI/360); };
  BAG.cards = BAG.cards.filter(c => {
    const q = WK.at[FOLDERS.indexOf(c.bag)]; if (c.mine && ready) c.t += dt; if (!c.mine) c.t -= dt*1.4;
    const k = clamp((c.t-c.i*.05)/.9), e = 1-(1-k)**3, [a0, y0, sz] = c.at, a = a0+wave(t, 1, c.i*.2)*.13, f = c.f += ((BAG.focus == null ? 0 : BAG.focus === c.slug ? 1 : -1)-c.f)*Math.min(1, dt*5);
    const m = c.mesh; m.position.set(Math.sin(a)*rx, y0+wave(t, 1, c.i*1.7)*.045, Math.cos(a)*rz); m.rotation.set(wave(t, 1, c.i)*.03, az+Math.sin(a)*.72, Math.sin(c.i*2.1)*.1+.05);
    m.scale.setScalar(sz*(1+Math.max(0, f)*(BAG.show ? BAG.fs-1 : .14))); below(m);
    if (f > 0 && BAG.show) { const g = f*f*(3-2*f), yaw = bagYaw(); m.position.lerp(BAG.at, g); m.rotation.set(m.rotation.x*(1-g), mix(m.rotation.y, yaw, g), m.rotation.z*(1-g)+g*.04);
      // his fingertip never goes through it: where it would, the card is pushed back along its face's normal, and springs back as his hand leaves
      let need = 0; if (reach?.card === c.slug && reach.side) { const tip = boy.vrm.humanoid.getRawBoneNode((reach.side === 'R' ? 'right' : 'left')+'MiddleDistal')?.getWorldPosition(V6); if (tip) { BN.set(Math.sin(yaw), 0, Math.cos(yaw)); need = Math.max(0, .035-tip.sub(m.position).dot(BN)); } }
      c.push = Math.max(need, (c.push || 0)-dt*.5); if (c.push > 0) m.position.addScaledVector(BN.set(Math.sin(yaw), 0, Math.cos(yaw)), -c.push); }
    else if (f > 0) m.position.addScaledVector(V5.copy(cam.position).sub(m.position).normalize(), f*.35);
    if (q) { m.position.lerp(q, 1-e); m.scale.multiplyScalar(mix(.14, 1, e)); m.rotation.z *= e; }
    // the card he touches gives a little and lights up at the moment of his touch
    if (reach?.card === c.slug && reach.t >= TOUCH && !reach.lit) { reach.lit = true; c.hit = 1; } c.hit = Math.max(0, (c.hit || 0)-dt*2.2); const h = Math.sin(Math.min(1, c.hit)*Math.PI/2);
    if (h > 0) { m.scale.multiplyScalar(1+h*.07); m.position.addScaledVector(V5.copy(m.position).sub(cam.position).normalize(), h*.06); } m.material.color.setScalar(1+h*.7);
    m.material.opacity = smooth(e, 0, .35)*(1-Math.max(0, -f)*.45); m.visible = k > 0 && (q || e > .99);
    if (!c.mine && c.t <= 0) { bagG.remove(m); m.material.map.dispose(); m.material.dispose(); m.geometry.dispose(); return false; } return true; });
  // the brought card is drawn over the other cards, and those that would cross it on the picture fade away, so that nothing lies over it
  const shown = BAG.show && BAG.cards.find(c => c.mine && c.slug === BAG.focus && c.f > 0);
  if (shown) { const a = V5.copy(shown.mesh.position).project(cam), ax = a.x, ay = a.y, g = shown.f*shown.f*(3-2*shown.f);
    for (const c of BAG.cards) if (c !== shown) { const p = V6.copy(c.mesh.position).project(cam), o = smooth(Math.max(Math.abs(p.x-ax)/.36, Math.abs(p.y-ay)/.42), .85, 1.25); c.mesh.material.opacity *= mix(1, o, g); } }
  for (const c of BAG.cards) c.mesh.renderOrder = c === shown ? 2 : 1;
};
const bagOpen = (name, items = [], label = '') => {
  if (name === BAG.name) return; BAG.name = name; BAG.focus = null; for (const c of BAG.cards) if (c.mine) { c.mine = false; c.t = Math.min(c.t, .9+c.i*.05); }
  if (!name) return; const spots = bagSpots(items.length), mine = name;
  items.forEach((it, i) => bagPic(it.pic).then(img => { if (BAG.name !== mine || !img) return; const m = quiet(() => card(img, it.name, label)); m.visible = false; m.renderOrder = 1; bagG.add(m);
    BAG.cards.push({mesh:m, bag:name, slug:it.slug, i, at:spots[i], t:0, f:0, mine:true}); })); };
// ---------- Contact me: up through a portal into the empty space, like About me the other way round ----------
// The heart-shaped curl on his head turns pink and pulses, slowly and then faster and faster, sending rings out; he starts, looks up at it, crouches and blasts
// off (LAUNCH): a shock wave at his feet throws the cards down and away. He flies straight up, fast, dodging six cards that come at him (steps aside and barrel
// rolls); a white portal opens above him, he slows and goes up through it, a mesh from the head down, into the empty space of About me; the portal closes below
// him, the pulse dies away and he is whole again from the head down, and the page brings in the frequencies (CIN seconds in all). The way home (CBACK): a pink
// portal opens under him, he sinks through it, a mesh again, falls fast past the streaks, whole again from the head down, while the cards fly back up to their
// places, and lands among them.
// (SAL: the first moments of the way home, a salute to the frequencies before he dives; CBACK counts them)
export const CIN = 12, CBACK = 6, SAL = .8;
const LAUNCH = 3.3, CT = {t0:1e12, back:1e12, look:null, gaze:{x:0, y:0}, ph:0, glow:0};
// how fast he goes up (units a second, from the start): a blast off, a fast climb, slower through the portal, then to rest; and how high his middle is above home
const vUp = t => t < LAUNCH ? 0 : t < 3.55 ? 14*smooth(t, LAUNCH, 3.55) : t < 4.2 ? mix(14, 10, smooth(t, 3.55, 4.2)) : t < 7.8 ? 10 : t < 8.4 ? mix(10, 4, smooth(t, 7.8, 8.4)) : t < 9.4 ? 4 : 4*(1-smooth(t, 9.4, 10.4));
const UPATH = (() => { const dt = 1/240, y = [0]; for (let t = 0; t < 14; t += dt) y.push(y[y.length-1]+(vUp(t)+vUp(t+dt))/2*dt); return {dt, y}; })();
const ctUp = t => { const x = Math.max(0, t)/UPATH.dt, i = Math.min(UPATH.y.length-2, Math.floor(x)), f = x-i; return UPATH.y[i]*(1-f)+UPATH.y[i+1]*f; };
// VO: how high he floats in the space; the white portal on the way up (Y1, where the top of his head is at 8.5 s) and the pink one on the way home (Y2, below his feet)
const VO = ctUp(13), Y1 = CEN+ctUp(8.5)+1.55, Y2 = CEN+VO-1.45-.8;
const DOWNK = track([[0,1],[.45,1.003],[.9,.975],[1.4,.93],[1.9,.82],[2.6,.58],[3.3,.3],[3.8,.12],[4.3,.03],[4.8,.003],[CBACK-SAL,0]]), ctDown = c => VO*DOWNK(c);
// the dodges, as the cards come (JUNK: t, when he passes one; x, z, aside and out of the picture; dy, above his middle; r, tilt): aside (x), leaning into it (roll),
// and two barrel rolls (spin)
const JUNK = [[4.5, -.55, .3, .5, [.35, .12, .35]], [5.05, .6, .25, .45, [-.3, -.15, -.3]], [5.6, -.7, .4, .4, [.25, .2, .5]], [6.15, -.55, -.2, .55, [-.2, .25, .4]], [6.7, .6, .3, .4, [.3, -.2, -.45]], [7.25, -.65, .4, .4, [-.25, .1, .3]]]
  .map(([t, x, z, dy, r]) => ({t, x, z, dy, r}));
const ctX = track([[4.15,0],[4.32,.55],[4.68,.55],[4.87,-.5],[5.23,-.5],[5.42,.35],[5.85,.35],[5.97,.55],[6.33,.55],[6.52,-.55],[6.88,-.55],[7.07,.35],[7.5,.35],[7.8,0]]);
const ctRoll = track([[4.15,0],[4.32,-.45],[4.68,-.2],[4.87,.5],[5.23,.2],[5.42,0],[5.85,0],[5.97,-.45],[6.33,-.2],[6.52,.5],[6.88,.2],[7.07,0],[7.8,0]]), ctSpin = track([[5.42,0],[5.85,TAU],[7.07,TAU],[7.5,2*TAU]]);
// where it is now: null while it is shut; part ('in', 'away' or 'back') and c, seconds into that part
// (during the salute it is still 'away', with bye: seconds into the salute)
const ctNow = () => { if (CT.t0 > 1e11) return null; const c = now-CT.t0, b = now-CT.back; return b >= SAL ? {part:'back', c:b-SAL} : b >= 0 ? {part:'away', c:c-CIN, bye:b} : c < CIN ? {part:'in', c} : {part:'away', c:c-CIN}; };
// everything that follows from that: his height (o) and speed (v, 0..1), the dodges, the pulse (0..1) and how fast it beats, the blast (0..1, from LAUNCH) and how
// far the cards are thrown (push, 0..1), how bright their cracks glow (crack), the light sinking just before the blast (dim), the sparks drawn in to his curl
// (charge), the glow he leaves behind (trail), the space (void), the portals, the light of passing through them, where he is a mesh (scan: see scanH), and the
// camera's height (cam), its angle from below or above (el), how far back it stands (far: it creeps in as the pulse quickens and is thrown back by the blast), how
// much wider it sees (fov: at the blast, with speed and at the portal), its shake, and how far it frames him beside the frequencies (frame)
const ctAt = q => {
  const c = q.c, I = q.part === 'in', B = q.part === 'back', W = q.part === 'away', at = t => I ? ctUp(t) : W ? VO : ctDown(Math.max(0, t)), s = {};
  s.o = at(c); s.v = clamp(Math.abs(at(c+.04)-s.o)/.04/10); s.x = I ? ctX(c) : 0; s.roll = I ? ctRoll(c) : 0; s.spin = I ? ctSpin(c) : 0;
  s.pulse = I ? smooth(c, 0, .2)*(1-smooth(c, 9.6, 10.4))*(1-.45*smooth(c, LAUNCH, 3.8)) : 0; s.rate = 1.1+6*smooth(c, .2, LAUNCH);
  s.blast = I && c >= LAUNCH ? Math.exp(-(c-LAUNCH)*4.5)*smooth(c, LAUNCH, LAUNCH+.03) : 0;
  s.push = I ? 1-Math.exp(-Math.max(0, c-LAUNCH)*3.2) : W ? 1 : 1-smooth(c, 2.6, 4.3);
  s.crack = I ? smooth(c, 1.2, 3.2)*(1-smooth(c, LAUNCH+.5, LAUNCH+1.2)) : B ? smooth(c, 3.3, 4)*(1-smooth(c, 4.5, 5.2)) : 0; s.dim = I ? smooth(c, 2.3, 3.2)*(1-smooth(c, LAUNCH, LAUNCH+.2)) : 0;
  s.charge = I ? smooth(c, 1, 2.2)*(1-smooth(c, LAUNCH-.04, LAUNCH+.04)) : 0; s.trail = I ? s.v*(1-smooth(c, 8.2, 8.8)) : B ? s.v*smooth(c, 1.5, 2) : 0;
  s.void = I ? smooth(c, 9, 9.6) : W ? 1 : 1-smooth(c, 1.2, 1.8);
  s.gate = I ? smooth(c, 7.5, 8.1)*(1-smooth(c, 9.7, 10.2)) : 0; s.home = B ? smooth(c, .1, .6)*(1-smooth(c, 1.8, 2.3)) : 0;
  s.flash = I ? .6*Math.exp(-(((c-8.5)/.25)**2))+1.2*s.blast : B ? .5*Math.exp(-(((c-1.1)/.25)**2)) : 0;
  const mid = CEN+s.o, feet = mid-1.5, top = mid+1.65;
  s.scan = I ? (c < 8.4 ? [-1, 1e9] : c < 9.3 ? [-1, Y1] : c < 10.5 ? [1, 1e9] : c < 11.7 ? [1, mix(top, feet, smooth(c, 10.5, 11.7))] : [1, -1e9])
    : B ? (c < .75 ? [1, -1e9] : c < 1.45 ? [1, Y2] : c < 2.6 ? [1, 1e9] : c < 3.6 ? [1, mix(top, feet, smooth(c, 2.6, 3.6))] : [1, -1e9]) : [1, -1e9];
  s.cam = at(c)+(I ? .4 : B ? -.55 : 0)*s.v; s.el = I ? -.22*smooth(c, 3.4, 4.2)*(1-smooth(c, 9.2, 10.4)) : B ? .2*smooth(c, .5, 1.3)*(1-smooth(c, 3.6, 4.8)) : 0;
  s.far = 1+(I ? -pick(.17, .07)*smooth(c, .6, 3.2)*(1-smooth(c, LAUNCH, 3.5))+.35*smooth(c, LAUNCH, 3.8)*(1-smooth(c, 9.3, 10.6)) : B ? .3*smooth(c, .4, 1.2)*(1-smooth(c, 3.8, 4.9)) : 0); s.shake = s.blast+(B ? .5*Math.exp(-(((c-4.45)/.12)**2)) : 0);
  s.fov = 12*s.blast+6*s.v+(I ? 7*Math.exp(-(((c-8.5)/.22)**2)) : B ? 5*Math.exp(-(((c-1.1)/.22)**2)) : 0);
  s.frame = I ? smooth(c, 10.2, 11.8) : W ? 1 : 1-smooth(c, 0, 1.2);
  return s;
};
// his body: a start as the curl lights up, a look up at it and a hand towards it, a crouch, then up with his left arm stretched above him; in the space he turns
// towards the frequencies (on the right of wide pictures, below him on tall ones); on the way home his arms rise as the air rushes past, and he lands softly
const ctPose = (q, s, Q) => {
  const c = q.c, I = q.part === 'in', B = q.part === 'back', crouch = I ? smooth(c, 2.85, 3.25)*(1-smooth(c, LAUNCH, 3.45)) : B ? .6*smooth(c, 4.3, 4.6)*(1-smooth(c, 4.65, 5.2)) : 0;
  const lift = I ? smooth(c, 3.32, 3.55)*(1-smooth(c, 9.2, 10)) : 0, feel = I ? smooth(c, 1.3, 1.7)*(1-smooth(c, 2.4, 2.8)) : 0;
  boy.g.position.y += s.o-crouch*.12; boy.g.position.x += s.x; boy.g.rotation.z += s.roll; boy.g.rotation.x += .12*crouch-.12*lift; boy.g.rotation.y += s.spin+pick(.55, .34)*s.frame;
  Object.assign(Q, {reach:Math.max(lift, feel*.55), gaze:I ? -.34*smooth(c, .8, 1.3)*(1-smooth(c, 2.6, 3))-.25*lift*(1-smooth(c, 8.4, 9.2)) : B ? .3*smooth(c, .1, .5)*(1-smooth(c, 1.4, 2)) : 0,
    shock:I ? .65*smooth(c, .15, .3)*(1-smooth(c, .6, 1.1)) : 0, tuck:.55*crouch, fall:B ? .7*s.v : 0, wind:I ? -.6*s.v : B ? .6*s.v : 0});
};
// the rings of the pulse from his curl and its glow, the shock wave (a ring along the ground and a bubble), the streaks of air he rushes through, and the cards that
// come at him (made the first time it opens; the cards are copies of the landing's, made again with them)
let ctRings = [], ctStreaks = null, ctGlow = null, ctWave = null, ctBubble = null, ctJunk = [], ctMotes = null, ctTrail = []; const ctFx = quiet(() => new T.Group()); sc.add(ctFx); // ctFx: kept out of the passes that draw him alone
const ctBuild = () => quiet(() => {
  if (!ctStreaks) { let s = 11; const rnd = () => (s = s*16807%2147483647)/2147483647, N = 320, p = new Float32Array(N*6), col = new Float32Array(N*6);
    const dot = (x, a, b, r, c) => { const g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(a-r, b-r, r*2, r*2); };
    const halo = canvas(128, 128, (x, w) => dot(x, w/2, w/2, w/2, '#FFFFFF')), ring = canvas(256, 256, (x, w) => { const c = w/2, g = x.createRadialGradient(c, c, 0, c, c, c); for (const [k, o] of [[0, 0], [.74, 0], [.86, .2], [.93, 1], [.97, .35], [1, 0]]) g.addColorStop(k, `rgba(255,255,255,${o})`); x.fillStyle = g; x.fillRect(0, 0, w, w); });
    for (let i = 0; i < N; i++) { const t = rnd()*TAU, r = 1.4+rnd()**.7*6, X = Math.sin(t)*r, Z = Math.cos(t)*r*.8-1, Y = 2.6+rnd()*(VO+1), L = .7+rnd()*3, k = .35+rnd()*.65, pk = rnd() < .3;
      p.set([X, Y, Z, X, Y+L, Z], i*6); col.set(pk ? [k, k*.3, k*.55, 0, 0, 0] : [k, k, k, 0, 0, 0], i*6); }
    ctStreaks = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({vertexColors:true, transparent:true, opacity:0, blending:T.AdditiveBlending, depthWrite:false}));
    ctStreaks.geometry.setAttribute('position', new T.BufferAttribute(p, 3)); ctStreaks.geometry.setAttribute('color', new T.BufferAttribute(col, 3)); ctStreaks.frustumCulled = false; ctStreaks.visible = false; ctFx.add(ctStreaks);
    const glow = (map, c) => { const m = new T.Sprite(new T.SpriteMaterial({map, color:new T.Color(c).multiplyScalar(1.4), blending:T.AdditiveBlending, transparent:true, depthWrite:false})); m.visible = false; ctFx.add(m); return m; };
    ctRings = Array.from({length:3}, () => glow(ring, PINK)); ctGlow = glow(halo, PINK); ctBubble = glow(ring, '#FFE6F0');
    ctWave = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({map:ring, color:new T.Color('#FFD6E6').multiplyScalar(1.6), blending:T.AdditiveBlending, transparent:true, depthWrite:false, side:T.DoubleSide}));
    ctWave.rotation.x = -Math.PI/2; ctWave.visible = false; ctFx.add(ctWave); ctTrail = Array.from({length:30}, () => glow(halo, PINK));
    const NM = 180; ctMotes = new T.Points(new T.BufferGeometry(), new T.PointsMaterial({map:halo, size:.09, vertexColors:true, blending:T.AdditiveBlending, transparent:true, depthWrite:false}));
    ctMotes.geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(NM*3), 3)); ctMotes.geometry.setAttribute('color', new T.BufferAttribute(new Float32Array(NM*3), 3)); ctMotes.frustumCulled = false; ctMotes.visible = false; ctFx.add(ctMotes);
    ctMotes.userData.seeds = Array.from({length:NM}, () => ({a:rnd()*TAU, r:1.6+rnd()*3.2, h:(rnd()-.4)*3, p:rnd(), w:.6+rnd()*.8, pale:rnd()})); }
  if (ctJunk[0]?.parent !== stage && deck.length) ctJunk = JUNK.map((j, i) => { const m = deck[(i*3+1)%deck.length].clone(); m.visible = false; stage.add(m); return m; });
});
const CURL = new T.Vector3(), OUT = new T.Vector3();
// the landing's cards: thrown down and away by the shock wave, tumbling, and back up to their places on the way home (after step, which puts them in their places)
const ctPush = s => { if (!s || s.push <= 0) return; deck.forEach((c, i) => { const k = s.push*(1+.25*Math.sin(i*1.7)); OUT.set(c.position.x, 0, c.position.z); const r = OUT.length() || 1;
  c.position.addScaledVector(OUT, 2.6*k/r); c.position.y -= 7.5*k; c.rotation.x += k*(1.6+.6*Math.sin(i))*(i%2 ? 1 : -1); c.rotation.z += k*(.9+.4*Math.cos(i*1.3))*(i%3 ? 1 : -1); }); };
// after the camera: the pulse, the shock wave, the cards that come at him, the portals, the streaks, the space and its light
const ctDraw = (q, s, dt) => {
  CT.glow = 0; for (const m of [...ctRings, ...ctJunk, ...ctTrail]) m.visible = false; if (ctStreaks) ctStreaks.visible = ctGlow.visible = ctWave.visible = ctBubble.visible = ctMotes.visible = false; if (drift) drift.position.y = 0;
  // the cracks, sparks and shock bubbles are the About me cards' own: put away once it is shut
  if (CT.dirty && (!q || !ctStreaks)) { CT.dirty = false; for (const b of broken) b.lines.material.opacity = 0; sparks.visible = false; for (const m of shells) m.visible = false; }
  if (!q || !ctStreaks) return;
  CT.ph += dt*s.rate*TAU; const beat = (.5+.5*Math.cos(CT.ph))**2; CT.glow = s.pulse*(.4+.6*beat); head(); CURL.copy(spot).y += .38;
  const rf = q.part === 'in' ? 1-smooth(q.c, LAUNCH, 3.9) : 0; // the rings go out while he is on the ground; in flight only the curl beats
  ctRings.forEach((m, i) => { const t = (CT.ph/TAU)%1+i; if (s.pulse*rf <= 0 || t > 2.6) return; m.visible = true; m.position.copy(CURL); m.scale.setScalar(.15+t*1.05); m.material.opacity = s.pulse*rf*(1-t/2.6)**2; });
  ctGlow.visible = s.pulse > 0; ctGlow.position.copy(CURL); ctGlow.scale.setScalar(.3+.25*beat); ctGlow.material.opacity = s.pulse*(.3+.7*beat);
  // the cards crack as the pulse quickens, and the blast throws sparks and a shock bubble off each of them
  CT.dirty = true; broken.forEach((b, i) => { b.lines.material.opacity = s.crack*(.55+.45*Math.sin(now*95+i)); }); for (const c of deck) c.updateMatrixWorld(true);
  if (q.part === 'in' && q.c >= LAUNCH && q.c < LAUNCH+1.4) burst(q.c-LAUNCH); else { sparks.visible = false; for (const m of shells) m.visible = false; }
  // sparks drawn in to his curl as it gathers itself for the blast
  if (s.charge > 0) { ctMotes.visible = true; const p = ctMotes.geometry.attributes.position, col = ctMotes.geometry.attributes.color;
    ctMotes.userData.seeds.forEach((m, i) => { const k = (now*m.w*.9+m.p)%1, r = m.r*(1-k)**1.4, a = m.a+k*3.2, b = s.charge*Math.min(1, k*4)*(1-smooth(k, .85, 1))*1.5;
      p.setXYZ(i, CURL.x+Math.cos(a)*r, CURL.y+m.h*(1-k)**1.2, CURL.z+Math.sin(a)*r*.8); col.setXYZ(i, mix(1, PINK.r, 1-m.pale*.6)*b, mix(1, PINK.g, 1-m.pale*.6)*b, mix(1, PINK.b, 1-m.pale*.6)*b); }); p.needsUpdate = col.needsUpdate = true; }
  // the glow he leaves behind, where he was a moment ago
  if (s.trail > .01) { const B = q.part === 'back', at = t => B ? ctDown(Math.max(0, t)) : ctUp(t), N = ctTrail.length;
    ctTrail.forEach((m, i) => { const t = q.c-.012-i*.028, k = i/N; m.visible = true; m.position.set(B ? 0 : ctX(t), CEN+at(t)+(B ? .6 : -.7), 0); m.scale.setScalar(1.7*(1-k)+.25); m.material.opacity = s.trail*(B ? .25 : .42)*(1-k)**1.4; }); }
  ember.position.copy(CURL); ember.color.copy(PINK); ember.intensity = Math.max(ember.intensity, s.pulse*beat*1.8+s.blast*4); bloom.strength += s.pulse*beat*.12+s.flash*.3+Math.max(s.gate, s.home)*.1;
  // the shock wave: a ring racing out along the ground from where he stood, and a bubble round him
  if (q.part === 'in' && q.c >= LAUNCH && q.c < LAUNCH+.9) { const k = (q.c-LAUNCH)/.9; ctWave.visible = ctBubble.visible = true; ctWave.position.set(0, S.rise(99)+.05, 0); ctWave.scale.setScalar(.5+k*16); ctWave.material.opacity = (1-k)**1.6;
    ctBubble.position.set(0, CEN, 0); ctBubble.scale.setScalar(.8+Math.min(1, k*1.6)*9); ctBubble.material.opacity = (1-Math.min(1, k*1.6))**2*.9; }
  if (q.part === 'in') ctJunk.forEach((m, i) => { const j = JUNK[i]; m.visible = q.c > LAUNCH+.4 && q.c < 8.2; m.position.set(j.x, CEN+ctUp(j.t)+j.dy, j.z); m.rotation.set(j.r[0], j.r[1]+Math.sin(now*.8+i)*.15, j.r[2]); m.scale.setScalar(1.15); });
  for (const [g, k, y] of [[ctGate, s.gate, Y1], [ctHome, s.home, Y2]]) if (g) { g.visible = k > 0; g.position.set(0, y, 0); g.scale.setScalar(Math.max(.001, 4.6*k*(1+s.flash*.5))); g.children[2].rotation.z = now*1.6; }
  ctStreaks.visible = s.v > .02; ctStreaks.material.opacity = s.v*.85;
  key.intensity = key.intensity*mix(1, .8, s.void)*(1-.65*s.dim)+s.flash*1.6; hemi.intensity *= 1-.55*s.dim; rim.intensity = rim.intensity*mix(1, 1.2, s.void)+s.flash*2.6; rim.color.lerp(new T.Color('#FF9CC0'), s.void*.55); hemi.intensity += s.flash*.6;
  deep.visible = s.void > 0; deep.material.opacity = s.void;
  if (drift && s.void > 0) { drift.visible = true; drift.material.opacity = s.void*.7; drift.position.y = VO-YW; const p = drift.geometry.attributes.position, f = (now/AWAY)%1;
    drift.userData.space.forEach((d, i) => { const x = d.x-d.span*d.m*f; p.setX(i, x < -d.span/2 ? x+d.span*Math.ceil((-d.span/2-x)/d.span) : x); }); p.needsUpdate = true; }
};
// ---------- Play: he turns to the right, gathers himself and flies off to the right past the cards, which are swept away to the left; the Arcade (the pink
// empty space of About me and Contact me) comes in and he flies back in from the left, to hover on its left beside the games (PIN seconds); the way home (PBACK) is
// the same the other way round: off to the right again, and back in from the left to his place among the cards ----------
export const PIN = 12, PBACK = 6;
// the way in, 12 s: INSERT COIN (0 to 2 s: a coin pops up, he catches it, tosses it and drops it in the slot, PLAYER 1) and SELECT YOUR FIGHTER (2 to 4.5 s:
// the cursor lands on him, his name slams in, he cheers), then the 5-second flight from W0: the wind-up, where 3, 2 and 1 come up behind him (COUNT), GO,
// and he is off leaving a trail of afterimages as in a fighting game; while he is off the screen the flight waits (HOLD) under a STAGE 1 banner with its
// loading bar, then he flies back in, READY?, and hovers. The way home, 6 s: SAVING (0 to 1.5 s), the 1.9-second way home with THANKS FOR PLAYING while
// he is off the screen, and the cards back one by one. plOld and plOldB: where in the 5-second and 1.9-second flights a moment of the new ones is
const COUNT = [.9, 1.6, 2.3], GO = 3, W0 = 4.5, HOLD = [8.25, 9.9];
const plOld = c => c < W0 ? 0 : c < HOLD[0] ? c-W0 : c < HOLD[1] ? HOLD[0]-W0 : Math.min(5, c-HOLD[1]+HOLD[0]-W0);
const plOldB = c => c < 1.5 ? 0 : c < 2.3 ? c-1.5 : c < 3.45 ? .8 : Math.min(1.9, c-3.45+.8);
// home asked for on the way: during the wind-up he settles back where he is (undo, UNDO seconds); once he has sprung, the way home takes over as soon as
// he is off the screen, from the point where the way home has him off it too (skip); once he is coming back in, he arrives first
// on a tall picture the page says where in its height he is to be framed in the Arcade (plBox: top and bottom, as parts of the height from the top), the room
// between the title and the games; he is fitted into it, whole and in its middle. SPAN and OFF: how tall he is and how far his middle sits below the point the
// camera looks at, as parts of the picture's height, at the framing he has without a box
let plBox = null; const SPAN = .47, OFF = .06, boxFit = B => { const f = clamp(SPAN/((B[1]-B[0])*.86), .55, 3); return {f, k:(B[0]+B[1])/2-.5-OFF/f}; }, plFit = () => boxFit(plBox);
// Contact me frames him as Play does, whole: on tall screens in the room the page leaves him between the title and the frequencies (ctBox, as plBox)
let ctBox = null;
const PL = {t0:1e12, back:1e12, skip:0, undo:1e12, from:0, ph:0, trail:[], ghost:0, lc:-1, lp:''}, POFF = 11, PMID = 1.5, UNDO = .7, PL0 = {t0:1e12, back:1e12, skip:0, undo:1e12};
const plNow = () => { if (PL.t0 > 1e11) return null; if (PL.undo < 1e11) return {part:'undo', c:now-PL.undo, from:PL.from};
  const c = now-PL.t0; return now >= PL.back ? {part:'back', c:now-PL.back+PL.skip} : c < PIN ? {part:'in', c} : {part:'away', c:c-PIN}; };
const easeIn = k => k*k*k, easeOut = k => 1-(1-k)**3;
// his place (x, across the picture), his lean (tilt, about the middle of his body), how far he has turned to the right (face), the crouch, his raised arm
// (lift), the glow of his curl, the Arcade (arc), how far the cards are swept away (push), how fast he goes (v, for the streaks), how far the camera
// frames him beside the games (frame), how close it creeps in for the wind-up (near), its shake, his afterimages (ghost), and the number behind him
// (count: which, 0 to 2 or 3 for GO, and how long it has been up)
const plAt = q => {
  const c = q.c;
  if (q.part === 'undo') {
    // called off before GO: everything eases back to the rest from where it was, the number and the signs fading
    const a = plAt({part:'in', c:q.from}), k = smooth(c, 0, UNDO), s = plAt5({part:'away', c:0});
    for (const f of ['x', 'tilt', 'face', 'crouch', 'lift', 'glow', 'arc', 'push', 'v', 'frame', 'near', 'shake', 'ghost', 'sign', 'sel', 'banner']) s[f] = (a[f] || 0)*(1-k);
    Object.assign(s, {box:a.box, name:a.name, p1:a.p1, bar:a.bar, coin:null, ready:-1});
    if (a.count) s.count = {n:a.count.n, k:Math.min(a.count.k, .3), fade:1-smooth(c, 0, .25)};
    return s;
  }
  if (q.part === 'in') {
    const s = plAt5({part:'in', c:plOld(c)});
    // INSERT COIN: his hand up for the coin from .25 s, down again after the slot; the sign from .9 s, PLAYER 1 once the coin is in (1.55 s)
    s.lift = Math.max(s.lift, smooth(c, .25, .55)*(1-smooth(c, 1.35, 1.75))); s.coin = c > .1 && c < 1.56 ? c : null; s.sign = smooth(c, .9, 1.15)*(1-smooth(c, 2.1, 2.4)); s.p1 = c >= 1.55 ? 1 : 0;
    // SELECT YOUR FIGHTER: the frame from 2 s, the cursor flies in and lands on him (2.15 to 2.6 s), his name slams in at 2.85 s, all gone by 4.45 s
    s.sel = smooth(c, 2, 2.25)*(1-smooth(c, 4.05, 4.45)); s.box = clamp((c-2.15)/.45); s.name = c-2.85;
    // STAGE 1 while he is off the screen, its bar filling; READY? as he settles
    s.banner = smooth(c, HOLD[0], HOLD[0]+.3)*(1-smooth(c, HOLD[1]-.3, HOLD[1]-.02)); s.bar = smooth(c, HOLD[0]+.25, HOLD[1]-.4); s.ready = c-10.9;
    return s;
  }
  if (q.part === 'back') {
    const s = plAt5({part:'back', c:plOldB(c)});
    // SAVING with its bar, THANKS FOR PLAYING while he is off the screen; the cards stay away until he is back, then come home one by one (ret, in plPush)
    s.save = smooth(c, 0, .2)*(1-smooth(c, 1.25, 1.5)); s.saveBar = smooth(c, .2, 1.15); s.thanks = smooth(c, 2.25, 2.5)*(1-smooth(c, 3.2, 3.45)); s.push = 1; s.ret = c;
    return s;
  }
  return plAt5(q);
};
// the 5-second flight and the 1.9-second way home as they were, in their own seconds
const plAt5 = q => {
  const c = q.c, I = q.part === 'in', B = q.part === 'back', s = {x:0, tilt:0, face:1, crouch:0, lift:0, glow:0, arc:1, push:1, v:0, frame:1, near:0, shake:0, ghost:0, count:null};
  if (I) {
    const out = clamp((c-GO)/.55), inn = clamp((c-3.85)/.85), at = [...COUNT, GO], beat = Math.max(0, ...COUNT.map(t => c >= t ? Math.exp(-(c-t)*7) : 0));
    s.face = smooth(c, 0, .45);
    // he sinks a little lower at each number, and springs at GO
    s.crouch = (.4*smooth(c, .45, .75)+.2*COUNT.reduce((a, t) => a+smooth(c, t, t+.14), 0))*(1-smooth(c, GO-.04, GO+.08));
    s.glow = Math.min(1.4, (.3+.6*smooth(c, .5, GO))*(1-smooth(c, 4.4, 5))+beat*.6);
    s.x = c < 3.7 ? POFF*easeIn(out) : -POFF*(1-easeOut(inn)); s.tilt = c < 3.7 ? -1.05*smooth(c, GO-.04, GO+.14) : -1.05*(1-smooth(c, 4.35, 4.85));
    s.lift = c < 3.7 ? smooth(c, GO-.04, GO+.08) : 1-smooth(c, 4.45, 4.8); s.arc = smooth(c, 3.35, 3.75); s.push = smooth(c, GO, GO+.6); s.frame = smooth(c, 3.75, 4.85);
    s.v = c < 3.7 ? (out > 0 && out < 1 ? 3*out*out : 0) : (inn < 1 ? 3*(1-inn)**2 : 0);
    s.near = pick(.12, 0)*smooth(c, .45, GO)*(1-smooth(c, GO, GO+.25)); s.shake = beat*.3+(c >= GO ? 1.1*Math.exp(-(c-GO)*6) : 0);
    s.ghost = c < 3.7 ? (out > 0 && out < 1 ? 1 : 0) : 1-smooth(inn, .5, .9);
    for (let i = 0; i < 4; i++) if (c >= at[i] && c < (at[i+1] ?? GO+.7)) s.count = {n:i, k:c-at[i]};
  } else if (B) {
    const out = clamp(c/.6), inn = clamp((c-.85)/.85);
    s.face = 1-smooth(c, 1.4, 1.9); s.glow = 1-smooth(c, 1.3, 1.9);
    s.x = c < .7 ? POFF*easeIn(out) : -POFF*(1-easeOut(inn)); s.tilt = c < .7 ? -1.05*smooth(c, 0, .2) : -1.05*(1-smooth(c, 1.3, 1.75));
    s.lift = c < .7 ? smooth(c, 0, .15) : 1-smooth(c, 1.4, 1.75); s.arc = 1-smooth(c, .5, .8); s.push = 1-smooth(c, .9, 1.7); s.frame = 1-smooth(c, .5, .85);
    s.v = c < .7 ? 3*out*out*(out < 1) : (inn < 1 ? 3*(1-inn)**2 : 0); s.ghost = c < .7 ? (out > 0 && out < 1 ? 1 : 0) : 1-smooth(inn, .5, .9);
  } else s.glow = .35;
  return s;
};
// his body: turned to the right and tilted forward as he flies, about the middle of his body, his left arm stretched out ahead; hovering in the Arcade
const plPose = (q, s, Q) => {
  const yaw = s.face*(.42-S.face(99)), cy = PMID*(1-Math.cos(s.tilt)), cx = PMID*Math.sin(s.tilt)*Math.cos(.42);
  boy.g.position.x += s.x+cx; boy.g.position.y += cy-s.crouch*.12+(q.part === 'away' ? 1 : q.part === 'in' ? smooth(q.c, PIN-.9, PIN-.2) : 0)*Math.sin(now*1.8)*.06; boy.g.rotation.y += yaw; boy.g.rotation.z += s.tilt; boy.g.rotation.x += .12*s.crouch;
  Object.assign(Q, {reach:s.lift, tuck:.55*s.crouch, wind:-.7*Math.min(1, s.v), cx:.5*s.face});
};
// the cards swept away to the left (after step, which puts them in their places)
const plPush = s => { if (!s || s.push <= 0) return; deck.forEach((c, i) => { const k = s.push*(1+.3*Math.sin(i*2.1))*(s.ret == null ? 1 : 1-smooth(s.ret, 4.3+i*.1, 4.75+i*.1)); c.position.x -= 18*k; c.position.y += Math.sin(i*1.3)*1.2*k; c.rotation.z += k*(.5+.3*Math.cos(i))*(i%2 ? 1 : -1); c.rotation.y += k*.6; }); };
// the Arcade is the pink empty space of About me and Contact me (deep, with its drifting specks); built here: the streaks of air he rushes through
let plStreaks = null, plCount = null, plUI = null;
// ---------- See my work, the long way: 12 s in, 6 s home ----------
// Only the way there and back is new; the inventory and everything in it are as they always were.
// In (WIN): the camera stands back (to 1.2 s); a supply crate comes down beside him on its thrusters and lands (1.95); he floats over to it (to 3.4) and opens
// it (3.5 to 4.25), a pink hologram rising out of it; the cards round him stream into it (4.4 to 5.8); the inventory comes in as it always has (6.3) and the
// four folders come out one after another, each rising, hanging a moment and flying to its tab, which flashes as it lands, GameDev last (5.6 to 9.1); he floats
// back to his place while the crate dissolves into a wireframe (9 to 10.8), and the items' cards come out round him (WK.ready, 11.2) as they always have.
// Home (WBACK): the inventory goes at once, as it always has; the crate is made again, the folders fly back into it (.35 to 2.55), the lid shuts with a click
// (2.6 to 3.2), it dissolves and the cards burst out of it back to their places (3.45 to 4.9), and the camera comes back (5 to 6).
// When it is called off early, or left for another part, it all goes back quickly (WK.qs: since when), as before.
export const WIN = 12, WBACK = 6;
const WF = {S:[5.6, 7.95, 6.35, 7.1], D:[1, 1.15, 1, 1], B:[1.7, .35, 1.25, .8], BD:.85}, WREADY = 11.2, WINV = 6.3, WHOOK = 9.15;
const wkK = c => clamp(c/1.2), wkCardIn = (c, i) => smooth(c, 4.4+i*.08, 5.1+i*.08), wkChest = c => c >= 1.2 ? 1 : 0;
// where it is: null while shut; part ('in', 'away', 'back' or 'quick') and c, seconds into that part
const wkNow = () => { if (WK.t0 > 1e11) return null; if (WK.qs < 1e11) return {part:'quick', c:now-WK.qs}; const b = now-WK.b0, c = now-WK.t0;
  return b >= 0 ? {part:'back', c:b} : c < WIN ? {part:'in', c} : {part:'away', c:c-WIN}; };
// everything that follows from it: the camera (k), the chest (where it drops from: y, slowing on its thrusters: thrust; its squash, spin and tilt, presence, how
// far it is dissolved into a wireframe: cut, the lid, the glow and the beam), how far each
// card has gone into it (card(i)), each folder's flight (fold[j]: 0..1, or -1 off) and whether its tab is lit (got[j]), his float over to it and back (go) and
// how far he turns to it (turn), the inventory's frame (inv), the skills (skill) and the items (ready), and the shake as it lands
const wkAt = q => {
  const c = q.c, I = q.part === 'in', W = q.part === 'away', B = q.part === 'back', Qk = q.part === 'quick', s = {fold:[-1, -1, -1, -1], got:[0, 0, 0, 0]};
  const cIn = I ? c : W ? WIN : WK.cb, Z = WK.q0; // cIn: where the way in was (or had got to when home began); Z: how things were when it was called off
  if (Qk) return Object.assign(s, {k:Z.k*(1-clamp(c/1.1)), y:Z.y, spin:0, tilt:0, thrust:0, bounce:0, squash:0, shake:0, dust:0, dustT:9, chest:Z.chest, cut:Math.max(Z.cut, smooth(c, 0, .5)), lid:Z.lid, click:0,
    glow:Z.glow*(1-clamp(c/.4)), beam:Z.beam*(1-clamp(c/.3)), card:i => Z.card[i]*(1-smooth(c, i*.03, .8+i*.03)), inv:0, ready:0, go:Z.go*(1-clamp(c/.8)), turn:Z.turn*(1-clamp(c/.6)), down:0, hold:0, room:Z.room*(1-clamp(c/1.1))});
  s.k = I ? wkK(c) : W ? 1 : 1-smooth(c, 5, 6);
  const land = 1.95, fk = clamp((c-1.2)/(land-1.2)); s.y = I && c < land ? 4.6*(1-fk)**2.2 : 0; s.spin = I && c < land ? (1-fk)**2*.9 : 0; s.tilt = I && c < land ? Math.sin(c*7)*.05*(1-fk) : 0;
  s.thrust = I ? smooth(c, 1.15, 1.35)*(1-smooth(c, 1.9, 2.1))*(.6+.4*smooth(c, 1.5, 1.9)) : 0;
  const since = I ? c-land : 99; s.bounce = since > 0 ? .04*Math.abs(Math.sin(since*12))*Math.exp(-since*8) : 0; s.squash = since > 0 ? .07*Math.exp(-since*12)*Math.cos(since*32) : 0;
  s.shake = since > 0 ? Math.exp(-since*9)*smooth(since, 0, .03) : 0; s.dust = since > -.02 && since < 1.4 ? smooth(since, -.02, .05) : 0; s.dustT = Math.max(0, since);
  // it dissolves into a wireframe from the top down as he settles (so that where he rests is as it always was) and at the end of the way home; it is made
  // again from the bottom up at the start of the way home
  s.chest = I ? wkChest(c) : 1; s.cut = I ? smooth(c, 10, 10.8) : W ? 1 : Math.max(1-smooth(c, 0, .45), smooth(c, 3.45, 4.2));
  const lidIn = t => { const k = clamp((t-3.5)/.75); return k <= 0 ? 0 : 1+2.2*(k-1)**3+1.2*(k-1)**2; }; // opens with a little overshoot
  s.lid = I ? lidIn(c) : W ? 1 : B ? lidIn(cIn)*(c < 2.6 ? 1 : 1-easeIn(clamp((c-2.6)/.6))) : 0; s.click = B ? Math.exp(-Math.max(0, c-3.2)*8)*smooth(c, 3.19, 3.22) : 0;
  s.glow = (I ? smooth(c, 3.55, 4.05)*(1+.9*Math.exp(-Math.max(0, c-4.1)*1.6))*(1-smooth(c, 9.6, 10.2)) : W ? 0 : 1-smooth(c, 2.55, 3.15))*.55;
  s.beam = I ? smooth(c, 3.6, 4.1)*(.3+.7*(1-smooth(c, 5.6, 9.4)))*(1-smooth(c, 9.4, 10.1)) : W ? 0 : .3*smooth(c, .2, .6)*(1-smooth(c, 2.5, 3));
  s.card = i => I ? wkCardIn(c, i) : W ? 1 : wkCardIn(cIn, i)*(1-smooth(c, 3.6+i*.05, 4.5+i*.05));
  for (let j = 0; j < 4; j++) { if (I) { const p = (c-WF.S[j])/WF.D[j]; s.fold[j] = p > 0 && p < 1 ? p : -1; s.got[j] = +(p >= 1); }
    else if (W) s.got[j] = 1; else if (B) { const p = 1-(c-WF.B[j])/WF.BD; s.fold[j] = p > 0 && p < 1 ? p : -1; s.got[j] = +(p >= 1); } }
  s.inv = I ? c >= WINV : W; s.ready = I ? c >= WREADY : W;
  const goIn = t => smooth(t, 2.05, 3.4)*(1-smooth(t, 9, 10.6)), turnIn = t => smooth(t, 1.6, 2.6)*(1-smooth(t, 9.2, 10.6));
  s.go = I ? goIn(c) : B ? goIn(cIn)*(1-smooth(c, 0, .8)) : 0;
  s.turn = I ? turnIn(c) : B ? Math.max(turnIn(cIn)*(1-smooth(c, 0, .5)), .7*smooth(c, .2, .9)*(1-smooth(c, 4.3, 5.3))) : 0;
  s.down = I ? smooth(c, 2.3, 2.9)*(1-smooth(c, 5.2, 6)) : B ? .6*smooth(c, 2.3, 2.7)*(1-smooth(c, 3.4, 4)) : 0; s.hold = I ? smooth(c, 2.85, 3.3)*(1-smooth(c, 3.6, 3.85)) : 0;
  // (room: on tall pictures the camera stands further back while the chest is out, so that it fits beside him)
  s.room = I ? smooth(c, 1, 1.9)*(1-smooth(c, 9.6, 11.4)) : B ? smooth(c, .1, 1)*(1-smooth(c, 4.6, 5.6)) : 0;
  return s;
};
// the crate, the light and steam round it, the four folders and the sparks (made when the scene loads, hidden): a sci-fi supply crate in his own look, matte
// black armour with straps and silver buckles like his suit, pink neon seams like his curl, the orange light of the tag at his belt, a heart on its display
let wkC = null;
const WCOL = ['#5AA8FF', '#F5B84B', '#B67CFF', '#B67CFF'], WNAME = ['Gurita Bisnis', 'GameDev', 'R&D', 'E-Learning'];
// where it is cut, in the world's height: below the cut it is solid, above it a pink wireframe (as he is made in the entrance)
const WSOLID = new T.Plane(new T.Vector3(0, -1, 0), 99), WWIRE = new T.Plane(new T.Vector3(0, 1, 0), -99);
const wkBuild = () => quiet(() => {
  if (wkC) return;
  const W = .95, H = .42, D = .6, LH = .13, cut = {clippingPlanes:[WSOLID]};
  // the armour: dark plates with seams, vents, a stencilled name and faint chevrons
  const plates = canvas(512, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#26222D'); g.addColorStop(1, '#131117'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.strokeStyle = 'rgba(0,0,0,.7)'; x.lineWidth = 4; for (const [a, b, c2, d] of [[0, 84, w, 84], [0, 176, w, 176], [170, 0, 170, 84], [342, 0, 342, 84], [256, 84, 256, 176], [120, 176, 120, h], [392, 176, 392, h]]) { x.beginPath(); x.moveTo(a, b); x.lineTo(c2, d); x.stroke(); }
    x.strokeStyle = 'rgba(255,255,255,.07)'; x.lineWidth = 2; for (const [a, b, c2, d] of [[0, 87, w, 87], [0, 179, w, 179], [173, 0, 173, 84], [345, 0, 345, 84], [259, 87, 259, 176]]) { x.beginPath(); x.moveTo(a, b); x.lineTo(c2, d); x.stroke(); }
    x.fillStyle = 'rgba(0,0,0,.55)'; for (let i = 0; i < 6; i++) { round(x, 30+i*18, 110, 9, 44, 4); x.fill(); round(x, w-138+i*18, 110, 9, 44, 4); x.fill(); }
    x.fillStyle = 'rgba(244,244,245,.28)'; x.font = '600 15px ui-monospace, Menlo, monospace'; x.fillText('KRISNA // FCD-01', 186, 40); x.fillText('HANDLE WITH <3', 186, 64);
    x.strokeStyle = 'rgba(255,61,127,.22)'; x.lineWidth = 6; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(140+i*30, h-14); x.lineTo(160+i*30, h-44); x.stroke(); } });
  const shell = new T.MeshStandardMaterial({map:plates, color:'#D8D4E0', roughness:.4, metalness:.55, ...cut}), dark = new T.MeshStandardMaterial({color:'#0D0B11', roughness:.5, metalness:.6, ...cut});
  const strap = new T.MeshStandardMaterial({color:'#2A2730', roughness:.75, metalness:.15, ...cut}), steel = new T.MeshStandardMaterial({color:'#B9B6C2', roughness:.25, metalness:1, ...cut});
  const neon = new T.MeshBasicMaterial({color:PINK.clone().multiplyScalar(2.2), ...cut}), led = new T.MeshBasicMaterial({color:'#FF8A3D', ...cut});
  const g = new T.Group(), body = new T.Group(); g.add(body); const wires = [], wireM = new T.LineBasicMaterial({color:PINK.clone(), clippingPlanes:[WWIRE]}); wireM.userData.k = 0;
  // (wire: its outline as a box of the same size, a line along each edge and across each face)
  const outline = p => { const b = p.boundingBox, [x0, y0, z0] = b.min.toArray(), [x1, y1, z1] = b.max.toArray(), xm = (x0+x1)/2, ym = (y0+y1)/2, v = [];
    const L = (a, c) => v.push(...a, ...c); for (const y of [y0, y1]) { L([x0, y, z0], [x1, y, z0]); L([x0, y, z1], [x1, y, z1]); L([x0, y, z0], [x0, y, z1]); L([x1, y, z0], [x1, y, z1]); }
    for (const x of [x0, x1]) for (const z of [z0, z1]) L([x, y0, z], [x, y1, z]); L([xm, y0, z1], [xm, y1, z1]); L([x0, ym, z1], [x1, ym, z1]); L([xm, y1, z0], [xm, y1, z1]); L([x0, ym, z0], [x0, ym, z1]); L([x1, ym, z0], [x1, ym, z1]);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); return g; };
  const part = (geo, m, x, y, z, to = body, wire = false) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); to.add(o); if (wire) { geo.computeBoundingBox(); const l = new T.LineSegments(outline(geo), wireM); o.add(l); wires.push(l); } return o; };
  part(new RoundedBoxGeometry(W, H, D, 2, .035), shell, 0, H/2+.06, 0, body, true);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { part(new RoundedBoxGeometry(.08, H+.03, .08, 2, .02), dark, sx*(W/2-.02), H/2+.06, sz*(D/2-.02), body, true); part(new T.CylinderGeometry(.045, .055, .06, 16), dark, sx*(W/2-.1), .03, sz*(D/2-.1)); }
  // its neon: a ring under the lid and a line down each front corner
  const y0 = H+.05; part(new T.BoxGeometry(W-.1, .014, .014), neon, 0, y0, D/2+.002); part(new T.BoxGeometry(W-.1, .014, .014), neon, 0, y0, -D/2-.002);
  for (const sx of [-1, 1]) { part(new T.BoxGeometry(.014, .014, D-.1), neon, sx*(W/2+.002), y0, 0); part(new T.BoxGeometry(.012, H-.12, .012), neon, sx*(W/2-.075), H/2+.06, D/2+.004); }
  // its display: a heart and LOCKED, then OPEN; the orange light beside it turns pink as it opens
  const screen = open => canvas(256, 128, (x, w, h) => { x.fillStyle = 'rgba(12,6,14,.85)'; round(x, 6, 6, w-12, h-12, 16); x.fill(); x.strokeStyle = '#FF3D7F'; x.lineWidth = 4; x.shadowColor = '#FF3D7F'; x.shadowBlur = 12; x.stroke();
    const cx = 62, cy = 58, k = 1.1; x.fillStyle = open ? '#FF3D7F' : 'transparent'; x.strokeStyle = '#FF3D7F'; x.lineWidth = 5; x.beginPath(); x.moveTo(cx, cy+26*k); x.bezierCurveTo(cx-40*k, cy, cx-26*k, cy-26*k, cx, cy-10*k); x.bezierCurveTo(cx+26*k, cy-26*k, cx+40*k, cy, cx, cy+26*k); open ? x.fill() : x.stroke();
    x.shadowBlur = 8; x.fillStyle = '#FFE3EC'; x.font = '700 30px ui-monospace, Menlo, monospace'; x.textBaseline = 'middle'; x.fillText(open ? 'OPEN' : 'LOCKED', 108, 64); });
  const shut = screen(false), opened = screen(true), disp = part(new T.PlaneGeometry(.32, .16), new T.MeshBasicMaterial({map:shut, transparent:true, ...cut}), 0, H/2+.08, D/2+.006);
  const lamp = part(new T.BoxGeometry(.035, .035, .012), led, -.26, H/2+.08, D/2+.008);
  // the lid: two halves that unlock, rise and slide apart, each with a strap and a silver buckle like those of his suit, and the neon seam between them
  const halves = [-1, 1].map(sx => { const h = new T.Group(); h.position.set(sx*W/4, H+.06+LH/2, 0); body.add(h);
    part(new RoundedBoxGeometry(W/2-.006, LH, D, 2, .03), shell, 0, 0, 0, h, true); part(new T.BoxGeometry(.075, .008, D+.012), strap, sx*.07, LH/2+.002, 0, h);
    part(new T.BoxGeometry(.075, LH*.7, .008), strap, sx*.07, 0, D/2+.004, h); part(new T.BoxGeometry(.09, .05, .02), steel, sx*.07, -.005, D/2+.012, h); part(new T.BoxGeometry(.04, .02, .024), dark, sx*.07, -.005, D/2+.016, h); return h; });
  const seam = part(new T.BoxGeometry(.012, .012, D-.06), neon, 0, H+.06+LH+.004, 0);
  // the inside: dark, with the pink light at the top, and the light rising out of it as a hologram, its scan lines running up, rings rising through it
  const inner = part(new T.PlaneGeometry(W-.1, D-.1), new T.MeshBasicMaterial({color:'#0B0510', ...cut}), 0, H+.055, 0); inner.rotation.x = -Math.PI/2;
  const halo = canvas(256, 256, (x, w) => { const r = x.createRadialGradient(w/2, w/2, 0, w/2, w/2, w/2); for (const [k, o] of [[0, 1], [.25, .7], [.6, .18], [1, 0]]) r.addColorStop(k, `rgba(255,255,255,${o})`); x.fillStyle = r; x.fillRect(0, 0, w, w); });
  const shine = part(new T.PlaneGeometry(W*1.1, D*1.4), new T.MeshBasicMaterial({map:halo, color:'#FF7FB4', blending:T.AdditiveBlending, transparent:true, opacity:0, depthWrite:false}), 0, H+.065, 0); shine.rotation.x = -Math.PI/2;
  const holo = canvas(64, 256, (x, w, h) => { for (let y = 0; y < h; y++) { const fade = (1-y/h)**1.4*(.55+.45*((y % 8) < 3 ? 1 : .25)); x.fillStyle = `rgba(255,255,255,${fade})`; x.fillRect(0, h-1-y, w, 1); } }); holo.wrapT = T.RepeatWrapping;
  const beam = part(new T.CylinderGeometry(.42, .34, 2, 40, 1, true), new T.MeshBasicMaterial({map:holo, color:'#FF5FA8', blending:T.AdditiveBlending, transparent:true, opacity:0, depthWrite:false, side:T.DoubleSide}), 0, H+.06+1, 0);
  const rings = [0, 1, 2].map(() => { const r = part(new T.RingGeometry(.34, .365, 56), new T.MeshBasicMaterial({color:PINK.clone().multiplyScalar(1.6), blending:T.AdditiveBlending, transparent:true, opacity:0, depthWrite:false, side:T.DoubleSide}), 0, H, 0); r.rotation.x = -Math.PI/2; return r; });
  // thrusters under its four feet, for the drop
  const flameT = canvas(64, 128, (x, w, h) => { const r = x.createLinearGradient(0, 0, 0, h); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,170,120,.9)'); r.addColorStop(.6, 'rgba(255,61,127,.45)'); r.addColorStop(1, 'rgba(255,61,127,0)'); x.fillStyle = r; x.beginPath(); x.moveTo(w*.2, 0); x.lineTo(w*.8, 0); x.lineTo(w/2, h); x.fill(); });
  const flames = []; for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const f = new T.Sprite(new T.SpriteMaterial({map:flameT, blending:T.AdditiveBlending, transparent:true, depthWrite:false})); f.center.set(.5, 1); f.position.set(sx*(W/2-.1), 0, sz*(D/2-.1)); body.add(f); flames.push(f); }
  g.visible = false; sc.add(g); // (in the scene itself, not the stage, which is made again when the screen turns; its light is the ember, free while See my work is open)
  // the steam as it lands, the ring of its landing on the floor, and the sparks: square, like bits, rising as it opens and flying off as it dissolves
  const dot = canvas(64, 64, (x, w) => { const r = x.createRadialGradient(w/2, w/2, 0, w/2, w/2, w/2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.4, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, w, w); });
  let sd = 7; const rnd = () => (sd = sd*16807%2147483647)/2147483647, N = 90, M = 160;
  const dust = new T.Points(new T.BufferGeometry(), new T.PointsMaterial({map:dot, color:'#D9D2E6', size:.22, transparent:true, opacity:0, depthWrite:false})); dust.geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(N*3), 3));
  const dustV = Array.from({length:N}, () => { const a = rnd()*TAU, v = .5+rnd()*1.4; return [Math.cos(a)*v, .3+rnd()*.9, Math.sin(a)*v*.7]; });
  const glit = new T.Points(new T.BufferGeometry(), new T.PointsMaterial({size:.045, vertexColors:true, blending:T.AdditiveBlending, transparent:true, opacity:0, depthWrite:false}));
  glit.geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(M*3), 3)); const gc = new Float32Array(M*3); for (let i = 0; i < M; i++) { const r = rnd(); gc.set(r < .55 ? [1, .3, .55] : r < .8 ? [.75, .5, 1] : [1, .9, .95], i*3); } glit.geometry.setAttribute('color', new T.BufferAttribute(gc, 3));
  const glitV = Array.from({length:M}, () => { const a = rnd()*TAU, r = rnd(); return [Math.cos(a)*r*.9, 1.4+rnd()*2.6, Math.sin(a)*r*.6, rnd()]; });
  const wave = new T.Mesh(new T.RingGeometry(.92, 1, 72), new T.MeshBasicMaterial({color:PINK.clone().multiplyScalar(1.6), blending:T.AdditiveBlending, transparent:true, opacity:0, depthWrite:false, side:T.DoubleSide})); wave.rotation.x = -Math.PI/2;
  ctFx.add(dust, glit, wave);
  // the folders: holographic cards in their rarity's colour, a folder mark, the name, corner brackets and scan lines, with a glow behind
  const folders = WNAME.map((n, j) => { const col = WCOL[j], tex = canvas(320, 220, (x, w, h) => { const m = 10, cutc = 34;
      x.beginPath(); x.moveTo(m, m); x.lineTo(w-m-cutc, m); x.lineTo(w-m, m+cutc); x.lineTo(w-m, h-m); x.lineTo(m+cutc, h-m); x.lineTo(m, h-m-cutc); x.closePath();
      x.fillStyle = 'rgba(14,8,20,.82)'; x.fill(); x.shadowColor = col; x.shadowBlur = 18; x.strokeStyle = col; x.lineWidth = 5; x.stroke(); x.shadowBlur = 0;
      x.save(); x.clip(); x.fillStyle = 'rgba(255,255,255,.05)'; for (let y = m; y < h; y += 5) x.fillRect(0, y, w, 2); const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, col+'55'); gr.addColorStop(1, 'transparent'); x.fillStyle = gr; x.fillRect(0, 0, w, h*.5); x.restore();
      x.fillStyle = col; round(x, 30, 30, 26, 8, 3); x.fill(); round(x, 30, 35, 46, 30, 5); x.fill();
      x.fillStyle = 'rgba(255,255,255,.6)'; x.font = '600 15px ui-monospace, Menlo, monospace'; x.fillText(`DIR_0${j+1}`, 90, 56);
      x.fillStyle = '#FFFFFF'; x.font = `700 ${n.length > 9 ? 40 : 48}px "Host Grotesk", system-ui, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = col; x.shadowBlur = 14; x.fillText(n, w/2, h*.62); });
    const f = new T.Sprite(new T.SpriteMaterial({map:tex, transparent:true, depthWrite:false, depthTest:false})), glow = new T.Sprite(new T.SpriteMaterial({map:halo, color:new T.Color(col).multiplyScalar(1.6), blending:T.AdditiveBlending, transparent:true, depthWrite:false, depthTest:false}));
    f.renderOrder = 6; glow.renderOrder = 5; f.visible = glow.visible = false; ctFx.add(glow, f); return {f, glow}; });
  wkC = {g, body, halves, seam, shine, beam, rings, flames, disp, shut, opened, lamp, led, wires, wireM, dust, dustV, glit, glitV, wave, folders, top:H+.06+LH};
});
// where the chest stands: on wide pictures on the floor beside him on the inventory's side (his right), a little in front; on tall ones it floats on his left at
// the height of his hips, clear of the inventory over the lower half of the screen
const WCH = new T.Vector3(), WCM = new T.Vector3(), WA = new T.Vector3(), WB = new T.Vector3(), wkSpot = () => WCH.set(pick(-1.05, .56), pick(0, 1.3), pick(.5, .75));
const wkPlace = (s, q) => {
  wkBuild(); const C = wkC, here = wkSpot(), size = pick(1, .6); C.g.visible = s.chest > .002 && s.cut < .999; WCM.copy(here).add(V6.set(0, .62*size, 0));
  if (C.g.visible) { const sc = Math.max(.001, size*s.chest); C.g.position.set(here.x, here.y+s.y+s.bounce, here.z); C.g.rotation.set(0, S.az(99)-.38*Math.sign(here.x)+s.spin, s.tilt);
    C.g.scale.set(sc*(1+s.squash*.5), sc*(1-s.squash), sc*(1+s.squash*.5));
    // the lid: unlocked (the halves rise a little and the seam flares), then slid apart, tipping outwards
    const u1 = clamp(s.lid/.25), u2 = Math.max(0, (s.lid-.25)/.75); C.halves.forEach((h, i) => { const sx = i ? 1 : -1; h.position.x = sx*(.95/4+.5*u2); h.position.y = .42+.06+.065+.04*u1-.02*clamp(u2); h.rotation.z = -sx*.14*clamp(u2); });
    C.seam.visible = u2 < .05; C.seam.scale.setScalar(1+u1*.6+s.click*.8); C.disp.material.map = s.lid > .2 ? C.opened : C.shut; C.led.color.set(s.lid > .2 ? '#FF3D7F' : '#FF8A3D').multiplyScalar(1.6+.6*Math.sin(now*(s.lid > .2 ? 3 : 7)));
    C.shine.material.opacity = s.glow*1.6*(.85+.15*Math.sin(now*6)); C.shine.visible = s.glow > .002;
    C.beam.visible = s.beam > .005; C.beam.material.opacity = s.beam*.3*(.85+.15*Math.sin(now*3.3)); C.beam.material.map.offset.y = -now*.35;
    C.rings.forEach((r, i) => { const k = (now*.45+i/3)%1; r.visible = C.beam.visible; r.position.y = .48+k*1.8; r.scale.setScalar(1+k*.25); r.material.opacity = s.beam*(1-k)*Math.min(1, k*6)*.9; });
    // the thrusters as it drops, flickering
    C.flames.forEach((f, i) => { f.visible = s.thrust > .01; if (f.visible) { const fl = .8+.2*Math.sin(now*47+i*1.7)+.1*Math.sin(now*91+i); f.scale.set(.09*fl, (.25+.35*s.thrust)*fl, 1); f.material.opacity = s.thrust; } });
    // the cut: solid below, wireframe above, from the top down as it dissolves and from the bottom up as it is made
    const base = C.g.position.y, top = base+C.top*sc*1.05; WSOLID.constant = s.cut > 0 ? mix(top, base-.01, s.cut) : 99; WWIRE.constant = -WSOLID.constant;
    const wk = s.cut > 0 ? Math.min(1, s.cut*6)*(1-smooth(s.cut, .85, 1)) : 0; C.wireM.userData.k = wk; C.wireM.color.copy(PINK).multiplyScalar(1.8*wk); for (const l of C.wires) l.visible = wk > .01;
    if (s.glow > .002) { ember.position.copy(C.g.position).y += .9*sc; ember.color.set('#FF5FA8'); ember.intensity = Math.max(ember.intensity, s.glow*6*s.chest); } }
  // steam as it lands, settling; and the ring of the landing on the floor
  C.dust.visible = s.dust > 0 && s.dustT < 1.6; if (C.dust.visible) { const p = C.dust.geometry.attributes.position, t = s.dustT, m = (1-Math.exp(-t*3))/3;
    C.dustV.forEach((v, i) => p.setXYZ(i, here.x+v[0]*m, here.y+.08+v[1]*m*1.3, here.z+v[2]*m)); p.needsUpdate = true; C.dust.material.opacity = .4*(1-t/1.6)**1.6; C.dust.material.size = .18+t*.3; }
  C.wave.visible = s.dustT < .7; if (C.wave.visible) { const t = s.dustT; C.wave.position.set(here.x, here.y+.02, here.z); C.wave.scale.setScalar(.35+t*2.6); C.wave.material.opacity = .9*(1-t/.7)**1.5; }
  // sparks: bits rising out of it while it is open, and flying off the line where it dissolves
  const up = q.part === 'in' ? smooth(q.c, 3.7, 4.2)*(1-smooth(q.c, 6.5, 8))*(1-s.cut) : q.part === 'away' ? .25*(1-s.cut) : q.part === 'back' ? .25*(1-smooth(q.c, 2.5, 3)) : 0, fizz = s.cut > .02 && s.cut < .98 && C.g.visible;
  C.glit.visible = up > .01 || fizz; if (C.glit.visible) { const p = C.glit.geometry.attributes.position, y = fizz ? WSOLID.constant : 0;
    C.glitV.forEach((v, i) => { if (fizz) { const k = (now*.9+v[3])%1, a = i*2.39996, r = .25+v[0]*.5+k*.5; p.setXYZ(i, here.x+Math.cos(a)*r*size, y+k*.6*v[3], here.z+Math.sin(a)*r*.7*size); }
      else { const k = (now*.35+v[3])%1; p.setXYZ(i, here.x+v[0]*(.4+k*.8)*size, here.y+.5*size+k*v[1], here.z+v[2]*(.4+k*.8)*size); } }); p.needsUpdate = true;
    C.glit.material.opacity = fizz ? 1 : up; }
  // the folders: up out of the chest, a moment hanging there, then on a curve to their tabs, smaller as they go (the size of a tab when they arrive)
  C.folders.forEach((F, j) => { const p = s.fold[j], to = WK.at[j]; F.f.visible = F.glow.visible = p >= 0 && !!to; if (!F.f.visible) return;
    const apex = WA.copy(WCM).add(V6.set((j-1.5)*.32, 1.15+(j === 1 ? .25 : 0), .1)), big = j === 1 ? .62 : .52, D = to.distanceTo(cam.position), tab = pick(.061, .22)*2*D*Math.tan(cam.fov*Math.PI/360)*cam.aspect;
    let sz, o = 1;
    if (p < .35) { const k = easeOut(p/.35); F.f.position.lerpVectors(WCM, apex, k); sz = mix(.05, big, k); }
    else if (p < .5) { F.f.position.copy(apex); F.f.position.y += Math.sin((p-.35)/.15*Math.PI)*.05; sz = big*(1+.08*Math.sin((p-.35)/.15*Math.PI)); }
    else { const k = (p-.5)/.5, e = k*k*(3-2*k), ctl = WB.copy(apex).add(V6.set(0, .7, 0)); F.f.position.set(0, 0, 0).addScaledVector(apex, (1-e)**2).addScaledVector(ctl, 2*(1-e)*e).addScaledVector(to, e*e); sz = mix(big, tab, e); o = 1-smooth(k, .86, 1); }
    F.f.scale.set(sz*1.45, sz, 1); F.f.material.opacity = o*(p < .35 ? .6+.4*Math.abs(Math.sin(p*60)) : 1); F.f.material.rotation = p < .5 ? Math.sin(p*20)*.06 : 0;
    F.glow.position.copy(F.f.position); F.glow.scale.setScalar(sz*(j === 1 ? 3.4 : 2.6)*(.9+.1*Math.sin(now*9))); F.glow.material.opacity = .85*o; });
};
// him: over to the chest and turned to it, looking down into it, his hands at the lid as it opens; back to his place afterwards
const wkPose = (s, Q) => { const here = wkSpot(), side = Math.sign(here.x); boy.g.position.x += (here.x-side*pick(.62, .5))*s.go; boy.g.position.z += (here.z-.25)*s.go; boy.g.position.y += pick(.12, .05)*s.go*s.down;
  boy.g.rotation.y += side*.55*s.turn; boy.g.rotation.x += .1*s.down; Q.cy = (Q.cy || 0)-.55*s.down; Q.hold = s.hold; };

const plBuild = () => quiet(() => {
  if (plStreaks) return;
  // 3, 2, 1 and GO, each drawn once: pink, with a white heart and a glow, on its own card that faces the camera behind him
  const digit = t => canvas(512, 512, (x, w, h) => { x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 ${t.length > 1 ? 250 : 400}px "Host Grotesk", system-ui, sans-serif`;
    x.shadowColor = '#FF3D7F'; x.shadowBlur = 60; x.fillStyle = '#FF3D7F'; x.fillText(t, w/2, h*.54); x.shadowBlur = 0; x.lineWidth = 10; x.strokeStyle = '#FFE3EC'; x.strokeText(t, w/2, h*.54); x.fillStyle = 'rgba(255,61,127,.85)'; x.fillText(t, w/2, h*.54); });
  // the signs of the way in and home, each drawn once on its own card: arcade lettering, pink neon on a dark plate
  const plate = (x, w, h, edge = '#FF3D7F') => { x.fillStyle = 'rgba(16,10,20,.86)'; round(x, 8, 8, w-16, h-16, 26); x.fill(); x.shadowColor = edge; x.shadowBlur = 24; x.lineWidth = 7; x.strokeStyle = edge; x.stroke(); x.shadowBlur = 0; };
  const word = (x, t, px, X, Y, fill = '#FFFFFF', glow = '#FF3D7F', font = '"Host Grotesk", system-ui, sans-serif', weight = 800) => { x.font = `${weight} ${px}px ${font}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = glow; x.shadowBlur = px*.35; x.fillStyle = fill; x.fillText(t, X, Y); x.shadowBlur = 0; };
  const MONO = 'ui-monospace, Menlo, Consolas, monospace', card = (map, add = false) => { const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({map, transparent:true, opacity:0, depthWrite:false, blending:add ? T.AdditiveBlending : T.NormalBlending})); m.visible = false; m.renderOrder = 3; ctFx.add(m); m.userData.aspect = map ? map.paint.w/map.paint.h : 1; return m; };
  const sign = (big, small, col) => canvas(640, 380, (x, w, h) => { plate(x, w, h, col); word(x, big, 92, w/2, 128, col, col); x.fillStyle = '#05030a'; x.strokeStyle = col; x.lineWidth = 5; round(x, w/2-110, 226, 220, 34, 17); x.fill(); x.stroke(); word(x, small, 34, w/2, 318, '#FFE3EC', 'transparent', MONO, 700); });
  const box = canvas(512, 700, (x, w, h) => { x.shadowColor = '#FF3D7F'; x.shadowBlur = 26; x.strokeStyle = '#FF3D7F'; x.lineWidth = 16; x.lineCap = 'round'; const L = 110, m = 20;
    for (const [px, py, sx, sy] of [[m, m, 1, 1], [w-m, m, -1, 1], [m, h-m, 1, -1], [w-m, h-m, -1, -1]]) { x.beginPath(); x.moveTo(px, py+sy*L); x.lineTo(px, py); x.lineTo(px+sx*L, py); x.stroke(); }
    x.shadowBlur = 0; x.fillStyle = '#FF3D7F'; round(x, m+6, m+6, 96, 54, 12); x.fill(); word(x, 'P1', 40, m+54, m+34, '#160B10', 'transparent'); });
  plUI = {
    coin:(() => { const g = new T.Group(), r = .14, face = canvas(256, 256, (x, w, h) => { const gr = x.createRadialGradient(w*.4, h*.35, 10, w/2, h/2, w/2); gr.addColorStop(0, '#FFE9A8'); gr.addColorStop(.7, '#F2C15B'); gr.addColorStop(1, '#B77B1E'); x.fillStyle = gr; x.beginPath(); x.arc(w/2, h/2, w/2-4, 0, TAU); x.fill();
        x.lineWidth = 10; x.strokeStyle = '#FFF3CF'; x.beginPath(); x.arc(w/2, h/2, w/2-26, 0, TAU); x.stroke(); x.fillStyle = '#FF3D7F'; x.beginPath(); const cx = w/2, cy = h/2+8, k = 2.4; x.moveTo(cx, cy+26*k); x.bezierCurveTo(cx-40*k, cy, cx-26*k, cy-30*k, cx, cy-14*k); x.bezierCurveTo(cx+26*k, cy-30*k, cx+40*k, cy, cx, cy+26*k); x.fill(); });
      const rim = new T.Mesh(new T.CylinderGeometry(r, r, .035, 40, 1, true), new T.MeshBasicMaterial({color:'#C98A26'})); rim.rotation.x = Math.PI/2; g.add(rim);
      for (const z of [-.0175, .0175]) { const f = new T.Mesh(new T.CircleGeometry(r, 40), new T.MeshBasicMaterial({map:face, side:T.DoubleSide})); f.position.z = z; g.add(f); }
      g.visible = false; ctFx.add(g); return g; })(),
    insert:card(sign('INSERT COIN', '1 CREDIT', '#FF3D7F')), p1:card(sign('PLAYER 1', 'READY', '#F2C15B')),
    title:card(canvas(1200, 170, (x, w, h) => { x.font = 'italic 900 112px "Host Grotesk", system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 18; x.strokeStyle = '#FF3D7F'; x.shadowColor = '#FF3D7F'; x.shadowBlur = 30; x.strokeText('SELECT YOUR FIGHTER', w/2, h/2); x.shadowBlur = 0; x.fillStyle = '#FFFFFF'; x.fillText('SELECT YOUR FIGHTER', w/2, h/2); })),
    box:card(box, true),
    name:card(canvas(760, 200, (x, w, h) => { const gr = x.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#FF3D7F'); gr.addColorStop(1, '#B05CFF'); x.fillStyle = gr; x.beginPath(); x.moveTo(60, 18); x.lineTo(w-18, 18); x.lineTo(w-60, h-18); x.lineTo(18, h-18); x.closePath(); x.fill();
      word(x, 'KRISNA', 104, w/2, h*.44, '#FFFFFF', 'rgba(0,0,0,.4)', undefined, 900); word(x, 'FULL CYCLE DEVELOPER', 28, w/2, h*.8, '#FFE3EC', 'transparent', MONO, 700); })),
    banner:card(canvas(1200, 330, (x, w, h) => { plate(x, w, h); word(x, 'STAGE 1', 52, w/2, 76, '#FFE3EC', 'transparent', MONO, 700); word(x, 'ARCADE', 150, w/2, 178); x.strokeStyle = '#FFE3EC'; x.lineWidth = 5; round(x, 170, 262, w-340, 34, 8); x.stroke(); })),
    bar:card(canvas(16, 16, (x, w, h) => { x.fillStyle = '#FF3D7F'; x.fillRect(0, 0, w, h); })),
    ready:card(canvas(900, 280, (x, w, h) => { x.font = 'italic 900 210px "Host Grotesk", system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 22; x.lineJoin = 'round'; x.strokeStyle = '#FF3D7F'; x.shadowColor = '#FF3D7F'; x.shadowBlur = 40; x.strokeText('READY?', w/2, h/2); x.shadowBlur = 0; x.fillStyle = '#FFF3CF'; x.fillText('READY?', w/2, h/2); })),
    save:card(canvas(760, 220, (x, w, h) => { plate(x, w, h); x.fillStyle = '#FF3D7F'; round(x, 46, 46, 128, 128, 14); x.fill(); x.fillStyle = '#160B10'; x.fillRect(78, 46, 64, 44); x.fillStyle = '#FFE3EC'; x.fillRect(66, 118, 88, 56);
      word(x, 'SAVING…', 76, 470, 92, '#FFFFFF', '#FF3D7F', MONO, 800); x.strokeStyle = '#FFE3EC'; x.lineWidth = 4; round(x, 232, 150, 476, 26, 6); x.stroke(); })),
    thanks:card(canvas(1300, 220, (x, w, h) => { plate(x, w, h); word(x, 'THANKS FOR PLAYING', 112, w/2, h/2+4); })),
  };
  // the fighter select is drawn over him, as a game's screen is: the title, the cursor round him and his name in front of him, never hidden behind his hair
  for (const k of ['title', 'box', 'name']) { plUI[k].material.depthTest = false; plUI[k].renderOrder = 8; }
  plCount = ['3', '2', '1', 'GO!'].map(t => { const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({map:digit(t), transparent:true, opacity:0, depthWrite:false, blending:T.AdditiveBlending})); m.visible = false; m.renderOrder = 2; ctFx.add(m); return m; });
  let s = 23; const rnd = () => (s = s*16807%2147483647)/2147483647, N = 260, p = new Float32Array(N*6), col = new Float32Array(N*6);
  for (let i = 0; i < N; i++) { const y = -1+rnd()*7, z = -3+rnd()*5, X = -12+rnd()*24, L = 1+rnd()*4, k = .35+rnd()*.65, pk = rnd() < .3; p.set([X, y, z, X+L, y, z], i*6); col.set(pk ? [0, 0, 0, k, k*.3, k*.55] : [0, 0, 0, k, k, k], i*6); }
  plStreaks = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({vertexColors:true, transparent:true, opacity:0, blending:T.AdditiveBlending, depthWrite:false}));
  plStreaks.geometry.setAttribute('position', new T.BufferAttribute(p, 3)); plStreaks.geometry.setAttribute('color', new T.BufferAttribute(col, 3)); plStreaks.frustumCulled = false; plStreaks.visible = false; ctFx.add(plStreaks);
});
// after the camera: the space coming in (its colours, its specks at his height, drifting, and its pink rim light), the streaks, the glow of his curl
// a sign by him: at (x, y, z) from his feet, w wide, a its strength
const plBy = (m, a, x, y, z, w) => { m.visible = a > .003; if (!m.visible) return; m.material.opacity = a; m.quaternion.copy(cam.quaternion); m.position.set(boy.g.position.x+x, y, z); m.scale.set(w, w/m.userData.aspect, 1); };
// a sign on the picture: at (fx, fy) of its width and height from the middle, fw of its width wide (but no wider than fmax of its height)
const plOn = (m, a, fx, fy, fw, fmax = 9) => { m.visible = a > .003; if (!m.visible) return; const D = 6, h = 2*D*Math.tan(cam.fov*Math.PI/360), w = h*cam.aspect, ww = Math.min(fw*w, fmax*h);
  m.material.opacity = a; m.quaternion.copy(cam.quaternion); m.position.set(fx*w, fy*h, -D).applyQuaternion(cam.quaternion).add(cam.position); m.scale.set(ww, ww/m.userData.aspect, 1); };
const plSigns = s => {
  const u = plUI; if (!u) return; for (const m of Object.values(u)) m.visible = false; if (!s) return;
  // the coin: up from below on the right to his raised hand (.1 to .6 s), held, tossed up and caught (.75 to 1.25 s), then into the slot (1.3 to 1.55 s)
  if (s.coin != null) { const c = s.coin, hand = boy.vrm.humanoid.getRawBoneNode('leftHand').getWorldPosition(W3), slot = port ? C3.set(.2*(2*6*Math.tan(cam.fov*Math.PI/360))*cam.aspect, (.27-.05)*2*6*Math.tan(cam.fov*Math.PI/360), -6).applyQuaternion(cam.quaternion).add(cam.position) : C3.set(boy.g.position.x+1.15, CEN+.53, .25), g = u.coin;
    if (c < .6) { const k = easeOut(clamp((c-.1)/.5)); g.position.set(mix(boy.g.position.x+pick(1.8, 1), hand.x, k), mix(CEN-1.8, hand.y, k)+Math.sin(k*Math.PI)*.5, mix(.8, hand.z+.08, k)); }
    else if (c < .75 || (c >= 1.25 && c < 1.3)) g.position.set(hand.x, hand.y+.05, hand.z+.08);
    else if (c < 1.25) { const k = (c-.75)/.5; g.position.set(hand.x, hand.y+.05+4*1.1*k*(1-k), hand.z+.08); }
    else { const k = easeIn(clamp((c-1.3)/.25)); g.position.set(mix(hand.x, slot.x, k), mix(hand.y, slot.y, k)+Math.sin(k*Math.PI)*.25, mix(hand.z+.08, slot.z, k)); }
    g.visible = true; g.quaternion.copy(cam.quaternion); g.rotateY(c > .1 && c < 1.3 ? c*16 : 0); g.scale.setScalar(c > 1.3 ? 1-.5*clamp((c-1.3)/.25) : 1); }
  // the sign: beside him on wide pictures, at the top right of the picture on tall ones (where he fills its width)
  const signAt = (m, a) => port ? plOn(m, a, .2, .27, .44, 9) : plBy(m, a, 1.15, CEN+.55, .25, 1.15);
  signAt(u.insert, s.sign*(1-s.p1)); signAt(u.p1, s.sign*s.p1*(Math.floor(now*6)%2 ? 1 : .55));
  // the fighter select: the title over him, the cursor flying in from the right and landing with a jolt, his name slamming in under him
  if (s.sel > 0) { const k = easeOut(s.box), jolt = s.box >= 1 ? Math.exp(-(s.name+.25)*9)*Math.sin((s.name+.25)*60)*.04 : 0;
    // (on the picture: the camera has him from the chest up here, so the title is at the top, the cursor round him and his name at the bottom)
    plOn(u.title, s.sel, 0, pick(.34, .3), pick(.52, .9), 7);
    plOn(u.box, s.sel*smooth(s.box, 0, .25), mix(.55, 0, k)+jolt, -.03, pick(.27, .7)*mix(1.4, 1, k), .62*mix(1.4, 1, k));
    if (s.name > 0) plOn(u.name, s.sel*smooth(s.name, 0, .05), 0, pick(-.35, -.34), pick(.3, .62)*(1+.7*Math.exp(-s.name*12)), 4); }
  // STAGE 1 and its bar while he is off the screen; READY? as he settles (each at half the size it first had)
  if (s.banner > 0) { const fw = pick(.25, .43), y = pick(.04, .08); plOn(u.banner, s.banner, 0, y, fw, 1.2); const W = u.banner.scale.x, H = u.banner.scale.y;
    if (s.bar > 0) { const b = u.bar, full = W*(860/1200)*.985; b.visible = true; b.material.opacity = s.banner; b.quaternion.copy(cam.quaternion); b.scale.set(Math.max(1e-3, full*s.bar), H*(26/330), 1); b.position.copy(u.banner.position).add(W3.set(-full/2+full*s.bar/2, -H*(279-165)/330, .001).applyQuaternion(cam.quaternion)); } }
  if (s.ready > 0 && s.ready < .8) { const k = s.ready; plOn(u.ready, smooth(k, 0, .06)*(1-smooth(k, .55, .8)), pick(.14, 0), port && plBox ? .5-plBox[0]-.09 : pick(.12, .3), pick(.15, .31)*(1+.4*Math.exp(-k*12)), 1.5); }
  // SAVING with its bar filling, and THANKS FOR PLAYING
  if (s.save > 0) { plOn(u.save, s.save, pick(.14, 0), pick(-.06, -.12), pick(.15, .36), 1); const W = u.save.scale.x, H = u.save.scale.y, b = u.bar, full = W*(468/760);
    b.visible = true; b.material.opacity = s.save; b.quaternion.copy(cam.quaternion); b.scale.set(Math.max(1e-3, full*s.saveBar), H*(20/220), 1); b.position.copy(u.save.position).add(W3.set(-W/2+W*(236/760)+full*s.saveBar/2, -H*(163-110)/220, .001).applyQuaternion(cam.quaternion)); }
  if (s.thanks > 0) plOn(u.thanks, s.thanks, 0, .04, pick(.25, .45), 1.3);
};
const plDraw = q => {
  if (!plStreaks) return; plStreaks.visible = false; for (const m of plCount) m.visible = false; plSigns(null); PL.ghost = 0; if (!q) return; const s = q.s;
  // the number behind him: it comes up big and settles, then fades as the next one comes
  if (s.count) { const {n, k} = s.count, m = plCount[n], go = n === 3, size = (go ? 3.4 : 2.7)*(1+(go ? .6 : .35)*Math.exp(-k*11)), a = smooth(k, 0, .06)*(1-smooth(k, go ? .45 : .55, go ? .7 : .68))*(s.count.fade ?? 1);
    m.visible = a > 0; m.material.opacity = a; m.quaternion.copy(cam.quaternion); m.position.set(pick(-1.25, -.72), CEN+pick(.3, .95), -1.8); m.scale.setScalar(size*pick(1, .52)); }
  // the signs: by him (the coin, INSERT COIN, the fighter select), or on the picture itself (the banners), facing the camera
  plSigns(s);
  // his afterimages: where he was a moment ago, drawn again in pink and violet over the picture (in Making)
  PL.ghost = s.ghost;
  if (s.arc > 0) { deep.visible = true; deep.material.opacity = s.arc; rim.color.lerp(new T.Color('#FF9CC0'), s.arc*.55); rim.intensity *= mix(1, 1.2, s.arc); key.intensity *= mix(1, .8, s.arc);
    if (drift) { drift.visible = true; drift.material.opacity = s.arc*.7; drift.position.y = -YW; const p = drift.geometry.attributes.position, f = (now/AWAY)%1;
      drift.userData.space.forEach((d, i) => { const x = d.x-d.span*d.m*f; p.setX(i, x < -d.span/2 ? x+d.span*Math.ceil((-d.span/2-x)/d.span) : x); }); p.needsUpdate = true; } }
  plStreaks.visible = s.v > .02; plStreaks.material.opacity = Math.min(1, s.v)*.8; plStreaks.position.set(cam.position.x-((now*14)%8), cam.position.y-2.5, 0);
  PL.ph += 1/60*TAU*2.2; const beat = (.5+.5*Math.cos(now*TAU*1.4))**2; CT.glow = Math.max(CT.glow, s.glow*(.45+.55*beat));
  if (s.glow > 0) { head(); ember.position.copy(spot).y += .38; ember.color.copy(PINK); ember.intensity = Math.max(ember.intensity, s.glow*beat*1.6); }
};
const frame = (dt, draw = true) => {
  const was = now+INTRO; now += dt; const u = now+INTRO; for (const [at, name] of EVENTS) if (was < at && u >= at) boy.gesture(name);
  if (u < 5) { boy.nextBlink = Math.max(boy.nextBlink, .5); boy.glance.next = Math.max(boy.glance.next, 1); } // no stray blink or glance during the entrance
  if (START < 1e11 && now-START >= BACKAT+BACK) { loop0 = START+BACKAT+BACK; START = 1e12; }
  if (CT.back < 1e11 && now-CT.back >= CBACK) { CT.t0 = CT.back = 1e12; CT.look = null; if (reach?.point) reach = null; }
  if (PL.back < 1e11 && now-PL.back+PL.skip >= PBACK || PL.undo < 1e11 && now-PL.undo >= UNDO) Object.assign(PL, PL0);
  const A = away(now), tl = A ? A.tl : now-loop0, v = A ? AB[A.part === 'back' ? 'back' : 'in'] : null, k = A ? (A.part === 'away' ? IN : A.k) : 0, Q = {};
  if (A?.part === 'in' && A.k >= .3 && A.k-dt < .3) boy.feel('surprised', 2.4);
  // no stray glance or blink while the starts of a fall or of the way back are still being pulled together
  if (A) { boy.glance.next = Math.max(boy.glance.next, 2); boy.glance.until = Math.min(boy.glance.until, boy.t+.2); if ((A.part === 'in' && A.k < 1.4) || (A.part === 'back' && A.k < 1.9)) boy.nextBlink = Math.max(boy.nextBlink, .3); }
  // See my work's clock: done with the way home or the quick way back, it shuts; the camera comes back up on a phone only at the end of the way home
  let WQ = wkNow(); if (WQ && (WQ.part === 'back' && WQ.c >= WBACK || WQ.part === 'quick' && WQ.c >= 1.2)) { WK.t0 = WK.b0 = WK.qs = 1e12; WQ = null; } if (WQ?.part === 'back' && WQ.c >= 5) WK.peekTo = 0;
  WK.s = WQ && wkAt(WQ); WK.k = WK.s ? WK.s.k : 0; WCM.copy(wkSpot()).add(V6.set(0, .62, 0)); WK.peek += (WK.peekTo-WK.peek)*(1-Math.exp(-dt*2.6)); WK.sx += (WK.cx-WK.sx)*(1-Math.exp(-dt*3.2)); WK.fk += (WK.faceTo-WK.fk)*(1-Math.exp(-dt*3)); WK.at = WK.dirs.map((q, j) => q && toward(q[0], q[1], pick(3.2, 4.2), WK.at[j] || new T.Vector3()));
  step(tl); bagTick(dt, tl); boy.g.scale.setScalar(HIGH/boy.h); let tt = null; const CQ = A ? null : ctNow(), CS = CQ && ctAt(CQ), PQ = A || CQ ? null : plNow(), PS = PQ && plAt(PQ);
  if (CQ?.part === 'in' && CQ.c >= .2 && CQ.c-dt < .2) boy.feel('surprised', 2.2); if (CQ?.part === 'in' && CQ.c >= 11.8 && CQ.c-dt < 11.8) boy.feel('happy', 3);
  // Contact me: the cards shiver as the pulse quickens, then the shock wave throws them down and away
  if (CQ?.part === 'in' && CQ.c < LAUNCH+.1) { const sh = smooth(CQ.c, 2.2, 3.2); deck.forEach((c, i) => { c.rotation.z += Math.sin(now*71+i*2.3)*.035*sh; c.position.y += Math.sin(now*57+i)*.014*sh; }); }
  // See my work: the chest and its folders, and his gestures as it lands (a start), as it opens and as the legendary folder lands (a cheer each) and back in his place (a nod)
  if (WK.s) { wkPlace(WK.s, WQ); for (const [part, at, name] of [['in', 1.98, 'shock'], ['in', 3.9, 'cheer'], ['in', 9.1, 'cheer'], ['in', 10.8, 'nod'], ['back', 3.25, 'nod']]) if (WQ.part === part && WK.lp === part && WK.lc < at && WQ.c >= at) boy.gesture(name); WK.lc = WQ.c; WK.lp = WQ.part; }
  else if (wkC?.g.visible || wkC?.glit.visible || wkC?.dust.visible || wkC?.wave.visible) { wkC.g.visible = wkC.glit.visible = wkC.dust.visible = wkC.wave.visible = false; for (const F of wkC.folders) F.f.visible = F.glow.visible = false; }
  // the salute to the frequencies as he leaves them (once per way home)
  if (CQ?.bye != null) { if (!CT.sal) { CT.sal = true; boy.gesture('salute'); } } else if (CQ?.part !== 'back') CT.sal = false;
  if (PQ) { for (const [part, at, name] of [['in', 2.45, 'cheer'], ['back', .3, 'nod']]) if (PQ.part === part && PL.lp === part && PL.lc < at && PQ.c >= at) boy.gesture(name); PL.lc = PQ.c; PL.lp = PQ.part; }
  ctPush(CS); plPush(PS);
  // (while an item's card is open in See my work he turns to his left, towards the card on the right of the picture: WK.fk)
  if (!A) { boy.g.rotation.order = 'XYZ'; boy.g.position.set(0, S.rise(u)+wave(tl, 1, .6)*.07, 0); boy.g.rotation.set(S.lean(u), S.face(u)+wave(tl)*.04+WK.fk*(.42-S.face(99)), wave(tl, 1, 2)*.022); if (CQ) ctPose(CQ, CS, Q); if (PQ) plPose(PQ, PS, Q); if (WK.s) wkPose(WK.s, Q); if (reach) tt = touchNow(dt, tl); }
  else {
    // he turns about the middle of his body, not his feet
    const yawHome = S.face(99)+wave(tl)*.04, rollHome = wave(tl, 1, 2)*.022, bobHome = wave(tl, 1, .6)*.07, b = A.part === 'in' ? A.k-IN : A.part === 'away' ? A.k : A.k+AWAY+PB*(1-smooth(A.k, 0, 1.5)), bd = b, bob = Math.sin(TAU*b/AWAY)*.08, wob = Math.sin(TAU*b/AWAY+1)*.04, surge = Math.sin(TAU*b/STROKE)*.03;
    let y, yaw, pitch, roll, m;
    if (A.part !== 'back') { const a = k, hold = 1-smooth(a, .15, 1.1); m = smooth(a, 7.9, 9.6); y = CEN+bobHome*hold+drop(a)+bob*m+v.lift(a); yaw = mix(v.yaw(a), yawHome, hold)+wob*m; pitch = v.pitch(a)+surge*m; roll = rollHome*hold+v.roll2(a); }
    else { const c = A.k, h = v.home(c); m = 1-v.frame(c); y = CEN+mix(v.y(c)+bob*(1-smooth(c, 0, .6)), bobHome, h); yaw = mix(v.yaw(c)+wob*(1-smooth(c, 0, .6)), yawHome, h); pitch = v.pitch(c)+surge*(1-smooth(c, 0, .6)); roll = rollHome*h; }
    boy.g.rotation.order = 'YXZ'; boy.g.rotation.set(pitch, yaw, roll); centre.set(0, y, 0); boy.g.position.copy(centre).sub(up.set(0, CEN, 0).applyQuaternion(boy.g.quaternion));
    Object.assign(Q, {y, m, fall:v.fall(k), blown:v.blown(k), blast:v.blast(k), crack:v.crack(k), tau:A.part === 'in' ? A.k-BLAST : A.part === 'back' ? (KEND-A.k)*1.1 : 9, exit:v.exit(k), scan:AB.scan(A.part, k), box:v.box(k), look:v.look(k), reach:v.reach(k), shock:v.shock(k), wind:v.wind(k), swim:v.swim(k), gaze:v.gaze(k), stroke:b/STROKE, about:v.about(k), dark:v.dark(k), portal:v.portal(k), flash:v.flash(k), rain:v.rain(k), drift:v.drift(k), b, bd});
  }
  if (CQ) { let gx = 0, gy = 0; if (CT.look && CQ.part === 'away') { const h = head().clone().project(cam); gx = clamp((CT.look[0]-h.x)*1.3, -1, 1); gy = clamp((CT.look[1]-h.y)*1.3, -1, 1); } CT.gaze.x += (gx-CT.gaze.x)*(1-Math.exp(-dt*5)); CT.gaze.y += (gy-CT.gaze.y)*(1-Math.exp(-dt*5)); Q.cx = CT.gaze.x; Q.cy = CT.gaze.y; }
  const lk = tt ? smooth(tt.go, 0, .55) : 0; // while he reaches for a folder he looks at it; while he peeks over its window he looks down into it
  boy.update(dt, {px:A ? wave(tl, 1, 1)*.06*(1-Q.about)+gazeAt.x*.7*Q.about : mix(S.px(u)+wave(tl, 1, 1)*.06+WK.fk*.5, tt?.look[0] ?? 0, lk)+(Q.cx || 0)*.8, py:A ? gazeAt.y*.6*Q.about : mix(S.nod(u), tt?.look[1] ?? 0, lk)-WK.peek*.3+(Q.cy || 0)*.6, touch:tt?.w || 0, aim:tt?.aim, lids:A ? 0 : S.lids(u), air:1, tuck:A ? 0 : S.tuck(u)+(Q.tuck || 0), hold:A ? 0 : Math.max(S.hold(u), Q.hold || 0), sway:TAU*tl/LOOP, fall:Q.fall || 0, blown:Q.blown || 0, box:Q.box || 0, look:Q.look || 0, reach:Q.reach || 0, shock:Q.shock || 0, swim:Q.swim || 0, stroke:Q.stroke || 0, gaze:Q.gaze || 0, idle:!A ? 1 : A.part === 'in' ? 1-smooth(A.k, .15, 1.1) : A.part === 'back' ? smooth(A.k, 2.6, 3.4) : 0, clock:A ? (A.part === 'in' ? 0 : A.part === 'away' ? 20 : 40)+A.k : undefined});
  wind(Q.wind || 0);
  rim.color.set('#DDE6FF'); deep.visible = rain.visible = drift.visible = gate.visible = exit.visible = false; [scanDir, scanH] = A ? [1, Q.scan] : CS ? CS.scan : [1, -1e9]; wholeCut.normal.set(0, scanDir, 0); wholeCut.constant = -scanDir*scanH; meshCut.normal.set(0, -scanDir, 0); meshCut.constant = scanDir*scanH;
  back.material.color.setScalar(1);
  if (A) { // the light, the dust and the portal of the about part
    key.intensity = key.intensity*mix(1, .8, Q.about)+Q.flash*1.6+Q.blast*2.4; rim.intensity = rim.intensity*mix(1, 1.2, Q.about)+Q.flash*2.6+Q.blast*3; rim.color.lerp(new T.Color('#FF9CC0'), Q.about*.55); hemi.intensity += Q.flash*.6; bloom.strength = .14+Q.flash*.3+Math.max(Q.portal, Q.exit)*.1+Q.blast*.35;
    back.material.color.setScalar(Q.dark); deep.visible = Q.about > 0; deep.material.opacity = Q.about;
    rain.visible = Q.rain > 0; rain.material.opacity = Q.rain*.8; drift.visible = Q.drift > 0; drift.material.opacity = Q.drift*.7;
    if (drift.visible) { const p = drift.geometry.attributes.position; drift.userData.space.forEach((s, i) => { const x = s.x-s.span*s.m*(((Q.bd/AWAY)%1+1)%1); p.setX(i, x < -s.span/2 ? x+s.span*Math.ceil((-s.span/2-x)/s.span) : x); }); p.needsUpdate = true; }
    gate.visible = Q.portal > 0; gate.scale.setScalar(Math.max(.001, 4.6*Q.portal*(1+Q.flash*.5))); exit.visible = Q.exit > 0; exit.scale.setScalar(Math.max(.001, 4.6*Q.exit*(1+Q.flash*.5))); for (const g of [gate, exit]) g.children[2].rotation.z = now*1.6;
    ember.position.copy(Q.exit > Q.portal ? exit.position : gate.getWorldPosition(C3)).y += .3; ember.intensity = Math.max(Q.portal, Q.exit)*3.2; ember.color.set(Q.exit > Q.portal ? '#FF7FA8' : '#F2F0FF');
    // the cards: cracking, then broken into shards in the blast; whole again, the cracks still glowing, once the shards have come back together
    if (A.part === 'in') abCards(A.k, draw); else { const whole = Q.tau <= 0 || A.part === 'back' && A.k >= KEND; for (const c of deck) c.updateMatrixWorld(true);
    broken.forEach((s, i) => { const c = s.card; c.visible = c.visible && whole; if (Q.crack > 0 && A.part === 'in') c.rotation.z += Math.sin(A.k*80+i*2)*.012*Q.crack; s.lines.material.opacity = A.part === 'in' ? Q.crack*(.55+.45*Math.sin(A.k*95+i)) : A.part === 'back' ? 1-smooth(A.k, KEND, KEND+.45) : 0; if (whole || !draw) s.mesh.visible = false; else fly(s, Q.tau); });
    if (draw && !whole && Q.tau < 1.4) burst(9); else { sparks.visible = false; for (const m of shells) m.visible = false; } }
  }
  // About me, before the fall (PRE) and into it: the cards crack one after another, then burst one after another (abCards); a startled look as the first cracks
  if (!A && START < 1e11 && now >= START-PRE) { if (now-dt < START-PRE+dt) boy.feel('surprised', 2.6); abCards(now-START, draw); }
  if (u < BURST) { boy.g.updateWorldMatrix(true, true); const h = n => boy.vrm.humanoid.getRawBoneNode(n).getWorldPosition(new T.Vector3()); hands.addVectors(h('leftHand'), h('rightHand')).multiplyScalar(.5); hands.z += .06; }
  if (PQ) { PL.trail.push({t:now, p:boy.g.position.clone(), q:boy.g.quaternion.clone()}); while (PL.trail.length && now-PL.trail[0].t > .4) PL.trail.shift(); } else PL.trail.length = 0;
  if (!draw) return;
  let d, a, e, x, y, roll; if (!A) { const at = head(); d = S.dist(u); a = S.az(u); e = S.el(u); x = S.x(u)+at.x*S.follow(u); y = S.y(u)+(at.y-rest)*S.follow(u); cam.fov = S.fov(u); roll = S.roll(u); y -= WK.peek*2*d*Math.tan(cam.fov*Math.PI/360)*pick(.22, .21);
    // See my work: the camera stands back, so that he is seen whole between the inventory and the item, as in a game's equipment screen
    const sb = WK.k*WK.k*(3-2*WK.k); d *= 1+sb*pick(.5, .32); y -= sb*pick(.34, .22); if (WK.s?.room) d *= 1+pick(0, .62)*WK.s.room; if (WK.s?.shake > 0) { const k = WK.s.shake*.55; roll += k*.04*Math.sin(now*61); x += k*.06*Math.sin(now*53+1); y += k*.07*Math.sin(now*47+2); }
    if (PQ) { d *= (1-PS.near)*(1+PS.frame*pick(.62, .95))*(port && plBox ? mix(1, plFit().f, PS.frame) : 1); x += PS.x*.25; const k = PS.shake; if (k > 0) { roll += k*.05*Math.sin(now*61); x += k*.07*Math.sin(now*53+1); y += k*.06*Math.sin(now*47+2); } }
    if (CQ) { y += CS.cam; d *= CS.far*(1+CS.frame*pick(.72, .95))*(port && ctBox ? mix(1, boxFit(ctBox).f, CS.frame) : 1); e += CS.el; x += CS.x*pick(.5, .85); cam.fov += CS.fov; roll += CS.roll*.12; const k = CS.shake; if (k > 0) { roll += k*.07*Math.sin(now*61); x += k*.1*Math.sin(now*53+1); y += k*.09*Math.sin(now*47+2); } } }
  else { const kk = A.part === 'away' ? IN : A.k, sway = Math.sin(TAU*Q.b/AWAY)*.04; d = v.dist(kk); a = v.az(kk)+sway*Q.m; e = v.el(kk); x = v.tx(kk); cam.fov = v.fov(kk); roll = v.roll(kk);
    // falling in, the camera lets him drop away from the cards, then catches up with him; in the empty space it frames him beside the text
    y = A.part === 'back' ? mix(Q.y+mix(SW.ty, AB.Y0-CEN, v.frame(A.k)), AB.Y0, smooth(A.k, 5.2, 5.9))-v.ahead(A.k) : mix(AB.Y0+drop(kk)*smooth(kk, .35, 1.3), Q.y+mix(AB.Y0-CEN, SW.ty, smooth(kk, 7.6, 9.6)), smooth(kk, 4.4, 6))-v.ahead(kk);
    if (A.part === 'in') { const q = A.k-BLAST, s = q > 0 ? Math.exp(-q*4.5)*smooth(q, 0, .04) : 0; roll += s*.05*Math.sin(A.k*61); x += s*.07*Math.sin(A.k*53+1); y += s*.06*Math.sin(A.k*47+2); } }
  cam.updateProjectionMatrix(); cam.position.set(x+Math.sin(a)*Math.cos(e)*d, y+Math.sin(e)*d, Math.cos(a)*Math.cos(e)*d); cam.lookAt(x, y, 0); cam.rotateZ(roll);
  // See my work: he glides to where the page asks (WK.cx, in the drawing's -1..1): the middle, or between the inventory and the item's card while it is open
  // Contact me: in the space he is framed left of the middle on wide pictures, beside the frequencies, and high on tall ones, above them
  if (PQ) { const s = PS.frame, h = 2*d*Math.tan(cam.fov*Math.PI/360); if (s > 0) { if (port && plBox) cam.translateY(s*plFit().k*h); else { cam.translateX(s*pick(.33, -.13)*h*cam.aspect); cam.translateY(s*pick(-.075, -.14)*h); } } }
  if (CQ) { const s = CS.frame, h = 2*d*Math.tan(cam.fov*Math.PI/360); if (s > 0) { if (port && ctBox) cam.translateY(s*boxFit(ctBox).k*h); else { cam.translateX(s*pick(.2, 0)*h*cam.aspect); cam.translateY(s*pick(-.04, -.2)*h); } } } // (on wide pictures a little right of where Play has him, clear of the title)
  if (!A && WK.k > 0 && Math.abs(WK.sx) > 1e-4) { const sb = WK.k*WK.k*(3-2*WK.k); cam.translateX(-sb*WK.sx*d*Math.tan(cam.fov*Math.PI/360)*cam.aspect); }
  // on wide screens, swimming in the empty space, he is framed left of the middle and a little low, at the height of the words beside him, which have the right
  // (ASIDE and LOWER: how far, as parts of the picture's width and height)
  if (A && !port) { const s = A.part === 'in' ? smooth(A.k, 7.6, 9.6) : A.part === 'away' ? 1 : 1-smooth(A.k, .05, 1.4), h = 2*d*Math.tan(cam.fov*Math.PI/360); if (s > 0) { cam.translateX(s*ASIDE*h*cam.aspect); cam.translateY(s*LOWER*h); } }
  glide(A, A ? Q.y : 0, dt, a);
  // (the backdrops stay behind him however far the camera stands back, as it does to fit him into the room the Arcade leaves on a phone)
  { const far = Math.max(14, cam.position.distanceTo(boy?.g.position ?? C3.set(0, 0, 0))+5), q = 2*far*Math.tan(cam.fov*Math.PI/360)*Math.max(cam.aspect, 1); for (const [m, f] of [[back, far], [deep, far-.1]]) { m.quaternion.copy(cam.quaternion); m.position.set(0, 0, -f).applyQuaternion(cam.quaternion).add(cam.position); m.scale.set(q*f/far, q*f/far, 1); } }
  ctDraw(CQ, CS, dt); plDraw(PQ && {...PQ, s:PS});
  comp.render();
};
window.studio = {
  LOOP, INTRO, WAVE, PRE, IN, AWAY, BACK,
  // where the fall starts in the portrait loop (seconds, LOOP for its end) and where the way back starts in the swimming loop (AWAY for its end)
  variant({fall = LOOP, back = AWAY} = {}) { START = fall; PH = fall === LOOP ? 0 : short(fall); BACKAT = IN+back; PB = back === AWAY ? 0 : short(back); PN = back; },
  // run on without drawing, for example through the entrance and the portrait to reach the about part
  skip(sec) { for (let i = 0, n = Math.round(sec*24); i < n; i++) frame(1/24, false); },
  // the Skip button: the long way in or home of whichever part is moving jumps to its end (where he rests there, or the landing); which one it was, or null.
  // A few frames are worked out after the jump, so that his hair and clothes settle where he now is.
  skipTo() { let was = null; const A = away(now), C = ctNow(), P = plNow(), K = wkNow();
    if (START < 1e11 && (!A && now < START || A?.part === 'in')) { START = now-IN; PH = 0; was = 'me-in'; } else if (A?.part === 'back') { START = now-BACKAT-BACK; was = 'me-home'; broken.forEach(b => { b.lines.material.opacity = 0; b.mesh.visible = false; }); sparks.visible = false; for (const m of shells) m.visible = false; }
    else if (C?.part === 'in') { CT.t0 = now-CIN; was = 'ct-in'; } else if (C?.part === 'back' || C?.bye != null) { CT.back = now-CBACK; was = 'ct-home'; }
    else if (P?.part === 'in') { PL.t0 = now-PIN; PL.lc = 99; was = 'pl-in'; } else if (P?.part === 'back') { PL.back = now-PBACK+PL.skip; was = 'pl-home'; } else if (P?.part === 'undo') { Object.assign(PL, PL0); was = 'pl-home'; }
    else if (K?.part === 'in') { WK.t0 = now-WIN; WK.lc = 99; was = 'wk-in'; } else if (K?.part === 'back') { WK.b0 = now-WBACK; was = 'wk-home'; }
    if (was) this.skip(.25); return was; },
  // step the clock exactly as a render does, without drawing: one entry per frame, the number of pictures it was made of
  // (drawing a picture also brings every object's world matrix up to date, which the springs of his hair read in the next step, so that is done here too)
  // The first picture is really drawn, because three.js makes some of its objects on the first draw and each takes random numbers for its id.
  emulate(blurs) { const dt = 1/24; blurs.forEach((b, k) => { frame(dt/2, false); for (let i = 0; i < b; i++) { frame(dt/2/b, !k && !drawn); sc.updateMatrixWorld(); } drawn ||= !k; }); },
  async load(w, h, ratio, tell = () => {}) {
    port = w < h; this.size(w, h, ratio); sc.environmentIntensity = .55;
    await Promise.all(WORKS.map(q => load(q[0]))); await Promise.all(['400','500'].map(q => document.fonts.load(q+' 40px "Host Grotesk"').catch(() => {})));
    boy = await loadBuddy(new URL('../models/krisna.glb', import.meta.url).href, true, tell, 3425064); sc.add(boy.g); shadeAvatar();
    boy.vrm.scene.traverse(o => { if (o.name === 'Hair') markCurl(o, 2.8*boy.h/HIGH); }); boy.vrm.scene.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) if (/HiLens/.test(m.name)) lens.push(m); });
    R.localClippingEnabled = true; boy.vrm.scene.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) { m.clippingPlanes = [wholeCut]; skin.push(m); } });
    // See my work's chest made now and its look prepared, so that it does not stall the picture when it first drops in
    wkBuild(); wkC.g.visible = true; for (const l of wkC.wires) l.visible = true; R.compile(sc, cam); wkC.g.visible = false;
  },
  // the drawing size in CSS pixels, and pixels per CSS pixel; a new shape of screen (wide or tall) lays the scene out again for it
  size(w, h, ratio) { const was = port; port = w < h; R.setPixelRatio(ratio); R.setSize(w, h, false); comp.setPixelRatio(ratio); comp.setSize(w, h); cam.aspect = w/h; cam.updateProjectionMatrix(); if (boy && S && was !== port) { const keep = seed; seed = 7; stage.clear(); setup(); seed = keep; } },
  // ---------- live, on the page ----------
  async live(w, h, ratio, tell) { await this.load(w, h, ratio, tell); this.play(); },
  // the entrance from its first picture; nothing of the about part going on
  play() { START = 1e12; BACKAT = 1e9; PH = PB = 0; loop0 = 0; this.open(); },
  draw() { frame(0, true); },
  tick(dt) { frame(Math.min(dt, 1/20), true); },
  get time() { return now; },
  // he falls now, from wherever the portrait loop is; true when that starts
  fall() { if (START < 1e11 || CT.t0 < 1e11 || PL.t0 < 1e11) return false; START = now+PRE; PH = short(now+PRE-loop0); BACKAT = 1e9; PB = 0; fresh(); return true; },
  // the way back, from wherever the swimming loop is; only once he swims
  rise() { const a = now-START; if (START > 1e11 || a < IN || BACKAT < 1e8) return false; BACKAT = a; PB = short(a-IN); return true; },
  // the windows of the about part: a list of {band, label, title, sub, year, icon, hot} (icon: an SVG document), {band, label, langs:[{flag, name}]} or {band, label, chips:[...]};
  // band is the part of his life a window belongs to, label what its corner says, at its place in that part's column; and one {band, cover:true, label, icon, hot, count, peek:[...]}
  // for each band: the window it rests in, with its name, how many windows it holds and the first of them (peek)
  async windows(list) {
    const pics = {}; await Promise.all([...new Set(list.flatMap(it => [it.icon, ...(it.langs ?? []).map(l => l.flag)]).filter(Boolean))].map(svg => new Promise(ok => { const i = new Image(); i.onload = () => { pics[svg] = i; ok(); }; i.onerror = ok; i.src = 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg); })));
    quiet(() => { for (const w of wins) { w.dom?.el.remove(); float.remove(w.obj); for (const m of [w.full, w.mini]) { m.material.map.dispose(); m.material.dispose(); } } 
      wins = list.map(it => { const [map, k] = it.cover ? drawCover(it, pics, true) : drawWindow(it, pics), [mm, km] = it.cover ? drawCover(it, pics, false) : [drawMini(it, pics), 1], full = sheet(map, 1, k), mini = sheet(mm, 1, km), obj = new T.Group(); obj.add(full, mini); obj.visible = false; float.add(obj);
        return {obj, full, mini, k, km, ms:it.cover ? 1 : .42, cover:!!it.cover, band:it.band, label:it.label, at:it.at ?? 0, pos:new T.Vector3(), vel:new T.Vector3(), size:0, fade:0, m:0}; });
      // the bands in the order of the page, and each window's place in its own band
      bands = [...new Set(wins.map(w => w.band))]; for (const b of bands) { const mine = wins.filter(w => !w.cover && w.band === b).sort((a, c) => a.at-c.at); mine.forEach((w, j) => { w.j = j; w.n = mine.length; }); }
      return 0; }); fresh();
  },
  // the stage as the page shows it: the drawing's size and offset in CSS pixels (dw, dh, ox, oy)
  view(v) { view = v; },
  // the element the windows in front of him are shown in (see sharp windows); without it they stay in the scene
  skin(el) { layer = el; if (el) el.hidden = true; },
  // the pointer, in the drawing's own -1..1: the window under it (-1 for none); grab one, move it, let it go
  hover(nx, ny) { aim = held ? aim : hitWin(nx, ny); return aim; },
  grab(nx, ny) { const i = hitWin(nx, ny); if (i < 0) return -1; const w = wins[i]; cam.getWorldDirection(V5); plane.setFromNormalAndCoplanarPoint(V5, w.pos); ray.setFromCamera(P2.set(nx, ny), cam); const at = ray.ray.intersectPlane(plane, new T.Vector3()) ?? w.pos.clone(); held = {w, off:w.pos.clone().sub(at), to:w.pos.clone()}; aim = i; return i; },
  move(nx, ny) { if (!held) return; ray.setFromCamera(P2.set(nx, ny), cam); const at = ray.ray.intersectPlane(plane, new T.Vector3()); if (at) held.to.copy(at).add(held.off); },
  drop() { held = null; },
  band(i) { return wins[i]?.band ?? null; },
  // where each window is in the drawing's -1..1, for tests: {band, x, y, shown}
  spots() { return wins.map(w => { const p = w.pos.clone().project(cam); return {band:w.band, cover:w.cover, x:p.x, y:p.y, shown:w.obj.visible && w.fade > .5}; }); },
  // gather a band into the ring (null lets it go); the ring: turn it by steps (by), by hand (drag, in CSS pixels, then settle), or bring a window of it to the front
  gather(name) { if ((name || null) !== band) { spin = turnTo = 0; opened = now; } band = name || null; },
  // where a band's window rests on the stage, in CSS pixels ({x, y} its middle, w its width), for the page to grow something out of it
  rest(name) { const p = rests[name]; return p ? {...p} : null; },
  // a point of the drawing (-1..1) he looks at while nothing in the scene holds his eye, or null
  glance(p) { eye = p; },
  turn(by) { turnTo = Math.round(turnTo)+by; },
  drag(px) { const n = band ? wins.filter(w => !w.cover && w.band === band).length : 0; if (n) turnTo = spin = spin-px/pick(260, 170); },
  settle() { turnTo = Math.round(spin); },
  front(i) { const w = wins[i]; if (!w || w.cover || w.band !== band) return; const n = w.n; let d = ((w.j-Math.round(turnTo))%n+n)%n; if (d > n/2) d -= n; turnTo = Math.round(turnTo)+d; },
  // the ring now: its band, the window at the front (0-based), how many, and where the bottom of the front window is (CSS pixels of the stage)
  ring() { if (!band) return null; const n = wins.filter(w => !w.cover && w.band === band).length; return {band, front:((Math.round(turnTo)%n)+n)%n, count:n, at:ringAt}; },
  // See my work. on: the cards fly into the folders at dirs (one [x, y] for each folder of FOLDERS, in the drawing's -1..1, or null), off: they fly back out;
  // touch: he floats to the point (the drawing's -1..1), touches it at TOUCH seconds and floats back (touching: seconds since he began, -1 when he is not);
  // peek: the camera lowers so that he looks over the top of an open window, and back up
  TOUCH,
  // on: the long way in (from where the camera is, if it is still out); off: the long way home, or the quick way back with quick (or while it is still early
  // in the way in: before the last folder lands)
  work(on, dirs, quick) { if (dirs) WK.dirs = dirs; const q = wkNow();
    if (on) { if (q && (q.part === 'in' || q.part === 'away')) return; wkBuild(); Object.assign(WK, {t0:now-(q ? WK.k*1.2 : 0), b0:1e12, qs:1e12, lc:-1, lp:''}); return; }
    if (!q || q.part === 'quick' || q.part === 'back' && !quick) return; const s = wkAt(q);
    if (quick || q.part === 'back' || q.part === 'in' && q.c < WHOOK) { WK.q0 = {k:s.k, y:s.y, chest:s.chest, lid:s.lid, glow:s.glow, beam:s.beam, card:WORKS.map((_, i) => s.card(i)), go:s.go, turn:s.turn, room:s.room, cut:s.cut}; WK.qs = now; WK.peekTo = 0; }
    else { WK.cb = q.part === 'in' ? q.c : WIN; WK.b0 = now; } },
  // where See my work is: null when shut; part, c, which folders have landed on their tabs (got), whether the inventory shows (inv) and whether it is ready (ready)
  wk() { const q = wkNow(); if (!q) return null; const s = wkAt(q); return {part:q.part, c:q.c, got:s.got, inv:!!s.inv, ready:!!s.ready}; },
  // for tests: the chest's state
  chest() { return wkC && {shown:wkC.g.visible, wires:wkC.wires.filter(l => l.visible).length, of:wkC.wires.length, wire:wkC.wireM.userData.k, cut:WSOLID.constant, base:wkC.g.position.y}; },
  WIN, WBACK,
  touch(nx, ny) { if (away(now)) return false; reach = {t:0, at:[nx, ny]}; return true; },
  // he touches the floating card of an item of the open bag (see BAG) where it is on the screen now; false if it is not there or off the screen
  // the equipped item's card comes to the spot beside him (show) and he touches it there with the hand on its side, leaning over only a little, so that
  // his face stays clear of it; false if its card is not there yet
  touchCard(slug) { const c = BAG.cards.find(c => c.mine && c.slug === slug && c.mesh.visible); if (!c || !BAG.show || away(now)) return false;
    const y = bagYaw(); reach = {t:0, at:[0, 0], world:BAG.at.clone().add(V6.set(Math.sin(y)*.05, -.06, Math.cos(y)*.05)), card:slug}; return true; },
  // he turns towards the item's card on the right while it is open (on), and back
  face(on) { WK.faceTo = on ? 1 : 0; },
  touching() { return reach ? reach.t : -1; },
  // for tests: where his hands are, in the drawing's -1..1, and the arm of the touch
  hands() { boy.g.updateWorldMatrix(true, true); const at = n => boy.vrm.humanoid.getRawBoneNode(n).getWorldPosition(new T.Vector3()).project(cam); return {L:at('leftMiddleDistal'), R:at('rightMiddleDistal'), aim:reach?.aim, D:reach?.D}; },
  peek(on) { WK.peekTo = on ? 1 : 0; },
  // where he stands in See my work: the drawing's x (-1..1) he moves to, gliding there
  stand(nx) { WK.cx = nx; },
  // the open bag's projects as floating cards (see BAG): bag(name, [{slug, name, pic}], label) (null shuts it); focus(slug, show) brings the equipped one forward, to the spot beside him with show (null for none)
  bag(name, items, label) { bagOpen(name || null, items, label); },
  focus(slug, show) { BAG.focus = slug ?? null; BAG.show = slug && show ? new T.Vector3(pick(1.15, .6), CEN+.12, .5) : null; if (BAG.show) BAG.at.copy(BAG.show).addScaledVector(R5.setFromMatrixColumn(cam.matrixWorld, 0), SLIDE(BAG.q)); },
  // where the page's panel starts on the right, in the drawing's -1..1 (null: no panel), for the brought card to stay clear of it
  fit(nx) { BAG.lim = nx ?? null; },
  // for tests: the floating cards, as [bag, how many of the open bag show, how many are leaving]
  bagCards() { return [BAG.name, BAG.cards.filter(c => c.mine && c.mesh.visible).length, BAG.cards.filter(c => !c.mine).length]; },
  // Contact me (see CT): contact(true) sends him up now; contact(false) brings him home, at once if he has not left the ground yet, as soon as he is in the
  // space if he is on his way up; false when that cannot start now
  CIN, CBACK, SAL,
  contact(on) {
    if (on) { if (CT.t0 < 1e11 || PL.t0 < 1e11 || away(now) || !boy) return false; ctBuild(); Object.assign(CT, {t0:now, back:1e12, look:null, ph:0}); reach = null; return true; }
    const q = ctNow(); if (!q || q.part === 'back' || CT.back < 1e11) return false; if (reach?.point) reach.on = false; CT.look = null;
    if (q.part === 'in' && q.c < 3.3) { CT.t0 = 1e12; return true; } CT.back = q.part === 'in' ? CT.t0+CIN : now; return true; },
  // Play (see PL): arcade(true) sends him off to the Arcade, arcade(false) brings him home (at once if he is still on the ground); false when that cannot start now
  PIN, PBACK,
  arcade(on) {
    if (on) { if (PL.t0 < 1e11 || CT.t0 < 1e11 || away(now) || !boy) return false; ctBuild(); plBuild(); Object.assign(PL, PL0, {t0:now, lc:-1, lp:''}); reach = null; return true; }
    const q = plNow(); if (!q || q.part === 'back' || q.part === 'undo' || PL.back < 1e11) return false;
    if (q.part === 'in' && q.c < W0+GO-.05) { Object.assign(PL, {undo:now, from:q.c}); return true; }
    if (q.part === 'in' && q.c < HOLD[1]+.1) { Object.assign(PL, {back:Math.max(now, PL.t0+W0+3.55), skip:2}); return true; }
    Object.assign(PL, {back:q.part === 'in' ? PL.t0+PIN : now, skip:0}); return true; },
  // Play shut at once (another part of the site was asked for)
  arcadeOff() { Object.assign(PL, PL0); },
  arcadeBox(t, b) { plBox = t == null || !(b > t) ? null : [t, b]; },
  // Contact me's room on tall screens, the same way: the bottom of its title and the top of the frequencies, as parts of the picture's height
  contactBox(t, b) { ctBox = t == null || !(b > t) ? null : [t, b]; },
  // where Play is: null, or {part, c}
  pl() { const q = plNow(); return q && {part:q.part, c:q.c}; },
  // when the way home, once asked for, starts (seconds from now; 0 if it has) and where in it (skip), for its sound
  plHomeAt() { return PL.back < 1e11 ? {in:Math.max(0, PL.back-now), skip:PL.skip} : null; },
  // where it is: null, or {part: 'in', 'away' or 'back', c: seconds into that part}
  ct() { const q = ctNow(); return q && {part:q.part, c:q.c, bye:q.bye}; },
  // in the space: he reaches towards a point of the drawing (-1..1) and holds his arm there; null lets it down
  point(p) { if (!p) { if (reach?.point) reach.on = false; return; } if (ctNow()?.part !== 'away') return; if (reach?.point) Object.assign(reach, {at:p, on:true, D:null}); else reach = {t:0, at:p, point:true, on:true, lv:0}; },
  // a point of the drawing his eyes follow (the typing), or null
  lookAt(p) { CT.look = p; },
  // where a message he throws flies off to, up into the space, in the drawing's -1..1; flash(): he is glad it went
  sendTo() { return ctNow()?.part === 'away' ? pick([.45, .95], [.75, .9]) : null; },
  flash() { boy?.feel('happy', 2.5); },
  // where the about part is: null, or {part: 'in', 'away' or 'back', k: seconds into that part}
  about() { const A = away(now); return A && {part:A.part, k:A.k}; },
  // back to the first frame of the entrance, after the breathing and the hair have settled
  open() { Object.assign(WK, {k:0, peek:0, peekTo:0, cx:0, sx:0, fk:0, faceTo:0, t0:1e12, b0:1e12, qs:1e12, s:null}); Object.assign(CT, {t0:1e12, back:1e12, look:null, ph:0, glow:0}); Object.assign(PL, PL0); reach = null; bagOpen(null); for (const c of BAG.cards) c.t = 0; stage.clear(); seed = 7; setup(); fresh(); now = -INTRO-2; for (let i = 0; i < 48; i++) frame(1/24, false); now = -INTRO; boy.g.updateWorldMatrix(true, true); rest = head().y; },
  // one frame further; with blur > 1 the result is several pictures spread over half a frame, to be averaged
  next(draw = true, blur = 1) { const out = [], dt = 1/24; if (blur > 1 && draw) { frame(dt/2, false); for (let i = 0; i < blur; i++) { frame(dt/2/blur, true); out.push(R.domElement.toDataURL('image/jpeg', .94)); } return out; } frame(dt/2, false); frame(dt/2, draw); return draw ? [R.domElement.toDataURL('image/jpeg', .94)] : out; },
};
