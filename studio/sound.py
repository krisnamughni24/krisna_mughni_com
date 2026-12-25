"""Make the sound of the page: a short battle score for the entrance, and a battle loop under the landing page.

Played by recorded instruments of the Versilian Studios Chamber Orchestra 2 Community Edition (VSCO 2 CE, public domain under
CC0): string sections playing spiccato and tremolo, horns, trombones, tuba, trumpets, timpani, big ethnic drums, tenor drums,
bass drum, snare, cymbals, gong, xylophone and glockenspiel. The samples are not kept in this repository: the first run fetches
the ones it needs into studio/.samples with git, later runs reuse them.

D minor, 150 beats a minute: a beat is .4 s, a bar 1.6 s. The picture sets the times (CUES below, `shots()` in js/scene.js, the
headline animations in ../style.css). His heart beats at 1.12, 1.52, 1.92 and 2.32 s of the entrance, so until he lets go the
music runs on that pulse. He lets go at 2.8 s: that is the first beat of the battle. The loop under the landing page keeps the
same bars on the same clock (bar 1 at 2.8 s, 16 bars, 25.6 s), and the page starts it from where the entrance is, so the two
play the same beats when one fades into the other.

Run from the repository root:  python3 studio/sound.py
Needs: pip install numpy scipy soundfile, plus git and ffmpeg.
"""
import fnmatch, functools, glob, os, re, subprocess, sys
import numpy as np
import soundfile as sf
from scipy.signal import butter, fftconvolve, istft, lfilter, resample, sosfilt, stft

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIB, SOURCE = os.path.join(ROOT, 'studio', '.samples', 'VSCO-2-CE'), 'https://github.com/sgossner/VSCO-2-CE'
SR = 48000
rng = np.random.default_rng(150)

# where each cue sits in media/sound.mp3, in seconds: start and length (the same numbers are in site.js)
CUES = {'draw': (0, 1.6), 'beat': (2, 2.6), 'enter': (5, 10.5), 'words': (16, 4.5), 'sync': (21, 3.8)}
# and in media/about.mp3, for the about part: falling in, the way back, a window picked up, and a part of his life gathered (seconds from each start; site.js has them too)
ABOUT = {'fall': (0, 12.5), 'home': (13, 7.5), 'pick': (21, .7), 'fly': (22, 1.4), 'rise': (24, 13.6), 'drop': (38, 6.4), 'hang': (45, 1.9), 'bye': (47.2, 1.0), 'chest': (49, 12.6), 'chestout': (62, 6.3)}
BEAT, BAR = .4, 1.6     # 150 beats a minute
GO = 2.8                # he lets go: the first beat of the battle, in seconds of the entrance
PULSE = .32             # before that, beats fall on .32 + .4k: his heart
LOOP, EDGE = 16*BAR, .5  # media/ambient.mp3: 16 bars on the entrance's clock; the file carries on for EDGE past its end

# pitched instruments: the file pattern, with {n} the note, {v} the loudness layer (1 is the softest) and {r} the take,
# and how many octaves the names sit below the real pitch
KIT = {
    'violins.spic':   ('Strings/Violin Section/Spic/VlnEns_Spic_{n}_v{v}_rr{r}.wav', 1),
    'violas.spic':    ('Strings/Viola Section/spic/Violas_spic_{n}_v{v}_rr{r}.wav', 1),
    'celli.spic':     ('Strings/Cello Section/spic/spic_{n}_v{v}_RR{r}.wav', 1),
    'basses.spic':    ('Strings/Solo Contrabass/Spic/BKCtbss_Spic_{n}_v{v}_rr{r}.wav', 1),
    'violins.trem':   ('Strings/Violin Section/Trem/VlnEns_Trem_{n}_v{v}.wav', 1),
    'celli.trem':     ('Strings/Cello Section/trem/trem_{n}_v{v}_1.wav', 1),
    'horns':          ('Brass/F Horn/sus/MOHorn_sus_{n}_v{v}_1.wav', 1),
    'horns.stac':     ('Brass/F Horn/stac/MOHorn_stac_{n}_v{v}_rr{r}.wav', 1),
    'trombones':      ('Brass/Tenor Trombone/sus/tenortbn_sus_{n}_v{v}_1.wav', 1),
    'trombones.stac': ('Brass/Tenor Trombone/stac/tenortbn_stac_{n}_v{v}_rr{r}.wav', 1),
    'tuba':           ('Brass/Tuba/sus/Tuba3_sus_{n}_v{v}_rr1_Mid.wav', 1),
    'tuba.stac':      ('Brass/Tuba/stac/Tuba3_stac_{n}_v{v}_rr{r}_Sum.wav', 1),
    'trumpets':       ('Brass/Trumpet/sus/Sum_SHTrumpet_sus_{n}_v{v}_rr1.wav', 1),
    'trumpets.stac':  ('Brass/Trumpet/stac/Sum_SHTrumpet_stac_{n}_v{v}_rr{r}.wav', 1),
    'xylo':           ('Percussion/Xylo/Xylo_Medium_{n}_ff_01_far.wav', 1),
    'glock':          ('Percussion/Glock/glock_medium_{n}.wav', 1),
}
# drums: the file pattern, with {d} the dynamic marking and * the take
DRUMS = {
    'taiko':     'VSCO 1 Percussion/drums/other/ethnic/giant/mallet/EthnicLargeMallet_hit_{d}_*.wav',
    'sticks':    'VSCO 1 Percussion/drums/other/ethnic/giant/sticks/EthnicLargeSticks_hit_{d}_*.wav',
    'tenor':     'VSCO 1 Percussion/drums/tenor/tenor_lower/tenor_{d}_*.wav',
    'bass drum': 'VSCO 1 Percussion/drums/bass/bdrum_{d}_*.wav',
    'snare':     'VSCO 1 Percussion/drums/snare/drum1/snare1_{d}_*.wav',
    'crash':     'VSCO 1 Percussion/varMetal/Cymbals/clash/crash_hit_{d}_loose*.wav',
}
DYN = {'ppp': .1, 'pp': .2, 'p': .32, 'mp': .45, 'mf': .55, 'f': .7, 'ff': .85, 'fff': 1.}
TIMP = 'Percussion/Timpani/Timpani3_Hit_v{}_rr{}_Sum.wav'       # layers 1, 3 and 4, two takes each; tuned half a semitone up, to D
ROLL = 'Percussion/Timpani/Rolls/Timpani3_Roll_v5_rr1_Sum.wav'  # on D
SWELL, SWELL_SHORT = 'Percussion/susCymb1-cresc-Median_v1.wav', 'Percussion/susCymb1-cresc-Short_v1.wav'
SNARE_ROLL, GONG = 'Percussion/Snare2-rollSN_v5_rr1_Sum.wav', 'Percussion/gongHit_fff.wav'
SLOTS = ('{n}', '{v}', '{r}', '{d}')


def wild(pattern):
    for s in SLOTS: pattern = pattern.replace(s, '*')
    return pattern


WANT = [wild(p) for p, _ in KIT.values()]+[wild(p) for p in DRUMS.values()]+[TIMP.format('*', '*'), ROLL, SWELL, SWELL_SHORT, SNARE_ROLL, GONG]


# ---------- the library ----------
def fetch():
    """Only the recordings named above, the first time."""
    if not os.path.isdir(os.path.join(LIB, '.git')): subprocess.run(['git', 'clone', '-q', '--filter=blob:none', '--no-checkout', '--depth', '1', SOURCE, LIB], check=True)
    names = subprocess.run(['git', '-C', LIB, 'ls-tree', '-r', '--name-only', 'HEAD'], capture_output=True, text=True, check=True).stdout.splitlines()
    have = lambda f: os.path.exists(os.path.join(LIB, f)) and os.path.getsize(os.path.join(LIB, f)) > 0
    missing = [f for f in names if any(fnmatch.fnmatchcase(f, w) for w in WANT) and not have(f)]
    if missing: print('fetching', len(missing), 'samples')
    for i in range(0, len(missing), 50):      # in small batches, each tried a few times: a long download over a slow line can drop
        for attempt in range(4):
            if subprocess.run(['git', '-c', 'gc.auto=0', '-C', LIB, 'checkout', 'HEAD', '--pathspec-from-file=-', '--pathspec-file-nul'], input='\0'.join(missing[i:i+50]).encode()).returncode == 0: break
        else: raise SystemExit('could not fetch the samples from '+SOURCE)


def midi(note):
    """'D4', 'Bb2' or 'F#5' as a key number."""
    return {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}[note[0]]+note.count('#')-note[1:].count('b')+12*(int(note[-1])+1)


def pitch(name, low):
    """The first `name` (a note without octave) at or above key number low."""
    return low+(midi(name+'0')-low) % 12


def files(pattern): return sorted(os.path.relpath(f, LIB) for f in glob.glob(os.path.join(LIB, glob.escape(pattern).replace('[*]', '*'))))


def regex(pattern):
    out = ''.join({'{n}': r'(?P<n>[A-G]#?-?\d)', '{v}': r'(?P<v>\d+)', '{r}': r'(?P<r>\d+)', '{d}': r'(?P<d>[pmf]+)'}.get(p, re.escape(p).replace(r'\*', '.*')) for p in re.split(r'(\{[nvrd]\})', pattern))
    return re.compile(out+'$')


@functools.lru_cache(None)
def bank(inst):
    """Every recording of a pitched instrument, as {key number: {layer: [files]}}."""
    pat, octave = KIT[inst]; rx = regex(pat); out = {}
    for f in files(wild(pat)):
        m = rx.match(f)
        if m and os.path.getsize(os.path.join(LIB, f)): out.setdefault(midi(m['n'])+12*octave, {}).setdefault(int(m.groupdict().get('v') or 1), []).append(f)
    return out


@functools.lru_cache(None)
def drumkit(kind):
    """The recordings of a drum, as [(loudness 0 to 1, [files])], softest first."""
    rx = regex(DRUMS[kind]); out = {}
    for f in files(wild(DRUMS[kind])):
        m = rx.match(f)
        if m and m['d'] in DYN: out.setdefault(DYN[m['d']], []).append(f)
    return sorted(out.items())


TURN = {}
def take(choices, key):
    """Takes in turn, so the same note twice is never the same recording twice."""
    i = TURN.get(key, 0); TURN[key] = i+1; return sorted(choices)[i % len(choices)]


@functools.lru_cache(None)
def read(path, shift=0.):
    """A recording at the output rate, from just before its first sound, louder parts at 1, both sides equally loud; shift in semitones."""
    x, sr = sf.read(os.path.join(LIB, path), always_2d=True, dtype='float32'); x = x.T[:2] if x.shape[1] > 1 else np.vstack([x.T, x.T])
    e = np.abs(x).max(0); on = max(0, int(np.argmax(e > e.max()*.02))-int(.004*sr)); x = x[:, on:on+int(12*sr*2**(shift/12))]
    x = x*np.sqrt((x**2).mean()/((x**2).mean(1, keepdims=True)+1e-12))
    return (resample(x, round(x.shape[1]*SR/sr/2**(shift/12)), axis=1)/(e.max()+1e-9)).astype(np.float32)


def tone(inst, n, vel=.7, cents=0):
    """One note: the nearest recorded note in the layer that fits vel (0 to 1), shifted to pitch."""
    m = midi(n) if isinstance(n, str) else n; b = bank(inst); k = min(b, key=lambda r: (abs(r-m), r < m))
    layers = sorted(b[k]); v = layers[min(len(layers)-1, int(vel*len(layers)))]
    return read(take(b[k][v], (inst, k, v)), m-k+cents/100)


def drum(kind, vel):
    loud, choices = min(drumkit(kind), key=lambda d: abs(d[0]-vel)); return read(take(choices, (kind, loud)))


def timp(vel):
    v = (1, 3, 4)[min(2, int(vel*3))]; return read(take([TIMP.format(v, r) for r in (1, 2)], ('timpani', v)), .5)


# ---------- mixing ----------
def smooth(t, a, b): k = np.clip((t-a)/(b-a), 0, 1); return k*k*(3-2*k)
def level(vel): return (.2+.8*vel)**1.5


def spread(x, p=0., width=1.):
    """Place a stereo recording: p from -1 (left) to 1 (right), width 0 (a point) to 1 (as recorded); p may change over time."""
    m, s = (x[0]+x[1])/2, (x[0]-x[1])/2*width; a = (np.clip(p, -1, 1)+1)*np.pi/4
    return np.stack([(m+s)*np.cos(a), (m-s)*np.sin(a)])*np.sqrt(2)


class Bus:
    """A stretch of stereo sound with a dry half and a half that goes to the hall. A round bus wraps what runs past its end to its start."""
    def __init__(self, sec, round_=False): self.dry = np.zeros((2, round(sec*SR))); self.wet = np.zeros_like(self.dry); self.round = round_

    def add(self, x, at=0., gain=1., wet=.3):
        i = round(at*SR); n = self.dry.shape[1]
        if self.round:
            i %= n
            while x.shape[1]:
                k = min(x.shape[1], n-i); self.dry[:, i:i+k] += x[:, :k]*gain*(1-wet*.5); self.wet[:, i:i+k] += x[:, :k]*gain*wet; x = x[:, k:]; i = 0
            return
        if i < 0: x = x[:, -i:]; i = 0
        k = min(x.shape[1], n-i)
        if k > 0: self.dry[:, i:i+k] += x[:, :k]*gain*(1-wet*.5); self.wet[:, i:i+k] += x[:, :k]*gain*wet

    def mix(self):
        if self.round: n = self.wet.shape[1]; return self.dry+np.stack([np.fft.irfft(np.fft.rfft(w)*np.fft.rfft(r, n), n) for w, r in zip(self.wet, HALL)])
        return self.dry+np.stack([fftconvolve(w, r)[:w.size] for w, r in zip(self.wet, HALL)])


def play(bus, x, at, sec=None, gain=1., p=0., width=1., wet=.3, attack=0., release=.12, shape=None):
    """A recording from at, for sec seconds and a release; attack fades its start in, shape(t) shapes its volume (t counts from at)."""
    if sec is not None: x = x[:, :round((sec+release)*SR)]
    t = np.arange(x.shape[1])/SR; env = np.ones_like(t)
    if attack: env *= np.minimum(1, t/attack)
    if sec is not None and release: env *= np.clip((sec+release-t)/release, 0, 1)
    if shape: env *= shape(t)
    bus.add(spread(x*env, p(t+at) if callable(p) else p, width), at, gain, wet)


# where each section sits, left to right
SEAT = {'violins': -.5, 'violas': -.15, 'celli': .3, 'basses': .35, 'horns': -.35, 'trombones': .25, 'tuba': .3, 'trumpets': .1, 'xylo': -.15, 'glock': -.2}


def note(bus, inst, n, at, beats=None, vel=.7, gain=1., p=None, width=.7, wet=.28, attack=0., release=.12, shape=None, loose=.004, cents=0):
    """One note of an instrument; beats is how long it is held (None: as recorded); loose spreads the players' timing a little."""
    play(bus, tone(inst, n, vel, cents), at+(rng.normal(0, loose) if loose else 0), None if beats is None else beats*BEAT, gain*level(vel),
         SEAT[inst.split('.')[0]] if p is None else p, width, wet, attack, release, shape)


def hit(bus, kind, at, vel=.7, gain=1., p=0., wet=.3, width=.9, loose=.003):
    play(bus, drum(kind, vel), at+(rng.normal(0, loose) if loose else 0), None, gain*level(vel), p, width, wet)


def tune(bus, inst, at, phrase, vel=.85, gain=1., p=None, cents=0, wet=.3):
    """A tune: (beat, note, beats held) from at; each note is held a little into the next, as players do."""
    for b, n, held in phrase: note(bus, inst, n, at+b*BEAT, held+.12, vel=vel, gain=gain, p=p, attack=.035, release=.18, cents=cents, wet=wet)


def room(sec, low, high, size):
    """A hall: noise that dies away, the bright part first."""
    n = round(size*SR); f, t, z = stft(rng.standard_normal((2, n)), SR, nperseg=1024); rt = high+(low-high)/(1+(f/1800)**1.2)
    y = istft(z*np.exp(-6.9*t[None, None, :]/rt[None, :, None])*(1/(1+(f/8000)**2))[None, :, None], SR, nperseg=1024)[1][:, :n]; y[:, :round(sec*SR)] *= np.linspace(0, 1, round(sec*SR))
    return y/np.sqrt((y**2).sum(1, keepdims=True))


HALL = room(.03, 3.0, 1.3, 3.8)


# ---------- the music ----------
CHORD = {'Dm': ('D', 'F', 'A'), 'Bb': ('Bb', 'D', 'F'), 'F': ('F', 'A', 'C'), 'C': ('C', 'E', 'G'), 'Gm': ('G', 'Bb', 'D'), 'A': ('A', 'C#', 'E')}
BARS = ('Dm', 'Bb', 'F', 'C', 'Dm', 'Bb', 'Gm', 'A', 'Dm', 'Bb', 'F', 'C', 'Gm', 'Bb', 'C', 'A')   # the loop; the entrance plays the first four
# the theme on the horns, as (beat, note, beats held) over four bars
THEME = {
    'Dm Bb F C':  [(0, 'D4', 1.5), (1.5, 'E4', .25), (1.75, 'F4', .25), (2, 'A4', 2), (4, 'G4', 1), (5, 'F4', 1), (6, 'D4', 2),
                   (8, 'C5', 1.5), (9.5, 'Bb4', .25), (9.75, 'A4', .25), (10, 'F4', 2), (12, 'G4', 1.5), (13.5, 'F4', .5), (14, 'E4', 2)],
    'Dm Bb Gm A': [(0, 'D4', 1.5), (1.5, 'E4', .25), (1.75, 'F4', .25), (2, 'A4', 2), (4, 'G4', 1), (5, 'F4', 1), (6, 'D4', 2),
                   (8, 'Bb4', 1.5), (9.5, 'A4', .25), (9.75, 'G4', .25), (10, 'D5', 2), (12, 'C#5', 1.5), (13.5, 'Bb4', .25), (13.75, 'G4', .25), (14, 'A4', 2)],
    'Gm Bb C A':  [(0, 'D5', 1.5), (1.5, 'C5', .25), (1.75, 'Bb4', .25), (2, 'G4', 2), (4, 'F4', 1), (5, 'G4', 1), (6, 'Bb4', 2),
                   (8, 'E4', 1.5), (9.5, 'F4', .25), (9.75, 'G4', .25), (10, 'C5', 2), (12, 'C#5', 1.5), (13.5, 'D5', .25), (13.75, 'E5', .25), (14, 'A4', 2)],
}


def bar(bus, at, ch, loud, k, parts=('low', 'violas', 'violins', 'brass', 'drums')):
    """One bar of the battle from at. loud from 0 to 1; k counts the bars, for the fills."""
    r, third, fifth = CHORD[ch]; s = BEAT/4; low = pitch(r, 34)          # the basses' root: B flat 1 to A 2
    if 'low' in parts:      # basses and celli gallop on the root: long, short short, every beat
        for step in (0, 2, 3, 4, 6, 7, 8, 10, 11, 12, 14, 15):
            v = loud*(.98 if step == 0 else .82 if step % 4 == 0 else .62)
            note(bus, 'basses.spic', low, at+step*s, .5, vel=v, gain=.9, release=.08); note(bus, 'celli.spic', low+12, at+step*s, .5, vel=v, release=.08)
    if 'violas' in parts:   # violas chug in eighths, root and fifth
        for i, step in enumerate(range(0, 16, 2)): note(bus, 'violas.spic', pitch(r, 57) if i % 2 == 0 else pitch(fifth, 55), at+step*s, .5, vel=loud*(.8 if step % 4 == 0 else .6), gain=.8, release=.08)
    if 'violins' in parts:  # violins drive in sixteenths, high
        top, mid, bottom = pitch(fifth, 72), pitch(third, 69), pitch(r, 67)
        for step in range(16): note(bus, 'violins.spic', (top, mid, bottom, mid)[step % 4], at+step*s, .3, vel=loud*(.75 if step % 4 == 0 else .55), gain=.75, release=.06, loose=.006)
    if 'brass' in parts:    # trombones and tuba hold the chord, struck hard and then held back
        bite = lambda t: .4+.6*np.exp(-t/.3)
        for n, p in ((pitch(r, 43), .12), (pitch(fifth, 48), .32)): note(bus, 'trombones', n, at, 3.9, vel=loud*.8, gain=.7, p=p, attack=.01, release=.15, shape=bite, loose=0)
        note(bus, 'tuba', low, at, 3.9, vel=loud*.8, gain=.75, attack=.01, release=.15, shape=bite, loose=0)
    if 'drums' in parts:    # big drums: boom . . boom . . boom . boom . . boom . . boom .
        for step, v in ((0, 1), (3, .62), (6, .72), (8, .95), (11, .62), (14, .78)): hit(bus, 'taiko', at+step*s, loud*v, gain=1.1, p=-.08)
        for step in (0, 8): hit(bus, 'bass drum', at+step*s, loud*.9, gain=.8)
        for step in (4, 12): hit(bus, 'snare', at+step*s, loud*.55, gain=.45, p=.12)
        if k % 2 == 1:      # every other bar ends on the tenor drums
            for step, v in ((12, .55), (13, .6), (14, .7), (15, .85)): hit(bus, 'tenor', at+step*s, loud*v, gain=.7, p=.2)
        if r == 'D': play(bus, timp(loud), at, gain=level(loud)*.8, wet=.3)


def draw():
    """The curl is drawn in one stroke (0 to .95 s): low strings tremble in, a timpani rolls and a cymbal swells with it."""
    b = Bus(1.6); grow = lambda t: smooth(t, 0, 1.5)
    for n, p in (('D2', -.2), ('D3', .2)): note(b, 'celli.trem', n, 0, 4, vel=.6, gain=3.5, p=p, attack=.3, release=.1, shape=grow, loose=0, wet=.35)
    play(b, read(ROLL), .1, 1.4, gain=1.2, attack=.2, shape=grow, wet=.3)
    s = read(SWELL_SHORT); top = int(np.argmax(np.convolve(np.abs(s).max(0), np.ones(2400), 'same')))/SR; play(b, s[:, max(0, round((top-1.5)*SR)):], max(0, 1.5-top), 1.55-max(0, 1.5-top), gain=1.2, release=.05, wet=.3)
    return b.mix()


def beat():
    """The heart is whole and beats once: a war drum and the low brass, lub-dub, and the low strings start to tremble."""
    b = Bus(2.6)
    hit(b, 'taiko', 0, 1, gain=2.4, loose=0); hit(b, 'bass drum', 0, 1, gain=1.8, loose=0); hit(b, 'taiko', .17, .55, gain=2, loose=0); play(b, timp(.9), 0, gain=1.2, wet=.3)
    for inst, n, g in (('tuba.stac', 'D2', .8), ('trombones.stac', 'D2', .7), ('trombones.stac', 'D3', .6), ('horns.stac', 'D3', .55)): note(b, inst, n, 0, vel=.95, gain=g*2, loose=0)
    play(b, read(GONG), 0, gain=.45, wet=.4)
    note(b, 'celli.trem', 'D2', .2, 6, vel=.35, gain=2, p=-.1, attack=.8, release=.1, wet=.35, loose=0)
    return b.mix()


def sync():
    """Before the entrance (3.6 s; the big beat that starts it is beat()): the whole heart beats softly twice (0 and 1.3) over a low tremble, and while a scan
    line runs down the screen (.3 to 3.4) a thin tone climbs with quick ticks as the count goes up, and two bright notes as it reaches 100."""
    b = Bus(3.8)
    for at, v in ((0, .5), (1.3, .7)): hit(b, 'taiko', at, v, gain=1.3, loose=0); hit(b, 'bass drum', at, v, gain=1.0, loose=0); hit(b, 'taiko', at+.17, v*.55, gain=1.1, loose=0); play(b, timp(v*.7), at, gain=.6, wet=.3)
    note(b, 'celli.trem', 'D2', .05, 3.5/BEAT, vel=.3, gain=1.4, attack=.6, release=.2, loose=0, shape=lambda t: .3+.7*smooth(t, 0, 3.4), wet=.35)
    t = np.arange(round(3.1*SR))/SR; f = 220*(1760/220)**(t/3.1); w = np.sin(2*np.pi*np.cumsum(f)/SR)*smooth(t, 0, .3)*(1-smooth(t, 2.9, 3.1))*.08; play(b, np.stack([w, w]), .3, gain=.5, wet=.35)
    play(b, air(3.1, 500, 4000, lambda t: smooth(t, 0, 3.1), 77), .3, 3.1, gain=.12, attack=.4, release=.2, wet=.3)
    tb = np.arange(round(.025*SR))/SR; blip = np.sin(2*np.pi*2400*tb)*np.clip((.025-tb)/.012, 0, 1)*.4
    for i in range(24): k = i/23; play(b, np.stack([blip, blip]), .3+3.1*k**.8, gain=.06+.05*k, wet=.25, p=(.3 if i % 2 else -.3))
    note(b, 'glock', 'A6', 3.4, vel=.6, gain=.3, wet=.55, loose=0); note(b, 'glock', 'D7', 3.5, vel=.6, gain=.3, wet=.55, loose=0)
    return b.mix()

def enter():
    """Seconds of the entrance video: .1 to .8 a line draws his wireframe, he gathers light while his heart beats at 1.12, 1.52, 1.92
    and 2.32, opens his eyes at 2.46, everything holds its breath at 2.76 and he lets go at 2.8; cards fly out and the camera circles
    him until 5.3, then he floats."""
    b, a = Bus(10.5), Bus(10.5)          # before and after he lets go
    s = BEAT/4
    # the line: low strings tremble, high violins tremble in and climb a semitone with every heartbeat
    for n, p in (('D2', -.2), ('D3', .2)): note(b, 'celli.trem', n, 0, 7, vel=.6, gain=2.5, p=p, attack=.4, release=.03, loose=0, wet=.32, shape=lambda t: .45+.55*smooth(t, .6, 2.76))
    for at, end, n in ((.05, 1.12, 'A5'), (1.12, 1.52, 'Bb5'), (1.52, 1.92, 'B5'), (1.92, 2.32, 'C6'), (2.32, 2.76, 'C#6')):
        note(b, 'violins.trem', n, at, (end-at)/BEAT+.1, vel=.45+.25*at/2.32, gain=2, attack=.25 if at < .1 else .03, release=.03, loose=0, wet=.35)
    # he gathers light: celli and basses hammer sixteenths on D, louder and louder; brass, a timpani roll, a snare roll and a cymbal grow with them
    for i in range(20):
        t = PULSE+(5+i)*s; v = .3+.7*(i/19)**1.3
        note(b, 'basses.spic', 'D2', t, .5, vel=v, gain=.9, release=.06, loose=.003); note(b, 'celli.spic', 'D3', t, .5, vel=v, release=.06, loose=.003)
        if i >= 8: note(b, 'violas.spic', 'D4' if i % 2 == 0 else 'A3', t, .5, vel=v*.9, gain=.75, release=.06, loose=.003)
    grow = lambda t: .08+.92*smooth(t, 0, 2.76-1.3)**2
    for inst, n, g in (('horns', 'D3', .55), ('horns', 'A3', .5), ('trombones', 'D2', .6), ('trombones', 'A2', .5), ('tuba', 'D2', .6)):
        note(b, inst, n, 1.3, 1.46/BEAT, vel=.9, gain=g, attack=.2, release=.01, loose=0, shape=grow, wet=.3)
    play(b, read(ROLL), 1.0, 1.75, gain=.55, attack=.3, release=.01, shape=lambda t: .15+.85*smooth(t, 0, 1.75)**2, wet=.3)
    play(b, read(SNARE_ROLL), 1.92, .83, gain=.4, attack=.4, release=.01, shape=lambda t: .2+.8*smooth(t, 0, .83), wet=.25, p=.12)
    w = read(SWELL); top = int(np.argmax(np.convolve(np.abs(w).max(0), np.ones(2400), 'same')))/SR
    play(b, w[:, round((top-2.74)*SR):], 0, 2.74, gain=.5, release=.02, wet=.3)
    # his heart, on the war drums, louder every time
    for at, v in ((1.12, .55), (1.52, .7), (1.92, .85), (2.32, 1)): hit(b, 'taiko', at, v, gain=1.15, loose=0); hit(b, 'bass drum', at, v, gain=.8, loose=0)
    for at, v in ((1.92, .7), (2.32, 1)): play(b, timp(v), at, gain=.6, wet=.3)
    # he opens his eyes
    note(b, 'glock', 'A6', 2.46, vel=.9, gain=.4, p=.15, wet=.5, loose=0)
    x = b.mix(); t = np.arange(x.shape[1])/SR; x *= np.clip((2.765-t)/.025, 0, 1)   # held breath: nothing at all from 2.765 to 2.8, not even the hall
    # he lets go: the whole orchestra on D, as hard as it can, and the battle starts
    for kind, g in (('taiko', 1.3), ('bass drum', 1), ('crash', .75), ('tenor', .6), ('sticks', .7)): hit(a, kind, GO, 1, gain=g, loose=0, wet=.35)
    play(a, timp(1), GO, gain=.9, wet=.35); play(a, read(GONG), GO, gain=.5, wet=.45)
    stab = lambda t: .35+.65*np.exp(-t/.35)
    for inst, n, g in (('tuba', 'D2', .9), ('trombones', 'D2', .8), ('trombones', 'A2', .7), ('trombones', 'D3', .65), ('horns', 'D3', .7), ('horns', 'A3', .6), ('horns', 'D4', .55), ('horns', 'F4', .5)):
        note(a, inst, n, GO, 3.9, vel=1, gain=g, attack=.005, release=.2, loose=0, shape=stab, wet=.32)
    for inst, n in (('violins.spic', 'D5'), ('violins.spic', 'A5'), ('violas.spic', 'D4'), ('celli.spic', 'D3'), ('basses.spic', 'D2')): note(a, inst, n, GO, vel=1, gain=.9, loose=0)
    for k, loud in enumerate((1, .92, .82, .66)): bar(a, GO+k*BAR, BARS[k], loud, k, ('low', 'violas', 'violins', 'drums') if k == 0 else ('low', 'violas', 'violins', 'brass', 'drums'))
    tune(a, 'horns', GO, THEME['Dm Bb F C'], vel=.95, gain=.95, p=-.35); tune(a, 'horns', GO, THEME['Dm Bb F C'], vel=.85, gain=.7, p=-.12, cents=7)
    tune(a, 'trumpets', GO+8*BEAT, [(b_-8, n, h) for b_, n, h in THEME['Dm Bb F C'] if b_ >= 8], vel=.8, gain=.45, p=.08)
    # the theme lands on D as he floats, and the battle hands over to the loop under the page
    landing = GO+4*BAR
    for inst, n, g in (('horns', 'D4', .7), ('horns', 'A3', .55), ('trombones', 'D3', .55), ('tuba', 'D2', .6)): note(a, inst, n, landing, 3, vel=.75, gain=g, attack=.03, release=.6, loose=0)
    hit(a, 'taiko', landing, .8, gain=1.1, loose=0); hit(a, 'crash', landing, .5, gain=.5, loose=0); play(a, timp(.7), landing, gain=.6)
    y = a.mix(); x[:, round(GO*SR):] += y[:, round(GO*SR):]*np.interp(t[round(GO*SR):], (GO, landing, landing+.9, 10.4), (1, 1, .55, 0))
    return x


def words():
    """His name lands on the second bar of the battle: a line runs over it (.1 to .68 s), the full stop lands at 1.0 and the letters fill
    from right to left (1.2 to 2.0). The bar is B flat, then F from 1.6."""
    b = Bus(4.5); s = BEAT/4
    for i, n in enumerate(('F5', 'G5', 'A5', 'Bb5', 'C6', 'D6', 'F6')): note(b, 'violins.spic', n, (1+i)*s, .5, vel=.85+.02*i, gain=1.8, p=-.2, release=.08, loose=.003)
    for inst, n, g in (('trombones.stac', 'Bb2', .7), ('trombones.stac', 'F3', .6), ('horns.stac', 'D4', .6), ('horns.stac', 'F4', .55), ('horns.stac', 'Bb4', .5), ('trumpets.stac', 'F5', .45), ('trumpets.stac', 'D5', .4)):
        note(b, inst, n, 1.0, vel=1, gain=g, loose=0)
    hit(b, 'crash', 1.0, .55, gain=.5, loose=0); hit(b, 'sticks', 1.0, .85, gain=.7, loose=0)
    for i, n in enumerate(('F6', 'D6', 'Bb5', 'F5', 'C6', 'A5', 'F5', 'C5', 'A4')): note(b, 'xylo', n, 1.2+i*s, vel=.8, gain=.9, p=.5-i/8, wet=.35, loose=.002)
    note(b, 'glock', 'F6', 1.2, vel=.6, gain=.25, p=.45, wet=.45, loose=0)
    return b.mix()


# ---------- about me ----------
def glass(sec, at, n, seed, dark=1.):
    """Glass breaking: a burst of bright noise and many small pieces ringing, thinning out over sec seconds."""
    r = np.random.default_rng(seed); x = np.zeros((2, round((sec+.4)*SR))); t = np.arange(x.shape[1])/SR
    noise = r.standard_normal((2, x.shape[1]))*np.exp(-t/.07)[None]; x += sosfilt(butter(2, 3500/dark, 'highpass', fs=SR, output='sos'), noise)*.6
    for _ in range(n):
        on = sec*r.random()**2; f = r.uniform(2600, 10500)/dark; d = r.uniform(.015, .11); k = t >= on; side = r.uniform(-1, 1)
        ring = np.where(k, np.sin(2*np.pi*f*(t-on))*np.exp(-(t-on)/d), 0)*(1-on/(sec+.05))*r.uniform(.25, 1)
        x += np.stack([ring*(1-side*.6), ring*(1+side*.6)])
    return x/(np.abs(x).max()+1e-9)

def air(sec, low, high, shape, seed):
    """Rushing air: noise through a band that moves between low and high Hz as shape(t) goes from 0 to 1."""
    r = np.random.default_rng(seed); n = round(sec*SR); x = r.standard_normal((2, n)); t = np.arange(n)/SR; out = np.zeros_like(x); step = 2400
    for i in range(0, n, step):
        k = float(shape(t[min(n-1, i+step//2)])); f = low*(high/low)**k; sos = butter(2, [f*.55, f*1.6], 'bandpass', fs=SR, output='sos'); out[:, i:i+step] = sosfilt(sos, x[:, max(0, i-4800):i+step])[:, -min(step, n-i):]
    return out/(np.abs(out).max()+1e-9)

def sweep(sec, f0, f1, decay):
    t = np.arange(round(sec*SR))/SR; f = f0*(f1/f0)**(t/sec); x = np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/decay); return np.stack([x, x])

def fall():
    """Falling in (seconds into the about part): the cards crack (0 to .18) and burst at .18, the blast throws him on his back at .3,
    he falls and looks behind him (1.5 to 2.7), swings round and steadies himself (2.9 to 3.9), the portal opens from 4.1 and he drops
    through it at 5, turning into a mesh; it closes over him (6 to 6.47), opens again above him (6.7 to 7.2), he rises through it whole (7.35) and swims."""
    b, a = Bus(12.5), Bus(12.5)     # until he rises through the portal again, and the empty space past it
    BLAST, PASS = .18, 5.
    # the cards crack: high violins tremble in, and the glass ticks
    note(b, 'violins.trem', 'D6', 0, .6, vel=.55, gain=1.3, attack=.1, release=.02, loose=0, shape=lambda t: smooth(t, 0, BLAST), wet=.3)
    for i in range(9): play(b, glass(.05, 0, 3, 40+i, 1.3)*.5, i*.019, gain=.12+.05*i, wet=.2, p=np.sin(i*2.3)*.6)
    # they burst: drums, gong and the low brass on D, and glass everywhere
    for kind, g in (('taiko', 1.4), ('bass drum', 1.2), ('crash', .85), ('tenor', .55), ('sticks', .7)): hit(b, kind, BLAST, 1, gain=g, loose=0, wet=.4)
    play(b, timp(1), BLAST, gain=1, wet=.35); play(b, read(GONG), BLAST, gain=.55, wet=.5)
    stab = lambda t: .2+.8*np.exp(-t/.3)
    for inst, n, g in (('tuba', 'D2', .9), ('trombones', 'D2', .8), ('trombones', 'A2', .7), ('horns', 'D3', .65), ('horns', 'F3', .55), ('horns', 'A3', .5)): note(b, inst, n, BLAST, 2.2, vel=1, gain=g, attack=.004, release=.25, loose=0, shape=stab, wet=.35)
    play(b, glass(.9, 0, 160, 7), BLAST, gain=.95, wet=.35, width=1); play(b, glass(.6, 0, 60, 8, 1.6), BLAST+.04, gain=.5, wet=.4, p=.3)
    for i, n in enumerate(('D7', 'A6', 'F7', 'C7', 'E6', 'G6', 'Bb6', 'D6', 'F6', 'A5')): note(b, 'glock', n, BLAST+.03+i*.055+rng.uniform(0, .02), vel=.7-.04*i, gain=.32, p=np.sin(i*1.7)*.7, wet=.5, loose=0)
    # the shock wave hits him: a deep fall in pitch and a gust
    play(b, sweep(1.4, 75, 28, .55)*.9, .26, gain=1.1, wet=.15); play(b, air(1.2, 400, 2400, lambda t: np.exp(-t*3), 3), .24, gain=.55, wet=.25, attack=.02, release=.3)
    # falling: rushing air, low strings trembling and growing, the violins falling step by step
    play(b, air(4.9, 260, 1300, lambda t: smooth(t, 0, 4.6), 5), .3, 4.75, gain=.38, attack=.5, release=.08, shape=lambda t: .5+.5*smooth(t, 0, 4.5), wet=.15)
    for n, p in (('D2', -.2), ('D3', .2)): note(b, 'celli.trem', n, .35, 4.6/BEAT, vel=.65, gain=2.2, p=p, attack=.5, release=.05, loose=0, shape=lambda t: .35+.65*smooth(t, 0, 4.5)**1.5, wet=.32)
    note(b, 'basses.spic', 'D2', .35, 4.6/BEAT, vel=.5, gain=.7, attack=.4, release=.05, loose=0)
    for at, end, n in ((.45, 1.2, 'D6'), (1.2, 1.9, 'C6'), (1.9, 2.6, 'Bb5'), (2.6, 3.3, 'A5')): note(b, 'violins.trem', n, at, (end-at)/BEAT+.15, vel=.55, gain=1.6, attack=.12, release=.05, loose=0, wet=.35)
    # he looks behind him: horns a half step apart, uneasy
    for n, g in (('A3', .6), ('Bb3', .5)): note(b, 'horns', n, 1.5, 1.3/BEAT, vel=.7, gain=g, attack=.35, release=.2, loose=0, shape=lambda t: smooth(t, 0, 1.1), wet=.35)
    # he steadies himself: D major, rising
    for inst, n, g in (('horns', 'D4', .6), ('horns', 'F#4', .5), ('horns', 'A3', .55), ('trombones', 'D3', .55), ('tuba', 'D2', .5)): note(b, inst, n, 2.9, 2.1/BEAT, vel=.8, gain=g, attack=.3, release=.05, loose=0, shape=lambda t: .5+.5*smooth(t, 0, 2), wet=.35)
    for at, end, n in ((3.3, 3.9, 'A5'), (3.9, 4.5, 'D6'), (4.5, 5, 'F#6')): note(b, 'violins.trem', n, at, (end-at)/BEAT+.1, vel=.7, gain=1.6, attack=.06, release=.04, loose=0, wet=.35)
    # the first portal opens: glockenspiel climbing, a cymbal and a timpani roll growing into it
    for i, n in enumerate(('D6', 'F#6', 'A6', 'D7', 'F#6', 'A6', 'D7', 'F#7')): note(b, 'glock', n, 4.1+i*.1, vel=.55+.04*i, gain=.3, p=.3-i*.08, wet=.55, loose=0)
    play(b, read(ROLL), 3.9, 1.1, gain=.6, attack=.3, release=.01, shape=lambda t: .15+.85*smooth(t, 0, 1.1)**2, wet=.3)
    w = read(SWELL); top = int(np.argmax(np.convolve(np.abs(w).max(0), np.ones(2400), 'same')))/SR; play(b, w[:, max(0, round((top-2.4)*SR)):], PASS-2.4, 2.42, gain=.5, release=.02, wet=.3)
    # through it he turns into a mesh, part by part: a soft hit, a quick climb on xylophone and glockenspiel, high strings shimmering
    hit(b, 'taiko', PASS, .6, gain=.9, loose=0, wet=.5); play(b, timp(.6), PASS, gain=.6, wet=.5)
    for i, n in enumerate(('D5', 'A5', 'D6', 'F#6', 'A6', 'D7', 'F#7', 'A7')): note(b, 'xylo', n, PASS+.02+i*.06, vel=.75, gain=.7, p=-.5+i*.14, wet=.4, loose=0)
    for i in range(16): note(b, 'glock', ('A6', 'D7', 'F#7', 'E7')[i % 4], PASS+.5+i*.055, vel=.4, gain=.18, p=np.sin(i*1.3)*.7, wet=.6, loose=0)
    for n in ('A5', 'D6', 'E6'): note(b, 'violins.trem', n, PASS, 1.1/BEAT, vel=.4, gain=1, attack=.25, release=.2, loose=0, wet=.5)
    # the portal closes over him: the glockenspiel falls back, a low tone sinks and a soft hit as it shuts; low strings hold while he waits in the dark
    CLOSE = 6.47
    for i, n in enumerate(('F#7', 'D7', 'A6', 'F#6', 'D6')): note(b, 'glock', n, 6.0+i*.09, vel=.5-.04*i, gain=.26, p=.4-i*.2, wet=.6, loose=0)
    play(b, sweep(.9, 220, 70, .4)*.5, CLOSE-.06, gain=.6, wet=.4)
    hit(b, 'taiko', CLOSE, .5, gain=.75, loose=0, wet=.55); play(b, timp(.5), CLOSE, gain=.5, wet=.55)
    for n, g in (('D2', .5), ('A2', .4)): note(b, 'celli.trem', n, 6.05, 1.25/BEAT, vel=.45, gain=g*3, attack=.3, release=.1, loose=0, shape=lambda t: .4+.6*smooth(t, 0, 1.2), wet=.4)
    # it opens again above him and he rises through it, whole again from the head down: a roll and a short swell grow into one hit, a bright D major, glockenspiel climbing as he is made
    OUT = 7.35
    for i, n in enumerate(('D6', 'F#6', 'A6', 'D7')): note(b, 'glock', n, 6.75+i*.1, vel=.55, gain=.28, p=-.3+i*.2, wet=.55, loose=0)
    play(b, read(ROLL), 6.7, .65, gain=.45, attack=.2, release=.01, shape=lambda t: .2+.8*smooth(t, 0, .65)**2, wet=.3)
    w2 = read(SWELL_SHORT); top2 = int(np.argmax(np.convolve(np.abs(w2).max(0), np.ones(2400), 'same')))/SR; play(b, w2[:, max(0, round((top2-1.1)*SR)):], OUT-1.1, 1.12, gain=.45, release=.02, wet=.3)
    x = b.mix(); t = np.arange(x.shape[1])/SR; x *= np.clip((OUT+.02-t)/.03, 0, 1)[None]
    for kind, g in (('taiko', 1.1), ('bass drum', .9), ('crash', .5)): hit(a, kind, OUT, .85, gain=g, loose=0, wet=.55)
    play(a, timp(.85), OUT, gain=.8, wet=.6); play(a, read(GONG), OUT, gain=.35, wet=.7)
    for inst, n, g in (('horns', 'D4', .6), ('horns', 'F#4', .5), ('horns', 'A4', .45), ('trumpets', 'D5', .35), ('trombones', 'D3', .5), ('tuba', 'D2', .45)): note(a, inst, n, OUT, 1.4/BEAT, vel=.8, gain=g, attack=.01, release=.7, loose=0, shape=lambda t: .4+.6*np.exp(-t/.6), wet=.5)
    for i, n in enumerate(('D6', 'F#6', 'A6', 'D7', 'F#7', 'A7', 'D7', 'A6')): note(a, 'glock', n, OUT+.1+i*.13, vel=.5, gain=.24, p=.4-i*.1, wet=.7, loose=0)
    # empty space, soft and far away
    for n, g in (('D3', .5), ('A3', .45)): note(a, 'celli.trem', n, OUT+.3, 4.2/BEAT, vel=.35, gain=g*3, attack=.9, release=.8, loose=0, wet=.6)
    for n in ('F#5', 'A5', 'D6'): note(a, 'violins.trem', n, OUT+.5, 3.8/BEAT, vel=.3, gain=1.1, attack=1.2, release=.9, loose=0, wet=.7)
    for i in range(10): note(a, 'glock', ('D6', 'A6', 'F#6', 'D7', 'A6', 'E7', 'F#7')[i % 7], OUT+1.4+(2.6*(i/9)**1.35), vel=.42-.02*i, gain=.2, p=np.sin(i*.9)*.6, wet=.75, loose=0)
    y = a.mix(); y = sosfilt(butter(2, 3600, 'lowpass', fs=SR, output='sos'), y)
    return x+y*np.interp(t, (0, OUT+.4, 10.6, 12.4, 12.5), (1, 1, 1, 0, 0))[None]

def home():
    """The way back (seconds into it): the portal opens below him, he dives through it and turns into a mesh (to 2.1), it closes over him
    (2.25 to 2.74) and opens again above him (2.8 to 3.25), he rises through it whole again (3.6), shoots up, the shards fly back together and
    the cards are whole at 5.15; the portrait loop's first frame is at 6.2."""
    b = Bus(7.5)
    for i, n in enumerate(('A6', 'F#6', 'D6', 'A5')): note(b, 'glock', n, .1+i*.1, vel=.5, gain=.26, p=.3-i*.2, wet=.55, loose=0)
    play(b, air(1.4, 1800, 300, lambda t: smooth(t, 0, 1.3), 17), .7, 1.3, gain=.38, attack=.3, release=.1, wet=.25)
    for i, n in enumerate(('A7', 'F#7', 'D7', 'A6', 'F#6', 'D6', 'A5', 'D5')): note(b, 'xylo', n, 1.0+i*.11, vel=.7, gain=.6, p=.5-i*.14, wet=.4, loose=0)
    note(b, 'celli.trem', 'D2', .5, 1.6/BEAT, vel=.5, gain=1.8, attack=.4, release=.1, loose=0, wet=.35)
    hit(b, 'taiko', 2.1, .55, gain=.8, loose=0, wet=.5)
    # the portal closes over him and opens again above him
    for i, n in enumerate(('F#7', 'D7', 'A6', 'F#6')): note(b, 'glock', n, 2.3+i*.09, vel=.48-.04*i, gain=.24, p=.4-i*.2, wet=.6, loose=0)
    play(b, sweep(.8, 200, 70, .35)*.5, 2.68, gain=.55, wet=.4); hit(b, 'taiko', 2.74, .45, gain=.6, loose=0, wet=.55)
    for i, n in enumerate(('D6', 'F#6', 'A6', 'D7')): note(b, 'glock', n, 2.85+i*.1, vel=.5, gain=.26, p=-.3+i*.2, wet=.55, loose=0)
    for n, g in (('D2', .6), ('A2', .5)): note(b, 'celli.trem', n, 2.35, 1.1/BEAT, vel=.6, gain=g*3, attack=.4, release=.05, loose=0, shape=lambda t: .3+.7*smooth(t, 0, 1.1), wet=.35)
    w = read(SWELL_SHORT); top = int(np.argmax(np.convolve(np.abs(w).max(0), np.ones(2400), 'same')))/SR; play(b, w[:, max(0, round((top-1.2)*SR)):], 3.6-1.2, 1.22, gain=.5, release=.02, wet=.3)
    # up through the first portal, whole again, and on up fast
    hit(b, 'taiko', 3.6, .85, gain=1.1, loose=0); play(b, timp(.8), 3.6, gain=.7)
    for inst, n, g in (('horns', 'D4', .55), ('horns', 'A3', .5), ('trombones', 'D3', .5)): note(b, inst, n, 3.6, 1.4/BEAT, vel=.8, gain=g, attack=.01, release=.4, loose=0, shape=lambda t: .4+.6*np.exp(-t/.5), wet=.4)
    play(b, air(1.6, 300, 2600, lambda t: smooth(t, 0, 1.5), 11), 3.65, 1.5, gain=.42, attack=.3, release=.06, wet=.2)
    for at, end, n in ((3.7, 4.2, 'A5'), (4.2, 4.7, 'D6'), (4.7, 5.15, 'F6')): note(b, 'violins.trem', n, at, (end-at)/BEAT+.1, vel=.6, gain=1.5, attack=.08, release=.04, loose=0, wet=.35)
    # the shards fly back: glass breaking backwards, ending as the cards close up
    g = glass(1.0, 0, 120, 21)[:, ::-1]; play(b, g, KEND-g.shape[1]/SR+.02, gain=.6, wet=.3, attack=.3)
    for i, n in enumerate(('A5', 'D6', 'F6', 'A6', 'D7')): note(b, 'glock', n, KEND-.5+i*.1, vel=.55+.05*i, gain=.3, p=-.3+i*.15, wet=.5, loose=0)
    for kind, gn in (('crash', .6), ('sticks', .7), ('taiko', .9)): hit(b, kind, KEND, .85, gain=gn, loose=0, wet=.35)
    for inst, n, gn in (('trombones.stac', 'D3', .6), ('horns.stac', 'D4', .6), ('horns.stac', 'F4', .5), ('trumpets.stac', 'A5', .45), ('trumpets.stac', 'D5', .4)): note(b, inst, n, KEND, vel=1, gain=gn, loose=0)
    return b.mix()

KEND = 5.15

def hang():
    """Before the about part's fall (1.6 s; fall() takes over and bursts the last card at its .18): the eleven cards crack one after another (a sharp crack of
    glass each, .05 to .65, see abCrack in studio/js/scene.js) over a tremble that climbs, then burst one after another (.8 to 1.68, abBurst), each a small
    explosion: war drum, bass drum and timpani, a low boom, glass shattering and a high note, alternately right and left, a cymbal on every other one."""
    b = Bus(1.9)
    note(b, 'violins.trem', 'D6', 0, 1.7/BEAT, vel=.5, gain=1.2, attack=.25, release=.05, loose=0, shape=lambda t: .3+.7*smooth(t, 0, 1.6), wet=.3, p=.1)
    note(b, 'celli.trem', 'D2', 0, 1.7/BEAT, vel=.55, gain=2.0, attack=.3, release=.05, loose=0, shape=lambda t: .35+.65*smooth(t, 0, 1.6), wet=.3, p=-.1)
    for r in range(11):
        at, side = .05+r*.06, (.5 if r % 2 == 0 else -.5)
        play(b, glass(.12, 0, 10, 80+r, 1.0), at, gain=.55+.03*r, wet=.25, p=side); hit(b, 'sticks', at, .4, gain=.35, loose=0, wet=.25, p=side)
    for r in range(10):
        at, side = 1.78-(10-r)*.098, (.6 if r % 2 == 0 else -.6)
        # (a little under the blast that ends them, in fall())
        for kind, g in (('taiko', .9), ('bass drum', .7)): hit(b, kind, at, .7+.02*r, gain=g, loose=0, wet=.35, p=side*.5)
        play(b, timp(.6), at, gain=.45, wet=.35, p=side*.4); play(b, sweep(.5, 95, 34, .22)*.8, at, gain=.55, wet=.2, p=side*.3)
        play(b, glass(.5, 0, 90, 90+r), at, gain=.6, wet=.35, p=side)
        if r % 2: hit(b, 'crash', at, .6, gain=.25, loose=0, wet=.4, p=side)
        note(b, 'glock', ('D6', 'F#6', 'A6', 'D7', 'F#7')[r % 5], at+.01, vel=.55, gain=.26, p=side, wet=.5, loose=0)
    return b.mix()

def bye():
    """The way home from the contact part starts with a salute to the frequencies: a radio chirp, two short beeps up, and a bright note."""
    b = Bus(1.0); t = np.arange(round(.09*SR))/SR
    for at, f in ((.05, 1320.), (.17, 1760.)): x = np.sin(2*np.pi*f*t)*np.minimum(1, t/.004)*np.clip((.09-t)/.02, 0, 1)*.5; play(b, np.stack([x, x]), at, gain=.5, wet=.25)
    note(b, 'glock', 'A6', .32, vel=.55, gain=.3, wet=.55, loose=0); note(b, 'glock', 'D7', .44, vel=.5, gain=.26, wet=.6, loose=0)
    return b.mix()

def chest():
    """See my work, the way in (seconds into it; see wkAt in studio/js/scene.js): the camera stands back (to 1.2), the crate comes down on its thrusters and
    lands with a clank and a hiss of steam (1.95), he floats over to it, it beeps, unlocks and its doors whir apart as the pink light swells out (3.5 to 4.25), the cards stream in (4.4 to 5.8), the folders pop out and land on
    their tabs (rare 6.6, epic 7.35 and 8.1, the legendary GameDev 9.1 with a fanfare), the skills fill one after another (9.1 to 11.2) and the items show (11.9)."""
    b = Bus(12.6)
    play(b, air(1.1, 600, 2200, lambda t: smooth(t, 0, 1), 41), 0, 1.1, gain=.3, attack=.2, release=.4, wet=.3)
    # the drop: the thrusters' roar growing as they brake, then the landing: drums, a metal clank and a hiss of steam
    play(b, air(.8, 90, 420, lambda t: smooth(t, 0, .7), 42), 1.18, .8, gain=.55, attack=.1, release=.06, shape=lambda t: .4+.6*smooth(t, 0, .7), wet=.2)
    t = np.arange(round(.75*SR))/SR; f = 70+30*smooth(t, 0, .75); w = np.sign(np.sin(2*np.pi*np.cumsum(f)/SR))*smooth(t, 0, .15)*.06; w = sosfilt(butter(2, 300, 'lowpass', fs=SR, output='sos'), w); play(b, np.stack([w, w]), 1.2, gain=.6, wet=.2)
    for kind, g in (('taiko', 1.1), ('bass drum', 1.0), ('sticks', .6)): hit(b, kind, 1.95, .9, gain=g, loose=0, wet=.35)
    play(b, timp(.6), 1.95, gain=.5, wet=.4); play(b, glass(.25, 0, 14, 44, 3.2)*.6, 1.95, gain=.35, wet=.35)
    play(b, air(1.1, 2600, 7000, lambda t: 1-smooth(t, 0, 1), 43), 1.98, 1.1, gain=.32, attack=.01, release=.5, wet=.3)
    for at in (2.12, 2.24): hit(b, 'sticks', at, .3, gain=.25, loose=0, wet=.3)
    # he floats over, curious: plucked notes over a soft held chord
    for i, n in enumerate(('D5', 'F#5', 'A5', 'D6', 'A5')): note(b, 'violins.spic', n, 2.2+i*.26, vel=.6, gain=.55, wet=.35, loose=0)
    for n, g in (('D3', .5), ('A3', .4)): note(b, 'celli.trem', n, 2.1, 1.5/BEAT, vel=.35, gain=g*2.4, attack=.6, release=.3, loose=0, wet=.45)
    # the lid: two beeps and a click as it unlocks, a hiss and the whir of the doors sliding apart, the light swelling out, a bright D major and the glockenspiel climbing
    tb = np.arange(round(.07*SR))/SR
    for at, fr in ((3.3, 1480.), (3.4, 1975.)): x = np.sin(2*np.pi*fr*tb)*np.clip((.07-tb)/.02, 0, 1)*np.minimum(1, tb/.004)*.4; play(b, np.stack([x, x]), at, gain=.35, wet=.25)
    hit(b, 'sticks', 3.5, .5, gain=.45, loose=0, wet=.3); play(b, air(.5, 3000, 6000, lambda t: 1-smooth(t, 0, .5), 47), 3.52, .5, gain=.25, attack=.01, release=.2, wet=.25)
    t = np.arange(round(.7*SR))/SR; f = 260*(720/260)**smooth(t, 0, .7)*(1+.02*np.sin(2*np.pi*28*t)); w = np.sin(2*np.pi*np.cumsum(f)/SR)*smooth(t, 0, .08)*(1-smooth(t, .55, .7))*.1; play(b, np.stack([w, w]), 3.58, gain=.5, wet=.3)
    w2 = read(SWELL_SHORT); top = int(np.argmax(np.convolve(np.abs(w2).max(0), np.ones(2400), 'same')))/SR; play(b, w2[:, max(0, round((top-.6)*SR)):], 4.15-.6, .62, gain=.45, release=.02, wet=.3)
    for inst, n, g in (('horns', 'D4', .5), ('horns', 'F#4', .42), ('horns', 'A4', .38), ('trombones', 'D3', .4)): note(b, inst, n, 4.15, 1.6/BEAT, vel=.75, gain=g, attack=.02, release=.6, loose=0, shape=lambda t: .4+.6*np.exp(-t/.7), wet=.45)
    for n in ('A5', 'D6', 'F#6'): note(b, 'violins.trem', n, 4.15, 2.2/BEAT, vel=.4, gain=1.1, attack=.15, release=.9, loose=0, wet=.6)
    play(b, read(GONG), 4.15, gain=.25, wet=.7)
    for i, n in enumerate(('D6', 'F#6', 'A6', 'D7', 'F#7', 'A7')): note(b, 'glock', n, 3.95+i*.07, vel=.55, gain=.3, p=-.5+i*.2, wet=.6, loose=0)
    # the cards stream in: a tick and a little note for each, climbing
    tb = np.arange(round(.03*SR))/SR
    for i, n in enumerate(('D5', 'E5', 'F#5', 'G5', 'A5', 'B5', 'C#6', 'D6', 'E6')):
        at = 4.4+i*.08+.62; x = np.sin(2*np.pi*(1800+i*140)*tb)*np.clip((.03-tb)/.015, 0, 1)*.3; play(b, np.stack([x, x]), at, gain=.2, wet=.3, p=np.sin(i)*.5); note(b, 'xylo', n, at, vel=.5, gain=.35, p=np.sin(i*1.3)*.5, wet=.35, loose=0)
    # each folder pops up out of it (a quick climb) and lands on its tab: rare two notes, epic three with a shimmer, the legendary one a fanfare
    for at, arr, kind in ((5.6, 6.6, 'rare'), (6.35, 7.35, 'epic'), (7.1, 8.1, 'epic'), (7.95, 9.1, 'gold')):
        for i, n in enumerate(('A5', 'D6', 'F#6')): note(b, 'xylo', n, at+i*.05, vel=.55, gain=.4, wet=.35, loose=0)
        play(b, air(.5, 700, 2600, lambda t: smooth(t, 0, .45), 50+int(at*10)), arr-.5, .5, gain=.2, attack=.1, release=.1, wet=.3)
        if kind == 'rare': [note(b, 'glock', n, arr+i*.09, vel=.6, gain=.34, wet=.55, loose=0) for i, n in enumerate(('E6', 'A6'))]
        elif kind == 'epic': [note(b, 'glock', n, arr+i*.08, vel=.6, gain=.34, wet=.55, loose=0) for i, n in enumerate(('D6', 'F#6', 'B6'))]; note(b, 'violins.trem', 'B5', arr, .9/BEAT, vel=.35, gain=.9, attack=.05, release=.4, loose=0, wet=.6)
        else:
            for kind2, g in (('crash', .55), ('taiko', .8), ('sticks', .5)): hit(b, kind2, arr, .85, gain=g, loose=0, wet=.4)
            for inst, n, g in (('trumpets.stac', 'D5', .5), ('trumpets.stac', 'A5', .45), ('horns.stac', 'F#4', .5), ('trombones.stac', 'D3', .55)): note(b, inst, n, arr, vel=1, gain=g, loose=0)
            for inst, n, g in (('trumpets', 'D5', .35), ('horns', 'A4', .4), ('horns', 'F#4', .4), ('tuba', 'D2', .4)): note(b, inst, n, arr+.25, 1.2/BEAT, vel=.8, gain=g, attack=.02, release=.5, loose=0, wet=.45)
            for i, n in enumerate(('D6', 'F#6', 'A6', 'D7', 'F#7', 'A7', 'D8')): note(b, 'glock', n, arr+.05+i*.06, vel=.6, gain=.3, p=-.6+i*.2, wet=.6, loose=0)
    # the skills fill: a rising note for each bar as it fills, and a soft chord when the last is full
    for i, n in enumerate(('D5', 'E5', 'F#5', 'A5', 'B5', 'D6')):
        at = 9.15+i*.25; note(b, 'glock', n, at+.55, vel=.5, gain=.28, wet=.5, loose=0); t = np.arange(round(.55*SR))/SR; f = 300*(900/300)**(t/.55); w = np.sin(2*np.pi*np.cumsum(f)/SR)*smooth(t, 0, .05)*(1-smooth(t, .45, .55))*.12; play(b, np.stack([w, w]), at, gain=.3, wet=.3)
    for inst, n, g in (('horns', 'D4', .35), ('horns', 'A4', .3), ('horns', 'F#4', .3)): note(b, inst, n, 11.0, 1.2/BEAT, vel=.6, gain=g, attack=.15, release=.6, loose=0, wet=.5)
    play(b, glass(.05, 0, 3, 61, 1.3), 11.9, gain=.25, wet=.25); note(b, 'glock', 'A6', 11.905, vel=.5, gain=.3, wet=.5, loose=0)
    return b.mix()

def chestout():
    """See my work, the way home: the folders fly back into the crate one after another (.35 to 2.55, each landing with a soft knock), its doors whir shut and
    lock with a click (2.6 to 3.2), it dissolves into a wireframe and bits (3.45 to 4.2) and the cards rush back out to their places (to 4.9); the camera comes
    back (5 to 6) on a soft chord."""
    b = Bus(6.3)
    for i, at in enumerate((.35, .8, 1.25, 1.7)):
        for k, n in enumerate(('F#6', 'D6', 'A5')): note(b, 'xylo', n, at+k*.05, vel=.5, gain=.36, wet=.35, loose=0)
        play(b, air(.6, 2400, 600, lambda t: smooth(t, 0, .55), 60+i), at, .6, gain=.2, attack=.05, release=.15, wet=.3); hit(b, 'tenor', at+.82, .35, gain=.3, loose=0, wet=.35)
    note(b, 'celli.trem', 'D3', .3, 2.3/BEAT, vel=.35, gain=1.1, attack=.4, release=.4, loose=0, wet=.45)
    t = np.arange(round(.6*SR))/SR; f = 720*(260/720)**smooth(t, 0, .6)*(1+.02*np.sin(2*np.pi*28*t)); w = np.sin(2*np.pi*np.cumsum(f)/SR)*smooth(t, 0, .06)*(1-smooth(t, .5, .6))*.1; play(b, np.stack([w, w]), 2.6, gain=.5, wet=.3)
    for kind, g in (('sticks', .7), ('taiko', .6)): hit(b, kind, 3.2, .7, gain=g, loose=0, wet=.3)
    tb = np.arange(round(.07*SR))/SR; x = np.sin(2*np.pi*1975*tb)*np.clip((.07-tb)/.02, 0, 1)*.4; play(b, np.stack([x, x]), 3.26, gain=.3, wet=.25)
    tb = np.arange(round(.025*SR))/SR
    for i in range(22): k = i/21; x = np.sin(2*np.pi*(3200-2200*k)*tb)*np.clip((.025-tb)/.012, 0, 1)*.3; play(b, np.stack([x, x]), 3.45+.75*k, gain=.14, wet=.35, p=np.sin(i*2.1)*.7)
    for i, n in enumerate(('D7', 'A6', 'F#6', 'D6')): note(b, 'glock', n, 3.5+i*.12, vel=.5, gain=.22, p=np.sin(i*1.7)*.6, wet=.6, loose=0)
    play(b, air(1.1, 500, 2600, lambda t: smooth(t, 0, 1), 67), 3.55, 1.1, gain=.3, attack=.1, release=.3, wet=.3)
    g = glass(.8, 0, 90, 68)[:, ::-1]; play(b, g, 4.85-g.shape[1]/SR, gain=.35, wet=.3, attack=.2)
    for inst, n, gn in (('horns', 'D4', .4), ('horns', 'F#4', .34), ('horns', 'A4', .3)): note(b, inst, n, 5.2, 1.1/BEAT, vel=.6, gain=gn, attack=.2, release=.5, loose=0, wet=.5)
    for i, n in enumerate(('A5', 'D6', 'F#6', 'A6')): note(b, 'glock', n, 5.2+i*.1, vel=.45, gain=.24, wet=.6, loose=0)
    return b.mix()

def pick():
    """A window of the about part is picked up: a glass tick and one high note."""
    b = Bus(.7); play(b, glass(.05, 0, 3, 61, 1.3), 0, gain=.3, wet=.25); note(b, 'glock', 'A6', .005, vel=.5, gain=.36, wet=.5, loose=0); return b.mix()

def fly():
    """The windows of one part of his life fly together into a column: air sweeping past and the glockenspiel climbing."""
    b = Bus(1.4); play(b, air(.9, 500, 2600, lambda t: smooth(t, 0, .8), 23), 0, .9, gain=.5, attack=.1, release=.3, wet=.3)
    for i, n in enumerate(('D6', 'F#6', 'A6', 'D7', 'F#7')): note(b, 'glock', n, .05+i*.07, vel=.5, gain=.32, p=-.4+i*.2, wet=.6, loose=0)
    return b.mix()

def ambient():
    """The battle under the landing page: sixteen bars on the entrance's clock (bar 1 at GO), quieter than the entrance, with the theme
    on the horns in bars 5 to 8 and 13 to 16. The bus is round, so every sound that runs past the end comes back at the start, and the
    loop has no seam."""
    b = Bus(LOOP, round_=True)
    for k, ch in enumerate(BARS):
        loud = (.5, .62, .55, .7)[k//4]; at = GO+k*BAR
        bar(b, at, ch, loud, k, ('low', 'violas', 'brass', 'drums') if k < 4 or 8 <= k < 12 else ('low', 'violas', 'violins', 'brass', 'drums'))
        if k in (0, 8): hit(b, 'crash', at, .4, gain=.45)
    tune(b, 'horns', GO+4*BAR, THEME['Dm Bb Gm A'], vel=.8, gain=.85, p=-.35); tune(b, 'horns', GO+4*BAR, THEME['Dm Bb Gm A'], vel=.7, gain=.6, p=-.12, cents=7)
    tune(b, 'horns', GO+12*BAR, THEME['Gm Bb C A'], vel=.85, gain=.85, p=-.35); tune(b, 'horns', GO+12*BAR, THEME['Gm Bb C A'], vel=.75, gain=.6, p=-.12, cents=7)
    tune(b, 'trumpets', GO+14*BAR, [(b_-8, n, h) for b_, n, h in THEME['Gm Bb C A'] if b_ >= 8], vel=.75, gain=.4, p=.08)
    out = b.mix()
    return np.concatenate([out, out[:, :round(EDGE*SR)]], 1)


# ---------- finish ----------
def glue(x, threshold=-16., ratio=2.5):
    """A gentle compressor over everything, as on a film mix: the loud hits come down a little, the rest stays."""
    e = 10*np.log10(np.convolve((x**2).mean(0), np.ones(480)/480, 'same')+1e-12); over = np.maximum(0, e-threshold)*(1-1/ratio)
    a = np.exp(-1/(.06*SR)); g = lfilter([1-a], [1, -a], over); return x*10**(-g/20)



# ---------- Contact me (seconds into it; studio/js/scene.js, CT) ----------
LAUNCH = 3.3

def rise():
    """Up to the empty space: the heart-shaped curl lights up (0) and beats, slowly and then faster and faster, the cards crack, sparks are drawn in and the light
    sinks; he blasts off at LAUNCH, the shock wave throwing the cards down; he flies up through three bars of the battle, past six cards (4.5 to 7.25, two
    barrel rolls), through the white portal at 8.5, a mesh, into the space (9 to 9.6), and is whole again from the head down (10.5 to 11.7)."""
    b, a = Bus(13.6), Bus(13.6)     # until he is through the portal, and the empty space past it
    # the start: a glass tick and one high note, as the curl lights up
    play(b, glass(.05, 0, 3, 81, 1.3), 0, gain=.3, wet=.25); note(b, 'glock', 'A6', .01, vel=.55, gain=.34, wet=.5, loose=0)
    # its beats, at the picture's own pace (studio/js/scene.js: 1.1 + 6 smooth(.2, 3.3) a second): a timpani heart with a low string under it, growing
    t = np.arange(0, LAUNCH, 1/SR); ph = np.cumsum(1.1+6*smooth(t, .2, LAUNCH))/SR; ticks = [t[np.searchsorted(ph, n)] for n in range(1, int(ph[-1])+1)]
    for i, at in enumerate(ticks):
        if at > LAUNCH-.07: break
        k = at/LAUNCH; play(b, timp(.2+.6*k), at, gain=.35+.55*k, wet=.3); note(b, 'celli.spic', 'D2', at, .5, vel=.35+.5*k, gain=.9, release=.08, loose=0)
        if i % 2 == 0 or k > .6: note(b, 'glock', ('D6', 'A6')[i % 2], at+.005, vel=.3+.35*k, gain=.16+.12*k, p=np.sin(i*1.3)*.4, wet=.5, loose=0)
    # tension: low strings trembling in, violins climbing by half steps, the cards' cracks ticking like glass
    for n, p in (('D2', -.2), ('D3', .2)): note(b, 'celli.trem', n, .6, (LAUNCH-.6)/BEAT, vel=.6, gain=2.2, p=p, attack=.6, release=.02, loose=0, shape=lambda t: .2+.8*smooth(t, 0, LAUNCH-.6)**1.6, wet=.3)
    for at, end, n in ((1.2, 1.75, 'A5'), (1.75, 2.25, 'Bb5'), (2.25, 2.7, 'B5'), (2.7, 3.05, 'C6'), (3.05, LAUNCH, 'C#6')): note(b, 'violins.trem', n, at, (end-at)/BEAT+.08, vel=.5+.15*(at/LAUNCH), gain=1.5, attack=.06, release=.03, loose=0, wet=.35)
    for i in range(14): play(b, glass(.05, 0, 3, 90+i, 1.3)*.5, 1.3+i*.13+rng.uniform(0, .05), gain=.06+.012*i, wet=.25, p=np.sin(i*2.1)*.7)
    # the light sinks and sparks are drawn in: air rushing in to him, a timpani roll and a cymbal growing into the blast
    play(b, air(1.4, 3200, 500, lambda t: smooth(t, 0, 1.3), 31), LAUNCH-1.4, 1.38, gain=.42, attack=.4, release=.02, shape=lambda t: .2+.8*smooth(t, 0, 1.38)**2, wet=.2)
    play(b, read(ROLL), LAUNCH-1.1, 1.1, gain=.65, attack=.3, release=.01, shape=lambda t: .15+.85*smooth(t, 0, 1.1)**2, wet=.3)
    w = read(SWELL); top = int(np.argmax(np.convolve(np.abs(w).max(0), np.ones(2400), 'same')))/SR; play(b, w[:, max(0, round((top-2.2)*SR)):], LAUNCH-2.2, 2.22, gain=.55, release=.02, wet=.3)
    # the blast: drums, gong and the low brass on D, the cards' sparks, the shock wave falling away under him and the air tearing up past him
    for kind, g in (('taiko', 1.5), ('bass drum', 1.3), ('crash', .9), ('tenor', .55), ('sticks', .7)): hit(b, kind, LAUNCH, 1, gain=g, loose=0, wet=.4)
    play(b, timp(1), LAUNCH, gain=1, wet=.35); play(b, read(GONG), LAUNCH, gain=.5, wet=.5)
    stab = lambda t: .2+.8*np.exp(-t/.3)
    for inst, n, g in (('tuba', 'D2', .9), ('trombones', 'D2', .8), ('trombones', 'A2', .7), ('horns', 'D3', .65), ('horns', 'F3', .55), ('horns', 'A3', .5)): note(b, inst, n, LAUNCH, .5/BEAT, vel=1, gain=g, attack=.004, release=.2, loose=0, shape=stab, wet=.35)
    play(b, glass(.7, 0, 120, 37), LAUNCH, gain=.7, wet=.35, width=1)
    play(b, sweep(1.2, 80, 28, .5)*.9, LAUNCH, gain=1.1, wet=.15); play(b, air(1.6, 300, 3600, lambda t: smooth(t, 0, .5)*(1-.5*smooth(t, .6, 1.6)), 33), LAUNCH, 1.5, gain=.6, attack=.01, release=.3, wet=.2)
    # the climb: three bars of the battle (D minor, B flat, C) with the horns' theme climbing to the portal, the air rushing past all the way
    GO = 3.45
    for k, (ch, loud) in enumerate((('Dm', .72), ('Bb', .8), ('C', .9))): bar(b, GO+k*BAR, ch, loud, k)
    tune(b, 'horns', GO, [(0, 'D4', 1.5), (1.5, 'E4', .25), (1.75, 'F4', .25), (2, 'A4', 2), (4, 'G4', 1), (5, 'F4', 1), (6, 'D4', 2), (8, 'E4', 1), (9, 'G4', 1), (10, 'C5', 1), (11, 'E5', 1.2)], vel=.85, gain=1.05)
    play(b, air(5, 700, 2200, lambda t: .5+.5*np.sin(t*2.1), 35), LAUNCH+.4, 4.6, gain=.22, attack=.6, release=.3, wet=.15)
    # the six cards rushing past, each on its own side, and the two barrel rolls swinging from side to side
    for i, (at, side) in enumerate(((4.5, -1), (5.05, 1), (5.6, -1), (6.15, -1), (6.7, 1), (7.25, -1))):
        play(b, air(.5, 500, 3200, lambda t: np.sin(np.pi*np.clip(t/.5, 0, 1)), 40+i), at-.22, .45, gain=.55, attack=.02, release=.05, p=side*.75, wet=.15)
        play(b, glass(.04, 0, 2, 50+i, 1.4), at, gain=.14, p=side*.8, wet=.3)
    for i, (at, end) in enumerate(((5.42, 5.85), (7.07, 7.5))): play(b, air(end-at+.2, 600, 2600, lambda t: smooth(t, 0, .25), 60+i), at-.05, end-at+.1, gain=.45, attack=.08, release=.12, p=lambda t, a=at, e=end: np.sin(np.pi*2*np.clip((t-a)/(e-a), 0, 1))*.85, wet=.2)
    # the white portal opens above him: glockenspiel climbing, a roll and a short swell into the one hit as he goes through it, a bright D major
    PASS = 8.5
    for i, n in enumerate(('D6', 'F#6', 'A6', 'D7', 'F#6', 'A6', 'D7', 'F#7')): note(b, 'glock', n, 7.55+i*.1, vel=.55+.04*i, gain=.3, p=.3-i*.08, wet=.55, loose=0)
    play(b, read(ROLL), 7.7, .8, gain=.55, attack=.25, release=.01, shape=lambda t: .2+.8*smooth(t, 0, .8)**2, wet=.3)
    w2 = read(SWELL_SHORT); top2 = int(np.argmax(np.convolve(np.abs(w2).max(0), np.ones(2400), 'same')))/SR; play(b, w2[:, max(0, round((top2-1.1)*SR)):], PASS-1.1, 1.12, gain=.5, release=.02, wet=.3)
    x = b.mix(); t = np.arange(x.shape[1])/SR; x *= np.clip((PASS+.03-t)/.04, 0, 1)[None]
    for kind, g in (('taiko', 1.1), ('bass drum', .9), ('crash', .55)): hit(a, kind, PASS, .9, gain=g, loose=0, wet=.55)
    play(a, timp(.85), PASS, gain=.8, wet=.6); play(a, read(GONG), PASS, gain=.35, wet=.7); play(a, glass(.8, 0, 40, 71, .8), PASS+.02, gain=.4, wet=.6)
    for inst, n, g in (('horns', 'D4', .6), ('horns', 'F#4', .5), ('horns', 'A4', .45), ('trumpets', 'D5', .4), ('trombones', 'D3', .5), ('tuba', 'D2', .45)): note(a, inst, n, PASS, 1.4/BEAT, vel=.85, gain=g, attack=.01, release=.7, loose=0, shape=lambda t: .4+.6*np.exp(-t/.6), wet=.5)
    for i, n in enumerate(('D6', 'F#6', 'A6', 'D7', 'F#7', 'A7', 'D7', 'A6')): note(a, 'glock', n, PASS+.1+i*.13, vel=.5, gain=.24, p=.4-i*.1, wet=.7, loose=0)
    # the empty space, soft and far away; the glockenspiel climbing as he is made whole from the head down, and a soft D major as he is
    for n, g in (('D3', .5), ('A3', .45)): note(a, 'celli.trem', n, PASS+.4, 4.4/BEAT, vel=.35, gain=g*3, attack=.9, release=.8, loose=0, wet=.6)
    for n in ('F#5', 'A5', 'D6'): note(a, 'violins.trem', n, PASS+.6, 4.2/BEAT, vel=.3, gain=1.1, attack=1.2, release=.9, loose=0, wet=.7)
    for i, n in enumerate(('A5', 'D6', 'F#6', 'A6', 'D7', 'F#7', 'A7')): note(a, 'glock', n, 10.5+i*.19, vel=.42+.03*i, gain=.22, p=.5-i*.15, wet=.7, loose=0)
    for inst, n, g in (('horns', 'D4', .4), ('horns', 'A4', .35), ('horns', 'F#4', .3)): note(a, inst, n, 11.7, 1.6/BEAT, vel=.5, gain=g, attack=.25, release=.8, loose=0, wet=.65)
    for i in range(6): note(a, 'glock', ('D7', 'A6', 'F#7', 'D7', 'A7', 'F#7')[i], 11.75+.2*i**1.25, vel=.4-.03*i, gain=.2, p=np.sin(i*.9)*.6, wet=.75, loose=0)
    y = a.mix(); y = sosfilt(butter(2, 3800, 'lowpass', fs=SR, output='sos'), y)
    return x+y*np.interp(t, (0, PASS+.4, 12.4, 13.5, 13.6), (1, 1, 1, 0, 0))[None]

def drop():
    """Home (seconds into it): the pink portal opens under him (.1 to .6), he sinks through it, a mesh (.75 to 1.45), falls fast, whole again from the head down
    (2.6 to 3.6), while the cards fly back up to their places (2.6 to 4.3), and lands among them (4.45)."""
    b = Bus(6.4); LAND = 4.45
    for i, n in enumerate(('A6', 'F#6', 'D6', 'A5')): note(b, 'glock', n, .1+i*.1, vel=.5, gain=.28, p=.3-i*.2, wet=.55, loose=0)
    play(b, glass(.6, 0, 30, 91, .8), .75, gain=.3, wet=.55)
    for i, n in enumerate(('A7', 'F#7', 'D7', 'A6', 'F#6', 'D6', 'A5', 'D5')): note(b, 'xylo', n, .8+i*.1, vel=.7, gain=.55, p=.5-i*.14, wet=.4, loose=0)
    hit(b, 'taiko', 1.1, .6, gain=.85, loose=0, wet=.5); play(b, timp(.55), 1.1, gain=.5, wet=.5)
    # the fall: rushing air, low strings growing, the violins falling step by step
    play(b, air(3.3, 260, 1600, lambda t: smooth(t, 0, 1.6)*(1-.6*smooth(t, 2.4, 3.2)), 93), 1.2, 3.2, gain=.48, attack=.3, release=.08, wet=.15)
    for n, p in (('D2', -.2), ('D3', .2)): note(b, 'celli.trem', n, 1.2, 3.25/BEAT, vel=.6, gain=2, p=p, attack=.3, release=.05, loose=0, shape=lambda t: .35+.65*smooth(t, 0, 3), wet=.32)
    for at, end, n in ((1.3, 2.0, 'D6'), (2.0, 2.6, 'C6'), (2.6, 3.2, 'Bb5'), (3.2, 3.8, 'A5'), (3.8, LAND, 'C#6')): note(b, 'violins.trem', n, at, (end-at)/BEAT+.1, vel=.55, gain=1.5, attack=.1, release=.04, loose=0, wet=.35)
    # whole again from the head down
    for i, n in enumerate(('D6', 'F#6', 'A6', 'D7')): note(b, 'glock', n, 2.6+i*.22, vel=.48, gain=.24, p=-.3+i*.2, wet=.6, loose=0)
    # the cards fly back up: air and glass rushing backwards into the landing, a roll growing into it
    g = air(1.8, 400, 3000, lambda t: smooth(t, 0, 1.7), 95); play(b, g, LAND-1.8, 1.8, gain=.4, attack=.6, release=.01, wet=.2)
    gr = glass(1.0, 0, 120, 97)[:, ::-1]; play(b, gr, LAND-gr.shape[1]/SR+.02, gain=.5, wet=.3, attack=.3)
    play(b, read(ROLL), LAND-.9, .9, gain=.5, attack=.25, release=.01, shape=lambda t: .2+.8*smooth(t, 0, .9)**2, wet=.3)
    for i, n in enumerate(('A5', 'D6', 'F6', 'A6', 'D7')): note(b, 'glock', n, LAND-.5+i*.1, vel=.55+.05*i, gain=.3, p=-.3+i*.15, wet=.5, loose=0)
    # he lands: the drums and a short chord, and the page's music comes back under it
    for kind, gn in (('taiko', 1.1), ('bass drum', .8), ('crash', .6), ('sticks', .7)): hit(b, kind, LAND, .9, gain=gn, loose=0, wet=.35)
    play(b, timp(.8), LAND, gain=.7, wet=.4)
    for inst, n, gn in (('trombones.stac', 'D3', .6), ('horns.stac', 'D4', .6), ('horns.stac', 'F#4', .5), ('trumpets.stac', 'A5', .45), ('trumpets.stac', 'D5', .4), ('tuba.stac', 'D2', .5)): note(b, inst, n, LAND, vel=1, gain=gn, loose=0)
    return b.mix()

def finish(x, top, drive=1., squeeze=True):
    """Clean the deep rumble away, glue, and round off the loudest peaks; drive above 1 pushes the hits into that rounding."""
    x = sosfilt(butter(2, 32, 'highpass', fs=SR, output='sos'), x); x = x/(np.abs(x).max()+1e-9)
    if squeeze: x = glue(x); x = x/(np.abs(x).max()+1e-9)
    x = x*drive; k = .8
    y = np.where(np.abs(x) < k, x, np.sign(x)*(k+(1-k)*np.tanh((np.abs(x)-k)/(1-k)))); return y*top


def save(x, name, rate):
    p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', rate, f'{ROOT}/media/{name}.mp3'], stdin=subprocess.PIPE); p.communicate(x.T.astype('<f4').tobytes()); print(name, round(x.shape[1]/SR, 2), 's', os.path.getsize(f'{ROOT}/media/{name}.mp3')//1024, 'KB', 'peak', round(float(np.abs(x).max()), 3))


def main(only=None):
    """Makes every sound file, or with `about` only media/about.mp3."""
    fetch()
    if only != 'about': entrance()
    about()


def entrance():
    sheet = np.zeros((2, round((CUES['sync'][0]+CUES['sync'][1]+.5)*SR)))
    for name, make in (('draw', draw), ('beat', beat), ('enter', enter), ('words', words), ('sync', sync)):
        # (sync, added later, leaves the random numbers as it found them, so that the ambient loop made after it stays the same)
        keep, turns = rng.bit_generator.state, dict(TURN); at, sec = CUES[name]; x = make()
        if name == 'sync': rng.bit_generator.state = keep; TURN.clear(); TURN.update(turns)
        x[:, -round(.25*SR):] *= np.linspace(1, 0, round(.25*SR)); print(' ', name, 'raw peak', round(float(np.abs(x).max()), 2)); sheet[:, round(at*SR):round(at*SR)+x.shape[1]] += x
    save(finish(sheet, .8, 1.35), 'sound', '192k'); read.cache_clear(); save(finish(ambient(), .5, 1.2), 'ambient', '160k')


def about():
    # its own random numbers and takes, so it comes out the same whether or not the entrance was made first
    global rng; rng = np.random.default_rng(151); TURN.clear()
    sheet = np.zeros((2, round((max(at+sec for at, sec in ABOUT.values())+.2)*SR)))
    for name, make in (('fall', fall), ('home', home), ('pick', pick), ('fly', fly), ('rise', rise), ('drop', drop), ('hang', hang), ('bye', bye), ('chest', chest), ('chestout', chestout)):
        at, sec = ABOUT[name]; x = make()[:, :round(sec*SR)]; x[:, -round(.3*SR):] *= np.linspace(1, 0, round(.3*SR)); sheet[:, round(at*SR):round(at*SR)+x.shape[1]] += x
    save(finish(sheet, .8, 1.3), 'about', '160k')


if __name__ == '__main__':
    main(*sys.argv[1:2])
