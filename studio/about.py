"""Render the about part: the cards burst, he falls on his back, steadies himself, drops through a portal and swims in empty space, then goes back up.

Per shape, in ../media:
  {shape}-about-in.mp4       falling in, from the end of the portrait loop
  {shape}-about.mp4          the swimming loop, and {shape}-about.webp, its first picture
  {shape}-about-out.mp4      the way back, ending on the portrait loop's first frame
  {shape}-about-in-N.mp4     the first HEAD frames of a fall that starts N half seconds into the portrait loop (N = 1..10)
  {shape}-about-out-N.mp4    the first HEAD_BACK frames of a way back that starts N half seconds into the swimming loop
The page waits for the next half second of the loop that is playing, plays the short start for it, and then goes on with the main video
from the same frame, which is a key frame so it can start there at once. The short starts melt into the main video over their last MELT frames.

Run from the repository root after render.py:  python3 studio/about.py [wide] [tall]
"""
import os, subprocess, sys
import cv2, numpy as np
from playwright.sync_api import sync_playwright
import render as R

HEAD, HEAD_BACK, MELT = 30, 42, 8
STARTS = range(1, 11)

def blur(a):
    """Pictures to average for the frame at a seconds into falling in: many while things fly and he spins, one while he swims."""
    return 6 if .3 <= a < 6.8 else 1

def kept(v):
    """The portrait loop as it was rendered, read back from its video."""
    w, h = R.SHAPES[v]; raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f'{R.ROOT}/media/{v}.mp4', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-'], capture_output=True).stdout
    return [np.frombuffer(raw[i:i+w*h*3], np.uint8).reshape(h, w, 3) for i in range(0, len(raw), w*h*3)]

def melt(head, main):
    """The last MELT frames of a short start blend into the main video's frames at the same moment, the last one being the main video's own."""
    for i in range(MELT):
        k = (i+1)/MELT; j = len(head)-MELT+i; head[j] = cv2.addWeighted(main[j], k, head[j], 1-k, 0)
    return head

def main(prepare=lambda page: None, home=kept, save=R.encode, done=lambda path: False):
    port = R.serve(); media = f'{R.ROOT}/media'
    with sync_playwright() as p:
        for v in sys.argv[1:] or R.SHAPES:
            w, h = R.SHAPES[v]; browser = p.chromium.launch(args=R.FLAGS)
            page = browser.new_page(viewport={'width': w, 'height': h}); page.set_default_timeout(0); prepare(page)
            page.goto(f'http://127.0.0.1:{port}/studio/index.html'); page.wait_for_function('!!window.studio'); page.evaluate(f'studio.load({w}, {h}, 1)')
            start = lambda variant, sec: (page.evaluate('studio.open()'), page.evaluate(f'studio.variant({variant})'), page.evaluate(f'studio.skip(studio.INTRO+{sec})'))
            n = {k: round(page.evaluate(f'studio.{k}')*R.FPS) for k in ('IN', 'AWAY', 'BACK', 'LOOP')}
            # the main videos
            start('{}', 'studio.LOOP')
            fall = [R.picture(page, blur(i/R.FPS)) for i in range(n['IN'])]; swim = [R.picture(page, 1) for _ in range(n['AWAY'])]; back = [R.picture(page, 1) for _ in range(n['BACK'])]
            loop = home(v)
            for i in range(R.FADE):   # the swimming loop melts into the end of falling in, and the way back into the end of the portrait loop
                k = (i+1)/(R.FADE+1); swim[i-R.FADE] = cv2.addWeighted(fall[i-R.FADE], k, swim[i-R.FADE], 1-k, 0); back[i-R.FADE] = cv2.addWeighted(loop[i-R.FADE], k, back[i-R.FADE], 1-k, 0)
            save(fall, (w, h), f'{media}/{v}-about-in.mp4', 27, (HEAD,)); save(swim, (w, h), f'{media}/{v}-about.mp4', 26); save(back, (w, h), f'{media}/{v}-about-out.mp4', 27, (HEAD_BACK,))
            cv2.imwrite(f'{media}/{v}-about.webp', swim[0], [cv2.IMWRITE_WEBP_QUALITY, 80])
            # the short starts
            for s in STARTS:
                out = f'{media}/{v}-about-in-{s}.mp4'
                if not done(out): start(f'{{fall:{s/2}}}', s/2); save(melt([R.picture(page, min(4, blur(i/R.FPS))) for i in range(HEAD)], fall), (w, h), out, 27)
            for s in STARTS:
                out = f'{media}/{v}-about-out-{s}.mp4'
                if not done(out): start(f'{{back:{s/2}}}', f'studio.LOOP+studio.IN+{s/2}'); save(melt([R.picture(page, 1) for _ in range(HEAD_BACK)], back), (w, h), out, 27)
            browser.close()

if __name__ == '__main__':
    main()
