"""Render the entrance and the looping portrait, and save them as small videos in ../media.

Run from the repository root:  python3 studio/render.py [wide] [tall]
Needs: pip install playwright opencv-python-headless && playwright install chromium, plus ffmpeg.
"""
import base64, functools, http.server, os, subprocess, sys, threading
import cv2, numpy as np
from playwright.sync_api import sync_playwright

SHAPES = {'wide': (1600, 900), 'tall': (720, 1280)}
FPS = 24
FADE = 18                   # the end of the loop melts into the end of the entrance, so both lead into the loop's first frame
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FLAGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def serve():
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server.server_port


def blur(i):
    """Pictures to average for frame i of the entrance: many while the camera whips away, one while it stands still."""
    return 1 if i < 3 or i >= 128 else 12 if i < 20 else 5 if i < 62 else 16 if i < 88 else 7


def picture(page, blur):
    shots = [cv2.imdecode(np.frombuffer(base64.b64decode(u.split(',')[1]), np.uint8), cv2.IMREAD_COLOR) for u in page.evaluate(f'studio.next(true, {blur})')]
    return shots[0] if len(shots) == 1 else np.mean(shots, axis=0, dtype=np.float32).round().astype(np.uint8)


def encode(frames, size, out, crf, keys=()):
    """keys: frame numbers that must be key frames as well as the first, so the page can start the video there at once."""
    cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{size[0]}x{size[1]}', '-r', str(FPS), '-i', '-',
           '-vf', 'scale=out_color_matrix=bt709:out_range=tv:flags=bicubic+accurate_rnd+full_chroma_int,format=yuv444p,hqdn3d=1.5:1.5:4:4,format=yuv420p', '-c:v', 'libx264', '-preset', 'veryslow', '-crf', str(crf), '-x264-params', 'chroma-qp-offset=-3', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart'] + (['-force_key_frames', ','.join(f'{k/FPS:.4f}' for k in keys)] if keys else []) + [out]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for f in frames:
        p.stdin.write(f.tobytes())
    p.stdin.close(); p.wait()
    print(os.path.relpath(out, ROOT), os.path.getsize(out)//1024, 'KB', flush=True)


def main(prepare=lambda page: None):
    port = serve(); media = f'{ROOT}/media'; os.makedirs(media, exist_ok=True)
    with sync_playwright() as p:
        for v in sys.argv[1:] or SHAPES:
            w, h = SHAPES[v]
            browser = p.chromium.launch(args=FLAGS)
            page = browser.new_page(viewport={'width': w, 'height': h}); page.set_default_timeout(0); prepare(page)
            page.goto(f'http://127.0.0.1:{port}/studio/index.html'); page.wait_for_function('!!window.studio')
            page.evaluate(f'studio.load({w}, {h}, 1)'); page.evaluate('studio.open()')
            intro = [picture(page, blur(i)) for i in range(round(page.evaluate('studio.INTRO')*FPS))]
            loop = [picture(page, 1) for _ in range(round(page.evaluate('studio.LOOP')*FPS))]
            browser.close()
            for i in range(FADE):
                k = (i+1)/(FADE+1)
                loop[i-FADE] = cv2.addWeighted(intro[i-FADE], k, loop[i-FADE], 1-k, 0)
            encode(intro, (w, h), f'{media}/{v}-intro.mp4', 27)
            encode(loop, (w, h), f'{media}/{v}.mp4', 26)
            cv2.imwrite(f'{media}/{v}.webp', loop[0], [cv2.IMWRITE_WEBP_QUALITY, 80])


if __name__ == '__main__':
    main()
