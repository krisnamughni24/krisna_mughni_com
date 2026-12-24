"""Sounds for the Arcade (play/): the cue sheet (media/play.mp3), the Wave Rider song as one file per part plus the full mix
(media/wave-<part>.mp3, media/wave-full.mp3), the gamelan piece of Gamelan Rush (media/gamelan.mp3), and play/songs.json with the
melody the wave follows and the note charts of both Gamelan Rush songs.

    python3 studio/play_sound.py          # everything (the instrument samples come with studio/sound.py)

Built from the same samples and helpers as studio/sound.py."""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import sound as S
from sound import (Bus, note, hit, play, tune, bar, glass, air, sweep, timp, read, smooth, pitch, midi, finish, save,
                   ROLL, SWELL_SHORT, GONG, BEAT, BAR, BARS, THEME, CHORD, SR, ROOT)

# ---------- the cue sheet: (start, length) in seconds of media/play.mp3; site.js plays them by name ----------
PLAY = {'in': (0, 2.2), 'out': (2.5, 1.9), 'go': (4.6, 1.3), 'count': (6.1, .45), 'pulse': (6.7, .5), 'boost': (7.4, 1.7), 'crash': (9.3, 1.7),
        'catch': (11.2, .6), 'legend': (12, 1.3), 'crack': (13.5, .9), 'shot': (14.6, .2), 'pop': (15, .55), 'hurt': (15.8, .9), 'power': (16.9, 1.1),
        'boss': (18.2, 2.6), 'win': (21, 3.2), 'lose': (24.4, 2.3), 'tick': (27, .3), 'miss': (27.5, .4)}

def chirp(sec, f0, f1, decay, gain=1.):
    t = np.arange(round(sec*SR))/SR; f = f0*(f1/f0)**(t/sec); x = np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/decay)*gain; return np.stack([x, x])

def cues():
    out = {}
    def make(name, fn):
        b = Bus(PLAY[name][1]+.4); fn(b); x = b.mix()[:, :round(PLAY[name][1]*SR)]; f = min(round(.12*SR), x.shape[1]); x[:, -f:] *= np.linspace(1, 0, f); out[name] = x
    def _in(b):   # he gathers himself, blasts off to the right, and arrives in the Arcade
        play(b, air(.6, 2400, 600, lambda t: smooth(t, 0, .55), 201), 0, .55, gain=.35, attack=.2, release=.02, shape=lambda t: smooth(t, 0, .55)**2, wet=.2)
        for i, n in enumerate(('A5', 'D6', 'F#6')): note(b, 'glock', n, .05+i*.14, vel=.5, gain=.24, p=-.4+i*.2, wet=.5, loose=0)
        for kind, g in (('taiko', 1.1), ('sticks', .6), ('crash', .45)): hit(b, kind, .55, .9, gain=g, loose=0, wet=.35)
        play(b, air(1.1, 300, 3400, lambda t: smooth(t, 0, .35)*(1-.6*smooth(t, .4, 1.1)), 202), .55, 1.0, gain=.55, attack=.01, release=.2, p=lambda t: -.8+1.6*smooth(t, .55, 1.4), wet=.2)
        play(b, chirp(.5, 120, 45, .2), .55, gain=.8, wet=.1)
        hit(b, 'taiko', 1.55, .45, gain=.6, loose=0, wet=.5)
        for i, n in enumerate(('D6', 'F#6', 'A6', 'D7', 'F#7')): note(b, 'glock', n, 1.6+i*.08, vel=.5, gain=.24, p=-.3+i*.15, wet=.6, loose=0)
    def _out(b):  # off again, and home
        play(b, air(1.0, 300, 3000, lambda t: smooth(t, 0, .3)*(1-.6*smooth(t, .4, 1.)), 203), 0, .9, gain=.5, attack=.02, release=.2, p=lambda t: .8-1.6*smooth(t, 0, .9), wet=.2)
        hit(b, 'sticks', 0, .7, gain=.5, loose=0)
        for i, n in enumerate(('F#7', 'D7', 'A6', 'F#6')): note(b, 'glock', n, .9+i*.09, vel=.45, gain=.22, p=.3-i*.2, wet=.6, loose=0)
        for kind, g in (('taiko', .8), ('crash', .35)): hit(b, kind, 1.45, .7, gain=g, loose=0, wet=.4)
    def _go(b):
        for kind, g in (('taiko', 1.), ('crash', .5)): hit(b, kind, 0, .85, gain=g, loose=0, wet=.4)
        for inst, n, g in (('horns.stac', 'D4', .6), ('horns.stac', 'F#4', .5), ('trumpets.stac', 'A5', .45), ('trumpets.stac', 'D5', .4), ('trombones.stac', 'D3', .5)): note(b, inst, n, 0, vel=1, gain=g, loose=0)
    def _count(b): note(b, 'glock', 'A6', 0, vel=.55, gain=.4, wet=.4, loose=0); hit(b, 'sticks', 0, .4, gain=.35, loose=0)
    def _pulse(b): note(b, 'glock', 'D7', 0, vel=.5, gain=.38, wet=.45, loose=0); play(b, glass(.05, 0, 3, 211, 1.3)*.4, 0, gain=.12, wet=.3)
    def _boost(b):
        w = read(SWELL_SHORT); play(b, w[:, round(.3*SR):], 0, 1.1, gain=.35, release=.02, wet=.3)
        play(b, air(1.5, 400, 3600, lambda t: smooth(t, 0, .4), 212), 0, 1.4, gain=.5, attack=.05, release=.2, wet=.2)
        for i, n in enumerate(('D6', 'A6', 'D7', 'F#7', 'A7')): note(b, 'glock', n, i*.07, vel=.6, gain=.26, p=-.4+i*.2, wet=.5, loose=0)
        hit(b, 'taiko', 0, .7, gain=.7, loose=0)
    def _crash(b):
        play(b, glass(1.0, 0, 140, 213), 0, gain=.9, wet=.35, width=1); hit(b, 'taiko', 0, .8, gain=.9, loose=0); play(b, timp(.7), 0, gain=.6)
        play(b, sweep(1.2, 90, 30, .45)*.8, 0, gain=.9, wet=.15)
    def _catch(b): note(b, 'xylo', 'A6', 0, vel=.7, gain=.6, wet=.35, loose=0); note(b, 'glock', 'E7', .03, vel=.4, gain=.18, wet=.5, loose=0)
    def _legend(b):
        for i, n in enumerate(('D6', 'F#6', 'A6', 'D7', 'F#7', 'A7')): note(b, 'glock', n, i*.06, vel=.6, gain=.28, p=-.4+i*.16, wet=.55, loose=0)
        hit(b, 'crash', 0, .5, gain=.4, loose=0); note(b, 'horns.stac', 'D5', 0, vel=.9, gain=.35, loose=0)
    def _crack(b): play(b, glass(.5, 0, 50, 214, 1.7), 0, gain=.6, wet=.3); hit(b, 'tenor', 0, .55, gain=.6, loose=0)
    def _shot(b): play(b, chirp(.12, 2300, 900, .035, .5), 0, gain=.5, wet=.1)
    def _pop(b): note(b, 'xylo', 'E7', 0, vel=.6, gain=.45, wet=.3, loose=0); play(b, glass(.15, 0, 10, 215, 1.2), 0, gain=.3, wet=.2); hit(b, 'snare', 0, .3, gain=.25, loose=0)
    def _hurt(b): play(b, timp(.8), 0, gain=.8); play(b, sweep(.7, 300, 80, .25)*.6, 0, gain=.7); play(b, glass(.3, 0, 30, 216, 1.5), 0, gain=.35)
    def _power(b):
        for i, n in enumerate(('A5', 'D6', 'F#6', 'A6', 'D7')): note(b, 'glock', n, i*.06, vel=.55, gain=.28, p=-.3+i*.15, wet=.5, loose=0)
        play(b, air(.9, 600, 3000, lambda t: smooth(t, 0, .6), 217), 0, .8, gain=.35, attack=.05, release=.15, wet=.2)
    def _boss(b):
        play(b, read(GONG), 0, gain=.6, wet=.5); play(b, timp(1), 0, gain=.9)
        for inst, n, g in (('tuba', 'D2', .9), ('trombones', 'D2', .8), ('trombones', 'A2', .7), ('horns', 'D3', .6), ('horns', 'F3', .55)): note(b, inst, n, 0, 2.2/BEAT, vel=1, gain=g, attack=.01, release=.3, loose=0, shape=lambda t: .3+.7*np.exp(-t/.5), wet=.4)
        play(b, read(ROLL), .2, 2.0, gain=.45, attack=.3, release=.2, shape=lambda t: .3+.7*smooth(t, 0, 1.8), wet=.3)
    def _win(b):
        for k, (at, chord) in enumerate(((0, ('D4', 'F#4', 'A4', 'D5')), (.55, ('G4', 'B4', 'D5', 'G5')), (1.1, ('A4', 'C#5', 'E5', 'A5')), (1.65, ('D4', 'F#4', 'A4', 'D5')))):
            for j, n in enumerate(chord): note(b, 'horns' if j < 3 else 'trumpets', n, at, (1.4 if k == 3 else .5)/BEAT, vel=.85, gain=.45, attack=.01, release=.3 if k == 3 else .08, loose=0, wet=.4)
            note(b, 'trombones', pitch(chord[0][:-1], 43), at, (1.4 if k == 3 else .5)/BEAT, vel=.8, gain=.5, attack=.01, release=.2, loose=0)
            hit(b, 'taiko', at, .7 if k < 3 else .9, gain=.8, loose=0)
        hit(b, 'crash', 1.65, .8, gain=.6, loose=0)
        for i, n in enumerate(('D6', 'F#6', 'A6', 'D7', 'F#7', 'A7', 'D8')): note(b, 'glock', n, 1.7+i*.07, vel=.5, gain=.22, p=-.4+i*.13, wet=.6, loose=0)
    def _lose(b):
        for at, n in ((0, 'A4'), (.35, 'F4'), (.7, 'D4'), (1.05, 'C#4')): note(b, 'horns', n, at, (.9 if at > 1 else .35)/BEAT, vel=.7, gain=.5, attack=.02, release=.25, loose=0, wet=.45)
        play(b, timp(.5), 1.05, gain=.6); note(b, 'celli.trem', 'D2', 1.05, 1.1/BEAT, vel=.5, gain=1.6, attack=.1, release=.3, loose=0)
    def _tick(b): play(b, glass(.04, 0, 2, 218, 1.3), 0, gain=.25, wet=.2); note(b, 'glock', 'A6', 0, vel=.35, gain=.15, wet=.4, loose=0)
    def _miss(b): hit(b, 'tenor', 0, .35, gain=.4, loose=0); play(b, chirp(.25, 220, 110, .08, .4), 0, gain=.4)
    for name, fn in (('in', _in), ('out', _out), ('go', _go), ('count', _count), ('pulse', _pulse), ('boost', _boost), ('crash', _crash), ('catch', _catch), ('legend', _legend),
                     ('crack', _crack), ('shot', _shot), ('pop', _pop), ('hurt', _hurt), ('power', _power), ('boss', _boss), ('win', _win), ('lose', _lose), ('tick', _tick), ('miss', _miss)):
        make(name, fn)
    sheet = np.zeros((2, round((max(a+l for a, l in PLAY.values())+.3)*SR)))
    for name, (at, sec) in PLAY.items(): x = out[name]; sheet[:, round(at*SR):round(at*SR)+x.shape[1]] += x
    save(finish(sheet, .8, 1.2), 'play', '128k')

# ---------- Wave Rider: the battle theme as six parts, 32 bars and a last chord ----------
PARTS = ('melody', 'drums', 'strings', 'low', 'brass', 'gamelan')
GROUPS = ('Dm Bb F C', 'Dm Bb Gm A', 'Dm Bb F C', 'Gm Bb C A')

def wave():
    n = 32; end = n*BAR; sec = end+3.2; buses = {p: Bus(sec) for p in PARTS}; melody = []
    for k in range(n):
        ch = BARS[k % 16]; at = k*BAR; loud = (.72, .8, .86, .92)[k//8]
        bar(buses['drums'], at, ch, loud, k, ('drums',)); bar(buses['low'], at, ch, loud, k, ('low',)); bar(buses['strings'], at, ch, loud, k, ('violas', 'violins')); bar(buses['brass'], at, ch, loud, k, ('brass',))
        if k % 8 == 0: hit(buses['drums'], 'crash', at, .55, gain=.5)
        # the gamelan: xylophone on the beats (root and fifth by turns) and the glockenspiel between them, up and down the chord, as bonang do
        r, third, fifth = CHORD[ch]
        for beat in range(4):
            note(buses['gamelan'], 'xylo', pitch((r, fifth)[beat % 2], 74), at+beat*BEAT, vel=.55+.1*(beat == 0), gain=.55, p=-.15, wet=.35)
            for j, nn in enumerate(((third, fifth), (fifth, r))[beat % 2]): note(buses['gamelan'], 'glock', pitch(nn, 86), at+beat*BEAT+BEAT/2+j*BEAT/4, vel=.42, gain=.2, p=.25, wet=.45)
    for g in range(8):   # the theme on the horns, four bars a phrase; the trumpets join it the second time round
        phrase = THEME[GROUPS[g % 4]]; at = g*4*BAR
        tune(buses['melody'], 'horns', at, phrase, vel=.85, gain=.95, p=-.3); tune(buses['melody'], 'horns', at, phrase, vel=.72, gain=.55, p=-.1, cents=7)
        if g >= 4: tune(buses['melody'], 'trumpets', at, phrase, vel=.7, gain=.32, p=.1)
        melody += [(round(at+b*BEAT, 4), midi(nn), round(h*BEAT, 4)) for b, nn, h in phrase]
    # the last chord: D minor, held, with the gong
    for inst, nn, g in (('horns', 'D4', .7), ('horns', 'F4', .5), ('horns', 'A4', .5)): note(buses['melody'], inst, nn, end, 2.6/BEAT, vel=.8, gain=g, attack=.02, release=.8, loose=0, wet=.45)
    melody.append((round(end, 4), midi('D4'), 2.6))
    for nn in ('D2', 'D3'): note(buses['low'], 'celli.trem', nn, end, 2.6/BEAT, vel=.6, gain=1.6, attack=.05, release=.8, loose=0)
    for nn in ('D5', 'F5', 'A5'): note(buses['strings'], 'violins.trem', nn, end, 2.6/BEAT, vel=.55, gain=1.1, attack=.05, release=.8, loose=0)
    for nn, p in (('D3', .12), ('A3', .32)): note(buses['brass'], 'trombones', nn, end, 2.6/BEAT, vel=.75, gain=.6, p=p, attack=.01, release=.6, loose=0)
    hit(buses['drums'], 'taiko', end, .9, gain=1.1, loose=0); hit(buses['drums'], 'crash', end, .7, gain=.55, loose=0); play(buses['drums'], timp(.9), end, gain=.8)
    note(buses['gamelan'], 'glock', 'D7', end, vel=.5, gain=.3, loose=0); play(buses['gamelan'], read(GONG), end, gain=.45, wet=.5)
    mixes = {p: buses[p].mix() for p in PARTS}; full = sum(mixes.values())
    full = S.sosfilt(S.butter(2, 32, 'highpass', fs=SR, output='sos'), full); k = .9/np.abs(full).max()
    for p in PARTS: save(S.sosfilt(S.butter(2, 32, 'highpass', fs=SR, output='sos'), mixes[p])*k, f'wave-{p}', '64k')
    save(full*k, 'wave-full', '128k')
    return melody, round(sec, 2)

# ---------- Gamelan Rush: an original piece in a slendro-like scale, six cycles of sixteen beats, closed by the gong ----------
G_BEAT = .6
DEG = {1: 'D', 2: 'E', 3: 'F#', 5: 'A', 6: 'B'}
LANE = {1: 0, 2: 1, 3: 1, 5: 2, 6: 3, 8: 3}
CYCLES = {'A': [2, 3, 2, 1, 3, 2, 1, 6, 1, 2, 3, 5, 6, 5, 3, 2], 'B': [5, 6, 5, 3, 6, 5, 3, 2, 3, 5, 6, 8, 6, 5, 3, 2]}   # 8: the high 1
FORM = 'AABBAB'

def gnote(d, octave): return midi(('D' if d == 8 else DEG[d])+str(octave+(1 if d == 8 else 0)))

def gamelan():
    cyc = 16*G_BEAT; end = len(FORM)*cyc; sec = end+4; b = Bus(sec); chart = []; prev = {}
    def mark(t, lane, d=0.):
        if any(abs(t-tt) < .12 for tt in prev.get(lane, [])): return
        prev.setdefault(lane, []).append(t); chart.append((round(t, 4), lane, round(d, 3)))
    for c, form in enumerate(FORM):
        line = CYCLES[form]; at0 = c*cyc; loud = .55+.07*c
        for i, d in enumerate(line):
            t = at0+i*G_BEAT
            note(b, 'xylo', gnote(d, 5), t, vel=loud, gain=.7, p=-.2, wet=.35)                      # balungan
            if i % 4 == 3: play(b, timp(.35+.05*c), t, gain=.45, wet=.4)                            # kenong at the end of each gatra
            if c >= 1 or i % 2 == 0: mark(t, LANE[d])
            # bonang: from the second pass, two notes to each beat, the beat's note and the next, an octave up; from the fifth, four
            if c >= 2:
                nxt = line[(i+1) % 16]; per = 4 if c >= 4 else 2
                for j in range(per):
                    nn = (d, nxt, d, nxt)[j]; tt = t+j*G_BEAT/per
                    note(b, 'glock', gnote(nn, 6), tt, vel=.4+.04*c, gain=.2, p=.25, wet=.45)
                    if j and (per == 2 or j == 2): mark(tt, LANE[nn])
            # kendang: a soft drum on the off-beats, louder towards the end
            if i % 2 == 1: hit(b, 'tenor', t+G_BEAT/2, .3+.04*c, gain=.35, p=.1)
            if i % 8 == 7: hit(b, 'sticks', t+G_BEAT*.75, .4, gain=.3)
        # the gong closes each cycle; in the chart, a held note
        play(b, read(GONG), at0+cyc-.02 if c < len(FORM)-1 else end, gain=.5, wet=.55)
    # the last stroke: the gong and a held chord
    for d, g in ((1, .6), (5, .4)): note(b, 'xylo', gnote(d, 5), end, vel=.6, gain=g, loose=0)
    mark(end, 0, 1.8)
    for c in range(1, len(FORM)): mark(c*cyc-.01, 3, 1.2)
    x = b.mix(); save(finish(x, .8, 1.15), 'gamelan', '128k')
    return sorted(chart), round(sec, 2)

def battle_chart(melody):
    """The battle theme's chart for Gamelan Rush: the theme's notes (long ones held), and the big drum where the theme rests."""
    lo, hi = min(m for _, m, _ in melody[:-1]), max(m for _, m, _ in melody[:-1])
    chart = [(t, min(3, int((m-lo)/(hi-lo+1e-9)*4)), round(d-.15, 3) if d >= 2*BEAT-1e-6 else 0.) for t, m, d in melody[:-1]]
    for k in range(32):
        for step in (0, 8):
            t = k*BAR+step*BEAT/4
            if all(abs(t-tt) > .25 for tt, _, _ in chart): chart.append((round(t, 4), 0 if step == 0 else 3, 0.))
    chart.append((melody[-1][0], 1, 2.0))
    return sorted(chart)

if __name__ == '__main__':
    S.fetch(); S.rng = np.random.default_rng(303); S.TURN.clear()
    cues()
    melody, wsec = wave(); gchart, gsec = gamelan()
    songs = {'wave': {'title': 'Battle of Nusantara', 'sec': wsec, 'parts': list(PARTS), 'melody': melody, 'beat': BEAT},
             'gamelan': [{'id': 'senja', 'title': 'Gending Senja', 'level': 'Normal', 'file': 'gamelan', 'sec': gsec, 'chart': gchart},
                         {'id': 'battle', 'title': 'Battle of Nusantara', 'level': 'Hard', 'file': 'wave-full', 'sec': wsec, 'chart': battle_chart(melody)}],
             'play': PLAY}
    os.makedirs(f'{ROOT}/play', exist_ok=True)
    with open(f'{ROOT}/play/songs.json', 'w') as f: json.dump(songs, f, separators=(',', ':'))
    print('charts', len(gchart), len(songs['gamelan'][1]['chart']), 'melody', len(melody))
