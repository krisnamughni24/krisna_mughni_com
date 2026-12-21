#!/usr/bin/env python3
"""Turn rendered frames into the files the site plays.

usage: build.py OUT [variant ...]     variants: wide-dark wide-light tall-dark tall-light
reads  frames/<variant>/, stills/<variant>/, out/plan.json and out/score.pcm (see render.py)
writes OUT/film/<variant>/*.mp4 and *.webp, and the timing tables inside OUT/site.js
"""
import json, os, re, subprocess, sys
from PIL import Image

OUT, VARIANTS = sys.argv[1], sys.argv[2:] or ['wide-dark', 'wide-light', 'tall-dark', 'tall-light']
FPS, LOOP, BLEND = 24, 144, 14
plan = json.load(open('out/plan.json')); clips = plan['marks']; seen = dict(plan['log'])
NAMES = {'awal':'Pembuka','hati':'Hati di pasir','kokoro-ai':'Kokoro.AI','nusantara-opera':'Nusantara Opera','nusantara-music':'Nusantara Music','stronghold':'Stronghold: Nusantara','natuna':'Kampung Nusantara: Natuna','laga-klenik':'Laga Klenik','mba-lab':'MBA Lab','mba-draw':'MBA Draw','perkembangan-ai':'Perkembangan AI','tentang':'Tentang Krisna','kontak':'Kota menyala'}
# second line of the subtitle: seconds after its shot takes over
TURN = {'kokoro-ai':('kokoro-ai',1.55),'nusantara-opera':('nusantara-opera',1.5),'nusantara-music':('gelap',.9),'stronghold':('stronghold',1.4),'laga-klenik':('laga-klenik',2.5),'kontak':('kontak',1.9)}
TELL = {'natuna':2.4,'mba-lab':3.8,'mba-draw':2.6,'perkembangan-ai':3.6,'tentang':2.0}

def run(*a): subprocess.run(a, check=True)
def x264(crf): return ['-c:v','libx264','-preset','slow','-crf',str(crf),'-tune','animation','-g','48','-pix_fmt','yuv420p','-movflags','+faststart']

if not os.path.exists('out/score.wav'):
    run('ffmpeg','-v','error','-y','-f','s16le','-ar','32000','-ac','1','-i','out/score.pcm','-af','acompressor=threshold=-26dB:ratio=3:attack=8:release=260:makeup=4,loudnorm=I=-19:TP=-2:LRA=9','-ar','44100','out/score.wav')

for v in VARIANTS:
    d = f'{OUT}/film/{v}'; os.makedirs(d, exist_ok=True); crf = 29 if v.endswith('dark') else 30
    # opening loop: its tail is blended into its head so the loop has no seam
    if os.path.exists(f'frames/{v}/p{LOOP+BLEND-1:04d}.jpg') and not os.path.exists(f'{d}/awal.mp4'):
        g = f"[0:v]trim=start_frame=0:end_frame={LOOP},setpts=PTS-STARTPTS[a];[0:v]trim=start_frame={LOOP}:end_frame={LOOP+BLEND},setpts=PTS-STARTPTS,format=yuva420p,fade=t=out:st=0:d={BLEND/FPS}:alpha=1[b];[a][b]overlay=eof_action=pass,hqdn3d=1.2:1.2:5:5,format=yuv420p"
        run('ffmpeg','-v','error','-y','-framerate',str(FPS),'-i',f'frames/{v}/p%04d.jpg','-filter_complex',g,'-an',*x264(crf),f'{d}/awal.mp4')
    for m in clips:
        n, last, dst = m['to']-m['from'], f"frames/{v}/f{m['to']-1:04d}.jpg", f"{d}/{m['id']}.mp4"
        if os.path.exists(dst) or not all(os.path.exists(f'frames/{v}/f{i:04d}.jpg') for i in range(m['from'], m['to'])): continue
        s = n/FPS
        run('ffmpeg','-v','error','-y','-framerate',str(FPS),'-start_number',str(m['from']),'-i',f'frames/{v}/f%04d.jpg','-ss',f"{m['from']/FPS:.4f}",'-t',f'{s:.4f}','-i','out/score.wav','-frames:v',str(n),'-map','0:v','-map','1:a','-vf','hqdn3d=1.2:1.2:5:5,format=yuv420p','-af',f'afade=t=in:d=0.03,afade=t=out:st={s-.05:.3f}:d=0.05',*x264(crf),'-c:a','aac','-b:a','64k','-ac','1',dst)
    for f in os.listdir(f'stills/{v}'):
        w = f'{d}/{f[:-4]}.webp'
        if not os.path.exists(w): Image.open(f'stills/{v}/{f}').convert('RGB').save(w, quality=78, method=6)

# timing table: id, name, second line, project line, length
table = [['awal', NAMES['awal'], 0, 0, LOOP/FPS]]
for m in clips:
    i, t0 = m['id'], m['from']/FPS; turn = round(seen[TURN[i][0]]+TURN[i][1]-t0, 2) if i in TURN else (3.1 if i == 'hati' else 0)
    table.append([i, NAMES[i], turn, TELL.get(i, round(turn+1.0, 2)), round((m['to']-m['from'])/FPS, 2)])
def foot(v, i, night):
    p = f'stills/{v}/{i}.jpg'
    if not os.path.exists(p): return None
    a = Image.open(p).convert('RGB'); w, h = a.size; r = a.crop((0, int(h*.8), int(w*.6), h)).resize((1, 1), Image.BOX).getpixel((0, 0))
    if night: return '#%02X%02X%02X' % tuple(int(c*.42) for c in r)
    k = .34  # by day the words are dark, so lighten the tint until they read well on it
    while k < .9 and sum(m*((c+(255-c)*k)/255)**2.2 for m, c in zip((.2126, .7152, .0722), r)) < .56: k += .03
    return '#%02X%02X%02X' % tuple(int(c+(255-c)*k) for c in r)
# where the glass cards sit, in percent of the picture: [name card, link card]
PINS = {'wide': {'kokoro-ai':[[86,22],[88,66]],'nusantara-opera':[[27,27],[90,30]],'nusantara-music':[[25,24],[87,79]],'stronghold':[[80,24],[84,66]],'natuna':[[27,25]],'laga-klenik':[[25,25]],'mba-lab':[[33,29],[86,60]],'mba-draw':[[26,24],[88,70]],'perkembangan-ai':[[79,26]]},
        'tall': {'kokoro-ai':[[31,13],[74,64]],'nusantara-opera':[[31,14],[74,63]],'nusantara-music':[[31,14],[74,62]],'stronghold':[[34,15],[74,60]],'natuna':[[40,16]],'laga-klenik':[[33,14]],'mba-lab':[[30,16],[72,63]],'mba-draw':[[31,13],[74,63]],'perkembangan-ai':[[36,14]]}}
# small portraits for the cast list, cut from the last frames: clip, left, top, size (of 1920 x 1080)
CAST = {'krisna':('awal',810,240,560),'irelin':('tentang',1160,430,230),'kancil':('hati',1190,270,310),'orangutan':('nusantara-opera',825,425,215),'rangkong':('nusantara-opera',1010,330,250),'tapir':('nusantara-opera',1140,470,200),'komodo':('nusantara-opera',1290,420,215),'pocong':('laga-klenik',830,520,250),'robot':('kontak',610,170,430)}
os.makedirs(f'{OUT}/cast', exist_ok=True)
for name, (clip, x, y, s) in CAST.items():
    f = f'stills/wide-dark/{clip}.jpg'
    if os.path.exists(f): Image.open(f).convert('RGB').crop((x, y, x+s, y+s)).resize((320, 320), Image.LANCZOS).save(f'{OUT}/cast/{name}.webp', quality=82, method=6)
fog = {i: [foot('wide-light', i, False) or '#EBD3AE', foot('wide-dark', i, True) or '#0B0810'] for i, *_ in table}
js = open(f'{OUT}/site.js').read()
js = re.sub(r'/\*CLIPS\*/.*?/\*END\*/', lambda _: '/*CLIPS*/'+json.dumps(table, ensure_ascii=False, separators=(',', ':'))+'/*END*/', js, flags=re.S)
js = re.sub(r'/\*FOG\*/.*?/\*END\*/', lambda _: '/*FOG*/'+json.dumps(fog, separators=(',', ':'))+'/*END*/', js, flags=re.S)
for k in ('wide', 'tall'): js = re.sub(r'/\*'+k.upper()+r'\*/.*?/\*END\*/', lambda _: f'/*{k.upper()}*/'+json.dumps(PINS[k], separators=(',', ':'))+'/*END*/', js, flags=re.S)
open(f'{OUT}/site.js', 'w').write(js)
for v in VARIANTS:
    d = f'{OUT}/film/{v}'; f = sorted(os.listdir(d)); print(v, len(f), 'files', round(sum(os.path.getsize(f'{d}/{x}') for x in f)/1e6, 2), 'MB', {x[:-4]: round(os.path.getsize(f'{d}/{x}')/1e3) for x in f if x.endswith('.mp4')})
