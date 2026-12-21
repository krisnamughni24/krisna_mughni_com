"""Make the sound of the page: every cue of the entrance and the quiet loop under the landing page.

Played by recorded instruments: string sections, harp, horns, timpani, bass drum, cymbals, glockenspiel and an upright piano,
from the Versilian Studios Chamber Orchestra 2 Community Edition (VSCO 2 CE, public domain under CC0; its upright piano was
sampled by Simon Dalzell of Ivy Audio). The samples are not kept in this repository: the first run fetches the ones it needs
into studio/.samples with git (about 1 GB), later runs reuse them.

The times are those of the picture: CUES below, `shots()` in js/scene.js for the entrance, and the headline animations in
../style.css. Key: D. Until he lets go the strings hold an open chord (D, A, E); then the orchestra lands on D major.

Run from the repository root:  python3 studio/sound.py
Needs: pip install numpy scipy soundfile, plus git and ffmpeg.
"""
import fnmatch, functools, glob, os, re, subprocess
import numpy as np
import soundfile as sf
from scipy.signal import butter, fftconvolve, istft, resample, sosfilt, stft

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIB, SOURCE = os.path.join(ROOT, 'studio', '.samples', 'VSCO-2-CE'), 'https://github.com/sgossner/VSCO-2-CE'
SR = 48000
rng = np.random.default_rng(24)

# where each cue sits in media/sound.mp3, in seconds: start and length (the same numbers are in site.js)
CUES = {'draw': (0, 1.6), 'beat': (2, 2.6), 'enter': (5, 10.5), 'words': (16, 4.5)}
LOOP = 24        # media/ambient.mp3: four rounds of the looping portrait
EDGE = .5        # the loop file carries on for this long past its end, so the player can jump back anywhere inside

# notes: the file name pattern with {n} for the note, and how many octaves the names sit below the real pitch
KIT = {
    'violins':  ('Strings/Violin Section/susVib/VlnEns_susVib_{n}_v1.wav', 1),
    'violins+': ('Strings/Violin Section/susVib/VlnEns_susVib_{n}_v2.wav', 1),
    'violas':   ('Strings/Viola Section/susvib/ViolaEns_susvib_{n}_v1_1.wav', 1),
    'violas+':  ('Strings/Viola Section/susvib/ViolaEns_susvib_{n}_v2_1.wav', 1),
    'celli':    ('Strings/Cello Section/susvib/susvib_{n}_v1_1.wav', 1),
    'celli+':   ('Strings/Cello Section/susvib/susvib_{n}_v3_1.wav', 1),
    'tremolo':  ('Strings/Violin Section/Trem/VlnEns_Trem_{n}_v1.wav', 1),
    'bass':     ('Strings/Solo Contrabass/SusNV/BKCtbss_SusNV_{n}_v1_rr1.wav', 1),
    'harp':     ('Strings/Harp/KSHarp_{n}_mf.wav', 0),
    'horns':    ('Brass/F Horn/sus/MOHorn_sus_{n}_v2_1.wav', 1),
    'glock':    ('Percussion/Glock/glock_medium_{n}.wav', 1),
}
WRONG = {'harp': {'B6', 'E1', 'D2', 'B1'}}           # recordings whose name does not match what they play
PIANO = 'Keys/Upright Piano/Player_dyn{}_rr1_*.wav'  # numbered: key 21 + 2 × number; dyn 1 soft, 2 louder
KICK = 'Percussion/BDrumNewhit_v{}_rr1_Sum.wav'      # 1 soft … 7 loud; played three semitones lower, where its body sits on D
TIMP = 'Percussion/Timpani/Timpani3_Hit_v{}_rr1_Sum.wav'   # tuned half a semitone up, to D
ROLL = 'Percussion/Timpani/Rolls/Timpani3_Roll_v5_rr1_Sum.wav'   # on D
SWELL = 'Percussion/susCymb1-cresc-Median_v1.wav'   # a suspended cymbal that grows to its loudest 3.58 s in
BOWED = 'Percussion/susCymb1-bow-1.wav'
CRASH = 'Percussion/cymbal-crash1_ff_rr1.wav'
WANT = [p.replace('{n}', '*') for p, _ in KIT.values()]+[PIANO.format(1), PIANO.format(2), KICK.format('*'), ROLL, SWELL, BOWED, CRASH, TIMP.format('*')]


# ---------- the library ----------
def fetch():
    """Only the recordings named above, the first time."""
    if not os.path.isdir(os.path.join(LIB, '.git')): subprocess.run(['git', 'clone', '-q', '--filter=blob:none', '--no-checkout', '--depth', '1', SOURCE, LIB], check=True)
    names = subprocess.run(['git', '-C', LIB, 'ls-tree', '-r', '--name-only', 'HEAD'], capture_output=True, text=True, check=True).stdout.splitlines()
    missing = [f for f in names if any(fnmatch.fnmatchcase(f, w) for w in WANT) and not os.path.exists(os.path.join(LIB, f))]
    if missing: print('fetching', len(missing), 'samples'); subprocess.run(['git', '-C', LIB, 'checkout', 'HEAD', '--pathspec-from-file=-', '--pathspec-file-nul'], input='\0'.join(missing).encode(), check=True)


def midi(note):
    """'D4' or 'F#5' as a key number."""
    return {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}[note[0]]+note.count('#')-note.count('b')+12*(int(note[-1])+1)


def files(pattern): return sorted(os.path.relpath(f, LIB) for f in glob.glob(os.path.join(LIB, glob.escape(pattern).replace('[*]', '*'))))


@functools.lru_cache(None)
def bank(inst):
    """Every recorded note of an instrument, as {key number: file}."""
    if inst.startswith('piano'): return {21+2*int(f[-7:-4]): f for f in files(PIANO.format(2 if inst.endswith('+') else 1))}
    pat, octave = KIT[inst]; head, tail = pat.split('{n}'); out = {}
    for f in files(pat.replace('{n}', '*')):
        n = f[len(head):len(f)-len(tail)]
        if re.fullmatch(r'[A-G]#?\d', n) and n not in WRONG.get(inst, ()): out[midi(n)+12*octave] = f
    return out


def read(path, shift=0., most=14.):
    """A recording at the output rate, from just before its first sound, louder parts at 1; shift in semitones."""
    x, sr = sf.read(os.path.join(LIB, path), always_2d=True, dtype='float32'); x = x.T[:2] if x.shape[1] > 1 else np.vstack([x.T, x.T])
    e = np.abs(x).max(0); on = max(0, int(np.argmax(e > e.max()*.02))-int(.004*sr)); x = x[:, on:on+int(most*sr*2**(shift/12))]
    x = x*np.sqrt((x**2).mean()/((x**2).mean(1, keepdims=True)+1e-12))   # both sides equally loud: the sections were recorded where they sit in an orchestra, and spread() places them
    return (resample(x, round(x.shape[1]*SR/sr/2**(shift/12)), axis=1)/(e.max()+1e-9)).astype(np.float32)


@functools.lru_cache(None)
def tone(inst, note, cents=0):
    """One note of an instrument, shifted from the nearest recorded one."""
    m = midi(note); b = bank(inst); k = min(b, key=lambda r: (abs(r-m), r < m))
    return read(b[k], m-k+cents/100)


@functools.lru_cache(None)
def hit(path, shift=0.): return read(path, shift)


def kick(v): return hit(KICK.format(v), -3.)
def timp(v): return hit(TIMP.format(v), .5)


# ---------- mixing ----------
def smooth(t, a, b): k = np.clip((t-a)/(b-a), 0, 1); return k*k*(3-2*k)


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

    def mix(self, loud=1.):
        if self.round: n = self.wet.shape[1]; return self.dry+np.stack([np.fft.irfft(np.fft.rfft(w)*np.fft.rfft(r, n), n) for w, r in zip(self.wet, HALL)])*loud
        return self.dry+np.stack([fftconvolve(w, r)[:w.size] for w, r in zip(self.wet, HALL)])*loud


def play(bus, x, at, sec=None, gain=1., p=0., width=1., wet=.3, attack=0., release=.4, shape=None, skip=0.):
    """A recording from at, for sec seconds and a release; attack fades its start in, shape(t) shapes its volume (t counts from at)."""
    x = x[:, round(skip*SR):]
    if sec is not None: x = x[:, :round((sec+release)*SR)]
    t = np.arange(x.shape[1])/SR; env = np.ones_like(t)
    if attack: env *= np.minimum(1, t/attack)
    if sec is not None and release: env *= np.clip((sec+release-t)/release, 0, 1)
    if shape: env *= shape(t)
    bus.add(spread(x*env, p(t+at) if callable(p) else p, width), at, gain, wet)


def note(bus, inst, n, at, sec, **k): play(bus, tone(inst, n), at, sec, **k)
def chord(bus, inst, notes, at, sec, gain=1., p=0., **k):
    for i, n in enumerate(notes): note(bus, inst, n, at, sec, gain=gain/np.sqrt(len(notes)), p=p if callable(p) else p+.25*(i-(len(notes)-1)/2), **k)


def run(bus, inst, notes, a, b, gain=1., p=(0, 0), **k):
    """A harp or glockenspiel run: notes spread evenly from a to b, and across the room from p[0] to p[1]."""
    for i, n in enumerate(notes): u = i/max(1, len(notes)-1); note(bus, inst, n, a+(b-a)*u, None, gain=gain, p=p[0]+(p[1]-p[0])*u, **k)


def room(sec, low, high, size):
    """A hall: noise that dies away, the bright part first."""
    n = round(size*SR); f, t, z = stft(rng.standard_normal((2, n)), SR, nperseg=1024); rt = high+(low-high)/(1+(f/1800)**1.2)
    y = istft(z*np.exp(-6.9*t[None, None, :]/rt[None, :, None])*(1/(1+(f/8000)**2))[None, :, None], SR, nperseg=1024)[1][:, :n]; y[:, :round(sec*SR)] *= np.linspace(0, 1, round(sec*SR))
    return y/np.sqrt((y**2).sum(1, keepdims=True))


HALL = room(.025, 2.9, 1.2, 3.6)


# ---------- the cues ----------
def draw():
    """The curl is drawn in one stroke (0 to .95 s): a harp climbs with the pen."""
    b = Bus(1.6); u = np.linspace(0, .95, 400); h = smooth(u, 0, .95)
    for k, q in enumerate(('D4', 'F#4', 'A4', 'D5', 'E5', 'F#5', 'A5')): note(b, 'harp', q, float(np.interp((k+.4)/7, h, u)), None, gain=.3+.03*k, p=-.45+.15*k, wet=.4)
    note(b, 'violins', 'A5', 0, 1.3, gain=.1, attack=.7, release=.3, wet=.6)
    return b.mix()


def beat():
    """The heart is whole and beats once: lub-dub on the bass drum, a soft timpani under it, and a low harp."""
    b = Bus(2.6)
    play(b, kick(5), 0, gain=1.25, wet=.25); play(b, kick(3), .17, gain=.95, wet=.25)
    play(b, timp(3), 0, gain=.45, wet=.35); note(b, 'harp', 'D3', .01, None, gain=.4, wet=.4)
    return b.mix()


def enter():
    """Seconds of the entrance video: .1 to .8 a line draws his wireframe, he gathers light while his heart beats at 1.12, 1.52, 1.92
    and 2.32, opens his eyes at 2.46, everything holds its breath at 2.76 and he lets go at 2.8; cards fly out and the camera circles
    him until 5.3, then he floats."""
    b, a = Bus(10.5), Bus(10.5)          # before and after he lets go
    up = lambda t: .2+.8*smooth(t, 0, 1.96)**1.6
    # the line: high violins tremble in, a harp runs up with it
    for q, side in (('D5', -.55), ('A5', .55)): note(b, 'tremolo', q, .05, 2.71, gain=.17, attack=.75, release=.03, p=side, wet=.5, shape=lambda t: .5+.5*smooth(t, .7, 2.7))
    run(b, 'harp', ('D4', 'E4', 'F#4', 'A4', 'B4', 'D5', 'E5', 'F#5', 'A5', 'B5', 'D6'), .1, .78, gain=.3, p=(-.5, .5), wet=.45)
    # he gathers light: an open chord grows in the strings, a timpani roll and a cymbal swell with it, all to 2.76
    for inst, q, g, side in (('celli', 'D3', .5, -.3), ('violas', 'A3', .42, .25), ('violins', 'E4', .36, -.15), ('violins', 'A4', .3, .4), ('bass', 'D2', .45, 0)):
        note(b, inst, q, .8, 1.96, gain=g, attack=.45, release=.02, p=side, wet=.35, shape=lambda t: up(t))
    play(b, hit(ROLL), 1.0, 1.76, gain=.5, attack=.3, release=.01, wet=.3, shape=lambda t: .15+.85*smooth(t, 0, 1.76)**2)
    s = hit(SWELL); top = int(np.argmax(np.convolve(np.abs(s).max(0), np.ones(2400), 'same')))/SR          # the cymbal is at its loudest as he holds his breath
    play(b, s, 0, 2.74, gain=.5, release=.02, skip=top-2.74, wet=.3)
    # his heart, faster and louder as the light grows
    for at, v, g in ((1.12, 3, .5), (1.52, 4, .6), (1.92, 5, .72), (2.32, 6, .86)): play(b, kick(v), at, gain=g, wet=.22)
    for at, g in ((1.92, .22), (2.32, .32)): play(b, timp(3), at, gain=g, wet=.3)
    # he opens his eyes
    note(b, 'glock', 'A6', 2.46, None, gain=.3, p=.15, wet=.55); note(b, 'harp', 'E6', 2.47, None, gain=.18, p=-.2, wet=.55)
    x = b.mix(); t = np.arange(x.shape[1])/SR; x *= np.clip((2.765-t)/.025, 0, 1)   # held breath: nothing at all from 2.765 to 2.8, not even the hall
    # he lets go: bass drum, timpani and a crash under the whole orchestra on D major
    G = 2.8
    play(a, kick(7), G, gain=1, wet=.3); play(a, timp(4), G, gain=.75, wet=.35); play(a, hit(CRASH), G, gain=.42, wet=.45, p=.1)
    orbit = lambda t: -.45+.9*smooth(t, G, 5.3)                                       # the camera circles him from left to right
    fade = lambda t0: (lambda t: np.interp(t+t0, (G, G+.25, 4.0, 5.3, 7.5, 9.6), (1, .9, .62, .46, .22, 0)))
    for inst, notes, g, p_ in (('bass', ('D2',), .55, 0), ('celli+', ('D3', 'A3'), .62, lambda t: -orbit(t)*.5), ('violas+', ('D4', 'F#4'), .5, -.2),
                               ('violins+', ('A4', 'D5', 'F#5'), .58, orbit), ('horns', ('D3', 'A3', 'F#3'), .4, .15)):
        chord(a, inst, notes, G, 1.4, gain=g, p=p_, attack=.02 if inst != 'horns' else .18, release=.5, wet=.38, shape=fade(G))
    # the cards fly out: a harp falls from the top
    run(a, 'harp', ('D7', 'A6', 'F#6', 'E6', 'D6', 'B5', 'A5', 'F#5', 'E5', 'D5', 'A4'), G+.04, G+.55, gain=.36, p=(.6, -.6), wet=.45)
    # the camera keeps circling: G over D, then he rests on D with an added E
    for inst, notes, g, p_ in (('celli', ('D3', 'G3'), .5, lambda t: -orbit(t)*.5), ('violas', ('B3', 'D4'), .42, -.2), ('violins', ('G4', 'B4', 'D5'), .5, orbit)):
        chord(a, inst, notes, 4.0, 1.3, gain=g, p=p_, attack=.45, release=.6, wet=.42, shape=fade(4.0))
    for inst, notes, g, p_ in (('bass', ('D2',), .4, 0), ('celli', ('D3', 'A3'), .5, -.3), ('violas', ('F#4',), .38, .2), ('violins', ('A4', 'E5'), .45, .35)):
        chord(a, inst, notes, 5.15, 3.2, gain=g, p=p_, attack=.7, release=1.6, wet=.48, shape=fade(5.15))
    x[:, round(G*SR):] += a.mix()[:, round(G*SR):]
    return x


def words():
    """His name: a line runs over it (.1 to .68 s), the full stop lands at 1.0, the letters fill from right to left (1.22 to 2.02)."""
    b = Bus(4.5)
    note(b, 'tremolo', 'D6', .06, .7, gain=.08, attack=.3, release=.25, wet=.55, p=lambda t: -.4+.8*smooth(t, .1, .68))
    run(b, 'harp', ('A4', 'D5', 'E5', 'F#5', 'A5', 'D6'), .1, .64, gain=.2, p=(-.35, .35), wet=.45)
    note(b, 'glock', 'D6', 1.0, None, gain=.42, p=.45, wet=.5); note(b, 'piano', 'D6', 1.0, None, gain=.4, p=.45, wet=.45)
    run(b, 'piano', ('A5', 'F#5', 'E5', 'D5', 'B4', 'A4'), 1.22, 2.0, gain=.46, p=(.5, -.5), wet=.45)
    for q, side in (('D4', -.2), ('A4', .2)): note(b, 'piano', q, 2.08, None, gain=.34, p=side, wet=.5)
    for q in ('F#5', 'A4'): note(b, 'violins', q, .95, 3.0, gain=.1, attack=1.0, release=.5, wet=.6)
    return b.mix()


def ambient():
    """The quiet space under the landing page: strings change chord every six seconds and a piano answers now and then.
    The bus is round, so every sound that runs past 24 s comes back at the start, and the loop has no seam."""
    b = Bus(LOOP, round_=True)
    for at, voices in ((0, (('celli', 'D3'), ('violas', 'A3'), ('violins', 'E4'), ('violins', 'F#4'))), (6, (('celli', 'B2'), ('violas', 'F#3'), ('violins', 'D4'), ('violins', 'A4'))),
                       (12, (('celli', 'G2'), ('violas', 'D4'), ('violins', 'F#4'), ('violins', 'B4'))), (18, (('celli', 'A2'), ('violas', 'E4'), ('violins', 'A4'), ('violins', 'C#5')))):
        for i, (inst, q) in enumerate(voices): note(b, inst, q, at-1.6, 6.4, gain=.26, attack=2.2, release=2.2, skip=.4, p=(-.45, .35, -.2, .45)[i], wet=.5)
    for at, q, side in ((1.4, 'A5', -.5), (4.1, 'E6', .45), (7.6, 'D6', .1), (10.3, 'F#6', -.35), (13.7, 'B5', .55), (16.2, 'D6', -.15), (19.1, 'A6', .35), (21.8, 'E5', -.45)):
        note(b, 'piano', q, at, 4.5, gain=.26, p=side, wet=.6, release=1.2)
    for at in (2.5, 14.5): play(b, hit(BOWED), at, 9, gain=.05, attack=3, release=3, wet=.6, width=.8)
    out = b.mix()
    return np.concatenate([out, out[:, :round(EDGE*SR)]], 1)


# ---------- finish ----------
def finish(x, top, drive=1.):
    """Clean the deep rumble away and round off the loudest peaks; drive above 1 pushes the hits into that rounding."""
    x = sosfilt(butter(2, 30, 'highpass', fs=SR, output='sos'), x); x = x/(np.abs(x).max()+1e-9)*drive; k = .8
    y = np.where(np.abs(x) < k, x, np.sign(x)*(k+(1-k)*np.tanh((np.abs(x)-k)/(1-k)))); return y*top


def save(x, name, rate):
    p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', rate, f'{ROOT}/media/{name}.mp3'], stdin=subprocess.PIPE); p.communicate(x.T.astype('<f4').tobytes()); print(name, round(x.shape[1]/SR, 2), 's', os.path.getsize(f'{ROOT}/media/{name}.mp3')//1024, 'KB', 'peak', round(float(np.abs(x).max()), 3))


def main():
    fetch()
    sheet = np.zeros((2, round((CUES['words'][0]+CUES['words'][1]+.5)*SR)))
    for name, make in (('draw', draw), ('beat', beat), ('enter', enter), ('words', words)):
        at, sec = CUES[name]; x = make(); x[:, -round(.25*SR):] *= np.linspace(1, 0, round(.25*SR)); print(' ', name, 'raw peak', round(float(np.abs(x).max()), 2)); sheet[:, round(at*SR):round(at*SR)+x.shape[1]] += x; tone.cache_clear()
    save(finish(sheet, .76, 1.4), 'sound', '160k'); save(finish(ambient(), .3), 'ambient', '128k')


if __name__ == '__main__':
    main()
