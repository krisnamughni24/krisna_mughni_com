"""Render the about part: he falls from the portrait into a portal and swims in empty space, then goes back up.

Three videos per shape in ../media: {shape}-about-in.mp4 (falling in), {shape}-about.mp4 (the swimming loop) and
{shape}-about-out.mp4 (the way back, ending on the portrait loop's first frame), plus a still of the swimming loop.

Run from the repository root after render.py:  python3 studio/about.py [wide] [tall]
"""
import os, subprocess, sys
import cv2, numpy as np
from playwright.sync_api import sync_playwright
import render as R

def blur(a):
    """Pictures to average for the frame at a seconds into falling in: many while he falls fast and spins, one while he swims."""
    return 6 if .35 <= a < 6.6 else 1

def kept(v):
    """The portrait loop as it was rendered, read back from its video."""
    w, h = R.SHAPES[v]; raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f'{R.ROOT}/media/{v}.mp4', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-'], capture_output=True).stdout
    return [np.frombuffer(raw[i:i+w*h*3], np.uint8).reshape(h, w, 3) for i in range(0, len(raw), w*h*3)]

def main(prepare=lambda page: None, home=kept, save=R.encode):
    port = R.serve(); media = f'{R.ROOT}/media'
    with sync_playwright() as p:
        for v in sys.argv[1:] or R.SHAPES:
            w, h = R.SHAPES[v]; browser = p.chromium.launch(args=R.FLAGS)
            page = browser.new_page(viewport={'width': w, 'height': h}); page.set_default_timeout(0); prepare(page)
            page.goto(f'http://127.0.0.1:{port}/studio/index.html'); page.wait_for_function('!!window.studio')
            page.evaluate(f'studio.load({w}, {h}, 1)'); page.evaluate('studio.open()'); page.evaluate('studio.skip(studio.INTRO+studio.LOOP)')
            n = {k: round(page.evaluate(f'studio.{k}')*R.FPS) for k in ('IN', 'AWAY', 'BACK')}
            fall = [R.picture(page, blur(i/R.FPS)) for i in range(n['IN'])]; swim = [R.picture(page, 1) for _ in range(n['AWAY'])]; back = [R.picture(page, 1) for _ in range(n['BACK'])]
            browser.close()
            loop = home(v)
            for i in range(R.FADE):   # the swimming loop melts into the end of falling in, and the way back into the end of the portrait loop
                k = (i+1)/(R.FADE+1); swim[i-R.FADE] = cv2.addWeighted(fall[i-R.FADE], k, swim[i-R.FADE], 1-k, 0); back[i-R.FADE] = cv2.addWeighted(loop[i-R.FADE], k, back[i-R.FADE], 1-k, 0)
            save(fall, (w, h), f'{media}/{v}-about-in.mp4', 27); save(swim, (w, h), f'{media}/{v}-about.mp4', 26); save(back, (w, h), f'{media}/{v}-about-out.mp4', 27)
            cv2.imwrite(f'{media}/{v}-about.webp', swim[0], [cv2.IMWRITE_WEBP_QUALITY, 80])

if __name__ == '__main__':
    main()
