#!/usr/bin/env python3
"""Render the film to JPEG frames with headless Chromium.

usage: render.py plan                      timing of every clip (out/plan.json) and the score (out/score.pcm)
       render.py frames VARIANT [A B]      frames A to B of one variant; run two in parallel to use two cores
variants: wide-dark wide-light tall-dark tall-light

Run it from the repository root after `pip install playwright pillow && playwright install chromium`.
Rendering is deterministic, so an interrupted run can simply be started again.
"""
import base64, functools, http.server, json, os, sys, threading, time
from playwright.sync_api import sync_playwright

VARIANTS = {'wide-dark':(1280,720,True,1.5), 'wide-light':(1280,720,False,1.5), 'tall-dark':(640,1136,True,1.7), 'tall-light':(640,1136,False,1.7)}
LOOP = 158  # six seconds for the opening loop plus the frames that are blended into its start

def serve():
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=os.path.dirname(os.path.abspath(__file__))))
    threading.Thread(target=s.serve_forever, daemon=True).start(); return s.server_address[1]

def open_film(p, variant, ratio=1):
    w, h, dark, _ = VARIANTS[variant]
    page = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']).new_page(viewport={'width':w, 'height':h})
    page.set_default_timeout(0); page.on('pageerror', lambda e: print('page error:', e, flush=True))
    page.goto(f'http://127.0.0.1:{serve()}/index.html', wait_until='load'); page.wait_for_function('!!window.film')
    page.evaluate(f'film.load({w}, {h}, {ratio}, {str(dark).lower()})'); return page

def save(url, path):
    with open(path, 'wb') as f: f.write(base64.b64decode(url.split(',')[1]))

def plan():
    os.makedirs('out', exist_ok=True)
    with sync_playwright() as p: r = open_film(p, 'wide-dark', .25).evaluate('film.plan(true)')
    with open('out/score.pcm', 'wb') as f: f.write(base64.b64decode(r.pop('pcm')))
    json.dump(r, open('out/plan.json', 'w')); print(r['frames'], 'frames,', round(r['frames']/24, 1), 'seconds')

def frames(variant, a=None, b=None):
    info = json.load(open('out/plan.json')); ends = {m['to']: m['id'] for m in info['marks']}; ratio = VARIANTS[variant][3]
    a, b = int(a or 0), min(int(b or info['frames']), info['frames']); d, s = f'frames/{variant}', f'stills/{variant}'
    os.makedirs(d, exist_ok=True); os.makedirs(s, exist_ok=True); t = time.time(); done = 0
    with sync_playwright() as p:
        page = open_film(p, variant)
        if a == 0 and not os.path.exists(f'{d}/p{LOOP-1:04d}.jpg'):
            page.evaluate('film.portrait()')
            for i in range(LOOP):
                save(page.evaluate('(film.portraitStep(), film.shot())'), f'{d}/p{i:04d}.jpg')
                if i == 0: save(page.evaluate(f'film.still({ratio})'), f'{s}/awal.jpg')
        page.evaluate('film.start()'); skip = 0
        for i in range(b):
            clip = ends.get(i+1)
            if i < a or (os.path.exists(f'{d}/f{i:04d}.jpg') and (not clip or os.path.exists(f'{s}/{clip}.jpg'))): skip += 1; continue
            if skip: page.evaluate(f'(() => {{ for (let i = 0; i < {skip}; i++) film.advance(false); }})()'); skip = 0
            save(page.evaluate('(film.advance(true), film.shot())'), f'{d}/f{i:04d}.jpg'); done += 1
            if clip: save(page.evaluate(f'film.still({ratio})'), f'{s}/{clip}.jpg')
            if done % 100 == 0: print(variant, i, f'{(time.time()-t)/done:.2f} s per frame', flush=True)

if __name__ == '__main__':
    if len(sys.argv) < 2 or sys.argv[1] not in ('plan', 'frames'): sys.exit(__doc__)
    plan() if sys.argv[1] == 'plan' else frames(*sys.argv[2:])
