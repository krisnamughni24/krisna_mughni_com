// Gamelan Rush: notes roll in from the right along four lanes and are struck as they reach the pink line, on the song's beat. Perfect, great and good
// by how close the strike is; long notes are held to their end; a long combo starts Gamelan Fever (twice the points). The songs and their charts come
// from studio/play_sound.py (play/songs.json); the song plays through the site's sound, and its clock is the clock of the notes.
import {stage, input, loop, him, shout, ready, SPRITE, best, store, fmt, clamp, rand, smooth, TAU, rr} from './core.js';

let SONGS = null; export const songs = () => SONGS ??= fetch('play/songs.json?v=1').then(r => r.json());
const LEAD = 2.2, TRAVEL = 1.7, WIN = {p:.055, g:.1, o:.15}, PTS = {p:300, g:200, o:100}, WORD = {p:'PERFECT', g:'GREAT', o:'GOOD', m:'MISS'}, KEYS = {KeyD:0, KeyF:1, KeyJ:2, KeyK:3};
const COLS = [['#FFF1C9', '#E9B44C', '#8a5a1c'], ['#F6E6FF', '#C98BFF', '#6a3d8f'], ['#FFF1C9', '#E9B44C', '#8a5a1c'], ['#F6E6FF', '#C98BFF', '#6a3d8f']];

export function make(env) {
  const S = stage(env.canvas), inp = input(env.canvas);
  let W, H, U, top, lh, hitX, pps, song = null, notes = [], st, audio = null, buf = null, src = null, t0 = 0, pausedAt = null, run, bgCache = null;
  const size = () => { S.fit(); ({W, H, U} = S); top = H*(S.tall ? .27 : .3); lh = H*(S.tall ? .5 : .56)/4; hitX = W*(S.tall ? .2 : .2); pps = (W-hitX+80*U)/TRAVEL; bgCache = null; };
  size();
  const onSize = () => size(); addEventListener('resize', onSize);
  const fresh = () => ({score:0, combo:0, max:0, fever:false, feverT:0, n:{p:0, g:0, o:0, m:0}, judge:null, flashes:[], held:new Set(), ptr:new Map(), over:false});
  st = fresh();
  const clock = () => audio ? audio.ctx.currentTime-t0-(audio.ctx.outputLatency || audio.ctx.baseLatency || 0) : performance.now()/1000-t0;
  const laneY = i => top+i*lh+lh/2;

  const press = (lane, t) => {
    let best_ = null; for (const n of notes) { if (n.lane !== lane || n.j) continue; const d = Math.abs(n.t-t); if (d <= WIN.o && (!best_ || d < Math.abs(best_.t-t))) best_ = n; if (n.t > t+WIN.o) break; }
    st.flashes.push({lane, t:0, hit:!!best_});
    if (!best_) return;
    const d = Math.abs(best_.t-t), k = d <= WIN.p ? 'p' : d <= WIN.g ? 'g' : 'o'; best_.j = k; st.n[k]++; st.combo++; st.max = Math.max(st.max, st.combo);
    if (st.combo >= 40 && !st.fever) { st.fever = true; st.feverT = 0; env.sfx('boost'); }
    st.score += PTS[k]*(st.fever ? 2 : 1)*(1+Math.floor(st.combo/25)*.1); st.judge = {k, t:0};
    if (best_.d > 0) best_.holding = true;
  };
  const release = (lane, t) => { for (const n of notes) if (n.lane === lane && n.holding) { n.holding = false; if (t < n.t+n.d-.12) { n.broke = true; st.combo = 0; st.fever = false; } else { n.done = true; st.score += 100; } } };
  const miss = () => { st.n.m++; st.combo = 0; st.fever = false; st.judge = {k:'m', t:0}; env.sfx('miss', {gain:.5}); };

  const step = dt => {
    const {h, t: taps} = inp.take(); if (h.has('KeyP') || h.has('Escape')) return env.pause?.();
    const t = clock();
    for (const [code, lane] of Object.entries(KEYS)) { if (h.has(code)) press(lane, t); if (st.held.has(code) && !inp.keys.has(code)) release(lane, t); }
    st.held = new Set([...Object.keys(KEYS)].filter(c => inp.keys.has(c)));
    for (const tp of taps) { const lane = clamp(Math.floor((tp.y-top)/lh), 0, 3); if (tp.y < top-lh*.5 || tp.y > top+lh*4.5) continue;
      if (tp.up) { const l = st.ptr.get(tp.id); if (l != null) { release(l, t); st.ptr.delete(tp.id); } } else { st.ptr.set(tp.id, lane); press(lane, t); } }
    for (const n of notes) {
      if (!n.j && t-n.t > WIN.o) { n.j = 'm'; miss(); }
      if (n.holding && t >= n.t+n.d) { n.holding = false; n.done = true; st.score += 100; }
    }
    if (st.judge) st.judge.t += dt; for (const f of st.flashes) f.t += dt; st.flashes = st.flashes.filter(f => f.t < .3); if (st.fever) st.feverT += dt;
    if (!st.over && t > song.end) { st.over = true; finish(); }
    hud(t);
  };

  const kettle = (g, x, y, s, c) => { const r = g.createRadialGradient(x, y-s*.08, 0, x, y, s/2); r.addColorStop(0, c[0]); r.addColorStop(.14, c[0]); r.addColorStop(.15, c[1]); r.addColorStop(.36, c[1]); r.addColorStop(.4, c[2]); r.addColorStop(.44, c[1]); r.addColorStop(.66, c[1]); r.addColorStop(.7, c[2]); r.addColorStop(1, c[2]);
    g.save(); g.shadowColor = c[1]; g.shadowBlur = s*.35; g.fillStyle = r; g.beginPath(); g.arc(x, y, s/2, 0, TAU); g.fill(); g.restore(); };
  const draw = () => {
    const g = S.g, t = song ? clock() : 0;
    if (!bgCache) { bgCache = document.createElement('canvas'); bgCache.width = Math.round(W); bgCache.height = Math.round(H); const b = bgCache.getContext('2d'), r = b.createRadialGradient(W*.5, H*.3, 0, W*.5, H*.3, Math.max(W, H)); r.addColorStop(0, '#1d1424'); r.addColorStop(.6, '#110d15'); r.addColorStop(1, '#09080b'); b.fillStyle = r; b.fillRect(0, 0, W, H);
      for (let i = 0; i < W*H/7000; i++) { b.globalAlpha = .1+Math.random()*.4; b.fillStyle = '#fff'; b.fillRect(Math.random()*W, Math.random()*H, 1.5, 1.5); } b.globalAlpha = 1; }
    g.drawImage(bgCache, 0, 0, W, H);
    for (let i = 0; i < 4; i++) { const y = top+i*lh, lg = g.createLinearGradient(0, 0, W, 0); lg.addColorStop(0, st.held.has(Object.keys(KEYS)[i]) ? 'rgba(255,61,127,.22)' : 'rgba(255,61,127,.1)'); lg.addColorStop(.4, 'rgba(255,255,255,.025)'); lg.addColorStop(1, 'rgba(255,255,255,.01)');
      g.fillStyle = lg; g.fillRect(0, y+3, W, lh-6); g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(0, y+2, W, 1); }
    // the strike line, a ring for each lane, and the keys on wide screens
    g.save(); g.shadowColor = '#FF3D7F'; g.shadowBlur = 14; g.fillStyle = '#FF3D7F'; g.fillRect(hitX-2, top-8, 4, lh*4+16); g.restore();
    for (let i = 0; i < 4; i++) { const y = laneY(i), f = st.flashes.filter(x => x.lane === i).pop(), r = lh*.36;
      g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(hitX, y, r, 0, TAU); g.stroke();
      if (f) { const k = f.t/.3; g.strokeStyle = f.hit ? `rgba(255,200,150,${1-k})` : `rgba(255,255,255,${.4*(1-k)})`; g.lineWidth = 4; g.beginPath(); g.arc(hitX, y, r*(1+k*.6), 0, TAU); g.stroke(); }
      if (!S.tall) { g.fillStyle = 'rgba(255,255,255,.08)'; rr(g, hitX-r-46*U, y-15, 30, 30, 8); g.fill(); g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 1; g.stroke(); g.fillStyle = '#F4F4F5'; g.font = '700 14px "Host Grotesk", system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('DFJK'[i], hitX-r-46*U+15, y); } }
    if (!S.tall) him(g, st.fever ? 'glad' : 'hover', hitX-lh*.36-140*U, top+lh*2.5, 130*U, 0, {glow:st.fever ? 24 : 0});
    // the notes: tails first, then heads
    const s = lh*.62;
    for (const n of notes) { if (n.d <= 0 || n.done || n.broke) continue; const x0 = hitX+(n.t-t)*pps, x1 = hitX+(n.t+n.d-t)*pps; if (x1 < hitX-s || x0 > W+s) continue; const y = laneY(n.lane);
      g.fillStyle = n.holding ? 'rgba(255,190,120,.75)' : 'rgba(233,180,76,.38)'; rr(g, Math.max(n.holding ? hitX : x0, x0), y-s*.18, Math.max(0, x1-Math.max(n.holding ? hitX : x0, x0)), s*.36, s*.18); g.fill(); }
    for (const n of notes) { if (n.j && !n.holding) continue; const x = n.holding ? hitX : hitX+(n.t-t)*pps; if (x > W+s || x < -s) continue; kettle(g, x, laneY(n.lane), s, COLS[n.lane]); }
    if (st.judge && st.judge.t < .5) { const k = st.judge.k; shout(g, WORD[k], hitX, top-48*U, 32*U, 1-st.judge.t/.5, k === 'm' ? '#aaa' : '#fff', k === 'm' ? '#555' : '#FF3D7F'); if (st.combo > 2) shout(g, `${st.combo} combo`, hitX, top-18*U, 15*U, 1-st.judge.t/.5, '#FFB3CC'); }
    if (st.fever) { g.save(); const a = .5+.2*Math.sin(t*8); g.strokeStyle = `rgba(255,61,127,${a})`; g.lineWidth = 18; g.shadowColor = '#FF3D7F'; g.shadowBlur = 60; g.strokeRect(-9, -9, W+18, H+18); g.restore(); if (st.feverT < 1.4) shout(g, 'GAMELAN FEVER', W/2, top-100*U, 44*U, 1-smooth(st.feverT, 1, 1.4)); }
    if (song) { const k = clamp(t/song.sec); g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(0, H-5, W, 5); g.fillStyle = '#FF3D7F'; g.fillRect(0, H-5, W*k, 5); }
    if (song && t < 0) shout(g, t > -1 ? 'Go' : '', W/2, H*.5, 60*U, 1);
  };

  const acc = () => { const n = st.n, tot = n.p+n.g+n.o+n.m; return tot ? (n.p+.7*n.g+.4*n.o)/tot : 1; };
  const hud = t => { env.hud('left', `<span class="chip">${fmt(st.score)}</span>${st.fever ? '<span class="chip hot">Fever ×2</span>' : ''}`); env.hud('mid', `<span class="chip">♪ ${song?.title ?? ''}</span>`);
    env.hud('right', `<span class="chip"><span class="lbl">Accuracy</span> ${(acc()*100).toFixed(1)}%</span>`); env.hud('hint', S.tall ? 'Tap a lane as its note reaches the line' : env.audio() ? '' : 'Sound is off: turn it on to hear the song'); };

  const finish = () => {
    stopSound(); env.duck(false);
    const a = acc(), grade = a >= .95 ? 'S' : a >= .9 ? 'A' : a >= .8 ? 'B' : a >= .65 ? 'C' : 'D', score = Math.round(st.score), b = best('gamelan', score); best(`gamelan-${song.id}`, score);
    const nm = (window.WORK || []).flatMap(f => f.items).find(i => i.slug === 'nusantara-music');
    env.end({id:'gamelan', title:'Song clear', big:fmt(score), label:`${song.title} · ${song.level}`, grade, better:b.better && b.old != null,
      stats:[['Accuracy', `${(a*100).toFixed(1)}%`], ['Max combo', fmt(st.max)], ['Perfect', fmt(st.n.p)]], link:nm?.link ? ['Like the sound? Play a whole gamelan in', 'Nusantara Music', nm.link[1]] : null, share:`Gamelan Rush: ${fmt(score)} (${grade}) on ${song.title}`});
  };
  const stopSound = () => { try { src?.stop(); } catch {} src = null; };
  const startSound = from => { audio = env.audio(); if (!audio || !buf) { audio = null; t0 = performance.now()/1000-from; return; }
    const c = audio.ctx, at = c.currentTime+.06; src = c.createBufferSource(); src.buffer = buf; src.connect(audio.out); if (from < 0) src.start(at-from, 0); else src.start(at, from); t0 = at-from; env.duck(true); };

  run = loop(step, draw);
  const load = async () => { const all = await songs(), id = env.opt?.song || 'senja'; song = {...all.gamelan.find(s => s.id === id) || all.gamelan[0]};
    notes = song.chart.map(([t, lane, d]) => ({t, lane, d})); song.end = Math.max(...notes.map(n => n.t+n.d))+1.2;
    if (env.audio()) { try { buf = await env.decode(`media/${song.file}.mp3?v=1`); } catch { buf = null; } } };
  return {
    async start() { await ready([SPRITE('hover').src, SPRITE('glad').src]); await load(); st = fresh(); for (const n of notes) delete n.j, delete n.holding, delete n.done, delete n.broke; startSound(-LEAD); run.start(); },
    pause() { run.stop(); pausedAt = clock(); stopSound(); env.duck(false); },
    resume() { inp.take(); startSound(pausedAt ?? 0); run.start(); },
    stop() { run.stop(); stopSound(); env.duck(false); inp.off(); removeEventListener('resize', onSize); },
    async preview() { await ready([SPRITE('hover').src]); await load(); size(); st = fresh(); t0 = performance.now()/1000-9.4; audio = null; st.combo = 42; st.score = 128400; st.judge = {k:'p', t:.1}; st.n = {p:60, g:8, o:2, m:1}; draw(); hud(9.4); },
  };
}
