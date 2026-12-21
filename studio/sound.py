"""Make the sound of the page: every cue of the entrance and the quiet loop under the landing page.

Everything is synthesised here, without samples. The times are those of the picture: CUES below, `shots()` in js/scene.js for the
entrance, and the headline animations in ../style.css. Key: D. Until he lets go the harmony stays open (D, A, E); then it turns to D major 9.

Run from the repository root:  python3 studio/sound.py
Needs: pip install numpy scipy, plus ffmpeg.
"""
import os, subprocess
import numpy as np
from scipy.signal import butter, istft, sosfilt, stft
from scipy.signal import fftconvolve

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR, TAU = 48000, 2*np.pi
rng = np.random.default_rng(24)

# where each cue sits in media/sound.mp3, in seconds: start and length (the same numbers are in site.js)
CUES = {'draw': (0, 1.6), 'beat': (2, 2.6), 'enter': (5, 10.5), 'words': (16, 4.5)}
LOOP = 24        # media/ambient.mp3: four rounds of the looping portrait
EDGE = .5        # the loop file carries on for this long past its end, so the player can jump back anywhere inside


def hz(note):
    """'D4' or 'F#5' as a frequency."""
    return 440*2**(({'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}[note[0]]+note.count('#')-note.count('b')+12*(int(note[-1])+1)-69)/12)


def time(sec): return np.arange(round(sec*SR))/SR
def curve(t, *pts): return np.interp(t, *zip(*pts))
def smooth(t, a, b): k = np.clip((t-a)/(b-a), 0, 1); return k*k*(3-2*k)
def pan(x, p): a = (np.clip(p, -1, 1)+1)*np.pi/4; return np.stack([x*np.cos(a), x*np.sin(a)])*np.sqrt(2)


class Bus:
    """A stretch of stereo sound with a dry half and a half that goes to the reverb."""
    def __init__(self, sec): self.dry = np.zeros((2, round(sec*SR))); self.wet = np.zeros_like(self.dry)

    def add(self, x, at=0, gain=1, p=0, wet=.3):
        x = pan(x, p) if x.ndim == 1 else x; i = round(at*SR)
        if i < 0: x = x[:, -i:]; i = 0
        n = min(x.shape[1], self.dry.shape[1]-i)
        if n > 0: self.dry[:, i:i+n] += x[:, :n]*gain*(1-wet*.5); self.wet[:, i:i+n] += x[:, :n]*gain*wet

    def mix(self, room, loud=1): return self.dry+np.stack([fftconvolve(w, r)[:w.size] for w, r in zip(self.wet, room)])*loud


# ---------- sources ----------
def shaped(sec, mask, stereo=False):
    """Noise painted in time and pitch: mask(f, t) gives the loudness of every frequency at every moment."""
    n = round(sec*SR); out = []
    for _ in range(2 if stereo else 1):
        f, t, z = stft(rng.standard_normal(n+4096), SR, nperseg=2048, noverlap=1536); y = istft(z*mask(f[:, None]+1, t[None, :]), SR, nperseg=2048, noverlap=1536)[1][:n]; out.append(np.pad(y, (0, n-y.size)))
    y = np.array(out); y /= np.abs(y).max()+1e-9
    return y if stereo else y[0]


def band(center, width):
    """A band of noise around center(t) Hz, width octaves wide."""
    return lambda f, t: np.exp(-.5*(np.log2(f/center(t))/width)**2)


def bell(f, sec, ratio=3.5, index=2.2, bright=.12):
    """Glass: two-operator FM whose edge fades before its body."""
    t = time(sec); body = np.exp(-t*4.2/sec)*np.minimum(1, t/.002)
    return body*np.sin(TAU*f*t+index*np.exp(-t/(bright*sec))*np.sin(TAU*f*ratio*t))*.8+.2*body**2*np.sin(TAU*f*2.004*t)


def boom(top, low, sec, drive=1.6):
    """A falling sine, driven a little so small speakers show it too."""
    t = time(sec); f = low+(top-low)*np.exp(-t*14); x = np.sin(TAU*np.cumsum(f)/SR)*np.exp(-t*4.6/sec)*np.minimum(1, t/.003)
    return np.tanh(x*drive)/np.tanh(drive)


def heart(big):
    """Lub-dub, .16 s apart."""
    x = np.zeros(round(.9*SR))
    for at, g in ((0, 1), (.16, .66)): b = boom(118, 47, .5, 2.4); i = round(at*SR); x[i:i+b.size] += b*g
    t = time(.9); x += .16*np.sin(TAU*146.8*t)*np.exp(-t*13); return x*big


def pad(notes, sec, open_, loud, voices=5, cents=7, partials=26, period=None):
    """A slow choir of detuned saws; open_(t) is the filter in Hz, loud(t) the volume. With a period every part repeats exactly."""
    t = time(sec); slow = np.arange(0, sec+.02, .01); out = np.zeros((2, t.size)); cut = open_(slow); vol = np.interp(t, slow, loud(slow))
    grid = (lambda f: round(f*period)/period) if period else (lambda f: f)
    for f0 in notes:
        for v in range(voices):
            f = grid(f0*2**(np.linspace(-cents, cents, voices)[v]/1200)); side = np.linspace(-.8, .8, voices)[rng.permutation(voices)[0]]; x = np.zeros(t.size)
            for n in range(1, partials+1):
                if f*n > 11000: break
                a = n**-1.15/(1+(f*n/cut)**3); x += np.interp(t, slow, a)*np.sin(TAU*((f*n*t) % 1)+rng.uniform(0, TAU))
            out += pan(x, side)
    out *= vol/np.sqrt(len(notes)*voices)
    return out


def ticks(sec, times, pitch, size, side):
    """Data: tiny pure blips, one per moment in times."""
    out = np.zeros((2, round(sec*SR)))
    for at in times:
        d = rng.uniform(.012, .04); t = time(d); f = pitch(at)*rng.choice([1, 1, 1.5, 2]); b = pan(np.sin(TAU*f*t)*np.exp(-t*5.5/d)*np.minimum(1, t/.0008), side(at)); i = round(at*SR); n = min(b.shape[1], out.shape[1]-i)
        if i >= 0 and n > 0: out[:, i:i+n] += b[:, :n]*size(at)*rng.uniform(.4, 1)
    return out


SCALE = [hz(n) for n in ('D6', 'E6', 'F#6', 'A6', 'B6', 'D7', 'E7', 'A7')]
near = lambda f: min(SCALE, key=lambda s: abs(np.log(s/f)))


def room(sec, low, high, size):
    """An empty space: noise that dies away, the bright part first."""
    n = round(size*SR); f, t, z = stft(rng.standard_normal((2, n)), SR, nperseg=1024); rt = high+(low-high)/(1+(f/1800)**1.2)
    y = istft(z*np.exp(-6.9*t[None, None, :]/rt[None, :, None])*(1/(1+(f/9000)**2))[None, :, None], SR, nperseg=1024)[1][:, :n]; y[:, :round(sec*SR)] *= np.linspace(0, 1, round(sec*SR))
    return y/np.sqrt((y**2).sum(1, keepdims=True))


SPACE = room(.03, 4.6, 1.5, 4.5)


# ---------- the cues ----------
def draw():
    """The heart is drawn in one stroke."""
    b = Bus(CUES['draw'][1]); t = time(1.3); k = smooth(t, 0, .95); f = 293.66*2**(k*1.585); a = np.sin(np.pi*np.clip(t/1.12, 0, 1))**.7*(.35+.65*k)
    ph = TAU*np.cumsum(f)/SR; b.add((np.sin(ph)+.35*np.sin(2.01*ph)+.18*np.sin(3.02*ph+1.4*np.sin(ph*.5)))*a, 0, .15, -.4+.9*k, .55)
    b.add(shaped(1.3, band(lambda t: 900+3600*smooth(t, 0, .95), .28))*a, 0, .1, .5-.9*k, .5)
    b.add(ticks(1.3, np.sort(rng.uniform(.05, 1, 26)), lambda u: near(1200+1700*u), lambda u: .5, lambda u: rng.uniform(-.8, .8)), 0, .05, wet=.5)
    return b.mix(SPACE, .9)


def beat():
    """The heart is whole and beats once."""
    b = Bus(CUES['beat'][1]); b.add(heart(1), .02, .34, wet=.12)
    for i, n in enumerate(('D5', 'A5', 'D6')): b.add(bell(hz(n), 1.9, 2.01, 1.1), .03+i*.035, .085, (-.5, .5, 0)[i], .7)
    return b.mix(SPACE, .9)


def enter():
    """From the heart to the first frame of the loop. 0 is the first frame of the entrance."""
    L = CUES['enter'][1]; T = 2.8; b, z = Bus(L), Bus(L)                               # T: he lets go; b holds what comes before, z the rest
    # the line runs down and draws the wireframe
    t = time(.95); f = 1750*(150/1750)**smooth(t, .08, .82); a = curve(t, (0, 0), (.1, .25), (.2, 1), (.72, .8), (.9, 0)); ph = TAU*np.cumsum(f)/SR
    b.add(np.sin(ph+1.8*np.sin(ph*1.5))*a*(.75+.25*np.sin(TAU*38*t)), .02, .085, 0, .45); b.add(np.sin(ph*.5)*a, .02, .12, 0, .2)
    b.add(shaped(.95, band(lambda t: 5200*(420/5200)**smooth(t, .08, .82), .3), True)*a, .02, .16, wet=.4)
    b.add(ticks(1.1, np.sort(np.r_[rng.uniform(.14, .8, 85), rng.uniform(.5, 1.05, 22)]), lambda u: near(3400*(1150/3400)**smooth(np.array(u), .1, .85)), lambda u: 1, lambda u: rng.uniform(-1, 1)), 0, .055, wet=.35)
    # curled up in empty space: an open fifth that slowly brightens, and the light he gathers
    b.add(pad([hz(n) for n in ('D3', 'A3', 'D4', 'E4', 'A4')], 3.1, lambda u: curve(u, (0, 180), (1.1, 380), (2, 1700), (2.7, 3600), (3.1, 3600)), lambda u: curve(u, (0, 0), (.5, .25), (1.3, .5), (2.2, .85), (2.8, 1.05), (3.1, 1.05))), 0, .2, wet=.45)
    for i, (at, g) in enumerate(((1.12, .5), (1.52, .62), (1.92, .76), (2.32, .92))): b.add(heart(1), at-.015, .36*g, wet=.12)
    S = rng.uniform(0, 1, 90)**.75
    for s in S:                                                                           # sparks that rush in, each one played backwards
        d = rng.uniform(.18, .42); end = .9+1.75*s; u = time(d); f = near(rng.uniform(1100, 3400)); x = np.sin(TAU*np.cumsum(f*(.94+.06*u/d))/SR)*np.exp((u-d)*9/d)*np.minimum(1, (d-u)/.004); b.add(x, end-d, .026+.03*s, rng.uniform(-1, 1)*(1-s*.5), .5)
    # life spreads: clay, then colour
    b.add(shaped(1.1, band(lambda t: 260+2600*smooth(t, 0, .9), .5), True)*np.sin(np.pi*np.clip(time(1.1)/1.1, 0, 1))**2, 1.05, .12, wet=.5)
    for i, n in enumerate(('D4', 'A4', 'E5', 'A5')): b.add(bell(hz(n), 1.6, 2.0, .9), 1.16+i*.17, .07, (-.4, .4, -.2, .2)[i], .65)
    # his eyes open
    b.add(shaped(.5, band(lambda t: 1500+5200*smooth(t, 0, .4), .35), True)*curve(time(.5), (0, 0), (.3, .5), (.38, 1), (.5, 0)), 2.02, .12, wet=.4)
    for n, p in (('A6', -.35), ('E7', .35)): b.add(bell(hz(n), 1.1, 3.5, 1.3), 2.4, .1, p, .7)
    # the air is drawn in, and for a moment there is nothing
    r = time(.86); b.add(shaped(.86, band(lambda t: 380*(7200/380)**np.clip(t/.8, 0, 1)**1.4, .45), True)*np.clip(r/.8, 0, 1)**2.4*(r < .79), 1.95, .3, wet=.12)
    f = 146.8*2**(np.clip(r/.8, 0, 1)**1.6*2); b.add(np.sin(TAU*np.cumsum(f)/SR+.9*np.sin(TAU*np.cumsum(f*2)/SR))*np.clip(r/.8, 0, 1)**2*(r < .79)*(.7+.3*np.sin(TAU*np.cumsum(6+22*np.clip(r/.8, 0, 1))/SR)), 1.95, .1, wet=.15)
    # he lets go
    z.add(boom(165, 36, 2.2, 2.2), T-.012, .46, wet=.06); z.add(boom(460, 92, .8, 3), T-.012, .3, wet=.3)
    z.add(shaped(1.5, lambda f, t: 1/(1+(f/(500+12000*np.exp(-t*5)))**4), True)*np.exp(-time(1.5)*4.4), T-.012, .85, wet=.5)
    for _ in range(64): d = rng.uniform(.25, 1.3); z.add(bell(rng.uniform(1900, 8200), d, rng.uniform(1.4, 5), rng.uniform(.3, 1.6)), T+rng.exponential(.16), rng.uniform(.015, .06), rng.uniform(-1, 1), .55)
    z.add(pad([hz(n) for n in ('D2', 'D3', 'A3', 'C#4', 'E4', 'F#4', 'A4', 'F#5')], L-T, lambda u: 700+7800*np.exp(-u*.9), lambda u: curve(u, (0, 0), (.03, 1), (.5, .72), (2.4, .42), (4.8, .24), (6.4, 0), (20, 0))), T-.01, .3, wet=.5)
    # nine cards fly out, then the camera circles him once: the sound goes round with it, loudest where it turns fastest
    for i in range(9): c = rng.uniform(700, 2400); z.add(shaped(.42, band(lambda t, c=c: c*(1+1.6*np.sin(np.pi*np.clip(t/.4, 0, 1))), .3))*np.sin(np.pi*np.clip(time(.42)/.42, 0, 1))**2, T+.02+i*.06, .15, (-1)**i*rng.uniform(.3, 1), .35)
    u = time(2.75); az = curve(u, (0, 0), (.25, .5), (.75, 2.35), (1.3, 4.45), (1.85, 5.8), (2.45, TAU), (2.75, TAU)); speed = np.gradient(az)*SR; k = np.ones(4800)/4800; speed = np.convolve(speed, k, 'same')/4
    z.add(pan(shaped(2.75, band(lambda t: 420+900*np.interp(t, u[::480], speed[::480]), .6)), .9*np.sin(np.convolve(az, k, 'same')))*speed**1.5, T, .4, wet=.3)
    # everything comes to rest
    for i, n in enumerate(('A4', 'D5', 'F#5')): z.add(bell(hz(n), 2.6, 2.0, .8), 5.0+i*.09, .05, (-.5, .1, .5)[i], .75)
    u = time(L); return b.mix(SPACE, .9)*curve(u, (0, 1), (2.7, 1), (2.775, .06), (2.8, .06), (2.95, 0), (L, 0))+z.mix(SPACE, .9)*.78


def words():
    """His name: the line draws its mesh, becomes the full stop, and the letters fill from there. 0 is the moment .open is set."""
    b = Bus(CUES['words'][1]); t = time(.8); f = 2100*(320/2100)**smooth(t, .1, .68); a = curve(t, (0, 0), (.1, 1), (.62, .7), (.8, 0)); ph = TAU*np.cumsum(f)/SR
    b.add(np.sin(ph+1.4*np.sin(ph*1.5))*a*(.75+.25*np.sin(TAU*44*t)), 0, .05, -.45, .45); b.add(shaped(.8, band(lambda t: 5600*(900/5600)**smooth(t, .1, .68), .28))*a, 0, .06, -.45, .4)
    b.add(ticks(1, np.sort(rng.uniform(.12, .72, 46)), lambda u: near(3300-2300*u), lambda u: 1, lambda u: rng.uniform(-.9, .1)), 0, .05, wet=.4)
    b.add(boom(210, 73, .6, 2), .98, .2, -.2, .2); b.add(bell(hz('D6'), 1.7, 2.0, 1.4), 1.0, .12, -.15, .6); b.add(bell(hz('D5'), 1.7, 1.0, .7), 1.0, .07, -.15, .6)
    for i, n in enumerate(('A6', 'F#6', 'E6', 'C#6', 'A5', 'F#5', 'D5')): b.add(bell(hz(n), 1.5, 3.5, .9), 1.24+i*.095, .05, -.1-i*.12, .6)   # right to left, as the letters fill
    b.add(shaped(.95, band(lambda t: 1200+3800*smooth(t, 0, .8), .4), True)*np.sin(np.pi*np.clip(time(.95)/.95, 0, 1))**2, 1.18, .07, wet=.5)
    for n, p in (('D5', -.3), ('A5', .3)): b.add(bell(hz(n), 2.2, 2.0, .6), 2.05, .045, p, .75)
    return b.mix(SPACE, .9)*1.9


def ambient():
    """The quiet space under the landing page. Every part repeats exactly after LOOP seconds, so there is no seam."""
    n = LOOP*SR; t = time(LOOP); turn = lambda u, k, p=0: np.sin(TAU*k*u/LOOP+p); out = np.zeros((2, n)); wet = np.zeros((2, n))
    a, c = (lambda u: .5+.5*turn(u, 1, np.pi/2)), (lambda u: .5-.5*turn(u, 1, np.pi/2))                  # two chords that breathe into each other
    for notes, vol in ((('D3', 'A3', 'C#4', 'E4', 'F#4'), a), (('D3', 'G3', 'B3', 'F#4', 'A4'), c)): x = pad([hz(q) for q in notes], LOOP, lambda u: 620+260*turn(u, 2), lambda u: vol(u)*(.86+.14*turn(u, 3)), period=LOOP); out += x*.2; wet += x*.16
    for f, g in ((hz('D2'), .06), (hz('A2'), .045)): f = round(f*LOOP)/LOOP; out += np.stack([np.sin(TAU*f*t+.3*turn(t, 1)), np.sin(TAU*f*t+.3*turn(t, 1, 1))])*g*(.8+.2*turn(t, 2))
    F = np.fft.rfftfreq(n, 1/SR); spec = np.exp(-.5*(np.log2((F+1)/520)/.9)**2)
    for s in (0, 1): w = np.fft.irfft(np.fft.rfft(rng.standard_normal(n))*spec, n); w /= np.abs(w).max(); out[s] += w*.045*(.6+.4*turn(t, 2, s*1.6)); wet[s] += w*.02
    for at, q, p in ((1.4, 'A5', -.6), (4.1, 'E6', .5), (7.6, 'D6', .1), (10.3, 'F#6', -.4), (13.7, 'B5', .6), (16.2, 'D6', -.2), (19.1, 'A6', .4), (21.8, 'F#5', -.5)):
        x = pan(bell(hz(q), 3, 3.5, .7), p)*.03; i = (round(at*SR)+np.arange(x.shape[1])) % n; out[:, i] += x*.35; wet[:, i] += x
        for e, g in ((.75, .5), (1.5, .28)): j = (i+round(e*SR)) % n; wet[::-1, j] += x*g
    out += np.stack([np.fft.irfft(np.fft.rfft(w)*np.fft.rfft(r, n), n) for w, r in zip(wet, SPACE)])
    return np.concatenate([out, out[:, :round(EDGE*SR)]], 1)


# ---------- finish ----------
def finish(x, top):
    x = sosfilt(butter(2, 28, 'highpass', fs=SR, output='sos'), x) if top > .3 else x; k = .82
    y = np.where(np.abs(x) < k, x, np.sign(x)*(k+(1-k)*np.tanh((np.abs(x)-k)/(1-k)))); return y*top


def save(x, name, rate):
    p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', rate, f'{ROOT}/media/{name}.mp3'], stdin=subprocess.PIPE); p.communicate(x.T.astype('<f4').tobytes()); print(name, round(x.shape[1]/SR, 2), 's', os.path.getsize(f'{ROOT}/media/{name}.mp3')//1024, 'KB', 'peak', round(float(np.abs(x).max()), 3))


def main():
    sheet = np.zeros((2, round((CUES['words'][0]+CUES['words'][1]+.5)*SR)))
    for name, make in (('draw', draw), ('beat', beat), ('enter', enter), ('words', words)):
        at, sec = CUES[name]; x = make(); n = x.shape[1]; x[:, -round(.25*SR):] *= np.linspace(1, 0, round(.25*SR)); print(' ', name, 'raw peak', round(float(np.abs(x).max()), 2)); sheet[:, round(at*SR):round(at*SR)+n] += x
    save(finish(sheet, .84), 'sound', '128k'); save(finish(ambient(), .3), 'ambient', '96k')


if __name__ == '__main__':
    main()
