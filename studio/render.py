"""Render the four moving pictures and save them as small looping videos in ../media.

Run from the repository root:  python3 studio/render.py [variant ...] [--only=awal,ai]
Needs: pip install playwright opencv-python-headless && playwright install chromium, plus ffmpeg.
"""
import base64, functools, http.server, os, subprocess, sys, threading
import cv2, numpy as np
from playwright.sync_api import sync_playwright

VARIANTS = {'wide-dark': (1600, 900, True), 'wide-light': (1600, 900, False), 'tall-dark': (720, 1280, True), 'tall-light': (720, 1280, False)}
FPS, FADE = 24, 20          # the last frames melt into the first ones, so breathing and blinking loop cleanly
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FLAGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def serve():
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server.server_port


def encode(frames, size, out, dark):
    n = len(frames)-FADE
    for i in range(FADE):
        k = (i+1)/(FADE+1)
        frames[i] = cv2.addWeighted(frames[i], k, frames[n+i], 1-k, 0)
    cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{size[0]}x{size[1]}', '-r', str(FPS), '-i', '-',
           '-vf', 'hqdn3d=1.5:1.5:4:4', '-c:v', 'libx264', '-preset', 'veryslow', '-crf', '26' if dark else '27', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out+'.mp4']
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for f in frames[:n]:
        p.stdin.write(f.tobytes())
    p.stdin.close(); p.wait()
    cv2.imwrite(out+'.webp', frames[0], [cv2.IMWRITE_WEBP_QUALITY, 80])


def main(prepare=lambda page: None):
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    only = next((a.split('=')[1].split(',') for a in sys.argv if a.startswith('--only=')), None)
    port = serve()
    with sync_playwright() as p:
        for v in args or VARIANTS:
            w, h, dark = VARIANTS[v]
            browser = p.chromium.launch(args=FLAGS)
            page = browser.new_page(viewport={'width': w, 'height': h}); page.set_default_timeout(0); prepare(page)
            page.goto(f'http://127.0.0.1:{port}/studio/index.html'); page.wait_for_function('!!window.studio')
            page.evaluate(f'studio.load({w}, {h}, 1, {str(dark).lower()})')
            os.makedirs(f'{ROOT}/media/{v}', exist_ok=True)
            for name in only or page.evaluate('studio.names'):
                page.evaluate('n => studio.open(n)', name); frames = []
                for _ in range(int(page.evaluate('studio.LOOP')*FPS)+FADE):
                    data = base64.b64decode(page.evaluate('(studio.next(), studio.shot())').split(',')[1])
                    frames.append(cv2.imdecode(np.frombuffer(data, np.uint8), cv2.IMREAD_COLOR))
                encode(frames, (w, h), f'{ROOT}/media/{v}/{name}', dark)
                print(v, name, os.path.getsize(f'{ROOT}/media/{v}/{name}.mp4')//1024, 'KB', flush=True)
            browser.close()


if __name__ == '__main__':
    main()
