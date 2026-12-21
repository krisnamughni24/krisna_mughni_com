// The film. Every entry in SHOTS is one swipe: where the camera goes, where everyone stands,
// what happens and when. Subtitles and titles live in index.html, in the same order.
import * as T from 'three';
import {NEON, scoped, scopes, heartGeo, neonMat} from './world.js';

export const SP = 20; // distance between stations
const bars = [.9,1.35,1.15,1.95,2.55,3.3];

// k = Krisna, i = Irelin, d = the robot mouse-deer: [x, y, z, height, turn], local to the station; or (t) => that
// cam / from: need = [width, height] that must fit, y, el = tilt, az = orbit, cx = sideways, f = forward; the camera moves from -> cam over push seconds
// on: second at which the station wakes; go: where the heart flies, at goAt, returning at back; ev: [second, action, ...]
export const SHOTS = [
  // the opening portrait, played as a loop before the story starts
  {id:'awal', st:0, on:0, full:1, bg:['#D9A67A','#120D18'], lum:.9, cam:{need:[6.2,4.5], y:4.15, el:.0, az:.0, cx:5.2, f:1.4}, port:{need:[3.9,6.9], y:3.35}, look:[.35,.05],
    k:[5.2,0,1.4,5.8,-.42], i:[20,.47,.35,3.95,.2], d:[-9,0,-3,1,0], lamp:[8.6,5.2,4.6]},
  {id:'hati', st:0, on:0, dur:7, bg:['#D9A077','#1A1220'], lum:.8, cam:{need:[8.6,6.6], y:3.0, el:.07, az:-.2, cx:6.6, f:1.4}, from:{need:[2.7,2.1], y:.62, el:.14, az:-.05, cx:7.2, f:3.0}, hold:2.2, push:2.6, heart:[7.2,.42,3.0], lift:3.4,
    k:[5.0,0,1.7,5.8,.85], i:[20,.47,.35,3.95,.2], d:[10.7,0,.3,1.45,3.5], ev:[[2.6,'k','bow'],[3.4,'beat'],[4.6,'k','heart']]},
  {id:'bengkel', st:1, dur:5, bg:['#A98C86','#120E1C'], lum:.62, cam:{need:[9.2,6.8], cx:-.9}, from:{need:[11.5,8.4], cx:-1.6}, push:4,
    k:[-3.15,0,3.2,3.7,1.0], i:[0,.47,.35,3.95,.2], d:[-4.9,0,2.6,.95,-.1], ev:[[1.2,'k','think']]},
  {id:'kokoro-ai', st:1, on:1.25, dur:7.5, bg:['#E2B0A8','#24102B'], lum:1, cam:{need:[9.2,6.8], cx:-.9}, from:{need:[4.6,3.6], y:3.0, cx:0, el:.06}, hold:2.6, push:2.2, go:[0,1.8,1.15], goAt:.35, back:2.9, irisAt:1.25,
    k:[-3.15,0,3.2,3.7,1.0], i:[0,.47,.35,3.95,.2], d:[-4.9,0,2.6,.95,-.1], ev:[[1.25,'pulse',[0,.6,.6],NEON.pink,11],[1.3,'wake'],[1.5,'im','surprised'],[2.4,'i','wave'],[2.4,'im','happy'],[3.2,'k','cheer'],[3.2,'km','happy']]},
  {id:'panggung', st:2, dur:4.5, bg:['#AF8569','#150C10'], lum:.6, cam:{need:[10,6.6], cx:-1.1}, from:{need:[8,5.4], cx:-1.8}, push:4,
    k:[-3.6,0,2.8,3.1,.9], i:[-5.3,0,2.0,3.0,.9], d:[4.0,0,2.6,.75,3.4], ev:[[1,'i','tilt'],[1.6,'k','think']]},
  {id:'nusantara-opera', st:2, on:1.0, dur:8.5, bg:['#E8AD7E','#2B1412'], lum:1.02, cam:{need:[10,6.6], cx:-1.1}, from:{need:[6.4,4.6], y:2.0, cx:0}, hold:2.8, push:2, go:[0,1.5,1.9], goAt:.3, back:3.2,
    k:[-3.6,0,2.8,3.1,.9], i:[-5.3,0,2.0,3.0,.9], d:[4.0,0,2.6,.75,3.4], ev:[[1.0,'pulse',[0,.8,1.2],NEON.amber,9],[1.0,'wake'],[1.25,'hit',0],[1.7,'hit',1],[2.15,'hit',2],[2.6,'hit',3],[3.4,'k','cheer'],[3.6,'i','heart'],[4.4,'hit',0],[4.4,'hit',2],[5.6,'hit',1],[5.6,'hit',3]]},
  {id:'nusantara-music', st:3, on:1.35, dur:7, bg:['#E4C680','#221A10'], lum:1, cam:{need:[10.4,6.4], y:2.3, cx:-.8}, from:{need:[5.4,4.2], y:2.5, cx:.4, el:.16}, hold:2.4, push:2.2,
    k:[-3.3,0,3.7,3.2,.9], i:[-5.2,0,2.7,3.1,.9], d:[4.9,0,2.4,.8,3.6], ev:[[.85,'strike'],[1.35,'pulse',[0,1.9,-2],NEON.amber,26],[1.35,'shake',.16],[2.0,'k','cheer'],...[0,2,4,6,8,9,7,5].map((n, q) => [2.5+q*.26,'bonang',n])]},
  {id:'gelap', st:3, on:0, dim:.22, dur:6, bg:['#7E4B3E','#200A0F'], lum:.42, cam:{need:[13,8.4], y:3.7, el:.03, az:.1, cx:0, f:-2}, from:{need:[9.6,6], y:2.3, el:.12, az:.2, cx:-.5}, push:3.2, shake:.02,
    swarm:{c:[0,4.3,-8.5], s:[7.5,2.7,2.2], n:1}, k:[-3.0,0,3.4,3.2,2.75], i:[-4.7,0,2.7,3.1,2.6], d:[4.6,0,2.4,.8,1.9], ev:[[.5,'growl'],[1.5,'k','shock'],[1.7,'i','shock'],[1.5,'km','surprised'],[1.7,'im','surprised']]},
  {id:'kejar', st:4, dur:4, bg:['#A0593F','#230B0E'], lum:.6, cam:{need:[11.5,6.2], y:2.0, el:.14, az:.22, cx:-2.6, f:2}, from:{need:[11.5,6.2], y:2.0, el:.14, az:.3, cx:-5.2, f:2}, push:3.4, shake:.05, port:{need:[8.6,6], cx:-3.6}, portFrom:{need:[8.6,6], cx:-5.6},
    swarm:{c:[-10,3.4,3], s:[3.2,2.1,3.2], n:1, then:[.8,{c:[-8.3,3.3,3]}]}, k:t => [-6.2+Math.min(3.6,t)*1.15,0,5.2,2.5,1.35], i:t => [-7.7+Math.min(3.6,t)*1.15,0,4.6,2.4,1.35], d:t => [-4.3+Math.min(3.6,t)*1.15,0,5.0,.6,0], rush:1, ev:[[.2,'km','surprised'],[.2,'im','surprised'],[.3,'growl']]},
  {id:'stronghold', st:4, on:1.0, dur:7.5, bg:['#BFC4A8','#0C2028'], lum:.95, cam:{need:[12.6,8.6], y:2.3, el:.3, az:.5}, from:{need:[7,5], y:1.6, el:.2, az:.4, f:2.4}, hold:2.0, push:2.4, go:[0,3.6,.6], goAt:.15, back:3.4, lamp:[1.5,4.4,7],
    swarm:{c:[-1,3.4,0], s:[7,3.2,7], n:1, hole:6.0, then:[3.4,{n:0, s:[13,6,13]}]}, k:[-1.1,0,4.1,1.95,.1], i:[.15,0,4.3,1.9,.4], d:[1.35,0,3.95,.46,-.4], ev:[[1.0,'pulse',[0,.5,0],NEON.cyan,12],[1.0,'wake'],[1.5,'shake',.12],[2.0,'shake',.09],[2.5,'shake',.07],[3.0,'k','cheer'],[3.2,'i','cheer'],[3,'km','happy']]},
  {id:'natuna', st:5, on:0, dur:8, bg:['#9CCBC9','#06202B'], lum:1, cam:{need:[14,7.6], y:2.6, el:.13, az:.08, cx:-1.8}, from:{need:[6.6,4.4], y:1.9, el:.08, az:.3, cx:-7.0, f:3.4}, hold:1.6, push:4.5, port:{need:[11.4,7.4], cx:-1.4},
    sail:t => [-7.4+3.6*(1-Math.exp(-t*.32)), .62, 3.6], k:[.85,1.12,.12,1.75,.75], i:[-.75,1.12,.12,1.7,.75], d:[1.6,1.02,.05,.34,0], ev:[[1.5,'i','heart'],[4,'k','point']]},
  {id:'pocong', st:6, on:1.7, dur:5, bg:['#9A6446','#120A0C'], lum:.5, cam:{need:[10.4,6.8], cx:-1.4}, from:{need:[7,5], y:2.0, cx:-2.2}, hold:.4, push:1.5, dim:.55,
    k:[-3.3,0,3.1,3.1,.9], i:[-5.1,0,2.7,3.0,.9], d:[-6.5,0,3.3,.7,-.1], ev:[[1.7,'boo'],[1.75,'k','shock'],[1.8,'i','shock'],[1.7,'km','surprised'],[1.7,'im','surprised'],[1.75,'shake',.1]]},
  {id:'laga-klenik', st:6, on:0, dur:7.5, bg:['#E09A60','#241010'], lum:1, cam:{need:[11,7.2], y:2.9, cx:-1.4}, from:{need:[12,8], y:3.2, cx:-1.4}, push:3,
    swarm:{c:[-3.2,5.4,.6], s:[5.6,1.6,2.4], n:1, then:[2.1,{n:0, s:[14,7,7], c:[-6,8,-4]}]}, k:[-3.3,0,3.1,3.1,.9], i:[-5.1,0,2.7,3.0,.9], d:[-6.5,0,3.3,.7,-.1], ev:[[.3,'growl'],[1.3,'hit',1],[1.5,'hit',2],[1.7,'hit',3],[2.1,'pulse',[0,1,.6],NEON.cyan,18],[2.1,'shake',.12],[2.8,'k','cheer'],[3.0,'i','cheer'],[2.8,'km','happy'],[3,'im','happy']]},
  {id:'mba-lab', st:7, on:.4, dur:7.5, bg:['#C6C4BA','#0F1826'], lum:1, cam:{need:[9.6,8.2], y:3.5, cx:-.8}, from:{need:[7.4,5.4], y:1.9, cx:-1.8}, hold:.8, push:3.2,
    k:t => { const q = (t-.9)/.45, n = Math.floor(q); if (q < 0) return [-3.4,0,2.0,2.3,1.1]; const top = m => m < 0 ? [-3.4,0,2.0] : [-2.05+Math.min(5,m)*.8, bars[Math.min(5,m)]+.36, .1]; if (n >= 6) return [...top(5),2.3,.2]; const a = top(n-1), b = top(n), u = q-n, e = u*u*(3-2*u); return [a[0]+(b[0]-a[0])*e, a[1]+(b[1]-a[1])*e+Math.sin(u*Math.PI)*.55, a[2]+(b[2]-a[2])*e, 2.3, 1.1]; },
    i:[-3.9,0,2.6,2.6,.9], d:[-5.1,0,2.9,.62,-.1], ev:[...bars.map((_, n) => [.95+n*.45,'gong',n+2]),[3.9,'k','cheer'],[4.1,'i','cheer'],[3.9,'km','happy']]},
  {id:'mba-draw', st:8, on:.6, dur:7, bg:['#CDB0B8','#1F1026'], lum:1, cam:{need:[10.8,6.8], y:2.7, cx:-1.4}, from:{need:[7.4,5.2], y:2.2, cx:-1.8}, push:4,
    k:[-3.4,0,2.9,3.1,.9], i:[-5.2,0,2.6,3.0,.9], d:[-6.6,0,3.3,.7,-.1], ev:[[.5,'k','point'],[3.4,'i','nod'],[2,'chirp'],[3.8,'k','think']]},
  {id:'perkembangan-ai', st:9, on:.5, dur:8, bg:['#D6CDB8','#12151C'], lum:1, cam:{need:[9.6,8.6], y:3.3, cx:-.9}, from:{need:[6,4.4], y:1.7, cx:-1.4}, hold:.6, push:2.6, go:[0,5.15,.9], goAt:2.5, back:5.4,
    k:[-3.2,0,2.6,3.1,.9], i:[-4.6,0,2.4,3.0,.9], d:[2.9,0,2.2,.68,3.6], ev:[[.6,'k','think'],[1.2,'i','tilt'],[3.0,'pulse',[0,4.6,0],NEON.cyan,12],[3.0,'chirp'],[3.2,'k','cheer'],[3.4,'i','nod'],[3.2,'km','happy']]},
  {id:'tentang', st:10, on:0, dur:8, bg:['#E29A66','#21120D'], lum:.85, cam:{need:[9.4,6.6], y:2.5, el:.08, az:.08}, from:{need:[5.6,4], y:1.6, el:.05, az:.2, cx:0, f:1}, hold:.8, push:4, sit:1,
    k:[-1.75,.52,1.35,3.0,.55], i:[1.95,.52,1.25,2.9,-.6], d:[3.7,0,1.9,.72,3.5], ev:[[1.4,'k','wave'],[1.4,'km','happy'],[4.4,'i','tilt'],[4.4,'im','happy']]},
  {id:'menara', st:11, dur:6, bg:['#857069','#0E0C16'], lum:.42, cam:{need:[15,11.4], y:4.9, el:-.01, az:.04, cx:-.9}, from:{need:[9,6.4], y:2.5, el:.08, az:.22, cx:-1.8}, hold:.6, push:4, shake:.012,
    swarm:{c:[.6,7.4,-2.4], s:[6.6,2.1,3.6], n:1}, k:[-2.7,0,2.0,3.5,2.2], i:[-4.4,0,1.7,3.4,2.2], d:[3.6,0,1.2,.9,2.6], ev:[[.4,'growl'],[1.6,'k','think']]},
  {id:'kontak', st:11, on:1.5, dur:12, bg:['#A4D3DE','#1B1638'], lum:1.1, cam:{need:[19.5,12], y:5.0, el:.03, az:-.02, cx:-1.7}, from:{need:[9.5,7.4], y:4.6, el:.0, az:.1, cx:-.4}, hold:1.9, push:4.2, go:[.6,8.4,-1.0], goAt:.3, stay:3.4, life:1, port:{need:[16,12], cx:-2.0},
    swarm:{c:[.6,7.4,-2.4], s:[7.5,2.1,3.6], n:1, then:[1.5,{lantern:1, c:[-1,9.5,-5], s:[15,4.4,6]}]}, k:[-2.7,0,2.4,3.5,.25], i:[-4.6,0,2.0,3.4,.35], d:[3.6,0,1.6,.9,3.7], ev:[[1.5,'pulse',[.6,.2,-1.6],NEON.pink,46],[1.5,'wake'],[1.5,'finale'],[1.55,'shake',.2],[2.4,'k','cheer'],[2.6,'i','cheer'],[2.4,'km','happy'],[2.6,'im','happy'],[5.4,'k','wave'],[5.7,'i','wave']]},
];
export const LAST = SHOTS.length-1;

// how the shots are cut into clips, one clip per swipe, with the seconds each shot stays after the camera arrives
export const CLIPS = [
  {id:'hati', shots:[['hati',5.2]]},
  {id:'kokoro-ai', shots:[['bengkel',1.9],['kokoro-ai',4.9]]},
  {id:'nusantara-opera', shots:[['panggung',1.2],['nusantara-opera',4.7]]},
  {id:'nusantara-music', shots:[['nusantara-music',2.8],['gelap',3.0]]},
  {id:'stronghold', shots:[['kejar',2.2],['stronghold',5.0]]},
  {id:'natuna', shots:[['natuna',4.8]]},
  {id:'laga-klenik', shots:[['pocong',2.7],['laga-klenik',4.4]]},
  {id:'mba-lab', shots:[['mba-lab',5.0]]},
  {id:'mba-draw', shots:[['mba-draw',4.2]]},
  {id:'perkembangan-ai', shots:[['perkembangan-ai',4.6]]},
  {id:'tentang', shots:[['tentang',4.6]]},
  {id:'kontak', shots:[['menara',2.4],['kontak',7.0]]},
];

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = u => u*u*(3-2*u), V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

// ---------- the last heartbeat ----------
export function makeHeart(sc, glowTex) {
  return scoped('heart', () => { const g = new T.Group(), m = new T.Mesh(heartGeo(), neonMat()), s = new T.Sprite(new T.SpriteMaterial({map:glowTex, color:NEON.pink, transparent:true, opacity:.5, depthWrite:false, blending:T.AdditiveBlending, fog:false})); s.scale.setScalar(3.4); g.add(m, s); sc.add(g);
    const to = V(); let on = false; return {g, pos:g.position, beat:0, update(t, dt, target, size, snap, nk) {
      to.set(...target); const far = !on || snap || g.position.distanceTo(to) > 26; if (far) g.position.copy(to); else g.position.lerp(to, 1-Math.exp(-dt*5.5)); on = true;
      const u = (t*1.05)%1, b = Math.exp(-(((u-.08)/.055)**2))+.7*Math.exp(-(((u-.3)/.06)**2)); this.beat = b; const now = g.scale.x || 1, k = snap ? size : now+(size-now)*(1-Math.exp(-dt*4)); g.scale.setScalar(k); m.scale.setScalar(1+.2*b); m.rotation.y = Math.sin(t*1.1)*.55; s.material.opacity = (.22+.3*b)*(.55+.45*nk); m.position.y = Math.sin(t*1.9)*.08; }}; });
}

// ---------- the shockwave that carries a beat across the ground ----------
export function makePulse(sc) {
  const pool = [0,1].map(() => { const m = new T.ShaderMaterial({transparent:true, depthWrite:false, side:T.DoubleSide, blending:T.AdditiveBlending, uniforms:{uC:{value:new T.Color()}, uK:{value:1}, uA:{value:1}}, vertexShader:'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader:'varying vec2 vP; uniform vec3 uC; uniform float uK, uA; void main(){ float r = length(vP), e = smoothstep(uK-.16, uK, r)*(1.-smoothstep(uK, uK+.02, r)), w = smoothstep(0., uK, r)*(1.-step(uK, r)); gl_FragColor = vec4(uC*(e*1.5+w*.16)*pow(1.-uK, .8)*uA, 1.); }'}), geo = new T.PlaneGeometry(2.1, 2.1); geo.rotateX(-Math.PI/2);
    const disc = new T.Mesh(geo, m); disc.visible = false; disc.renderOrder = 2; sc.add(disc); return {disc, m, t:9, R:10}; }); let n = 0;
  return {fire(x, y, z, color, R) { const p = pool[n++%2]; p.disc.position.set(x, .24+R*.012, z); p.disc.scale.setScalar(R); p.m.uniforms.uC.value.set(color); p.t = 0; p.R = R; p.d = .9+R*.035; }, update(dt, nk) { let glow = 0; for (const p of pool) { p.t += dt; const u = p.t/(p.d || 1); p.disc.visible = u < 1; if (u < 1) { p.m.uniforms.uK.value = 1-(1-u)**2.4; p.m.uniforms.uA.value = .5+.5*nk; glow = Math.max(glow, 1-u); } } return glow; }};
}

// ---------- the swarm: scrap drones that hunt anything with a pulse ----------
export function makeSwarm(sc) {
  return scoped('swarm', () => { const N = 46, o = new T.Object3D(), R = Array.from({length:N}, (_, i) => { const h = q => { const s = Math.sin(i*q+q*7.3)*43758.5453; return s-Math.floor(s); }; return {x:h(12.9)*2-1, y:h(78.2)*2-1, z:h(37.7)*2-1, p:h(5.3)*6.28, s:.55+h(9.1)*.8, d:h(61.7)}; });
    // body: a jagged shell with trailing blades
    const parts = [[.62,.34,.5,0,0,0],[.95,.07,.16,-.5,.12,-.3],[.95,.07,.16,.5,.12,-.3],[.12,.6,.1,-.2,-.42,-.1],[.12,.5,.1,.22,-.38,-.1],[.09,.42,.08,0,.38,-.12]], pos = []; for (const [w, h, d, x, y, z] of parts) { const e = new T.OctahedronGeometry(1, 0); e.scale(w*.62, h, d); e.rotateZ(x*-.5); e.translate(x, y, z); pos.push(...e.attributes.position.array); } const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
    const body = new T.InstancedMesh(geo, new T.MeshStandardMaterial({color:'#15141A', roughness:.5, metalness:.7, flatShading:true}), N), em = new T.MeshStandardMaterial({color:'#2A0508', emissive:'#FF1526', emissiveIntensity:1.7, roughness:.4, fog:false}), eye = new T.InstancedMesh(new T.SphereGeometry(.1, 10, 8), em, N*2); for (const m of [body, eye]) { m.frustumCulled = false; m.visible = false; sc.add(m); }
    const c = V(), s = V(1,1,1), tc = V(), red = new T.Color('#FF1526'), amber = new T.Color('#FFB24A'); let n = 0, hole = 0, lan = 0, first = true;
    return {get n() { return n*(1-lan); }, update(t, dt, want, x, camPos, snap) {
      const w = want || {n:0}; if (w.c) { tc.set(w.c[0]+x, w.c[1], w.c[2]); if (first || snap || c.distanceTo(tc) > 34 || n < .02) c.copy(tc); else c.lerp(tc, 1-Math.exp(-dt*1.7)); first = false; const k = snap ? 1 : 1-Math.exp(-dt*(w.lantern ? .8 : 1.6)); s.x += (w.s[0]-s.x)*k; s.y += (w.s[1]-s.y)*k; s.z += (w.s[2]-s.z)*k; }
      const k = snap ? 1 : 1-Math.exp(-dt*(w.n > n ? 1.5 : 1.9)); n += (w.n-n)*k; hole += ((w.hole || 0)-hole)*(snap ? 1 : 1-Math.exp(-dt*5)); lan += ((w.lantern ? 1 : 0)-lan)*(snap ? 1 : 1-Math.exp(-dt*1.1)); body.visible = eye.visible = n > .015; if (n <= .015) return;
      em.emissive.copy(red).lerp(amber, lan); em.emissiveIntensity = 1.7+lan*1.2;
      R.forEach((r, i) => { const v = 1-lan*.75, a = t*(.7+r.d*.9)*v+r.p; o.position.set(c.x+s.x*(r.x+Math.sin(a)*.16), c.y+s.y*(r.y+Math.sin(a*1.3+1)*.24)+lan*Math.sin(t*.3+r.p)*.6, c.z+s.z*(r.z+Math.cos(a*.8)*.2)); if (hole > .5) { const dx = o.position.x-x, dy = o.position.y, dz = o.position.z, l = Math.hypot(dx, dy, dz) || 1, need = hole+.5*Math.abs(Math.sin(a*1.7)); if (l < need) { const q = need/l; o.position.set(x+dx*q, dy*q, dz*q); } if (o.position.z > 1) o.position.z = 1-(o.position.z-1)*.8; } o.position.y = Math.max(.7, o.position.y);
        const q = smooth(clamp(n*1.7-r.d*.7)), z = r.s*q; o.lookAt(hole > .5 ? x : camPos.x, hole > .5 ? 1.5 : camPos.y*.6+1, hole > .5 ? 0 : camPos.z); o.rotateZ(Math.sin(a*1.6)*.35); o.scale.setScalar(Math.max(.0001, z*(1-lan))); o.updateMatrix(); body.setMatrixAt(i, o.matrix);
        for (const e of [0,1]) { const p = o.position.clone(), u = (Math.sin(t*3+r.p) > -.96 ? 1 : .15), m = o.matrix.clone(); if (lan < .5) { o.scale.setScalar(Math.max(.0001, z)); o.updateMatrix(); const off = V(e ? .16 : -.16, .02, .46).applyMatrix4(o.matrix); o.position.copy(off); o.scale.set(z*1.0, z*u*.7, z); } else { o.position.x += (e-.5)*.1; o.scale.setScalar(Math.max(.0001, z*(e ? .01 : 1.5)*lan)); o.scale.y *= 1.4; } o.updateMatrix(); eye.setMatrixAt(i*2+e, o.matrix); o.position.copy(p); o.scale.setScalar(1); } });
      body.instanceMatrix.needsUpdate = eye.instanceMatrix.needsUpdate = true; }}; });
}
export const swarmAt = (shot, t) => shot.swarm && {...shot.swarm, ...(shot.swarm.then && t > shot.swarm.then[0] ? shot.swarm.then[1] : 0)};
export {scopes};
