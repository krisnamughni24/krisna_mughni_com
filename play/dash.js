// Sky Dash: he flies to the right for as long as he can. Holding a key, the mouse button or the screen lifts him; letting go lets him drift down.
// The windows of my projects come at him cracked, and touching one ends the run. Pink pulses: ten in a row give a boost (twice the distance, faster,
// and he smashes through windows). The score is how far he flew.
import {stage, input, loop, grid, touch, win, heart, him, shout, cracks, ready, SPRITE, best, store, fmt, clamp, mix, rand, smooth, TAU} from './core.js';

export function make(env) {
  const S = stage(env.canvas), inp = input(env.canvas), works = env.works.filter(w => w.pic);
  let W, H, U, bg, px, sw, st;
  const size = () => { S.fit(); ({W, H, U} = S); bg = grid(W, H); px = W*(S.tall ? .18 : .22); sw = 200*U*(S.tall ? 1.15 : 1); };
  const fresh = () => ({t:0, dist:0, y:H*.5, vy:0, walls:[], beats:[], bits:[], next:W*.9, nextBeat:W*.6, hearts:0, chain:0, boost:0, longest:0, boostT:0, passed:[], dead:0, shake:0, score:0, flash:0, over:false});
  size(); st = fresh();
  addEventListener('resize', onSize); function onSize() { size(); }

  const holding = () => inp.down || ['Space', 'ArrowUp', 'KeyW'].some(k => inp.keys.has(k));
  const speed = () => Math.min(950, 430+7*st.t)*U*(st.boost > 0 ? 1.6 : 1);
  const spawnWall = x => {
    const pair = st.t > 30 && Math.random() < .35, it = () => works[Math.floor(Math.random()*works.length)];
    const one = (y, w) => ({it:it(), x, y, w, rot:rand(-.15, .15), amp:st.t > 18 && Math.random() < .4 ? rand(30, 70)*U : 0, ph:Math.random()*TAU, crack:cracks(), passed:false, broken:0});
    if (pair) { const gap = rand(250, 300)*U, mid = rand(H*.3, H*.7), w = rand(200, 260)*U, h = w*.62; st.walls.push(one(mid-gap/2-h/2, w), one(mid+gap/2+h/2, w)); }
    else st.walls.push(one(rand(H*.16, H*.84), rand(190, 290)*U));
  };
  const spawnBeats = x => { const y0 = rand(H*.25, H*.75), dy = rand(-1, 1)*80*U; for (let i = 0; i < 5; i++) st.beats.push({x:x+i*62*U, y:y0+dy*Math.sin(i/4*Math.PI), got:0}); };
  const burst = (x, y, n, col) => { for (let i = 0; i < n; i++) { const a = Math.random()*TAU, v = rand(120, 520)*U; st.bits.push({x, y, vx:Math.cos(a)*v, vy:Math.sin(a)*v, l:rand(.4, .9), t:0, col}); } };

  const step = dt => {
    const {h} = inp.take();
    if (h.has('KeyP') || h.has('Escape')) return env.pause?.();
    st.t += dt; st.flash = Math.max(0, st.flash-dt*2); st.shake = Math.max(0, st.shake-dt*3);
    if (st.dead) {
      st.dead += dt; st.vy += 1400*U*dt; st.y += st.vy*dt; st.rot += dt*5;
      for (const b of st.bits) { b.t += dt; b.x += b.vx*dt; b.y += b.vy*dt; b.vy += 600*U*dt; }
      if (st.dead > 1.1 && !st.over) { st.over = true; finish(); }
      if (st.dead > 3) run.stop();
      return;
    }
    const v = speed(); st.dist += v*dt; st.score += v*dt*(st.boost > 0 ? 2 : 1)/(40*U);
    if (st.boost > 0) { st.boost -= dt; st.boostT += dt; st.longest = Math.max(st.longest, st.boostT); if (st.boost <= 0) st.boostT = 0; }
    st.vy += (holding() ? -2400 : 1900)*U*dt; st.vy = clamp(st.vy, -820*U, 820*U); st.y += st.vy*dt;
    const top = H*.13, bot = H*.93; if (st.y < top) { st.y = top; st.vy = 0; } if (st.y > bot) { st.y = bot; st.vy = 0; }
    // the world moves left
    st.next -= v*dt; st.nextBeat -= v*dt;
    if (st.next <= W+200*U) { spawnWall(W+260*U); st.next += mix(560, 310, clamp(st.t/90))*U+rand(0, 140)*U; }
    if (st.nextBeat <= W+100*U) { spawnBeats(W+120*U); st.nextBeat += rand(700, 1100)*U; }
    const cx = px+sw*.08, rx = sw*.26, ry = sw*.16;
    for (const w of st.walls) {
      w.x -= v*dt; const y = w.y+Math.sin(st.t*1.6+w.ph)*w.amp;
      if (w.broken) { w.broken += dt; continue; }
      if (!w.passed && w.x < px) { w.passed = true; if (!st.passed.includes(w.it.slug)) st.passed.push(w.it.slug); }
      const hw = w.w/2*.88, hh = w.w*.62/2*.82, qx = clamp(cx, w.x-hw, w.x+hw), qy = clamp(st.y, y-hh, y+hh);
      if (((qx-cx)/rx)**2+((qy-st.y)/ry)**2 < 1) {
        if (st.boost > 0) { w.broken = .001; burst(w.x, y, 26, '#FF8DB2'); st.score += 50; env.sfx('crack'); st.shake = env.calm ? 0 : .4; }
        else { st.dead = .001; st.rot = 0; st.vy = -300*U; burst(cx, st.y, 40, '#FFC2D6'); env.sfx('crash'); st.shake = env.calm ? 0 : 1; st.flash = env.calm ? 0 : .8; }
      }
    }
    st.walls = st.walls.filter(w => w.x > -400*U && (!w.broken || w.broken < .5));
    for (const b of st.beats) {
      b.x -= v*dt; if (b.got) { b.got += dt; continue; }
      if (Math.hypot(b.x-cx, b.y-st.y) < 46*U) { b.got = .001; st.hearts++; st.chain++; env.sfx('pulse', {rate:1+Math.min(st.chain, 10)*.05}); burst(b.x, b.y, 8, '#FF3D7F');
        if (st.chain >= 10) { st.chain = 0; st.boost = 5; st.boostT = 0; env.sfx('boost'); st.flash = env.calm ? 0 : .5; } }
      else if (b.x < px-60*U && !b.missed) { b.missed = true; st.chain = 0; }
    }
    st.beats = st.beats.filter(b => b.x > -80*U && (!b.got || b.got < .35));
    for (const b of st.bits) { b.t += dt; b.x += b.vx*dt-v*dt*.3; b.y += b.vy*dt; b.vy += 600*U*dt; } st.bits = st.bits.filter(b => b.t < b.l);
    hud();
  };

  const draw = () => {
    const g = S.g, sh = st.shake*14*U; g.save(); if (sh) g.translate(rand(-sh, sh), rand(-sh, sh));
    bg.draw(g, st.dist, st.dead ? .2 : st.boost > 0 ? 1.6 : 1);
    if (st.boost > 0) { const r = g.createRadialGradient(px, st.y, 0, px, st.y, W*.45); r.addColorStop(0, 'rgba(255,61,127,.35)'); r.addColorStop(1, 'rgba(255,61,127,0)'); g.fillStyle = r; g.fillRect(0, 0, W, H); }
    for (const w of st.walls) { const y = w.y+Math.sin(st.t*1.6+w.ph)*w.amp; if (w.broken) { win(g, w.it, w.x, y, w.w*(1+w.broken), w.rot+w.broken*3, {crack:w.crack, alpha:1-w.broken*2}); continue; } win(g, w.it, w.x, y, w.w, w.rot, {crack:w.crack}); }
    for (const b of st.beats) heart(g, b.x, b.y-(b.got ? b.got*60*U : 0), 34*U*(1+(b.got || 0)*2), b.got ? 1-b.got/.35 : 1);
    // his trail and him
    if (!st.dead) { const tr = g.createLinearGradient(0, 0, px, 0); tr.addColorStop(0, 'rgba(255,61,127,0)'); tr.addColorStop(1, st.boost > 0 ? 'rgba(255,90,150,.75)' : 'rgba(255,61,127,.45)'); g.save(); g.filter = 'blur(10px)'; g.fillStyle = tr; g.beginPath(); g.ellipse(px*.55, st.y+sw*.1, px*.55, sw*.13, -.1, 0, TAU); g.fill(); g.restore(); }
    const rot = st.dead ? st.rot : clamp(st.vy/(820*U), -1, 1)*.32;
    him(g, st.boost > 0 || st.chain >= 7 ? 'flyglad' : 'fly', px, st.y, sw, rot, {glow:st.boost > 0 ? 30 : 12});
    for (const b of st.bits) { g.globalAlpha = 1-b.t/b.l; g.fillStyle = b.col; g.fillRect(b.x, b.y, 3*U+1, 3*U+1); } g.globalAlpha = 1;
    if (st.boost > 0 && st.boostT < 1.2) shout(g, 'BOOST ×2', W/2, H*.26, 64*U, 1-smooth(st.boostT, .8, 1.2));
    if (st.flash) { g.fillStyle = `rgba(255,255,255,${st.flash*.35})`; g.fillRect(0, 0, W, H); }
    g.restore();
  };

  const hud = () => { env.hud('left', `<span class="chip"><i class="hp"></i>${st.hearts}<span class="beads">${'<b></b>'.repeat(st.chain)}${'<b class="off"></b>'.repeat(10-st.chain)}</span></span>`);
    env.hud('mid', `<span class="chip big">${fmt(st.score)} m</span>`); env.hud('right', `<span class="chip"><span class="lbl">Best</span> ${fmt(Math.max(st.best0 || 0, st.score))} m</span>`);
    env.hud('hint', touch() ? 'Hold anywhere to rise' : '<kbd>Space</kbd> or hold the mouse to rise'); };

  const finish = () => {
    const m = Math.round(st.score), b = best('dash', m);
    env.end({id:'dash', title:'Run over', big:`${fmt(m)} m`, label:`You flew past ${st.passed.length} window${st.passed.length === 1 ? '' : 's'}`, better:b.better && b.old != null,
      stats:[['Pulses', fmt(st.hearts)], ['Longest boost', `${st.longest.toFixed(1)} s`], ['Best before', b.old == null ? '—' : `${fmt(b.old)} m`]], cards:st.passed.slice(-8), cardsLabel:'Windows you flew past: open them in My Work'});
  };

  const run = loop(step, draw); let live = false;
  return {
    // (live: once a run has started, a preview still waiting for its pictures must not replace it; redraw: the same moment again after a resize)
    async start() { live = true; await ready([SPRITE('fly').src, SPRITE('flyglad').src, ...works.map(w => w.pic)]); st = fresh(); st.best0 = store.get('best:dash', 0); hud(); run.start(); },
    pause() { run.stop(); }, resume() { inp.take(); run.start(); },
    stop() { run.stop(); inp.off(); removeEventListener('resize', onSize); },
    redraw() { size(); draw(); },
    async preview() { await ready([SPRITE('fly').src, ...works.map(w => w.pic)]); if (live) return; size(); st = fresh(); st.t = 24; st.y = H*.48; st.hearts = 12; st.chain = 4; for (let x = W*.45; x < W*1.1; x += 330*U) spawnWall(x); spawnBeats(px+180*U); hud(); draw(); },
  };
}
