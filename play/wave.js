// Wave Rider: the melody of a song of mine runs across the screen as a glowing line, high notes high and low notes low, and he rides it with a ring.
// While the ring stays on the line the band comes in, one part every few seconds (drums, strings, bass, brass, gamelan); slip off for long and the
// last part to come in falls away. The song is six stems from studio/play_sound.py (media/wave-<part>.mp3) started together, each through its own gain.
import {stage, input, loop, him, shout, ready, SPRITE, best, fmt, clamp, mix, rand, smooth, TAU} from './core.js';

let SONGS = null; const songs = () => SONGS ??= fetch('play/songs.json?v=1').then(r => r.json());
const LEAD = 1.6, JOIN = 3.2, SLIP = 1.1, NAMES = {drums:'Drums', strings:'Strings', low:'Bass', brass:'Brass', gamelan:'Gamelan'};
const HUES = {drums:'#F4F4F5', strings:'#9CC3FF', low:'#B98BFF', brass:'#F2C15B', gamelan:'#7CF2B4'};

export function make(env) {
  const S = stage(env.canvas), inp = input(env.canvas);
  let W, H, U, x0, pps, top, bot, tol, wave = null, notes = [], parts = [], st, audio = null, bufs = null, srcs = [], gains = {}, t0 = 0, pausedAt = null, bg = null;
  const size = () => { S.fit(); ({W, H, U} = S); x0 = W*(S.tall ? .24 : .3); pps = Math.max(150, W*(S.tall ? .26 : .15)); top = H*(S.tall ? .3 : .24); bot = H*(S.tall ? .74 : .8); tol = Math.max(26, 40*U); bg = null; };
  size();
  const onSize = () => { size(); if (notes.length) { notes.forEach(n => n.y = pitchY(n.m)); shape(); } }; addEventListener('resize', onSize);
  const fresh = () => ({y:H*.5, ty:H*.5, on:false, onT:0, offT:0, layers:0, sync:0, total:0, full:0, streak:0, bestStreak:0, maxLayers:0, joins:[], sparks:[], over:false, lastBeat:-1});
  st = fresh();
  const clock = () => audio ? audio.ctx.currentTime-t0-(audio.ctx.outputLatency || audio.ctx.baseLatency || 0) : performance.now()/1000-t0;
  const pitchY = m => mix(bot, top, clamp((m-60)/18));
  // the line's height at a time: each note eases in from the one before it over a short glide
  // (the steps from note to note smoothed into a wave: sampled 50 times a second, then blurred over about a quarter of a second)
  let line = null; const RATE = 50;
  const shape = () => { const n = Math.ceil((wave.sec+4)*RATE), raw = new Float32Array(n); let j = 0;
    for (let i = 0; i < n; i++) { const t = i/RATE; while (j+1 < notes.length && notes[j+1].t <= t) j++; raw[i] = notes[j].y; }
    const r = 9, w = Array.from({length:2*r+1}, (_, k) => Math.exp(-(((k-r)/(r*.5))**2)/2)), ws = w.reduce((a, b) => a+b); line = new Float32Array(n);
    for (let i = 0; i < n; i++) { let a = 0; for (let k = -r; k <= r; k++) a += raw[clamp(i+k, 0, n-1)]*w[k+r]; line[i] = a/ws; } };
  const yAt = t => { if (!line) return H/2; const f = clamp(t*RATE, 0, line.length-1), i = Math.floor(f), k = f-i; return mix(line[i], line[Math.min(i+1, line.length-1)], k)+Math.sin(t*5.1)*4*U*(st.layers/5); };
  const setGains = (now = false) => { if (!audio) return; const c = audio.ctx.currentTime; parts.forEach((p, i) => { const g = gains[p]; if (!g) return; const v = i === 0 ? 1 : i <= st.layers ? .95 : 0; if (now) g.gain.setValueAtTime(v, c); else g.gain.setTargetAtTime(v, c, .18); }); };

  const step = dt => {
    const {h} = inp.take(); if (h.has('KeyP') || h.has('Escape')) return env.pause?.();
    const t = clock();
    const up = ['ArrowUp', 'KeyW'].some(k => inp.keys.has(k)), dn = ['ArrowDown', 'KeyS'].some(k => inp.keys.has(k));
    if (up || dn) st.ty += (dn-up)*620*U*dt; else if (inp.moved) st.ty = inp.y; inp.moved = false;
    st.ty = clamp(st.ty, top-60*U, bot+60*U); st.y += (st.ty-st.y)*(1-Math.exp(-dt*14));
    for (const s of st.sparks) { s.t += dt; s.x -= pps*dt*.6; s.y += s.vy*dt; } st.sparks = st.sparks.filter(s => s.t < .7);
    for (const j of st.joins) j.t += dt; st.joins = st.joins.filter(j => j.t < 1.6);
    if (t < 0 || st.over) return hud(t);
    const on = Math.abs(st.y-yAt(t)) < tol; st.total += dt;
    if (on) { st.sync += dt; st.onT += dt; st.offT = 0; st.streak += dt; st.bestStreak = Math.max(st.bestStreak, st.streak); if (Math.random() < dt*30) st.sparks.push({x:x0, y:st.y, vy:rand(-60, 60)*U, t:0});
      if (st.onT >= JOIN && st.layers < 5) { st.layers++; st.onT = 0; st.maxLayers = Math.max(st.maxLayers, st.layers); setGains(); st.joins.push({text:st.layers === 5 ? 'Full orchestra' : `${NAMES[parts[st.layers]]} joins`, t:0}); env.sfx('power', {gain:.45}); } }
    else { st.offT += dt; st.streak = 0; st.onT = Math.max(0, st.onT-dt*2); if (st.offT >= SLIP && st.layers > 0) { st.joins.push({text:`${NAMES[parts[st.layers]]} left`, t:0, out:true}); st.layers--; st.offT = 0; setGains(); env.sfx('miss', {gain:.5}); } }
    if (st.layers === 5) st.full += dt; st.on = on;
    if (t >= wave.sec) { st.over = true; finish(); }
    hud(t);
  };

  const draw = () => {
    const g = S.g, t = wave ? clock() : 0, beat = wave?.beat || .4, bp = ((t%beat)+beat)%beat/beat, pulse = Math.exp(-bp*5)*(st.layers >= 1 ? 1 : .35);
    if (!bg) { bg = document.createElement('canvas'); bg.width = Math.round(W); bg.height = Math.round(H); const b = bg.getContext('2d'), gr = b.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#0e0b14'); gr.addColorStop(.6, '#160f1d'); gr.addColorStop(1, '#22101e'); b.fillStyle = gr; b.fillRect(0, 0, W, H);
      for (let i = 0; i < W*H/6000; i++) { b.globalAlpha = .1+Math.random()*.45; b.fillStyle = '#fff'; b.fillRect(Math.random()*W, Math.random()*H*.8, 1.4, 1.4); } b.globalAlpha = 1; }
    g.drawImage(bg, 0, 0, W, H);
    // the beat as faint bars moving with the song, brighter on each beat once the drums are in
    g.save(); for (let k = Math.floor(t/beat)-Math.ceil(x0/pps/beat)-1; k*beat < t+(W-x0)/pps+beat; k++) { const x = x0+(k*beat-t)*pps; g.fillStyle = k%4 ? `rgba(255,255,255,${.025+.03*pulse})` : `rgba(255,61,127,${.06+.1*pulse})`; g.fillRect(x, top-80*U, 1.5, bot-top+160*U); } g.restore();
    // the parts that play, as echoes of the line, each in its colour, below and above it
    const t1 = t-x0/pps, t2 = t+(W-x0)/pps, n = Math.ceil(W/4);
    const path = (dy, from = 0, to = W) => { g.beginPath(); for (let i = 0; i <= n; i++) { const x = from+(to-from)*i/n, tt = t+(x-x0)/pps; const y = yAt(tt)+dy; i ? g.lineTo(x, y) : g.moveTo(x, y); } };
    for (let i = 1; i <= st.layers; i++) { const p = parts[i], d = (i%2 ? 1 : -1)*Math.ceil(i/2)*14*U*(1+pulse*.25); g.strokeStyle = HUES[p]; g.globalAlpha = .32; g.lineWidth = 2; path(d); g.stroke(); } g.globalAlpha = 1;
    // the line: past left of the ring dim, ahead of it bright, as thick as the ring is forgiving
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = 'rgba(255,61,127,.16)'; g.lineWidth = tol*2; path(0, x0, W); g.stroke();
    g.shadowColor = '#FF3D7F'; g.shadowBlur = 18+pulse*12; g.strokeStyle = '#FF6E9C'; g.lineWidth = 5*Math.max(.8, U); path(0, x0, W); g.stroke();
    g.shadowBlur = 0; g.strokeStyle = 'rgba(255,110,156,.35)'; g.lineWidth = 3; path(0, 0, x0); g.stroke(); g.restore();
    // the notes still to come as dots on the line
    for (const nt of notes) { if (nt.t < t || nt.t > t2) continue; const x = x0+(nt.t-t)*pps; g.fillStyle = '#fff'; g.beginPath(); g.arc(x, yAt(nt.t), 3.5*Math.max(.8, U), 0, TAU); g.fill(); }
    for (const s of st.sparks) { g.globalAlpha = 1-s.t/.7; g.fillStyle = s.t < .2 ? '#fff' : '#FF8DB2'; g.fillRect(s.x, s.y, 3, 3); } g.globalAlpha = 1;
    // him and his ring
    const r = tol*.95; him(g, 'fly', x0-r-62*U*(S.tall ? .8 : 1), st.y+8*U, 170*U*(S.tall ? .8 : 1), -.08, {glow:st.layers === 5 ? 26 : 0});
    g.save(); g.lineWidth = 5; g.strokeStyle = st.on ? '#fff' : 'rgba(255,255,255,.45)'; g.shadowColor = st.on ? '#FF3D7F' : 'transparent'; g.shadowBlur = 20; g.beginPath(); g.arc(x0, st.y, r*(1+(st.on ? pulse*.08 : 0)), 0, TAU); g.stroke();
    if (st.onT > 0 && st.layers < 5) { g.strokeStyle = '#FF3D7F'; g.lineWidth = 4; g.beginPath(); g.arc(x0, st.y, r+8, -Math.PI/2, -Math.PI/2+TAU*st.onT/JOIN); g.stroke(); } g.restore();
    st.joins.forEach((j, i) => shout(g, j.text, W/2, top-70*U-i*34*U, (j.text === 'Full orchestra' ? 40 : 28)*U, 1-smooth(j.t, 1.1, 1.6), j.out ? '#bbb' : '#fff', j.out ? '#555' : '#FF3D7F'));
    if (t < 0) shout(g, Math.ceil(-t) > 1 ? 'Ride the line' : 'Go', W/2, H*.14+top*.4, 34*U, 1);
    if (wave) { g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(0, H-5, W, 5); g.fillStyle = '#FF3D7F'; g.fillRect(0, H-5, W*clamp(t/wave.sec), 5); }
  };

  const pct = () => st.total ? Math.round(st.sync/st.total*100) : 0;
  const hud = t => { env.hud('left', `<span class="chip"><span class="lbl">Sync</span> ${pct()}%</span>`); env.hud('mid', `<span class="chip">♪ ${wave?.title ?? ''}</span>`);
    env.hud('right', S.tall ? `<span class="chip ${st.layers ? 'hot' : ''}"><span class="lbl">Band</span> ${st.layers}/5</span>` : parts.slice(1).map((p, i) => `<span class="chip ${i < st.layers ? 'hot' : 'dim'}">${NAMES[p]}</span>`).join(''));
    env.hud('hint', S.tall ? 'Drag up and down to keep the ring on the line' : env.audio() ? '<kbd>W</kbd><kbd>S</kbd> or the mouse to move the ring' : 'Sound is off: turn it on to hear the band join in'); };
  const finish = () => {
    stopSound(); env.duck(false); const p = pct(), b = best('wave', p);
    env.end({id:'wave', title:p >= 80 ? 'In the pocket' : p >= 50 ? 'Song over' : 'Off the beat', big:`${p}% in sync`, label:`${wave.title} · most of the band: ${st.maxLayers === 5 ? 'full orchestra' : `${st.maxLayers} of 5 parts`}`, better:b.better && b.old != null,
      stats:[['Full orchestra', `${Math.round(st.full)} s`], ['Longest ride', `${st.bestStreak.toFixed(1)} s`], ['Best before', b.old == null ? '—' : `${b.old}%`]],
      listen:{file:'media/wave-full.mp3?v=1', title:`Hear ${wave.title}`, note:'The whole song, every part playing'}, share:`Wave Rider: ${p}% in sync with ${wave.title}`});
  };
  const stopSound = () => { for (const s of srcs) { try { s.stop(); } catch {} } srcs = []; };
  const startSound = from => {
    audio = env.audio(); if (!audio || !bufs) { audio = null; t0 = performance.now()/1000-from; return; }
    const c = audio.ctx, at = c.currentTime+.08; gains = {};
    parts.forEach((p, i) => { if (!bufs[i]) return; const g = c.createGain(); g.connect(audio.out); gains[p] = g; const s = c.createBufferSource(); s.buffer = bufs[i]; s.connect(g); if (from < 0) s.start(at-from, 0); else s.start(at, from); srcs.push(s); });
    t0 = at-from; setGains(true); env.duck(true);
  };
  const load = async () => { const all = await songs(); wave = all.wave; parts = wave.parts; notes = wave.melody.map(([t, m, d]) => ({t, m, d, y:pitchY(m)}));
    if (env.audio() && !bufs) { try { bufs = await Promise.all(parts.map(p => env.decode(`media/wave-${p}.mp3?v=1`).catch(() => null))); } catch { bufs = null; } } };

  const run = loop(step, draw);
  return {
    async start() { await ready([SPRITE('fly').src]); await load(); size(); notes.forEach(n => n.y = pitchY(n.m)); shape(); st = fresh(); st.y = st.ty = yAt(0); startSound(-LEAD); run.start(); },
    pause() { run.stop(); pausedAt = clock(); stopSound(); env.duck(false); },
    resume() { inp.take(); startSound(pausedAt ?? 0); run.start(); },
    stop() { run.stop(); stopSound(); env.duck(false); inp.off(); removeEventListener('resize', onSize); },
    async preview() { await ready([SPRITE('fly').src]); await load(); size(); notes.forEach(n => n.y = pitchY(n.m)); shape(); st = fresh(); audio = null; t0 = performance.now()/1000-14.2; st.layers = 3; st.onT = 1.8; st.sync = 12; st.total = 14; st.on = true;
      st.y = yAt(14.2); for (let i = 0; i < 14; i++) st.sparks.push({x:x0-i*9, y:st.y+rand(-8, 8), vy:0, t:i*.04}); draw(); hud(14.2); },
  };
}
