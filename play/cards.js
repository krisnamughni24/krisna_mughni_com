// Card Catcher: my projects fly past as cards for 60 seconds, and he flies up and down to catch them. Gold (Legendary: games out on Steam) is worth 500,
// blue (Rare: the businesses) 200, grey (Epic: the rest) 100, times the combo; three gold in a row add 1000. Cracked cards break the combo, and the third
// one ends the run. Every card caught goes into the visitor's collection (kept in the browser), and the result opens each one in My Work.
import {stage, input, loop, sky, win, him, shout, cracks, ready, SPRITE, best, store, fmt, clamp, rand, TAU} from './core.js';

const TIME = 60, POINTS = {gold:500, soon:300, rare:200, epic:100};

export function make(env) {
  const S = stage(env.canvas), inp = input(env.canvas), works = env.works;
  let W, H, U, bg, px, sw, st;
  const size = () => { S.fit(); ({W, H, U} = S); bg = sky(W, H, {top:'#120e18', mid:'#181220', bottom:'#21121f', streaks:16}); px = W*(S.tall ? .2 : .19); sw = 210*U*(S.tall ? 1.1 : 1); };
  const fresh = () => ({t:0, y:H*.5, ty:H*.5, cards:[], flying:[], pops:[], next:.4, score:0, combo:0, bestCombo:0, gold:0, goldRun:0, strikes:0, caught:[], shake:0, over:false, scroll:0, banner:null, lastTap:0});
  size(); st = fresh();
  const onSize = () => size(); addEventListener('resize', onSize);
  const pick = () => works[Math.floor(Math.random()*works.length)];
  const spawn = () => { const cracked = st.t > 4 && Math.random() < .2, it = pick(), w = rand(150, 210)*U;
    st.cards.push({it, x:W+w, y:rand(H*.2, H*.86), w, rot:rand(-.2, .2), spin:rand(-.4, .4), v:rand(300, 470)*U*(1+st.t/90), wob:rand(0, TAU), amp:Math.random() < .35 ? rand(20, 60)*U : 0, cracked, crack:cracked ? cracks(4) : null}); };

  const step = dt => {
    const {h} = inp.take(); if (h.has('KeyP') || h.has('Escape')) return env.pause?.();
    st.scroll += 300*U*dt; st.shake = Math.max(0, st.shake-dt*3);
    if (st.over) return;
    st.t += dt; if (st.t >= TIME) { st.over = true; finish(true); return; }
    // he follows the pointer, or the keys
    const up = ['ArrowUp', 'KeyW'].some(k => inp.keys.has(k)), dn = ['ArrowDown', 'KeyS'].some(k => inp.keys.has(k));
    if (up || dn) st.ty += (dn - up)*760*U*dt; else if (inp.moved) st.ty = inp.y;
    inp.moved = false; st.ty = clamp(st.ty, H*.16, H*.92); st.y += (st.ty-st.y)*(1-Math.exp(-dt*11));
    st.next -= dt; if (st.next <= 0) { spawn(); st.next = rand(.42, .8)*Math.max(.55, 1-st.t/120); }
    const hx = px+sw*.24, hy = st.y-sw*.05;
    for (const c of st.cards) {
      c.x -= c.v*dt; c.rot += c.spin*dt*.3; const y = c.y+Math.sin(st.t*2+c.wob)*c.amp;
      if (Math.abs(c.x-hx) < c.w*.5+30*U && Math.abs(y-hy) < c.w*.31+70*U) {
        c.done = true;
        if (c.cracked) { st.strikes++; st.combo = 0; st.goldRun = 0; st.shake = env.calm ? 0 : .6; env.sfx('crack'); st.pops.push({x:c.x, y, t:0, text:'Cracked', col:'#FF8DB2'}); if (st.strikes >= 3) { st.over = true; setTimeout(() => finish(false), 500); } }
        else { st.combo++; st.bestCombo = Math.max(st.bestCombo, st.combo); const tier = c.it.tier, mult = 1+Math.floor(st.combo/5)*.25, pts = Math.round((POINTS[tier] || 100)*mult); st.score += pts;
          st.goldRun = tier === 'gold' ? st.goldRun+1 : 0; if (tier === 'gold') st.gold++;
          let bonus = ''; if (st.goldRun === 3) { st.score += 1000; st.goldRun = 0; st.banner = {text:'LEGENDARY CHAIN ×3', t:0}; bonus = ' +1000'; env.sfx('legend'); } else env.sfx(tier === 'gold' ? 'legend' : 'catch', {rate:1+Math.min(st.combo, 12)*.03});
          st.caught.push(c.it.slug); st.flying.push({it:c.it, x:c.x, y, w:c.w, rot:c.rot, tier, t:0});
          st.pops.push({x:c.x, y:y-c.w*.4, t:0, text:`+${pts}${bonus}`, col:tier === 'gold' ? '#F2C15B' : tier === 'rare' ? '#9CC3FF' : '#fff'}); }
      } else if (c.x < -c.w) { c.done = true; if (!c.cracked) { st.combo = 0; st.goldRun = 0; } }
    }
    st.cards = st.cards.filter(c => !c.done);
    for (const f of st.flying) f.t += dt; st.flying = st.flying.filter(f => f.t < .6);
    for (const p of st.pops) p.t += dt; st.pops = st.pops.filter(p => p.t < .9);
    if (st.banner) { st.banner.t += dt; if (st.banner.t > 1.4) st.banner = null; }
    hud();
  };

  const draw = () => {
    const g = S.g, sh = st.shake*12*U; g.save(); if (sh) g.translate(rand(-sh, sh), rand(-sh, sh));
    bg.draw(g, st.scroll, .8);
    for (const c of st.cards) win(g, c.it, c.x, c.y+Math.sin(st.t*2+c.wob)*c.amp, c.w, c.rot, {tier:c.cracked ? null : c.it.tier === 'soon' ? null : c.it.tier, crack:c.crack, alpha:c.cracked ? .92 : 1});
    him(g, 'reach', px, st.y, sw, 0, {glow:st.combo >= 5 ? 26 : 10});
    // the tray, bottom left: the last cards caught; a card caught flies into it
    const ty = H-(S.tall ? 70 : 54)*U-20, tw = 70*U;
    st.caught.slice(-8).forEach((s, i) => { const it = works.find(w => w.slug === s); win(g, it, 24+tw/2+i*(tw+6), ty, tw, 0, {tier:it.tier === 'gold' ? 'gold' : it.tier === 'rare' ? 'rare' : null}); });
    for (const f of st.flying) { const k = f.t/.6, n = Math.min(7, st.caught.length-1), tx = 24+tw/2+n*(tw+6); win(g, f.it, f.x+(tx-f.x)*k*k, f.y+(ty-f.y)*k*k, f.w+(tw-f.w)*k, f.rot*(1-k), {tier:f.tier === 'gold' ? 'gold' : f.tier === 'rare' ? 'rare' : null, alpha:1}); }
    for (const p of st.pops) shout(g, p.text, p.x, p.y-p.t*70*U, 26*U, 1-p.t/.9, p.col, p.col === '#fff' ? '#FF3D7F' : p.col);
    if (st.banner) shout(g, st.banner.text, W/2, H*.25, 50*U, 1-Math.max(0, st.banner.t-1)/.4, '#F2C15B', '#F2C15B');
    // the last ten seconds: a thin bar of time along the bottom
    g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(0, H-4, W, 4); g.fillStyle = st.t > TIME-10 ? '#FF3D7F' : '#F4F4F5'; g.fillRect(0, H-4, W*(1-st.t/TIME), 4);
    g.restore();
  };

  const hud = () => { env.hud('left', `<span class="chip">${st.caught.length} caught</span><span class="chip">${'<i class="hp"></i>'.repeat(3-st.strikes)}${'<i class="hp off"></i>'.repeat(st.strikes)}</span>`);
    env.hud('mid', `<span class="chip big">${fmt(st.score)}</span>`); env.hud('right', `<span class="chip ${st.combo >= 5 ? 'hot' : ''}"><span class="lbl">Combo</span> ×${st.combo}</span><span class="chip ${TIME-st.t < 10 ? 'hot' : ''}">${Math.ceil(TIME-st.t)} s</span>`);
    env.hud('hint', S.tall ? 'Drag to fly up and down' : '<kbd>↑</kbd><kbd>↓</kbd> or the mouse to fly up and down'); };

  const finish = timeUp => {
    const got = [...new Set(st.caught)], had = new Set(store.get('cards') || []), fresh_ = got.filter(s => !had.has(s)).length, all = new Set([...had, ...got]); store.set('cards', [...all]);
    const n = st.caught.length, b = best('cards', n);
    env.end({id:'cards', title:timeUp ? 'Time up' : 'Three cracked cards', big:`${n} caught`, label:`${fmt(st.score)} points · ${fresh_} new to your collection, now ${all.size} of ${works.length} projects`, better:b.better && b.old != null,
      stats:[['Legendary', fmt(st.gold)], ['Best combo', `×${st.bestCombo}`], ['Best before', b.old == null ? '—' : `${b.old} caught`]], cards:got.slice(-12), cardsLabel:'Cards you caught: open any of them in My Work', share:`Card Catcher: ${n} projects caught`});
  };

  const run = loop(step, draw);
  return {
    async start() { await ready([SPRITE('reach').src, ...works.map(w => w.pic)]); st = fresh(); hud(); run.start(); },
    pause() { run.stop(); }, resume() { inp.take(); run.start(); },
    stop() { run.stop(); inp.off(); removeEventListener('resize', onSize); },
    async preview() { await ready([SPRITE('reach').src, ...works.map(w => w.pic)]); size(); st = fresh(); st.t = 14; for (let i = 0; i < 6; i++) { spawn(); const c = st.cards[i]; c.x = W*(.42+i*.11); } st.caught = works.slice(0, 5).map(w => w.slug); st.score = 2350; st.combo = 4; hud(); draw(); },
  };
}
