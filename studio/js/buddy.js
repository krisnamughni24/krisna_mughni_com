// Kokoro.AI avatar for this site: loads a VRM and gives it Kokoro's layered body language,
// expressions and lip-sync, plus a run cycle for travelling between scenes.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {VRMLoaderPlugin, VRMUtils} from '@pixiv/three-vrm';

const KEYS = ['hips.y','hips.z','spine.x','spine.y','spine.z','chest.x','chest.y','chest.z','neck.x','neck.y','neck.z','head.x','head.y','head.z','eyeX','eyeY'];
for (const s of ['L','R']) for (const k of ['sh','down','fwd','tw','el','hx','hz','curl']) KEYS.push(s+'.'+k);
const FINGERS = {Index:.8, Middle:1, Ring:1.1, Little:1.25}, TAU2 = Math.PI*2;
const arm = (P, s, o, w) => { for (const k in o) P[s+'.'+k] += (o[k]-P[s+'.'+k])*w; };
const both = (P, o, w) => { arm(P, 'L', o, w); arm(P, 'R', o, w); };

// fn(P, p, w, t, boy): p = progress 0..1, w = blend weight, t = seconds since the gesture began
export const GESTURES = {
  wave: {dur:2.8, fn(P, p, w, t) { arm(P, 'R', {down:.05, fwd:.2, tw:-1.45, el:1.6, curl:.25, hx:0}, w); P['R.hz'] += Math.sin(t*11)*.45*w; P['R.el'] += Math.sin(t*11)*.12*w; P['head.z'] += .12*w; P['spine.z'] += .05*w; }},
  nod: {dur:1.5, fn(P, p, w) { const k = Math.abs(Math.sin(p*Math.PI*3)); P['head.x'] += k*.22*w; P['neck.x'] += k*.06*w; }},
  tilt: {dur:2.2, fn(P, p, w) { P['head.z'] += .24*w; P['neck.z'] += .06*w; P['spine.z'] += .03*w; }},
  think: {dur:3.2, fn(P, p, w, t) { arm(P, 'R', {down:1.18, fwd:.8, tw:.35, el:2.3, hx:.35, hz:-.2, curl:1.5}, w); arm(P, 'L', {down:1.25, fwd:.45, tw:.9, el:1.65, curl:1.2}, w); P['head.z'] += .12*w; P['head.x'] -= .1*w; P['head.y'] += .08*w; P.eyeY += .6*w; P.eyeX += .4*w; }},
  cheer: {dur:2.2, fn(P, p, w, t) { const k = Math.abs(Math.sin(t*7))*.35; both(P, {down:1.2, fwd:.5, tw:.05, el:1.5+k, curl:2.1, hx:.1}, w); P['head.x'] -= Math.abs(Math.sin(t*7))*.05*w; P['chest.x'] -= .05*w; }},
  heart: {dur:2.8, fn(P, p, w) { arm(P, 'L', {down:1.2, fwd:.45, tw:.6, el:2.05, hx:.2, curl:.6}, w); arm(P, 'R', {down:1.2, fwd:.4, tw:.55, el:1.95, hx:.2, curl:.6}, w); P['head.z'] += .1*w; P['head.x'] += .08*w; }},
  welcome: {dur:2.8, fn(P, p, w) { both(P, {down:.75, fwd:.4, tw:-.9, el:.35, hx:-.25, curl:.4}, w); P['chest.x'] -= .05*w; P['head.x'] -= .05*w; }},
  bow: {dur:2.4, fn(P, p, w) { const k = Math.sin(Math.min(1, p*1.6)*Math.PI); P['spine.x'] += .35*k*w; P['chest.x'] += .1*k*w; P['head.x'] += .15*k*w; both(P, {down:1.25, fwd:.35, tw:.7, el:.7, curl:.9}, w); }},
  shock: {dur:1.8, fn(P, p, w) { both(P, {down:1.15, fwd:.65, tw:.3, el:1.8, hx:-.4, curl:.3, sh:.12}, w); P['spine.x'] -= .08*w; P['head.x'] -= .08*w; }},
  open: {dur:2.4, fn(P, p, w) { both(P, {down:.18, fwd:-.12, tw:-.5, el:.22, hx:-.2, curl:.15, sh:.05}, w); P['chest.x'] -= .14*w; P['head.x'] -= .1*w; }},
  curl: {dur:1.6, fn(P, p, w) { both(P, {down:1.05, fwd:.95, tw:.35, el:2.05, hx:.2, curl:1.8, sh:.04}, w); P['spine.x'] += .16*w; P['chest.x'] += .1*w; P['head.x'] -= .08*w; }},
  // a quick salute: the right hand up beside his head (in front of it, so the big head does not hide it), held a moment, then flicked up and out
  salute: {dur:1.3, fn(P, p, w) { const f = Math.min(1, Math.max(0, (p-.5)/.25)), e = f*f*(3-2*f); arm(P, 'R', {down:-.5-.25*e, fwd:.75-.3*e, tw:-1.2+.35*e, el:1.85-1.1*e, hx:.3-.25*e, hz:-.15, curl:.12}, w); P['head.z'] -= .06*w; P['head.x'] -= .04*w; P['chest.x'] -= .04*w; }},
  point: {dur:3.2, fn(P, p, w, t) { arm(P, 'L', {down:.12, fwd:.35, tw:-.2, el:.12, hx:0, hz:0, curl:.35}, w); P['head.y'] += .32*w; P['spine.y'] += .1*w; P['L.hz'] += Math.sin(t*5)*.06*w; }},
};
// both hands around something small in front of the chest
const HOLD = {down:1.2, fwd:.6, tw:.25, el:1.5, hx:.05, hz:.1, curl:.5, sh:.03};
const EXPR = {happy:.7, sad:.75, surprised:.7, relaxed:.75, angry:.7};
// falling: arms up and out, as if the air streams past
const FALLING = {down:-.55, fwd:.3, tw:-.3, el:.65, hx:-.2, hz:.1, curl:.45, sh:.08};
// steady in free fall, like a skydiver: arms out with the elbows bent, legs bent behind
const BOX = {down:.08, fwd:.25, tw:-1.1, el:1.25, hx:-.15, hz:0, curl:.35, sh:.05};
// thrown back by the blast: arms flung up in front of him, legs swung up
const BLOWN = {down:-.35, fwd:1.05, tw:-.25, el:.55, hx:-.25, hz:.1, curl:.25, sh:.1};
// reaching back up with the left hand
const REACH = {down:-1.15, fwd:.55, tw:-.3, el:.25, hx:-.1, hz:0, curl:.2};
// one breaststroke in empty space, in parts of a stroke: glide with the arms ahead, sweep out, pull in, hands to the chest, reach ahead again
const STROKE = [[0, {down:-1.35, fwd:.15, tw:-.2, el:.12, hx:0, hz:0, curl:.3}], [.3, {down:-1.35, fwd:.15, tw:-.2, el:.12, hx:0, hz:0, curl:.3}], [.48, {down:-.55, fwd:.3, tw:-.5, el:.25, hx:-.15, hz:.1, curl:.35}],
  [.62, {down:.35, fwd:.85, tw:.2, el:1.5, hx:.1, hz:.1, curl:.5}], [.78, {down:.95, fwd:1.25, tw:.35, el:2.05, hx:.15, hz:.05, curl:.6}], [.92, {down:-.4, fwd:1.1, tw:.05, el:.9, hx:0, hz:0, curl:.4}], [1, {down:-1.35, fwd:.15, tw:-.2, el:.12, hx:0, hz:0, curl:.3}]];
const stroke = ph => { ph = (ph%1+1)%1; let i = 0; while (ph > STROKE[i+1][0]) i++; const [a, A] = STROKE[i], [b, B] = STROKE[i+1], k = (ph-a)/(b-a), e = k*k*(3-2*k), o = {}; for (const q in A) o[q] = A[q]+(B[q]-A[q])*e; return o; };

// bytes: the file's own size, for the progress when the server compresses it and sends no usable length
export async function loadBuddy(url, boy, onProgress = () => {}, bytes = 0) {
  const res = await fetch(url); if (!res.ok) throw new Error('avatar '+res.status);
  const total = (!res.headers.get('content-encoding') && +res.headers.get('content-length')) || bytes; let buf;
  if (res.body && total) { const rd = res.body.getReader(), parts = []; let got = 0; for (;;) { const {done, value} = await rd.read(); if (done) break; parts.push(value); got += value.length; onProgress(Math.min(1, got/total)); } const out = new Uint8Array(got); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } buf = out.buffer; } else buf = await res.arrayBuffer();
  // pictures inside the file are read as plain images: the default reader fetches blob: addresses, which pages with a strict content policy refuse
  const loader = new GLTFLoader(); loader.register(p => { p.textureLoader = new T.TextureLoader(p.options.manager); return {name:'plain_images'}; }); loader.register(p => new VRMLoaderPlugin(p));
  const gltf = await loader.parseAsync(buf, ''), vrm = gltf.userData.vrm; if (!vrm) throw new Error('not a VRM');
  VRMUtils.removeUnnecessaryVertices(gltf.scene); VRMUtils.combineSkeletons?.(gltf.scene); VRMUtils.rotateVRM0(vrm);
  return new Buddy(vrm, boy);
}

export class Buddy {
  constructor(vrm, boy) {
    this.vrm = vrm; this.boy = boy; this.v0 = vrm.meta?.metaVersion === '0'; this.g = new T.Group(); this.g.add(vrm.scene);
    vrm.scene.traverse(o => { o.frustumCulled = false; if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; o.raycast = () => {}; for (const m of [].concat(o.material)) if (m.isMToonMaterial && !m.userData.dim) { m.userData.dim = 1; if (m.isOutline && /hair/i.test(m.name)) m.visible = false; m.color?.multiplyScalar(.5); m.shadeColorFactor?.multiplyScalar(.5); } } });
    this.look = new T.Object3D(); this.look.position.set(0, 1, 6); this.g.add(this.look); if (vrm.lookAt) vrm.lookAt.target = this.look;
    this.cur = {}; this.ready = false; this.t = Math.random()*9; this.ex = {}; this.mood = 'relaxed'; this.moodUntil = 0; this.blink = 0; this.nextBlink = 2; this.sayEnd = 0; this.text = ''; this.speakW = 0; this.beat = {L:0, R:0, twL:0, twR:0, next:0}; this.glance = {x:0, y:0, until:0, next:4}; this.run = 0; this.phase = 0; this.ges = null;
    this._e = new T.Euler(); this._q = new T.Quaternion(); this.qa = new T.Quaternion(); this.qb = new T.Quaternion(); this.qc = new T.Quaternion(); this.X = new T.Vector3(1,0,0); this.Z = new T.Vector3(0,0,1);
    vrm.update(0); const b = new T.Box3().setFromObject(vrm.scene); this.h = b.max.y-Math.max(0, b.min.y); 
    // skinned meshes are slow to ray-test, so taps go to a simple capsule instead
    const hit = new T.Mesh(new T.CapsuleGeometry(this.h*.24, this.h*.5, 4, 10)); hit.visible = false; hit.position.y = this.h*.5; this.g.add(hit);
  }
  bone(n) { return this.vrm.humanoid.getNormalizedBoneNode(n); }
  rot(n, x, y, z) { const b = this.bone(n); if (!b) return; if (this.v0) { this._q.setFromEuler(this._e.set(x, y, z)); this._q.x *= -1; this._q.z *= -1; b.quaternion.copy(this._q); } else b.rotation.set(x, y, z); }
  gesture(name) { if (GESTURES[name]) this.ges = {name, start:this.t}; }
  feel(mood, sec = 5) { this.mood = mood; this.moodUntil = this.t+sec; }
  say(text, sec) { this.text = text; this.sayStart = this.t; this.sayEnd = this.t+(sec ?? Math.min(9, .6+text.length*.058)); }
  hush() { this.sayEnd = 0; }
  // in: px, py = pointer -1..1; run = -1..1 travel speed; sleep, sit = 0..1; lids = 1 closes the eyes
  // weightless: air = 0..1 lets arms and legs hang loose, tuck = 0..1 curls him up, hold = 0..1 cups his hands before his chest, sway = phase of the slow drift
  // see my work: touch = 0..1 reaches out with one arm along aim (below)
  // about part: blown = 0..1 throws him on his back, arms and legs up, shock = 0..1 startles him, look = 0..1 twists him round to look back, reach = 0..1 reaches up with the left hand, box = 0..1 steadies him spread out; fall = 0..1 raises the arms as he falls, swim = 0..1 swims, stroke = how many strokes so far, gaze lifts (below 0) or lowers the head
  update(dt, {px = 0, py = 0, run = 0, still = false, sleep = 0, sit = 0, lids = 0, air = 0, tuck = 0, hold = 0, sway = 0, fall = 0, blown = 0, box = 0, look = 0, reach = 0, shock = 0, swim = 0, stroke: at = 0, gaze = 0, idle = 1, clock, touch = 0, aim = null} = {}) {
    this.t += dt; const t = this.t, tc = clock ?? t, P = {}, boy = this.boy, talking = t < this.sayEnd; for (const k of KEYS) P[k] = 0;
    for (const s of ['L','R']) Object.assign(P, {[s+'.down']:1.22, [s+'.fwd']:.14, [s+'.el']:.3, [s+'.hx']:.05, [s+'.hz']:.12, [s+'.curl']:1, [s+'.sh']:-.04});
    // idle
    // idle = 0..1 lets the about part leave out this slow life, so that its motion depends on its own clock only (`clock`, in seconds)
    const br = Math.sin(t*1.7)*idle, ws = Math.sin(t*.42)*idle, G = this.glance; P['hips.z'] += ws*.018; P['spine.z'] -= ws*.03; P['chest.z'] -= ws*.012; P['hips.y'] += Math.sin(t*.23)*.03*idle; P['head.z'] += (ws*.02+Math.sin(t*.6)*.015*idle)*(boy ? .6 : 1.15); P['spine.x'] += br*.012; P['chest.x'] += br*.018; for (const s of ['L','R']) { P[s+'.sh'] += br*.012; P[s+'.down'] -= br*.015; }
    G.next -= dt; if (G.next <= 0) { G.y = (Math.random() < .5 ? -1 : 1)*(.15+Math.random()*.2); G.x = (Math.random()-.5)*.16; G.until = t+.8+Math.random()*1.2; G.next = 5+Math.random()*6; } if (t < G.until && !talking && !this.ges) { P['head.y'] += G.y; P['neck.y'] += G.y*.4; P['head.x'] += G.x; P.eyeX += G.y*1.4; }
    P['head.x'] -= py*.12; P['head.y'] += px*.3; P['neck.y'] += px*.14;
    // talk
    this.speakW += ((talking ? 1 : 0)-this.speakW)*Math.min(1, dt*3); const w = this.speakW*(this.ges ? .25 : 1), B = this.beat; if (w > .01) { B.next -= dt; if (B.next <= 0) { const r = Math.random(); B.L = r < .4 || r > .8 ? .4+Math.random()*.7 : .05; B.R = r >= .4 ? .4+Math.random()*.7 : .05; B.twL = Math.random()*.5; B.twR = Math.random()*.5; B.next = .7+Math.random()*1.2; } for (const s of ['L','R']) { const a = B[s]*w; P[s+'.el'] += a*1.1; P[s+'.fwd'] += a*.35; P[s+'.down'] -= a*.12; P[s+'.tw'] -= B['tw'+s]*w; P[s+'.curl'] -= a*.45; P[s+'.hx'] -= a*.25; } P['head.x'] += Math.sin(t*5.3)*.035*w; P['head.z'] += Math.sin(t*1.9)*.05*w; P['spine.y'] += Math.sin(t*1.2)*.05*w; }
    // weightless
    if (air > .01) { both(P, {down:.98, fwd:.12, tw:-.12, el:.46, hx:-.12, curl:.4}, air); P['L.down'] += Math.sin(sway)*.07*air; P['R.down'] += Math.sin(sway+1.9)*.07*air; P['L.fwd'] += Math.sin(sway+.8)*.08*air; P['R.fwd'] += Math.sin(sway+2.9)*.08*air; }
    if (tuck > .01) { P['spine.x'] += .3*tuck; P['chest.x'] += .1*tuck; P['neck.x'] += .06*tuck; }
    if (hold > .01) both(P, HOLD, hold);
    if (fall > .01) { both(P, FALLING, fall); P['L.down'] += Math.sin(tc*6.3)*.06*fall; P['R.down'] += Math.sin(tc*5.7+1)*.06*fall; P['L.el'] += Math.sin(tc*4.1)*.1*fall; P['R.el'] += Math.sin(tc*4.6+2)*.1*fall; P['spine.x'] -= .08*fall; }
    if (blown > .01) { both(P, BLOWN, blown); P['L.down'] += Math.sin(tc*7.1)*.09*blown; P['R.down'] += Math.sin(tc*6.4+1.3)*.09*blown; P['L.fwd'] += Math.sin(tc*5.3+.4)*.07*blown; P['R.fwd'] += Math.sin(tc*5.9+2)*.07*blown; P['spine.x'] -= .12*blown; P['chest.x'] -= .08*blown; P['neck.x'] += .1*blown; }
    if (shock > .01) { for (const s of ['L','R']) { P[s+'.sh'] += .16*shock; P[s+'.el'] += .35*shock; P[s+'.curl'] -= .3*shock; } P['chest.x'] -= .1*shock; P['neck.x'] -= .08*shock; }
    if (box > .01) { both(P, BOX, box); P['spine.x'] -= .14*box; P['chest.x'] -= .06*box; }
    if (reach > .01) arm(P, 'L', REACH, reach);
    // touch = 0..1 stretches one arm out to touch something, aim = {side: 'L' or 'R', down, fwd: the arm's angles below the shoulder and forward, turn: how far the chest turns with it}
    if (touch > .01 && aim) { arm(P, aim.side, {sh:.1, down:aim.down, fwd:aim.fwd, tw:-.3, el:.16, hx:-.32, hz:0, curl:.26}, touch); P['chest.y'] += aim.turn*.35*touch; P['spine.y'] += aim.turn*.2*touch; P['spine.x'] += .06*touch; }
    if (look > .01) { P['head.y'] += .8*look; P['neck.y'] += .35*look; P['chest.y'] += .3*look; P['spine.y'] += .2*look; P['head.z'] += .15*look; P.eyeX += 1.2*look; }
    if (swim > .01) { both(P, stroke(at), swim); P['spine.x'] -= .1*swim; P['chest.x'] -= .06*swim; }
    P['head.x'] += gaze; P['neck.x'] += gaze*.4;
    // gesture
    if (this.ges) { const d = GESTURES[this.ges.name], tt = t-this.ges.start, p = tt/d.dur; if (p >= 1) this.ges = null; else d.fn(P, p, Math.max(0, Math.min(1, tt/.35, (1-p)*d.dur/.45)), tt, boy); }
    // run cycle
    this.run = still ? run : this.run+(run-this.run)*Math.min(1, dt*9); if (still) this.phase = 1.1; const r = Math.min(1, Math.abs(this.run)); this.phase += dt*(6+11*r)*Math.sign(r); const sw = Math.sin(this.phase);
    if (r > .02) { arm(P, 'L', {down:1.12, fwd:sw*.95, tw:.25, el:1.45, curl:1.8, hx:0}, r); arm(P, 'R', {down:1.12, fwd:-sw*.95, tw:.25, el:1.45, curl:1.8, hx:0}, r); P['spine.x'] += .2*r; P['head.x'] -= .12*r; P['hips.y'] += sw*.14*r; P['chest.y'] -= sw*.2*r; }
    if (sit > .01) { both(P, {down:1.1, fwd:.55, tw:.25, el:.85, curl:1.1}, this.ges ? 0 : sit*.9); P['spine.x'] += .06*sit; }
    if (sleep > .01) { for (const k of KEYS) P[k] *= 1-sleep; both(P, {down:1.36, fwd:.12, tw:0, el:.12, hx:0, hz:.05, curl:.7}, sleep); P['head.x'] += .27*sleep; P['neck.x'] += .1*sleep; P['chest.x'] += .05*sleep; P['spine.x'] += .07*sleep; P['head.z'] += .2*sleep; }
    const C = this.cur; for (const k of KEYS) C[k] = this.ready && !still ? C[k]+(P[k]-C[k])*(1-Math.exp(-dt*(r > .1 ? 22 : /^(head|neck)/.test(k) ? 14 : /\.(hz|hx|curl)$/.test(k) ? 16 : 8))) : P[k]; this.ready = true;
    // apply
    this.rot('hips', 0, C['hips.y'], C['hips.z']); for (const q of ['spine','chest','neck','head']) this.rot(q, C[q+'.x'], C[q+'.y'], C[q+'.z']);
    for (const [n, k] of [['left',1],['right',-1]]) { const u = sw*k; const f = air*(1-tuck), q = k > 0 ? sway : sway+2.4, kick = TAU2*at*2+(k > 0 ? 0 : Math.PI); let thigh = f*((k > 0 ? 1.15 : .25)+Math.sin(q)*.1)+tuck*(k > 0 ? 1.95 : 1.75), knee = f*((k > 0 ? 1.55 : .95)+Math.sin(q+.7)*.14)+tuck*(k > 0 ? 2.05 : 2.2);
      thigh += (((k > 0 ? .55 : .2)+Math.sin(tc*3.1+k)*.08)-thigh)*fall; knee += (((k > 0 ? 1 : .55)+Math.sin(tc*2.7+k)*.1)-knee)*fall; thigh += ((k > 0 ? 1.2 : .95)+Math.sin(tc*2.9+k)*.08-thigh)*blown; knee += ((k > 0 ? 1.2 : 1.5)+Math.sin(tc*3.3+k)*.08-knee)*blown; thigh += ((.12+Math.sin(kick)*.22)-thigh)*swim; knee += ((.3+Math.max(0, Math.sin(kick+.6))*.4)-knee)*swim; thigh += ((k > 0 ? .3 : .22)+Math.sin(tc*2.3+k)*.05-thigh)*box; knee += ((k > 0 ? 1.35 : 1.2)-knee)*box; this.rot(n+'UpperLeg', (-u*.95-.25)*r-1.42*sit-thigh, 0, -C['hips.z']+k*(.1*sit+.1*f+.06*tuck+.32*box)); this.rot(n+'LowerLeg', (Math.max(0, -Math.cos(this.phase)*k)*1.5+.3)*r+1.15*sit+knee, 0, 0); this.rot(n+'Foot', .2*r+f*.6+tuck*.5+swim*.35, 0, 0); }
    this.vrm.scene.position.y = Math.abs(Math.cos(this.phase))*.09*r*this.h-sit*this.h*.2;
    for (const s of ['L','R']) { const k = s === 'L' ? 1 : -1, n = s === 'L' ? 'left' : 'right', c = q => C[s+'.'+q]; this.rot(n+'Shoulder', 0, 0, k*c('sh')); const up = this.bone(n+'UpperArm'); if (up) { this.qa.setFromAxisAngle(this.X, -c('fwd')); this.qb.setFromAxisAngle(this.Z, -k*c('down')); this.qc.setFromAxisAngle(this.X, c('tw')); up.quaternion.copy(this.qa).multiply(this.qb).multiply(this.qc); if (this.v0) { up.quaternion.x *= -1; up.quaternion.z *= -1; } }
      this.rot(n+'LowerArm', 0, -k*c('el'), 0); this.rot(n+'Hand', c('hx'), -k*.05, -k*c('hz')); const cl = Math.max(0, c('curl')); for (const f in FINGERS) [.22,.42,.32].forEach((a, i) => this.rot(n+f+['Proximal','Intermediate','Distal'][i], 0, 0, -k*Math.min(1.5, a*FINGERS[f]*cl))); const tc = Math.min(1.6, .6+cl*.4); this.rot(n+'ThumbMetacarpal', 0, k*.25*tc, k*.1); this.rot(n+'ThumbProximal', 0, k*.2*tc, 0); this.rot(n+'ThumbDistal', 0, k*.25*tc, 0); }
    this.look.position.set(px*2.2+C.eyeX*1.4, this.h*.72+py*1.2+C.eyeY*1.2, 6);
    // face
    const em = this.vrm.expressionManager, E = this.ex, set = (k, v, q) => { E[k] = still ? v : (E[k] || 0)+(v-(E[k] || 0))*Math.min(1, dt*q); em.setValue(k, E[k]); }; if (em) {
      const mood = sleep > .5 ? 'none' : t < this.moodUntil ? this.mood : 'relaxed', tg = {happy:0, sad:0, surprised:0, angry:0, relaxed:0}; tg[mood] = t < this.moodUntil ? EXPR[mood] || 0 : .25; if (talking && tg.happy) { tg.relaxed = tg.happy*.55; tg.happy *= .4; } for (const k in tg) set(k, tg[k], 6);
      this.nextBlink -= dt; if (this.nextBlink <= 0) { this.blink = 1; this.nextBlink = 2+Math.random()*3.5; } this.blink = Math.max(0, this.blink-dt*7); em.setValue('blink', sleep > .5 ? 1 : E.happy > .5 || E.relaxed > .5 ? 0 : Math.max(lids, Math.sin(this.blink*Math.PI)));
      const m = {aa:0, ih:0, ou:0, ee:0, oh:0}; if (talking) { const i = Math.floor((t-this.sayStart)/.058), ch = (this.text.slice(i, i+3).match(/[aiueo]/i) || [''])[0].toLowerCase(), v = {a:'aa', i:'ih', u:'ou', e:'ee', o:'oh'}[ch]; if (v) m[v] = .62+.2*Math.sin(t*23); } for (const k in m) set(k, m[k], 18); }
    this.vrm.update(still ? .016 : dt);
  }
  headTop(v) { return this.bone('head').getWorldPosition(v); }
}
