"""Turn the headline into a wireframe and write it into ../index.html.

The page draws his name and role as a mesh first, like the avatar, and then fills them in. For that to line up, this script asks
Chromium where it puts every letter, takes the outlines from the font itself, and cuts them into triangles.
Run it again after changing the headline, its font, its letter spacing or its line height.

Run from the repository root:  python3 studio/mesh.py HostGrotesk-600.woff2 HostGrotesk-500.woff2
Needs: pip install playwright fonttools brotli shapely triangle && playwright install chromium
"""
import base64, os, re, sys
import numpy as np, triangle
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont
from playwright.sync_api import sync_playwright
from shapely.geometry import Polygon

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# selector, weight, largest triangle and shortest curve step in thousandths of the font size, and the window to measure in:
# the name has two lines on a wide screen and one on a phone
PARTS = {'name': ('h1', 600, 5200, 42, (1440, 900)), 'line': ('h1', 600, 5200, 42, (390, 844)), 'role': ('.role', 500, 30000, 120, (1440, 900))}
WHERE = '''sel => { const box = document.querySelector(sel), text = box.querySelector('span'), out = [];
  box.style.cssText += ';font-size:1000px!important;margin:0!important;position:absolute;left:0;top:0;white-space:nowrap'; const at = box.getBoundingClientRect();
  const walk = document.createTreeWalker(text, NodeFilter.SHOW_TEXT); while (walk.nextNode()) { const n = walk.currentNode; for (let i = 0; i < n.length; i++) { const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i+1); const b = r.getBoundingClientRect(); out.push([n.data[i], b.left-at.left, b.top-at.top, b.height]); } }
  return {letters:out, w:at.width, h:at.height}; }'''


def outline(font, ch, step):
    """The filled shape of one letter, in font units, with curves cut into short straight pieces."""
    pen = DecomposingRecordingPen(font.getGlyphSet()); font.getGlyphSet()[font.getBestCmap()[ord(ch)]].draw(pen)
    rings, ring = [], []
    for op, pts in pen.value:
        if op == 'moveTo': ring = [pts[0]]
        elif op == 'lineTo': ring.append(pts[0])
        elif op in ('qCurveTo', 'curveTo'):
            p0 = np.array(ring[-1], float)
            if op == 'curveTo': pieces = [[p0]+[np.array(p, float) for p in pts]]
            else:
                off = [np.array(p, float) for p in pts]; pieces = []
                for i in range(len(off)-1):
                    end = off[-1] if i == len(off)-2 else (off[i]+off[i+1])/2; pieces.append([p0, off[i], end]); p0 = end
            for c in pieces:
                n = max(1, round(np.linalg.norm(c[-1]-c[0])/step))
                for t in np.linspace(0, 1, n+1)[1:]:
                    q = c
                    while len(q) > 1: q = [a+(b-a)*t for a, b in zip(q, q[1:])]
                    ring.append(tuple(q[0]))
        elif op in ('closePath', 'endPath') and len(ring) > 2: rings.append(ring)
    shape = Polygon()
    for r in sorted(rings, key=lambda r: -Polygon(r).area): shape = shape.symmetric_difference(Polygon(r).buffer(0))
    return shape


def edges(shape, area):
    """Every line of a triangle mesh that fills the shape."""
    out = set()
    for poly in getattr(shape, 'geoms', [shape]):
        pts, segs, holes = [], [], []
        for i, ring in enumerate((poly.exterior, *poly.interiors)):
            c = list(ring.coords)[:-1]; n = len(pts); pts += c; segs += [(n+k, n+(k+1) % len(c)) for k in range(len(c))]
            if i: holes.append(Polygon(ring).representative_point().coords[0])
        mesh = triangle.triangulate({'vertices': pts, 'segments': segs, **({'holes': holes} if holes else {})}, f'pq24a{area}')
        v = np.round(mesh['vertices']).astype(int)
        for t in mesh['triangles']:
            for a, b in ((0, 1), (1, 2), (2, 0)):
                p, q = tuple(v[t[a]]), tuple(v[t[b]])
                if p != q: out.add((min(p, q), max(p, q)))
    return out


def path(lines):
    """The lines as one SVG path, walked in long strokes so it stays short."""
    near = {}
    for p, q in lines: near.setdefault(p, set()).add(q); near.setdefault(q, set()).add(p)
    d, at = '', (0, 0); num = lambda x, y: f'{x}{y}' if y < 0 else f'{x} {y}'
    while any(near.values()):
        here = next((p for p, n in near.items() if len(n) % 2), None) or next(p for p, n in near.items() if n)
        d += 'm' if d else 'M'; d += num(here[0]-at[0], here[1]-at[1]); at = here; first = True
        while near[here]:
            to = max(near[here], key=lambda q: len(near[q])); near[here].remove(to); near[to].remove(here)
            step = num(to[0]-here[0], to[1]-here[1]); d += ('l' if first else '' if step[0] == '-' else ' ')+step; here = at = to; first = False
    return d


def main():
    files = dict(zip((600, 500), sys.argv[1:3])); html = open(f'{ROOT}/index.html').read(); css = open(f'{ROOT}/style.css').read()
    faces = ''.join(f"@font-face{{font-family:'Host Grotesk';font-weight:{w};src:url(data:font/woff2;base64,{base64.b64encode(open(f, 'rb').read()).decode()})}}" for w, f in files.items())
    with sync_playwright() as p:
        browser = p.chromium.launch(); page = browser.new_page(viewport={'width': 1440, 'height': 900})
        text = re.sub(r'<svg.*?</svg>', '', re.search(r'<h1>.*?</h1>\s*<p class="role">.*?</p>', html, re.S).group(0), flags=re.S) # without the meshes of the last run
        page.set_content(f"<style>{faces}{css}*{{animation:none!important;transition:none!important;transform:none!important}}</style><div class='lead'>{text}</div>")
        page.evaluate("Promise.all(['600 90px \"Host Grotesk\"','500 90px \"Host Grotesk\"'].map(f => document.fonts.load(f)))")
        for name, (sel, weight, area, step, window) in PARTS.items():
            page.set_viewport_size({'width': window[0], 'height': window[1]})
            font = TTFont(files[weight]); up, hhea = 1000/font['head'].unitsPerEm, font['hhea']; ascent, descent = hhea.ascent*up, -hhea.descent*up
            spot = page.evaluate(WHERE, sel); lines = set()
            for ch, x, top, tall in spot['letters']:
                if not ch.strip(): continue
                base = top+(tall-ascent-descent)/2+ascent
                for a, b in edges(outline(font, ch, step/up), area/up/up): lines.add(tuple((round(x+q[0]*up), round(base-q[1]*up)) for q in (a, b)))
            d = path(lines); w, h = round(spot['w']), round(spot['h'])
            svg = f'<svg class="mesh" data-part="{name}" viewBox="0 0 {w} {h}" style="width:{w/1000:g}em;height:{h/1000:g}em" aria-hidden="true"><path d="{d}"/></svg>'
            html, n = re.subn(rf'<svg class="mesh" data-part="{name}".*?</svg>', svg, html, flags=re.S); assert n == 1, name
            print(name, len(lines), 'lines', len(d)//1024, 'KB', f'{w} x {h}')
        browser.close()
    open(f'{ROOT}/index.html', 'w').write(html)


if __name__ == '__main__':
    main()
