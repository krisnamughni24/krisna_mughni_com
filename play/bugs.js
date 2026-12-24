// Bug Blaster: the build is failing and he flies right through it, firing by himself. Six waves of bugs (null pointers, infinite loops, race conditions,
// memory leaks that split, dependency hell that shoots back), then the boss: a MERGE CONFLICT, both halves of it. Three lives; power-ups drop from bugs:
// CI green (spread shot), Docker (a shield that takes one hit) and Cache (twice the fire rate). Beat it and the build passes; the result is its log.
import {stage, input, loop, grid, touch, him, heart, shout, ready, SPRITE, best, fmt, clamp, mix, rand, smooth, TAU, rr} from './core.js';

const KINDS = {
  nul:{name:'NullPointer', hp:1, r:22, v:210, pts:100, col:'#FF5F7E'},
  loop:{name:'InfiniteLoop', hp:2, r:24, v:170, pts:150, col:'#B98BFF'},
  race:{name:'RaceCondition', hp:1, r:18, v:520, pts:200, col:'#F2C15B'},
  leak:{name:'MemoryLeak', hp:4, r:30, v:120, pts:250, col:'#7CF2B4'},
  bit:{name:'leak', hp:1, r:15, v:240, pts:50, col:'#7CF2B4'},
  dep:{name:'DependencyHell', hp:3, r:26, v:140, pts:300, col:'#78A8FF'},
};
// each wave: [kind, how many, gap in seconds, pattern]
const WAVES = [
  [['nul', 10, .55, 'line']],
  [['nul', 8, .5, 'zig'], ['loop', 6, .8, 'sine']],
  [['race', 8, .55, 'dash'], ['loop', 8, .6, 'sine']],
  [['leak', 5, 1.3, 'line'], ['nul', 10, .45, 'zig']],
  [['dep', 6, 1.1, 'line'], ['race', 10, .5, 'dash']],
  [['nul', 8, .35, 'zig'], ['loop', 6, .55, 'sine'], ['leak', 3, 1.4, 'line'], ['dep', 4, 1.2, 'line'], ['race', 6, .5, 'dash']],
];
const POWERS = {ci:{name:'CI green', col:'#28C840', mark:'✓'}, docker:{name:'Docker', col:'#2496ED', mark:'◆'}, cache:{name:'Cache', col:'#F2C15B', mark:'⚡'}};

export function make(env) {
  const S = stage(env.canvas), inp = input(env.canvas);
  let W, H, U, bgSky, st;
  const size = () => { S.fit(); ({W, H, U} = S); bgSky = grid(W, H, {streaks:24}); };
  size();
  const onSize = () => size(); addEventListener('resize', onSize);
  const fresh = () => ({t:0, x:W*.16, y:H*.5, tx:W*.16, ty:H*.5, lives:3, inv:0, shield:false, spread:0, cache:0, fire:0, shots:[], foes:[], hostile:[], drops:[], booms:[], pops:[], wave:-1, queue:[], waveT:0, banner:null, boss:null, score:0, kills:0, log:[], scroll:0, shake:0, over:false, won:false, hits:0});
  st = fresh();
  const say = (text, sub = '') => { st.banner = {text, sub, t:0}; };
  const nextWave = () => {
    st.wave++;
    if (st.wave >= WAVES.length) { st.boss = {x:W+180*U, y:H/2, hp:70, max:70, t:0, fire:1.5, phase:0, split:0, hit:0}; say('MERGE CONFLICT', 'Resolve it to ship'); env.sfx('boss'); return; }
    st.queue = []; let at = 1.2;
    for (const [kind, n, gap, pat] of WAVES[st.wave]) { for (let i = 0; i < n; i++) st.queue.push({at:at+i*gap, kind, pat, i}); at += n*gap*.55; }
    st.queue.sort((a, b) => a.at-b.at); st.waveT = 0; say(`Wave ${st.wave+1} of ${WAVES.length}`, WAVES[st.wave].map(([k]) => KINDS[k].name).join(', ')); env.sfx('go', {gain:.6});
  };
  const spawn = (kind, pat, i, x = W+40*U, y = null) => { const k = KINDS[kind], yy = y ?? (pat === 'line' ? H*(.2+((i*.137)%1)*.65) : pat === 'zig' ? H*(i%2 ? .3 : .7)+rand(-40, 40)*U : rand(H*.15, H*.85));
    st.foes.push({kind, pat, x, y:yy, y0:yy, hp:k.hp, r:k.r*U*1.3, v:k.v*U*(S.tall ? .8 : 1), t:rand(0, 3), fire:rand(1.2, 2.4), hit:0, grow:1}); };
  const hurt = () => { if (st.inv > 0) return; if (st.shield) { st.shield = false; st.inv = .8; env.sfx('crack'); return; } st.lives--; st.hits++; st.inv = 1.8; st.shake = env.calm ? 0 : .7; env.sfx('hurt');
    if (st.lives <= 0) { st.over = true; st.booms.push({x:st.x, y:st.y, t:0, r:90*U, col:'#FF3D7F'}); setTimeout(() => finish(false), 900); } };
  const kill = (f, k) => { st.kills++; st.score += k.pts; st.booms.push({x:f.x, y:f.y, t:0, r:f.r*2.2, col:k.col}); env.sfx('pop', {rate:rand(.9, 1.15), gain:.7});
    if (f.kind === 'leak') for (const d of [-1, 1]) spawn('bit', 'sine', 0, f.x, f.y+d*f.r);
    if (Math.random() < (f.kind === 'bit' ? .03 : .12)) { const p = Object.keys(POWERS)[Math.floor(Math.random()*3)]; st.drops.push({p, x:f.x, y:f.y, t:0}); } };

  const step = dt => {
    const {h} = inp.take(); if (h.has('KeyP') || h.has('Escape')) return env.pause?.();
    st.scroll += 420*U*dt; st.shake = Math.max(0, st.shake-dt*3); st.t += dt;
    for (const b of st.booms) b.t += dt; st.booms = st.booms.filter(b => b.t < .5); for (const p of st.pops) p.t += dt; st.pops = st.pops.filter(p => p.t < .9);
    if (st.banner) { st.banner.t += dt; if (st.banner.t > 2) st.banner = null; }
    if (st.over) return hud();
    // he moves with the keys, or follows the pointer
    const kx = ['ArrowRight', 'KeyD'].some(k => inp.keys.has(k))-['ArrowLeft', 'KeyA'].some(k => inp.keys.has(k)), ky = ['ArrowDown', 'KeyS'].some(k => inp.keys.has(k))-['ArrowUp', 'KeyW'].some(k => inp.keys.has(k));
    if (kx || ky) { st.tx += kx*560*U*dt; st.ty += ky*560*U*dt; } else if (inp.moved) { st.tx = inp.x+(S.tall ? 0 : 40*U); st.ty = inp.y-(inp.down && S.tall ? 70*U : 0); } inp.moved = false;
    st.tx = clamp(st.tx, W*.05, W*(S.tall ? .7 : .6)); st.ty = clamp(st.ty, H*.12, H*.92); const e = 1-Math.exp(-dt*16); st.x += (st.tx-st.x)*e; st.y += (st.ty-st.y)*e;
    st.inv = Math.max(0, st.inv-dt); st.spread = Math.max(0, st.spread-dt); st.cache = Math.max(0, st.cache-dt);
    // he fires by himself
    st.fire -= dt; if (st.fire <= 0) { st.fire = st.cache > 0 ? .085 : .17; const mx = st.x+60*U, angs = st.spread > 0 ? [-.16, 0, .16] : [0];
      for (const a of angs) st.shots.push({x:mx, y:st.y-4*U, vx:Math.cos(a)*1150*U, vy:Math.sin(a)*1150*U}); if (Math.random() < .5) env.sfx('shot', {gain:.18, rate:rand(.95, 1.1)}); }
    for (const s of st.shots) { s.x += s.vx*dt; s.y += s.vy*dt; } st.shots = st.shots.filter(s => s.x < W+20 && s.y > -20 && s.y < H+20 && !s.done);
    // the waves
    if (!st.boss) { st.waveT += dt; while (st.queue.length && st.queue[0].at <= st.waveT) { const q = st.queue.shift(); spawn(q.kind, q.pat, q.i); }
      if (!st.queue.length && !st.foes.length && st.wave < WAVES.length) { if (st.wave >= 0) st.log.push(`✓ wave ${st.wave+1}  ${WAVES[st.wave].map(([k]) => KINDS[k].name).join(', ')}`); nextWave(); } }
    for (const f of st.foes) { const k = KINDS[f.kind]; f.t += dt; f.hit = Math.max(0, f.hit-dt);
      if (f.pat === 'dash') { f.x -= f.v*dt*(f.t%1.6 < .5 ? .25 : 1.5); f.y += (st.y-f.y)*dt*.5; }
      else { f.x -= f.v*dt; if (f.pat === 'sine') f.y = f.y0+Math.sin(f.t*3)*70*U; if (f.pat === 'zig') f.y += Math.sin(f.t*5)*120*U*dt; }
      if (f.kind === 'leak') { f.grow = Math.min(1.6, f.grow+dt*.06); }
      if (f.kind === 'dep' && f.x < W*.95) { f.fire -= dt; if (f.fire <= 0) { f.fire = rand(1.4, 2.2); const a = Math.atan2(st.y-f.y, st.x-f.x); st.hostile.push({x:f.x, y:f.y, vx:Math.cos(a)*330*U, vy:Math.sin(a)*330*U}); } }
      const r = f.r*f.grow;
      for (const s of st.shots) if (!s.done && Math.hypot(s.x-f.x, s.y-f.y) < r+6*U) { s.done = true; f.hp--; f.hit = .08; if (f.hp <= 0) { f.dead = true; kill(f, k); break; } }
      if (!f.dead && Math.hypot(st.x-f.x, st.y-f.y) < r+30*U) { f.dead = true; kill(f, k); hurt(); }
      if (f.x < -60*U) f.dead = true; }
    st.foes = st.foes.filter(f => !f.dead);
    // the boss: two halves of a conflict, moving up and down, firing fans; at half its strength the halves split apart and fire faster
    const B = st.boss; if (B) { B.t += dt; B.hit = Math.max(0, B.hit-dt); const home = W*(S.tall ? .72 : .78); B.x += (home-B.x)*dt*1.2; B.y = H/2+Math.sin(B.t*.9)*H*.26; if (B.hp < B.max/2) B.split = Math.min(1, B.split+dt);
      B.fire -= dt; if (B.fire <= 0 && B.x < W*.9) { B.fire = B.split > .5 ? .85 : 1.3; const n = B.split > .5 ? 7 : 5; for (const side of B.split > .5 ? [-1, 1] : [0]) { const oy = B.y+side*B.split*90*U; for (let i = 0; i < n; i++) { const a = Math.PI+(i-(n-1)/2)*.2; st.hostile.push({x:B.x-60*U, y:oy, vx:Math.cos(a)*300*U, vy:Math.sin(a)*300*U}); } } }
      const bw = 150*U, bh = 92*U;
      for (const s of st.shots) { if (s.done) continue; for (const side of [-1, 1]) { const cy = B.y+side*(bh/2+B.split*90*U)*.55; if (Math.abs(s.x-B.x) < bw/2 && Math.abs(s.y-cy) < bh/2) { s.done = true; B.hp--; B.hit = .06; st.score += 20; break; } } }
      if (Math.abs(st.x-B.x) < bw/2+20*U && Math.abs(st.y-B.y) < bh+B.split*90*U) hurt();
      if (B.hp <= 0) { st.booms.push({x:B.x, y:B.y, t:0, r:260*U, col:'#F2C15B'}); st.score += 5000; st.boss = null; st.won = true; st.over = true; st.log.push('✓ MERGE CONFLICT  resolved'); say('Build passed', 'Shipped'); env.sfx('legend'); setTimeout(() => finish(true), 1300); } }
    for (const b of st.hostile) { b.x += b.vx*dt; b.y += b.vy*dt; if (Math.hypot(b.x-st.x, b.y-st.y) < 22*U) { b.done = true; hurt(); } } st.hostile = st.hostile.filter(b => !b.done && b.x > -20 && b.x < W+20 && b.y > -20 && b.y < H+20);
    for (const d of st.drops) { d.t += dt; d.x -= 160*U*dt; if (Math.hypot(d.x-st.x, d.y-st.y) < 46*U) { d.done = true; env.sfx('power');
      if (d.p === 'ci') st.spread = 9; else if (d.p === 'cache') st.cache = 9; else st.shield = true; st.pops.push({x:d.x, y:d.y-30*U, text:POWERS[d.p].name, col:POWERS[d.p].col, t:0}); } }
    st.drops = st.drops.filter(d => !d.done && d.x > -40);
    hud();
  };

  const bug = (g, f) => { const k = KINDS[f.kind], r = f.r*f.grow, wob = Math.sin(f.t*14)*.3;
    g.save(); g.translate(f.x, f.y); g.shadowColor = k.col; g.shadowBlur = 16; g.strokeStyle = k.col; g.lineWidth = Math.max(1.5, 2.2*U);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-r*.3+i*r*.35, s*r*.4); g.lineTo(-r*.5+i*r*.4, s*(r*1.05+Math.sin(f.t*12+i)*3)); g.stroke(); }
    g.beginPath(); g.moveTo(-r*.75, -r*.15); g.lineTo(-r*1.25, -r*(.6+wob*.2)); g.moveTo(-r*.75, r*.15); g.lineTo(-r*1.25, r*(.6-wob*.2)); g.stroke();
    g.fillStyle = f.hit > 0 ? '#fff' : '#16121c'; g.beginPath(); g.ellipse(0, 0, r, r*.72, 0, 0, TAU); g.fill(); g.stroke(); g.shadowBlur = 0;
    g.fillStyle = k.col; g.beginPath(); g.ellipse(-r*.62, 0, r*.3, r*.34, 0, 0, TAU); g.fill(); g.strokeStyle = k.col; g.globalAlpha = .55; g.beginPath(); g.moveTo(-r*.3, 0); g.lineTo(r*.9, 0); g.stroke(); g.globalAlpha = 1;
    if (f.kind !== 'bit' && r > 16) { g.fillStyle = 'rgba(244,244,245,.9)'; g.font = `700 ${Math.max(9, 11*U)}px ui-monospace, Menlo, monospace`; g.textAlign = 'center'; g.fillText(k.name, 0, r*.72+16*U); } g.restore(); };
  const bossDraw = (g, B) => { const bw = 150*U, bh = 92*U;
    for (const [side, head, col] of [[-1, '<<<<<<< HEAD', '#FF5F7E'], [1, '>>>>>>> main', '#78A8FF']]) { const cy = B.y+side*(bh/2+B.split*90*U)*.55;
      g.save(); g.translate(B.x+Math.sin(B.t*20)*(B.hit > 0 ? 3 : 0), cy); g.shadowColor = col; g.shadowBlur = 30; rr(g, -bw/2, -bh/2, bw, bh, 12*U); g.fillStyle = B.hit > 0 ? '#3a2430' : '#17131d'; g.fill(); g.strokeStyle = col; g.lineWidth = 3; g.stroke(); g.shadowBlur = 0;
      g.fillStyle = col; g.font = `700 ${Math.max(10, 14*U)}px ui-monospace, Menlo, monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(head, 0, -bh*.18);
      g.fillStyle = 'rgba(244,244,245,.75)'; g.font = `600 ${Math.max(9, 11.5*U)}px ui-monospace, Menlo, monospace`; g.fillText(side < 0 ? 'const x = mine;' : 'const x = theirs;', 0, bh*.2);
      for (const ey of [-1, 1]) { g.fillStyle = '#fff'; g.beginPath(); g.arc(-bw*.5-10*U, ey*bh*.22, 6*U, 0, TAU); g.fill(); } g.restore(); }
    if (B.split < .3) { g.fillStyle = '#F2C15B'; g.font = `700 ${Math.max(10, 13*U)}px ui-monospace, Menlo, monospace`; g.textAlign = 'center'; g.fillText('=======', B.x, B.y); }
    const w = Math.min(W*.5, 420*U), x = W/2-w/2, y = 76*U+(S.tall ? 70 : 60); g.fillStyle = 'rgba(255,255,255,.12)'; rr(g, x, y, w, 8, 4); g.fill(); g.fillStyle = '#F2C15B'; rr(g, x, y, w*B.hp/B.max, 8, 4); g.fill();
    g.fillStyle = '#F4F4F5'; g.font = `700 ${12}px "Host Grotesk", system-ui`; g.textAlign = 'center'; g.fillText('MERGE CONFLICT', W/2, y-8); };

  const draw = () => {
    const g = S.g, sh = st.shake*14*U; g.save(); if (sh) g.translate(rand(-sh, sh), rand(-sh, sh));
    bgSky.draw(g, st.scroll, 1);
    for (const d of st.drops) { const p = POWERS[d.p], s = 34*U, bob = Math.sin(d.t*5)*5*U; g.save(); g.translate(d.x, d.y+bob); g.shadowColor = p.col; g.shadowBlur = 20; rr(g, -s/2, -s/2, s, s, 9*U); g.fillStyle = '#121016'; g.fill(); g.strokeStyle = p.col; g.lineWidth = 2.5; g.stroke(); g.shadowBlur = 0;
      g.fillStyle = p.col; g.font = `800 ${18*U}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(p.mark, 0, 1); g.restore(); }
    for (const f of st.foes) bug(g, f);
    if (st.boss) bossDraw(g, st.boss);
    g.fillStyle = '#FF3D7F'; g.shadowColor = '#FF3D7F'; g.shadowBlur = 12; for (const b of st.hostile) { g.beginPath(); g.arc(b.x, b.y, 6*U, 0, TAU); g.fill(); } g.shadowBlur = 0;
    g.strokeStyle = st.spread > 0 ? '#7CF2B4' : '#FFE3EC'; g.lineWidth = 3*Math.max(.8, U); g.lineCap = 'round'; g.shadowColor = st.spread > 0 ? '#28C840' : '#FF3D7F'; g.shadowBlur = 10; g.beginPath(); for (const s of st.shots) { const l = .022; g.moveTo(s.x, s.y); g.lineTo(s.x-s.vx*l, s.y-s.vy*l); } g.stroke(); g.shadowBlur = 0;
    if (!(st.over && !st.won && st.lives <= 0)) { const blink = st.inv > 0 && Math.floor(st.inv*12)%2; if (!blink) him(g, 'fly', st.x, st.y, 170*U*(S.tall ? .85 : 1), 0, {glow:st.cache > 0 ? 22 : 8});
      if (st.shield) { g.save(); g.strokeStyle = 'rgba(36,150,237,.85)'; g.lineWidth = 3; g.shadowColor = '#2496ED'; g.shadowBlur = 20; g.beginPath(); g.arc(st.x, st.y, 74*U, 0, TAU); g.stroke(); g.restore(); } }
    for (const b of st.booms) { const k = b.t/.5; g.save(); g.globalAlpha = 1-k; g.strokeStyle = b.col; g.lineWidth = 4*(1-k)+1; g.shadowColor = b.col; g.shadowBlur = 20; g.beginPath(); g.arc(b.x, b.y, b.r*(.3+k*.9), 0, TAU); g.stroke();
      for (let i = 0; i < 8; i++) { const a = i/8*TAU+b.r; g.fillStyle = b.col; g.fillRect(b.x+Math.cos(a)*b.r*k*1.1, b.y+Math.sin(a)*b.r*k*1.1, 4, 4); } g.restore(); }
    for (const p of st.pops) shout(g, p.text, p.x, p.y-p.t*50*U, 20*U, 1-p.t/.9, p.col, p.col);
    if (st.banner) { const a = 1-smooth(st.banner.t, 1.4, 2); shout(g, st.banner.text, W/2, H*.42, (S.tall ? 34 : 54)*U, a, st.banner.text === 'MERGE CONFLICT' ? '#F2C15B' : '#fff', st.banner.text === 'MERGE CONFLICT' ? '#F2C15B' : '#FF3D7F'); if (st.banner.sub) shout(g, st.banner.sub, W/2, H*.42+46*U, 17*U, a*.85, '#d4d4d8', 'transparent'); }
    g.restore();
  };

  const hud = () => { const pw = [st.spread > 0 && 'CI green', st.shield && 'Docker', st.cache > 0 && 'Cache'].filter(Boolean);
    env.hud('left', `<span class="chip">${'<i class="hp"></i>'.repeat(Math.max(0, st.lives))}${'<i class="hp off"></i>'.repeat(3-Math.max(0, st.lives))}</span>${pw.map(p => `<span class="chip hot">${p}</span>`).join('')}`);
    env.hud('mid', `<span class="chip big">${fmt(st.score)}</span>`); env.hud('right', `<span class="chip">${st.boss ? 'Boss' : `Wave ${Math.max(1, st.wave+1)}/${WAVES.length}`}</span>`);
    env.hud('hint', touch() ? 'Drag to fly; he fires by himself' : '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>, the arrows or the mouse to fly; he fires by himself'); };
  const finish = won => {
    setTimeout(() => run.stop(), 2500); const b = best('bugs', st.score); if (!won) st.log.push(`✗ ${st.boss ? 'MERGE CONFLICT' : `wave ${st.wave+1}`}  build failed`);
    env.end({id:'bugs', won, title:won ? 'Build passed' : 'Build failed', big:fmt(st.score), label:won ? `Shipped with ${st.lives} ${st.lives === 1 ? 'life' : 'lives'} left` : `Stopped at ${st.boss ? 'the boss' : `wave ${st.wave+1} of ${WAVES.length}`}`, better:b.better && b.old != null,
      stats:[['Bugs fixed', fmt(st.kills)], ['Hits taken', fmt(st.hits)], ['Best before', b.old == null ? '—' : fmt(b.old)]], log:['$ npm run build', ...st.log].join('\n'), share:`Bug Blaster: ${fmt(st.score)}, build ${won ? 'passed' : 'failed'}`});
  };

  const run = loop(step, draw); let live = false;
  return {
    // (live: once a run has started, a preview still waiting for its picture must not replace it; redraw: the same moment again after a resize)
    async start() { live = true; await ready([SPRITE('fly').src]); size(); st = fresh(); hud(); run.start(); },
    pause() { run.stop(); }, resume() { inp.take(); run.start(); },
    stop() { run.stop(); inp.off(); removeEventListener('resize', onSize); },
    redraw() { size(); draw(); },
    async preview() { await ready([SPRITE('fly').src]); if (live) return; size(); st = fresh(); st.wave = 2; st.x = W*.2; st.y = H*.55; st.score = 6450; st.kills = 31; st.spread = 5;
      [['nul', .55, .32], ['loop', .66, .6], ['race', .78, .42], ['dep', .86, .7], ['leak', .72, .24], ['nul', .92, .5]].forEach(([k, x, y], i) => { spawn(k, 'line', i, W*x, H*y); st.foes[i].t = i; });
      for (let i = 0; i < 9; i++) st.shots.push({x:W*.25+i*W*.035, y:H*.55+(i%3-1)*i*4*U, vx:1150*U, vy:(i%3-1)*170*U}); st.hostile.push({x:W*.7, y:H*.62, vx:0, vy:0}, {x:W*.63, y:H*.66, vx:0, vy:0}); st.drops.push({p:'docker', x:W*.48, y:H*.78, t:0});
      st.booms.push({x:W*.5, y:H*.4, t:.15, r:50*U, col:'#FF5F7E'}); st.scroll = 900; hud(); draw(); },
  };
}
