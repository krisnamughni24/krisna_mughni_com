"""Sounds for the Arcade (play/): the cue sheet (media/play.mp3), the Wave Rider song as one file per part plus the full mix
(media/wave-<part>.mp3, media/wave-full.mp3), and play/songs.json with the melody the wave follows.

    python3 studio/play_sound.py          # everything (the instrument samples come with studio/sound.py)

Built from the same samples and helpers as studio/sound.py."""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import sound as S
from sound import (Bus, note, hit, play, tune, bar, glass, air, sweep, timp, read, smooth, pitch, midi, finish, save,
                   ROLL, SWELL_SHORT, GONG, BEAT, BAR, BARS, THEME, CHORD, SR, ROOT)

# ---------- the cue sheet: (start, length) in seconds of media/play.mp3; site.js plays them by name ----------
_ORDER = [('in', 12.4), ('out', 6.2), ('go', 1.3), ('count', .45), ('pulse', .5), ('boost', 1.7), ('crash', 1.7), ('legend', 1.3), ('crack', .9), ('shot', .2), ('pop', .55),
          ('hurt', .9), ('power', 1.1), ('boss', 2.6), ('win', 3.2), ('lose', 2.3), ('tick', .3), ('miss', .4)]
PLAY, _at = {}, 0.
for _n, _l in _ORDER: PLAY[_n] = (round(_at, 2), _l); _at += _l+.3
# the way to the Arcade, in step with PL in studio/js/scene.js (12 s): INSERT COIN (0 to 2 s), SELECT YOUR FIGHTER (2 to 4.5 s), then from W0 the 5-second
# flight: he turns, crouches as 3, 2 and 1 come up behind him (COUNT), GO, off to the right, the pink space comes in, STAGE 1 while he is off the screen
# (HOLD), back in from the left (HOLD[1]) and READY?; the way home (6 s): SAVING (0 to 1.5 s), off to the right, THANKS FOR PLAYING, back, the cards home
COUNT, GO, W0, HOLD = (.9, 1.6, 2.3), 3., 4.5, (8.25, 9.9)

def chirp(sec, f0, f1, decay, gain=1.):
    t = np.arange(round(sec*SR))/SR; f = f0*(f1/f0)**(t/sec); x = np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/decay)*gain; return np.stack([x, x])

def cues():
    out = {}
    def make(name, fn):
        b = Bus(PLAY[name][1]+.4); fn(b); x = b.mix()[:, :round(PLAY[name][1]*SR)]; f = min(round(.12*SR), x.shape[1]); x[:, -f:] *= np.linspace(1, 0, f); out[name] = x
    def _in(b):
        # INSERT COIN: up it pops, caught, tossed with a ting, caught, clunk into the slot, and PLAYER 1
        play(b, air(.5, 600, 2400, lambda t: smooth(t, 0, .45), 211), .1, .5, gain=.22, attack=.05, release=.1, p=.5, wet=.25)
        for i, n in enumerate(('D6', 'F#6', 'A6')): note(b, 'xylo', n, .12+i*.07, vel=.6, gain=.35, p=.5, wet=.35, loose=0)
        for t in (.6, 1.25): hit(b, 'sticks', t, .45, gain=.35, loose=0); note(b, 'glock', 'E6', t, vel=.4, gain=.18, wet=.4, loose=0)
        note(b, 'glock', 'E7', .75, vel=.7, gain=.3, wet=.6, loose=0); note(b, 'glock', 'B6', .77, vel=.4, gain=.16, wet=.6, loose=0)
        play(b, air(.45, 800, 3000, lambda t: smooth(t, 0, .2)*(1-smooth(t, .2, .45)), 212), .75, .45, gain=.18, attack=.02, release=.1, wet=.25)
        hit(b, 'taiko', 1.55, .5, gain=.45, loose=0, wet=.3); hit(b, 'sticks', 1.55, .7, gain=.45, loose=0); play(b, chirp(.18, 300, 120, .1), 1.55, gain=.4)
        note(b, 'horns.stac', 'D5', 1.62, vel=.8, gain=.35, loose=0, wet=.35)
        for i, n in enumerate(('D6', 'F#6', 'A6', 'D7')): note(b, 'glock', n, 1.62+i*.07, vel=.55, gain=.25, wet=.5, loose=0)
        # SELECT YOUR FIGHTER: the frame sweeps in, the cursor lands, his name slams in, and a short fanfare as he cheers
        play(b, air(.6, 400, 2600, lambda t: smooth(t, 0, .3)*(1-smooth(t, .3, .6)), 213), 2.0, .6, gain=.3, attack=.02, release=.1, p=lambda t: .7-1.4*smooth(t, 0, .6), wet=.25)
        hit(b, 'taiko', 2.6, .8, gain=.75, loose=0, wet=.4); hit(b, 'crash', 2.6, .5, gain=.25, loose=0, wet=.4)
        for kind, g in (('taiko', 1.0), ('sticks', .5)): hit(b, kind, 2.85, .9, gain=g, loose=0, wet=.4)
        for inst, n, g in (('horns.stac', 'D4', .5), ('horns.stac', 'A4', .4), ('trombones.stac', 'D3', .45)): note(b, inst, n, 2.85, vel=1, gain=g, loose=0)
        play(b, chirp(.45, 110, 45, .2), 2.85, gain=.6, wet=.1)
        for i, n in enumerate(('D5', 'F#5', 'A5', 'D6')): note(b, 'trumpets.stac', n, 3.05+i*.12, vel=.85, gain=.35, loose=0, wet=.4)
        note(b, 'glock', 'D7', 3.53, vel=.5, gain=.22, wet=.6, loose=0)
        # the 5-second flight, from W0
        w = W0
        play(b, air(.7, 500, 1600, lambda t: smooth(t, 0, .5), 201), w, .6, gain=.25, attack=.15, release=.1, p=-.2, wet=.25)
        note(b, 'glock', 'A5', w+.12, vel=.42, gain=.2, wet=.5, loose=0)
        note(b, 'celli.trem', 'D2', w+.6, (GO-.6)/BEAT, vel=.55, gain=1.5, attack=.4, release=.05, loose=0, shape=lambda t: .25+.75*smooth(t, 0, GO-.6), wet=.35)
        play(b, air(GO-.5, 250, 2600, lambda t: smooth(t, 0, GO-.5)**1.6, 202), w+.5, GO-.5, gain=.45, attack=.3, release=.02, wet=.25)
        play(b, read(ROLL), w+COUNT[1], GO-COUNT[1], gain=.35, attack=.4, release=.02, shape=lambda t: .2+.8*smooth(t, 0, GO-COUNT[1]), wet=.3)
        for k, (t, n, bell) in enumerate(zip(COUNT, ('D4', 'E4', 'F#4'), ('A5', 'D6', 'F#6'))):
            hit(b, 'taiko', w+t, .55+.12*k, gain=.75, loose=0, wet=.4); hit(b, 'sticks', w+t, .5, gain=.4, loose=0); play(b, timp(.4+.1*k), w+t, gain=.45)
            note(b, 'horns.stac', n, w+t, vel=.85, gain=.4, loose=0, wet=.35); note(b, 'glock', bell, w+t, vel=.55, gain=.3, wet=.45, loose=0)
        for kind, g in (('taiko', 1.15), ('crash', .55), ('sticks', .5)): hit(b, kind, w+GO, .95, gain=g, loose=0, wet=.4)
        for inst, n, g in (('horns.stac', 'D4', .6), ('horns.stac', 'F#4', .5), ('horns.stac', 'A4', .45), ('trumpets.stac', 'D5', .5), ('trumpets.stac', 'A5', .4), ('trombones.stac', 'D3', .55)): note(b, inst, n, w+GO, vel=1, gain=g, loose=0)
        play(b, chirp(.6, 130, 40, .22), w+GO, gain=.85, wet=.1)
        play(b, air(.8, 300, 3800, lambda t: smooth(t, 0, .2)*(1-.7*smooth(t, .25, .8)), 203), w+GO, .75, gain=.6, attack=.01, release=.15, p=lambda t: -.7+1.6*smooth(t, 0, .6), wet=.2)
        play(b, glass(.4, 0, 6, 204, 1.2)*.4, w+3.45, gain=.2, wet=.5); note(b, 'glock', 'D7', w+3.5, vel=.35, gain=.16, wet=.6, loose=0)
        # STAGE 1: the banner sweeps in, its bar fills to a rising 8-bit run, and out it goes
        h0, h1 = HOLD
        play(b, air(.5, 500, 2200, lambda t: smooth(t, 0, .25)*(1-smooth(t, .25, .5)), 214), h0, .5, gain=.28, attack=.02, release=.1, p=lambda t: .6-1.2*smooth(t, 0, .5), wet=.25)
        hit(b, 'sticks', h0+.25, .6, gain=.35, loose=0)
        run = ('D5', 'F#5', 'A5', 'D6', 'E6', 'F#6', 'A6', 'B6', 'D7')
        for i, n in enumerate(run): note(b, 'glock', n, h0+.35+i*.12, vel=.38+.03*i, gain=.17, wet=.35, loose=0)
        note(b, 'xylo', 'D7', h1-.4, vel=.7, gain=.35, wet=.4, loose=0); note(b, 'glock', 'A7', h1-.38, vel=.5, gain=.2, wet=.5, loose=0)
        # back in from the left, the bells as he settles, and READY?
        play(b, air(.9, 3200, 500, lambda t: smooth(t, 0, .15)*(1-smooth(t, .4, .9)), 205), h1, .85, gain=.5, attack=.02, release=.2, p=lambda t: -.85+.85*smooth(t, 0, .85), wet=.2)
        hit(b, 'taiko', h1+.85, .45, gain=.55, loose=0, wet=.5)
        for i, n in enumerate(('D6', 'F#6', 'A6', 'D7', 'F#7')): note(b, 'glock', n, h1+.87+i*.08, vel=.5, gain=.24, p=-.3+i*.15, wet=.6, loose=0)
        for inst, n, g in (('trumpets.stac', 'A4', .4), ('trumpets.stac', 'D5', .45), ('horns.stac', 'F#4', .35)): note(b, inst, n, 10.9, vel=.9, gain=g, loose=0, wet=.4)
        hit(b, 'crash', 10.9, .35, gain=.18, loose=0, wet=.5)
    def _out(b):
        # SAVING: a busy little 8-bit loop as the bar fills, a chime when it is saved
        for i in range(8): note(b, 'glock', ('D6', 'A6', 'F#6', 'A6')[i%4], .2+i*.12, vel=.32, gain=.14, wet=.3, loose=0)
        note(b, 'glock', 'D7', 1.2, vel=.5, gain=.22, wet=.5, loose=0); note(b, 'glock', 'A7', 1.27, vel=.45, gain=.18, wet=.55, loose=0)
        # off to the right (the old way home from 1.5 s), THANKS FOR PLAYING while he is away, then the rest of the old way home 2.65 s later
        play(b, air(1.0, 300, 3000, lambda t: smooth(t, 0, .3)*(1-.6*smooth(t, .4, 1.)), 203), 1.5, .9, gain=.5, attack=.02, release=.2, p=lambda t: .8-1.6*smooth(t, 0, .9), wet=.2)
        hit(b, 'sticks', 1.5, .7, gain=.5, loose=0)
        for inst, n, g in (('horns.stac', 'D4', .32), ('horns.stac', 'F#4', .28), ('horns.stac', 'A4', .26)): note(b, inst, n, 2.4, vel=.75, gain=g, loose=0, wet=.45)
        for i, n in enumerate(('A5', 'D6', 'F#6', 'A6')): note(b, 'glock', n, 2.45+i*.1, vel=.45, gain=.2, wet=.55, loose=0)
        for i, n in enumerate(('F#7', 'D7', 'A6', 'F#6')): note(b, 'glock', n, 3.55+i*.09, vel=.45, gain=.22, p=.3-i*.2, wet=.6, loose=0)
        for kind, g in (('taiko', .8), ('crash', .35)): hit(b, kind, 4.1, .7, gain=g, loose=0, wet=.4)
        # the cards home, one pop each, and a soft chord to rest on
        for i, n in enumerate(('D5', 'E5', 'F#5', 'A5', 'B5', 'D6', 'E6', 'F#6', 'A6', 'B6')): note(b, 'xylo', n, 4.45+i*.1, vel=.5, gain=.2, p=-.4+i*.08, wet=.35, loose=0)
        for n, g in (('D6', .18), ('A6', .14), ('F#6', .12)): note(b, 'glock', n, 5.6, vel=.4, gain=g, wet=.6, loose=0)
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
    for name, fn in (('in', _in), ('out', _out), ('go', _go), ('count', _count), ('pulse', _pulse), ('boost', _boost), ('crash', _crash), ('legend', _legend),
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

if __name__ == '__main__':
    S.fetch(); S.rng = np.random.default_rng(303); S.TURN.clear()
    cues()
    melody, wsec = wave()
    songs = {'wave': {'title': 'Battle of Nusantara', 'sec': wsec, 'parts': list(PARTS), 'melody': melody, 'beat': BEAT},
             'play': PLAY}
    os.makedirs(f'{ROOT}/play', exist_ok=True)
    with open(f'{ROOT}/play/songs.json', 'w') as f: json.dump(songs, f, separators=(',', ':'))
    print('melody', len(melody))
