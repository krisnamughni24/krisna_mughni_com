// What the Arcade's games share: the canvas and its size, the clock, the keys and the pointer, pictures, drawing helpers.
// Each game (play/<id>.js) exports make(env) and returns {start(), pause(), resume(), stop()}; env comes from site.js (see the Arcade there):
//   env.canvas, env.hud(slot, html), env.sfx(name, {rate, gain}), env.audio() ({ctx, out} while sound is on, else null), env.works (the projects of
//   My Work: slug, name, tier, pic), env.calm (less shaking and flashing), env.end(result) when a run is over.

export const TAU = Math.PI*2, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a+(b-a)*k, rand = (a, b) => a+Math.random()*(b-a);
export const smooth = (x, a, b) => { const k = clamp((x-a)/(b-a)); return k*k*(3-2*k); };
export const PINK = '#FF3D7F', GOLD = '#F2C15B', BLUE = '#78A8FF', INK = '#F4F4F5';

// pictures, each fetched once
const pics = new Map();
export const pic = src => { if (!pics.has(src)) { const i = new Image(); i.decoding = 'async'; i.src = src; pics.set(src, i); } return pics.get(src); };
export const ready = srcs => Promise.all(srcs.map(s => { const i = pic(s); return i.complete && i.naturalWidth ? null : new Promise(ok => { i.onload = i.onerror = ok; }); }));
export const SPRITE = n => pic(`play/sprites/${n}.webp`);

// the canvas, sized to its box at up to two pixels per CSS pixel; U is the size unit (1 on a 1600 by 900 screen), W and H in CSS pixels
export function stage(canvas) {
  const s = {W:0, H:0, U:1, dpr:1, g:canvas.getContext('2d')};
  // (its own layout size, not the box on the screen: on a phone held upright the game is turned a quarter round, and the box on the screen is turned with it)
  s.fit = () => { s.W = Math.max(1, canvas.clientWidth); s.H = Math.max(1, canvas.clientHeight); s.dpr = Math.min(2, devicePixelRatio || 1); canvas.width = Math.round(s.W*s.dpr); canvas.height = Math.round(s.H*s.dpr);
    s.U = Math.min(s.H/900, s.W/560); s.tall = s.W < s.H; s.g.setTransform(s.dpr, 0, 0, s.dpr, 0, 0); };
  s.fit(); return s;
}

// the game turned a quarter round clockwise (on a phone held upright, see .pl-turn in style.css): its box on the screen is its own box on its side
export const turned = canvas => { const r = canvas.getBoundingClientRect(); return Math.abs(r.width-canvas.clientHeight) < 2 && Math.abs(r.height-canvas.clientWidth) < 2 && Math.abs(r.width-r.height) > 2; };
// a touch screen: the hints say drag and tap, not keys
export const touch = () => matchMedia('(pointer: coarse)').matches;

// the keys held down (by code) and the pointer (CSS pixels on the canvas), with the presses since the last look
export function input(canvas) {
  const i = {keys:new Set(), hit:new Set(), x:0, y:0, down:false, moved:false, taps:[]};
  const pos = e => { const r = canvas.getBoundingClientRect(); if (turned(canvas)) { i.x = e.clientY-r.top; i.y = r.right-e.clientX; } else { i.x = e.clientX-r.left; i.y = e.clientY-r.top; } };
  const kd = e => { if (e.target.closest?.('input, textarea, button')) return; if (!i.keys.has(e.code)) i.hit.add(e.code); i.keys.add(e.code); if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); };
  const ku = e => i.keys.delete(e.code);
  const pd = e => { pos(e); i.down = true; i.moved = true; i.taps.push({x:i.x, y:i.y, id:e.pointerId}); canvas.setPointerCapture?.(e.pointerId); };
  const pm = e => { pos(e); i.moved = true; }, pu = e => { pos(e); i.down = false; i.taps.push({x:i.x, y:i.y, id:e.pointerId, up:true}); };
  const blur = () => { i.keys.clear(); i.down = false; };
  addEventListener('keydown', kd); addEventListener('keyup', ku); canvas.addEventListener('pointerdown', pd); canvas.addEventListener('pointermove', pm); canvas.addEventListener('pointerup', pu); canvas.addEventListener('pointercancel', pu); addEventListener('blur', blur);
  i.take = () => { const h = new Set(i.hit), t = i.taps; i.hit.clear(); i.taps = []; return {h, t}; };
  i.off = () => { removeEventListener('keydown', kd); removeEventListener('keyup', ku); canvas.removeEventListener('pointerdown', pd); canvas.removeEventListener('pointermove', pm); canvas.removeEventListener('pointerup', pu); canvas.removeEventListener('pointercancel', pu); removeEventListener('blur', blur); };
  return i;
}

// the clock: step(dt) and draw() once a frame while it runs, dt at most 1/20 s
export function loop(step, draw) {
  let on = false, last = 0, id = 0;
  const frame = t => { if (!on) return; const dt = Math.min(.05, Math.max(0, (t-last)/1000)); last = t; step(dt); draw(); id = requestAnimationFrame(frame); };
  return {start() { if (on) return; on = true; last = performance.now(); id = requestAnimationFrame(frame); }, stop() { on = false; cancelAnimationFrame(id); }, get on() { return on; }};
}

// ---------- drawing ----------
export function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x+r, y); g.arcTo(x+w, y, x+w, y+h, r); g.arcTo(x+w, y+h, x, y+h, r); g.arcTo(x, y+h, x, y, r); g.arcTo(x, y, x+w, y, r); g.closePath(); }

// cracks across a card, as polylines in parts of its width and height
export function cracks(n = 3) { return Array.from({length:n}, () => { let x = rand(.25, .75), y = rand(.3, .7); const p = [[x, y]]; for (let k = 0; k < 4; k++) { x += rand(-.22, .22); y += rand(-.25, .25); p.push([x, y]); } return p; }); }

// one of the site's windows: a title bar with three dots and the name, the picture below; tier frames it gold (legendary), blue (rare) or plain; crack lines
// glow pink; centred on x, y, turned by rot
export function win(g, it, x, y, w, rot = 0, o = {}) {
  const h = w*.62, bar = Math.max(10, w*.075), img = it.img || pic(it.pic);
  g.save(); g.translate(x, y); g.rotate(rot); g.globalAlpha = o.alpha ?? 1;
  const edge = o.tier === 'gold' ? GOLD : o.tier === 'rare' ? BLUE : 'rgba(255,255,255,.22)';
  if (o.tier === 'gold' || o.tier === 'rare') { g.shadowColor = edge; g.shadowBlur = w*.12; }
  rr(g, -w/2, -h/2, w, h, w*.045); g.fillStyle = '#17161b'; g.fill(); g.shadowBlur = 0;
  g.save(); rr(g, -w/2, -h/2, w, h, w*.045); g.clip();
  g.fillStyle = '#1d1b22'; g.fillRect(-w/2, -h/2, w, bar);
  if (img.complete && img.naturalWidth) { const ih = h-bar, s = Math.max(w/img.naturalWidth, ih/img.naturalHeight), sw = w/s, sh = ih/s; g.drawImage(img, (img.naturalWidth-sw)/2, (img.naturalHeight-sh)/2, sw, sh, -w/2, -h/2+bar, w, ih); }
  ['#FF5F57', '#FEBC2E', '#28C840'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(-w/2+bar*.55+i*bar*.55, -h/2+bar/2, bar*.17, 0, TAU); g.fill(); });
  g.fillStyle = 'rgba(244,244,245,.85)'; g.font = `600 ${Math.max(7, bar*.52)}px "Host Grotesk", system-ui, sans-serif`; g.textBaseline = 'middle'; g.fillText(it.name, -w/2+bar*2.2, -h/2+bar/2, w*.62);
  if (o.crack) { g.strokeStyle = '#FF8DB2'; g.lineWidth = Math.max(1.5, w*.01); g.lineJoin = 'round'; g.shadowColor = PINK; g.shadowBlur = 8; for (const p of o.crack) { g.beginPath(); p.forEach(([u, v], k) => { const px = -w/2+u*w, py = -h/2+v*h; k ? g.lineTo(px, py) : g.moveTo(px, py); }); g.stroke(); } g.shadowBlur = 0; }
  g.restore(); rr(g, -w/2, -h/2, w, h, w*.045); g.strokeStyle = edge; g.lineWidth = o.tier === 'gold' || o.tier === 'rare' ? Math.max(1.5, w*.012) : 1; g.stroke();
  g.restore();
}

// a heart, filled pink and glowing
export function heart(g, x, y, s, a = 1) {
  g.save(); g.translate(x, y); g.scale(s/24, s/24); g.globalAlpha = a; g.shadowColor = PINK; g.shadowBlur = 14;
  g.beginPath(); g.moveTo(0, 9); g.bezierCurveTo(-12, 2, -10, -9, -4.5, -9); g.bezierCurveTo(-2, -9, 0, -7, 0, -5); g.bezierCurveTo(0, -7, 2, -9, 4.5, -9); g.bezierCurveTo(10, -9, 12, 2, 0, 9); g.closePath(); g.fillStyle = PINK; g.fill();
  g.shadowBlur = 0; g.strokeStyle = '#FFC2D6'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-6, -5); g.quadraticCurveTo(-5, -7, -3, -7); g.stroke(); g.restore();
}

// a sprite of him, centred on x, y, w wide, turned by rot; flip mirrors it
export function him(g, name, x, y, w, rot = 0, o = {}) {
  const s = SPRITE(name); if (!s.complete || !s.naturalWidth) return; const h = w*s.naturalHeight/s.naturalWidth;
  g.save(); g.translate(x, y); g.rotate(rot); if (o.flip) g.scale(-1, 1); g.globalAlpha = o.alpha ?? 1; if (o.glow) { g.shadowColor = PINK; g.shadowBlur = o.glow; } g.drawImage(s, -w/2, -h/2, w, h); g.restore();
}

// big words in the middle of the play, glowing; fade by a
export function shout(g, text, x, y, size, a = 1, color = '#fff', glow = PINK) {
  g.save(); g.globalAlpha = clamp(a); g.font = `800 ${size}px "Host Grotesk", system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = glow; g.shadowBlur = size*.5; g.fillStyle = color; g.fillText(text, x, y); g.restore();
}

// a night sky with stars, a ruined city in two layers, and streaks of air; drawn on small canvases once and scrolled
export function sky(W, H, o = {}) {
  const top = o.top || '#140f1a', bottom = o.bottom || '#2a1426';
  const stars = Array.from({length:Math.round(W*H/9000)}, () => [Math.random()*W, Math.random()*H*.65, Math.random() < .8 ? 1 : 2, .15+Math.random()*.45]);
  const city = (hmax, col, seed) => { const c = document.createElement('canvas'), w = Math.ceil(W*1.2), h = Math.ceil(hmax*1.6); c.width = w; c.height = h; const g = c.getContext('2d'); let s = seed; const r = () => (s = s*16807%2147483647)/2147483647;
    for (let x = 0; x < w;) { const bw = 30+r()*90, bh = (.25+r()*.75)*hmax; g.fillStyle = col; g.beginPath(); g.moveTo(x, h); g.lineTo(x, h-bh*(r() < .4 ? .7+r()*.3 : 1)); g.lineTo(x+bw*(.3+r()*.4), h-bh); g.lineTo(x+bw, h-bh*(r() < .4 ? .6+r()*.3 : 1)); g.lineTo(x+bw, h); g.fill();
      for (let k = 0; k < 3; k++) if (r() < .45) { g.fillStyle = r() < .5 ? PINK : '#FFD0E0'; g.globalAlpha = .65; g.fillRect(x+r()*bw*.8, h-bh*r()*.85, 2.5, 2.5); g.globalAlpha = 1; } x += bw+r()*16-6; }
    return c; };
  const far = city(H*.36, '#1a1420', 11), near = city(H*.22, '#0f0c12', 12);
  const streaks = Array.from({length:o.streaks ?? 22}, () => ({x:Math.random()*W, y:H*.08+Math.random()*H*.85, l:60+Math.random()*360, a:.2+Math.random()*.6, p:Math.random() < .3}));
  return {draw(g, scroll, speed = 1) {
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, top); gr.addColorStop(.55, o.mid || '#1c1222'); gr.addColorStop(1, bottom); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (const [x, y, z, a] of stars) { g.globalAlpha = a; g.fillStyle = '#fff'; g.fillRect(((x-scroll*.02)%W+W)%W, y, z, z); } g.globalAlpha = 1;
    const tile = (c, k, base) => { const off = ((scroll*k)%c.width+c.width)%c.width; g.drawImage(c, -off, base-c.height); g.drawImage(c, c.width-off, base-c.height); };
    tile(far, .15, H*.86+H*.36*.6); tile(near, .4, H*.97+H*.22*.6);
    for (const s of streaks) { const x = ((s.x-scroll*(1.4+s.a))%(W+400)+W+400)%(W+400)-200, lg = g.createLinearGradient(x, 0, x+s.l, 0); lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(1, s.p ? `rgba(255,120,170,${s.a*speed})` : `rgba(255,255,255,${s.a*.7*speed})`); g.fillStyle = lg; g.fillRect(x, s.y, s.l*speed, 2); }
  }};
}

// the floor of See my work: the dark grey of the page, lit a little up and to the right, and a faint square grid (44 px) that fades out towards the edges;
// it scrolls with the play, and streaks of air pass over it to show the speed. The grid is drawn once on a canvas a cell wider than the screen.
export function grid(W, H, o = {}) {
  const CELL = 44, c = document.createElement('canvas'); c.width = Math.ceil(W+CELL); c.height = Math.ceil(H); const x = c.getContext('2d');
  x.strokeStyle = `rgba(255,255,255,${o.line ?? .06})`; x.lineWidth = 1; x.beginPath();
  for (let i = 0; i <= c.width; i += CELL) { x.moveTo(i+.5, 0); x.lineTo(i+.5, H); } for (let j = 0; j <= H; j += CELL) { x.moveTo(0, j+.5); x.lineTo(c.width, j+.5); } x.stroke();
  const m = x.createRadialGradient(W/2, H*.58, 0, W/2, H*.58, Math.max(W*.6, H*.7)); m.addColorStop(0, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)');
  x.globalCompositeOperation = 'destination-in'; x.fillStyle = m; x.fillRect(0, 0, c.width, H);
  const streaks = Array.from({length:o.streaks ?? 18}, () => ({x:Math.random()*W, y:H*.08+Math.random()*H*.85, l:60+Math.random()*320, a:.15+Math.random()*.45, p:Math.random() < .25}));
  return {draw(g, scroll = 0, speed = 1) {
    g.fillStyle = '#18181a'; g.fillRect(0, 0, W, H);
    const r = g.createRadialGradient(W*.6, H*.32, 0, W*.6, H*.32, Math.max(W, H)*.62); r.addColorStop(0, '#2c2c2f'); r.addColorStop(1, 'rgba(44,44,47,0)'); g.fillStyle = r; g.fillRect(0, 0, W, H);
    g.drawImage(c, -(((scroll*(o.depth ?? .5))%CELL)+CELL)%CELL, 0);
    for (const s of streaks) { const sx = ((s.x-scroll*(1.4+s.a))%(W+400)+W+400)%(W+400)-200, lg = g.createLinearGradient(sx, 0, sx+s.l, 0); lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(1, s.p ? `rgba(255,120,170,${s.a*speed})` : `rgba(255,255,255,${s.a*.6*speed})`); g.fillStyle = lg; g.fillRect(sx, s.y, s.l*speed, 2); }
  }};
}

// best scores and the card collection, kept in this browser
const KEY = 'km-arcade';
export const store = {
  all() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } },
  get(k, d = null) { return this.all()[k] ?? d; },
  set(k, v) { try { const a = this.all(); a[k] = v; localStorage.setItem(KEY, JSON.stringify(a)); } catch {} },
};
// a new best (higher is better unless low): true when it beat the old one
export function best(id, value, low = false) { const old = store.get(`best:${id}`); const better = old == null || (low ? value < old : value > old); if (better) store.set(`best:${id}`, value); return {better, old}; }

export const fmt = n => Math.round(n).toLocaleString('en-US');
