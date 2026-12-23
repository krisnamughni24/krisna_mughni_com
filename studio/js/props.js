// The companions of see my work: what an equipped item becomes beside him, built from plain shapes and shaded in bands like him, with a dark outline.
// Each one faces +z and stands on y = 0; size is the extent that is scaled to a size in pixels by the scene (a little more than the animals' height, so that
// they come out smaller than the things), lift how far above its pad it floats,
// and tick(dt, t, how) gives it its own small life: how.move goes 0..1 while it travels to its place, how.hop is the height of a hop (0 when it lands).
// Nothing here uses Math.random, which the scene keeps on a fixed seed.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';

const TAU = Math.PI*2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// three bands of light, as in his own shading
const ramp = (() => { const t = new T.DataTexture(new Uint8Array([84, 168, 255]), 3, 1, T.RedFormat); t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; return t; })();
const paint = (color, o = {}) => new T.MeshToonMaterial({color, gradientMap:ramp, ...o});
const flat = color => new T.MeshBasicMaterial({color});

// the outline: the shape again, pushed out along its smoothed normals and drawn from the inside, so that only its rim shows
const INK = new T.ShaderMaterial({uniforms:{w:{value:.014}}, side:T.BackSide,
  vertexShader:'uniform float w; void main(){ gl_Position = projectionMatrix*modelViewMatrix*vec4(position+normal*w, 1.); }',
  fragmentShader:'void main(){ gl_FragColor = vec4(.055, .05, .07, 1.); }'});
const hulls = new WeakMap(), hull = g => { let h = hulls.get(g); if (!h) { const c = g.clone(); for (const a of Object.keys(c.attributes)) if (a !== 'position') c.deleteAttribute(a); h = mergeVertices(c, 1e-4); h.computeVertexNormals(); hulls.set(g, h); } return h; };

const ball = (r, w = 28, h = 18) => new T.SphereGeometry(r, w, h), pill = (r, l) => new T.CapsuleGeometry(r, l, 6, 14), cone = (r, h) => new T.ConeGeometry(r, h, 18);
const rod = (r, h, n = 14) => new T.CylinderGeometry(r, r, h, n), cube = (w, h, d, r = .02) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w/2-1e-3, h/2-1e-3, d/2-1e-3));
// one part: a shape, its look, where it sits, its size along each axis and its turn (0 for none); ink false leaves the outline off (small details)
const part = (geo, mat, at = [0, 0, 0], s = 1, r = [0, 0, 0], ink = true) => {
  const m = new T.Mesh(geo, mat); m.position.set(...at); if (typeof s === 'number') m.scale.setScalar(s); else m.scale.set(...s); if (r) m.rotation.set(...r);
  if (ink) m.add(new T.Mesh(hull(geo), INK)); return m; };

// a picture on a screen: a dark screen at first, the picture once it has loaded; soon greys it and puts a lock over it
const screen = (src, w, h, soon) => {
  const c = document.createElement('canvas'); c.width = 640; c.height = Math.round(640*h/w); const x = c.getContext('2d'), t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
  x.fillStyle = '#0b0a0e'; x.fillRect(0, 0, c.width, c.height);
  const i = new Image(); i.onload = () => { const k = Math.max(c.width/i.width, c.height/i.height), sw = c.width/k, sh = c.height/k;
    if (soon) x.filter = 'grayscale(1) brightness(.5)'; x.drawImage(i, (i.width-sw)/2, (i.height-sh)/2, sw, sh, 0, 0, c.width, c.height); x.filter = 'none';
    if (soon) { const cx = c.width/2, cy = c.height/2, u = c.height/9; x.strokeStyle = x.fillStyle = 'rgba(255,255,255,.9)'; x.lineWidth = u*.45; x.beginPath(); x.arc(cx, cy-u*.4, u*.75, Math.PI, 0); x.stroke(); x.beginPath(); x.roundRect(cx-u*1.15, cy-u*.4, u*2.3, u*1.9, u*.35); x.fill(); }
    // a faint sheen across the glass
    const g = x.createLinearGradient(0, 0, c.width, c.height); g.addColorStop(0, 'rgba(255,255,255,.14)'); g.addColorStop(.35, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, c.width, c.height); t.needsUpdate = true; };
  i.src = src; return t; };
// a word printed on cloth
const print = (word, ink) => { const c = document.createElement('canvas'); c.width = 512; c.height = 192; const x = c.getContext('2d'), t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
  let px = 120; do x.font = `600 ${px}px "Host Grotesk", sans-serif`; while (x.measureText(word).width > 470 && (px -= 4) > 20);
  x.fillStyle = ink; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(word, 256, 100); return t; };

// ---------- the cat (Giras Pet House): an orange tabby sitting up, its tail swaying, now and then a blink and a twitch of an ear ----------
const cat = () => {
  const g = new T.Group(), body = new T.Group(); g.add(body);
  const fur = paint('#F2A65E'), cream = paint('#FFF4E4'), pink = paint('#F38DA8'), stripe = paint('#D67C3C'), dark = flat('#141317'), white = flat('#FFFFFF');
  body.add(part(ball(.32), fur, [0, .35, -.03], [1, 1.12, 1.04]));
  body.add(part(ball(.19), cream, [0, .41, .2], [1, 1.25, .6], 0, false));
  for (const s of [-1, 1]) {
    body.add(part(ball(.16), fur, [s*.21, .16, -.06], [.85, 1, 1.25]));
    body.add(part(pill(.062, .2), fur, [s*.11, .16, .2]));
    body.add(part(ball(.075), cream, [s*.11, .045, .25], [1, .62, 1.2]));
  }
  const head = new T.Group(); head.position.set(0, .8, .06); body.add(head);
  head.add(part(ball(.3), fur, [0, 0, 0], [1.13, .93, 1]));
  head.add(part(ball(.12), cream, [0, -.09, .24], [1.4, .78, .75], 0, false));
  head.add(part(ball(.032), pink, [0, -.03, .33], [1.35, .8, .8], 0, false));
  for (const [x, z, r] of [[0, .21, 0], [-.08, .19, .35], [.08, .19, -.35]]) head.add(part(ball(.05), stripe, [x, .22, z], [.45, .25, 1.1], [.9, r, 0], false));
  const ears = [], eyes = [];
  for (const s of [-1, 1]) {
    const ear = new T.Group(); ear.position.set(s*.19, .2, 0); ear.rotation.z = -s*.36; head.add(ear); ears.push(ear);
    ear.add(part(cone(.115, .22), fur, [0, .08, 0])); ear.add(part(cone(.065, .13), pink, [0, .065, .055], 1, [.12, 0, 0], false));
    const eye = part(ball(.052), dark, [s*.12, .03, .265], [1, 1.32, .55], [0, 0, 0], false); eye.add(part(ball(.016), white, [s*.012-.012, .028, .05], 1, [0, 0, 0], false)); head.add(eye); eyes.push(eye);
    for (const k of [-1, 1]) head.add(part(rod(.0045, .2, 5), dark, [s*.2, -.07+k*.022, .25], 1, [0, 0, Math.PI/2+s*k*.12], false));
  }
  // the tail, link by link, from the back of the body round and up
  const tail = []; let at = new T.Group(); at.position.set(0, .08, -.32); body.add(at);
  for (let i = 0; i < 7; i++) { const r = .055-i*.003; at.add(part(pill(r, .07), i === 6 ? cream : fur, [0, .06, 0])); tail.push(at); const nx = new T.Group(); nx.position.set(0, .115, 0); at.add(nx); at = nx; }
  at.add(part(ball(.05), cream, [0, .02, 0]));
  let blink = 1.4, twitch = 2.6;
  return {g, size:1.25, lift:0, animal:true, tick(dt, t, how) {
    const busy = 1+how.move*2.2;
    tail.forEach((l, i) => { l.rotation.x = i ? .26 : -1.35; l.rotation.z = Math.sin(t*1.7*busy-i*.55)*(.12+i*.025); });
    blink -= dt; const b = blink < 0 ? Math.abs(Math.sin(clamp(-blink/.16)*Math.PI)) : 0; if (blink < -.16) blink = 2.2+((t*7.31)%1)*2.6; for (const e of eyes) e.scale.y = 1.32*(1-b*.9);
    twitch -= dt; const w = twitch < 0 ? Math.sin(clamp(-twitch/.25)*TAU)*.25 : 0; if (twitch < -.25) twitch = 3+((t*3.7)%1)*3; ears[1].rotation.x = w;
    head.rotation.z = Math.sin(t*.9)*.06; head.rotation.y = Math.sin(t*.55)*.12; head.rotation.x = -how.hop*.4;
  }};
};

// ---------- the hen (Giras Poultry): white, a red comb, wings that flap when she hops, a peck now and then ----------
const hen = () => {
  const g = new T.Group(), body = new T.Group(); g.add(body);
  const white = paint('#FFFCF4'), red = paint('#E8394B'), beak = paint('#F6B73C'), leg = paint('#EF9A3C'), dark = flat('#141317'), shine = flat('#FFFFFF');
  body.add(part(ball(.3), white, [0, .4, 0], [1, .94, 1.16]));
  const tails = [[0, .62, -.3, -.7], [-.08, .58, -.3, -.5], [.08, .58, -.3, -.5]]; for (const [x, y, z, r] of tails) body.add(part(ball(.1), white, [x, y, z], [.5, 1.3, .6], [r, 0, x*2]));
  const wings = []; for (const s of [-1, 1]) { const w = new T.Group(); w.position.set(s*.27, .48, 0); body.add(w); w.add(part(ball(.16), white, [s*.02, -.06, -.02], [.36, .78, 1.12], [0, 0, s*.15])); wings.push(w); }
  for (const s of [-1, 1]) { body.add(part(rod(.024, .2, 8), leg, [s*.1, .1, .04])); body.add(part(ball(.05), leg, [s*.1, .015, .09], [1, .4, 1.5], 0, false)); }
  const head = new T.Group(); head.position.set(0, .76, .2); body.add(head);
  head.add(part(ball(.165), white));
  for (const [y, z, r] of [[.17, -.05, .042], [.19, .01, .048], [.17, .07, .042]]) head.add(part(ball(r), red, [0, y, z]));
  head.add(part(cone(.05, .11), beak, [0, -.01, .19], 1, [Math.PI/2, 0, 0]));
  head.add(part(ball(.034), red, [0, -.08, .15], [1, 1.5, .8]));
  for (const s of [-1, 1]) { const e = part(ball(.028), dark, [s*.1, .04, .12], [.7, 1, 1], [0, 0, 0], false); e.add(part(ball(.009), shine, [0, .012, .02], 1, [0, 0, 0], false)); head.add(e); }
  let peck = 2;
  return {g, size:1.2, lift:0, animal:true, tick(dt, t, how) {
    const flap = how.hop > .01 ? Math.sin(t*28)*.9 : Math.sin(t*2)*.04; wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1)*(-.05-Math.max(0, flap)*.8); });
    peck -= dt; const p = peck < 0 && how.move === 0 ? Math.sin(clamp(-peck/.5)*Math.PI*2)**2 : 0; if (peck < -.5) peck = 1.8+((t*5.1)%1)*2.4;
    head.position.set(0, .76-p*.16, .2+p*.12); head.rotation.x = p*.9; head.rotation.y = Math.sin(t*1.3)*.3*(1-p);
  }};
};

// ---------- clothing on a hanger (Disable Wardrobe: a tee; Kizaru: a hoodie), swinging a little, the shop's name across the chest ----------
const tee = (o, hood) => {
  const g = new T.Group(), swing = new T.Group(); swing.position.y = 1.02; g.add(swing);
  const cloth = paint(hood ? '#EAE3D3' : '#1F1F24'), trim = paint(hood ? '#D9D0BD' : '#2C2C33'), metal = paint('#C9CCD4');
  const s = new T.Shape(); s.moveTo(-.13, .42); s.quadraticCurveTo(0, .32, .13, .42);
  if (hood) { s.lineTo(.3, .38); s.lineTo(.52, -.24); s.lineTo(.4, -.28); s.lineTo(.29, .04); s.lineTo(.3, -.44); s.lineTo(-.3, -.44); s.lineTo(-.29, .04); s.lineTo(-.4, -.28); s.lineTo(-.52, -.24); s.lineTo(-.3, .38); }
  else { s.lineTo(.3, .38); s.lineTo(.5, .17); s.lineTo(.4, .07); s.lineTo(.29, .15); s.lineTo(.29, -.42); s.lineTo(-.29, -.42); s.lineTo(-.29, .15); s.lineTo(-.4, .07); s.lineTo(-.5, .17); s.lineTo(-.3, .38); }
  s.closePath();
  const geo = new T.ExtrudeGeometry(s, {depth:.07, bevelEnabled:true, bevelThickness:.025, bevelSize:.022, bevelSegments:3, curveSegments:14}); geo.translate(0, 0, -.035);
  const shirt = new T.Group(); shirt.position.y = -.5; swing.add(shirt); shirt.add(part(geo, cloth));
  const front = .035+.025+.003, word = new T.Mesh(new T.PlaneGeometry(.46, .17), new T.MeshBasicMaterial({map:print(o.word, hood ? '#2A2A30' : '#F4F4F5'), transparent:true, depthWrite:false}));
  word.position.set(0, hood ? .12 : .1, front); shirt.add(word);
  if (hood) { shirt.add(part(ball(.19), trim, [0, .4, -.07], [1.12, .7, .7])); shirt.add(part(cube(.36, .14, .02, .03), trim, [0, -.22, front], 1, [0, 0, 0], false));
    for (const k of [-1, 1]) shirt.add(part(rod(.008, .16, 6), trim, [k*.05, .27, front+.005], 1, [0, 0, 0], false)); }
  else shirt.add(part(new T.TorusGeometry(.13, .018, 8, 24, Math.PI), trim, [0, .415, .02], [1, .62, 1], [0, 0, Math.PI], false));
  // the hanger: a hook over the neck and a stem down to it
  swing.add(part(new T.TorusGeometry(.065, .013, 8, 26, Math.PI*1.35), metal, [0, -.02, 0], 1, [0, 0, -.2]));
  swing.add(part(rod(.013, .09, 8), metal, [0, -.11, 0]));
  return {g, size:1.06, lift:.06, tick(dt, t, how) { swing.rotation.z = Math.sin(t*1.5)*.06+how.move*Math.sin(t*6)*.12; swing.rotation.x = Math.sin(t*1.1+1)*.035; }};
};

// ---------- a handheld console (a game): the game on its screen, its grips in the colour of the item's rarity ----------
const handheld = o => {
  const g = new T.Group(), hold = new T.Group(); hold.position.y = .36; hold.rotation.x = -.16; g.add(hold);
  const shell = paint('#2A2A31'), grip = paint(o.color), black = paint('#111114'), btn = [paint('#F4F4F5'), paint('#F4F4F5'), paint('#F4F4F5'), paint('#F4F4F5')];
  hold.add(part(cube(1.02, .64, .12, .08), shell));
  for (const s of [-1, 1]) hold.add(part(cube(.3, .64, .13, .14), grip, [s*.64, 0, 0]));
  const glass = new T.Mesh(new T.PlaneGeometry(.88, .47), new T.MeshBasicMaterial({map:screen(o.pic, .88, .47, o.soon), toneMapped:false})); glass.position.z = .062; hold.add(glass);
  hold.add(part(cube(.16, .05, .03, .012), black, [-.64, .09, .07], 1, [0, 0, 0], false)); hold.add(part(cube(.05, .16, .03, .012), black, [-.64, .09, .07], 1, [0, 0, 0], false));
  [[.06, 0], [-.06, 0], [0, .06], [0, -.06]].forEach(([x, y], i) => hold.add(part(rod(.026, .03, 14), btn[i], [.64+x, .09+y, .07], 1, [Math.PI/2, 0, 0], false)));
  for (const s of [-1, 1]) { hold.add(part(rod(.05, .03, 16), black, [s*.62, -.15, .07], 1, [Math.PI/2, 0, 0], false)); hold.add(part(ball(.035), black, [s*.62, -.15, .095], [1, 1, .5], 0, false)); }
  return {g, size:1.6, lift:.04, tick(dt, t, how) { hold.rotation.z = Math.sin(t*1.2)*.05; hold.rotation.x = -.16+Math.sin(t*.9)*.04; hold.position.y = .36+Math.sin(t*1.8)*.03; }};
};

// ---------- a laptop (research and development): it arrives shut and opens once it is in place, the app on its screen ----------
const laptop = o => {
  const g = new T.Group(), all = new T.Group(); all.rotation.x = .18; g.add(all);
  const alu = paint('#C7CAD2'), keys = paint('#2A2B31'), pad = paint('#B5B8C0');
  all.add(part(cube(1.3, .06, .86, .03), alu, [0, .03, 0]));
  all.add(part(cube(1.12, .012, .4, .01), keys, [0, .064, -.1], 1, [0, 0, 0], false));
  all.add(part(cube(.36, .008, .2, .01), pad, [0, .062, .25], 1, [0, 0, 0], false));
  const lid = new T.Group(); lid.position.set(0, .06, -.42); all.add(lid);
  lid.add(part(cube(1.3, .86, .04, .03), alu, [0, .43, -.02]));
  const glass = new T.Mesh(new T.PlaneGeometry(1.18, .74), new T.MeshBasicMaterial({map:screen(o.pic, 1.18, .74), toneMapped:false})); glass.position.set(0, .44, .002); lid.add(glass);
  let open = 0;
  return {g, size:1.3, lift:.16, tick(dt, t, how) { open = how.move > 0 ? 0 : Math.min(1, open+dt*1.6); const k = open*open*(3-2*open); lid.rotation.x = Math.PI/2*(1-k)-.22*k; all.position.y = Math.sin(t*1.6)*.025; }};
};

// ---------- a tablet with a graduation cap on its corner (e-learning), the course on its screen, the tassel swinging ----------
const tablet = o => {
  const g = new T.Group(), hold = new T.Group(); hold.position.y = .45; hold.rotation.x = -.14; g.add(hold);
  const bezel = paint('#1E1F25'), capc = paint('#1A1A1F'), gold = paint('#F5B84B');
  hold.add(part(cube(1.2, .84, .05, .06), bezel));
  const glass = new T.Mesh(new T.PlaneGeometry(1.08, .72), new T.MeshBasicMaterial({map:screen(o.pic, 1.08, .72), toneMapped:false})); glass.position.z = .027; hold.add(glass);
  const cap = new T.Group(); cap.position.set(-.5, .46, .02); cap.rotation.set(.15, .5, .32); hold.add(cap);
  cap.add(part(rod(.15, .12, 20), capc, [0, 0, 0])); cap.add(part(cube(.46, .025, .46, .006), capc, [0, .07, 0]));
  cap.add(part(rod(.02, .02, 10), gold, [0, .09, 0], 1, [0, 0, 0], false));
  const tassel = new T.Group(); tassel.position.set(0, .09, 0); cap.add(tassel);
  tassel.add(part(rod(.006, .2, 5), gold, [.1, 0, 0], 1, [0, 0, Math.PI/2], false)); const drop = new T.Group(); drop.position.set(.2, 0, 0); tassel.add(drop);
  drop.add(part(rod(.006, .16, 5), gold, [0, -.08, 0], 1, [0, 0, 0], false)); drop.add(part(cone(.03, .07), gold, [0, -.18, 0], 1, [0, 0, 0], false));
  return {g, size:1.25, lift:.08, tick(dt, t, how) { drop.rotation.z = Math.sin(t*2.1)*.25+how.move*.5; drop.rotation.x = Math.sin(t*1.7)*.18; hold.rotation.z = Math.sin(t*1.1)*.04; hold.position.y = .45+Math.sin(t*1.7)*.03; }};
};

const KINDS = {cat, hen, tee:o => tee(o, false), hoodie:o => tee(o, true), console:handheld, laptop, tablet};
// o: {kind, pic (its picture, for a screen), word (its name, for a print), color (its rarity's), soon}
export const makeProp = o => (KINDS[o.kind] ?? handheld)(o);

// ---------- the pad it rests on: a ring of light in the rarity's colour, a soft glow, and a dashed ring turning slowly (tick: k how much of it shows, size its scale) ----------
const glowTex = (() => { let t; return () => t ??= (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [k, a] of [[0, .9], [.25, .5], [.6, .14], [1, 0]]) g.addColorStop(k, `rgba(255,255,255,${a})`); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); })(); })();
const dashTex = (() => { let t; return () => t ??= (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.strokeStyle = '#fff'; x.lineWidth = 5; x.lineCap = 'round';
  for (let i = 0; i < 28; i++) { x.beginPath(); x.arc(128, 128, 118, i/28*TAU, (i+.45)/28*TAU); x.stroke(); } return new T.CanvasTexture(c); })(); })();
export const makePad = color => {
  const g = new T.Group(), add = (geo, map, o) => { const m = new T.Mesh(geo, new T.MeshBasicMaterial({color, map, transparent:true, opacity:o, blending:T.AdditiveBlending, depthWrite:false, side:T.DoubleSide})); m.userData.o = o; g.add(m); return m; };
  add(new T.CircleGeometry(.62, 48), glowTex(), .55); add(new T.RingGeometry(.44, .47, 72), null, .95); const dash = add(new T.PlaneGeometry(1.24, 1.24), dashTex(), .55); add(new T.RingGeometry(.58, .595, 72), null, .35);
  for (const m of g.children) m.rotation.x = -Math.PI/2;
  return {g, tick(dt, t, k, size = 1) { dash.rotation.z = t*.4; for (const m of g.children) m.material.opacity = m.userData.o*k; g.scale.setScalar(size*(.6+.4*k)); g.visible = k > .005; }};
};

// ---------- a burst of sparks where it appears or leaves, and a flash ----------
export const makeBurst = (color, n = 44) => {
  let s = 11; const rnd = () => (s = s*16807%2147483647)/2147483647;
  const v = Array.from({length:n}, () => { const a = rnd()*TAU, e = (rnd()-.3)*Math.PI*.9, sp = .6+rnd()*1.6; return [Math.cos(a)*Math.cos(e)*sp, Math.sin(e)*sp+.4, Math.sin(a)*Math.cos(e)*sp, .45+rnd()*.5]; });
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array(n*3), 3));
  const pts = new T.Points(geo, new T.PointsMaterial({color, map:glowTex(), size:.16, transparent:true, blending:T.AdditiveBlending, depthWrite:false}));
  const flash = new T.Sprite(new T.SpriteMaterial({color, map:glowTex(), transparent:true, blending:T.AdditiveBlending, depthWrite:false})); const g = new T.Group(); g.add(pts, flash);
  return {g, tick(t) { const p = geo.attributes.position; v.forEach(([x, y, z, life], i) => { const k = Math.min(t, life), drag = (1-Math.exp(-3*k))/3; p.setXYZ(i, x*drag, y*drag-.35*k*k, z*drag); }); p.needsUpdate = true;
    pts.material.opacity = 1-clamp(t/.95); pts.material.size = .16*(1-clamp(t/1.1)*.6); flash.material.opacity = Math.max(0, 1-t/.32)*.9; flash.scale.setScalar(.4+t*3.2); return t < 1.1; }};
};

// let go of everything a companion, its pad or a burst made (the outline, the bands and the glow and dash pictures are shared and stay)
export const drop = obj => obj.traverse(o => { o.geometry?.dispose(); for (const m of [].concat(o.material ?? [])) { if (m === INK) continue; if (m.map && m.map !== glowTex() && m.map !== dashTex()) m.map.dispose(); m.dispose(); } });
