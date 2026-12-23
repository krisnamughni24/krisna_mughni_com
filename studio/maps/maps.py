"""The maps of the businesses in see my work: OpenStreetMap tiles around each place, turned dark, with a pink pin for each outlet.

Run from anywhere:  python3 studio/maps/maps.py   (needs playwright with chromium, and Pillow)
The places and zooms are in M below; the pictures go to work/<slug>.webp (the small pictures in the list are each business's own mark, so they are left alone).
A label starting with ~ is a city, for a place only known by its city: a soft circle and the city's name instead of a pin.
The tiles are © OpenStreetMap contributors, which each picture says in its corner.
"""
import math,os,urllib.request,json
os.chdir(os.path.dirname(os.path.abspath(__file__))); os.makedirs('tiles', exist_ok=True)
def px(lat,lon,z): n=256*2**z; x=(lon+180)/360*n; s=math.sin(math.radians(lat)); y=(0.5-math.log((1+s)/(1-s))/(4*math.pi))*n; return x,y
M={ # name: (points [(lat,lon,label)], zoom, out size)
 'giras-pet-house':([(-6.9957461,110.4729156,'Wolter Monginsidi'),(-6.9850568,110.4373845,'Kartini · Pasar Burung Karimata')],14),
 'giras-poultry':([(-6.9847309,110.4374009,'Pasar Burung Karimata')],15),
 'disable-wardrobe':([(-7.8251161,110.3584278,'Disable Store')],15),
 'kizaru':([(-6.9166,107.6305,'Kizaru World Store')],15),
 'rumah-budhe':([(-7.7657563,110.3884491,'Rumah Budhe Coffee')],15),
 'rumatada':([(-7.3184835,112.7157552,'Rumatada Social Space')],15),
 'shumi':([(-6.2349858,106.9945444,'~Bekasi')],12),  # only its city is known: the map shows Bekasi
}
W,H=1280,720  # physical pixels; logical = half, so tiles @2x
out={}
for k,(pts,z) in M.items():
    z+=1; xs=[px(a,b,z) for a,b,_ in pts]; cx=sum(p[0] for p in xs)/len(xs); cy=sum(p[1] for p in xs)/len(xs)
    lw,lh=W,H; x0,y0=cx-lw/2,cy-lh/2; tiles=[]
    for tx in range(int(x0//256),int((x0+lw)//256)+1):
        for ty in range(int(y0//256),int((y0+lh)//256)+1):
            f=f'tiles/{z}_{tx}_{ty}.png'
            if not os.path.exists(f):
                r=urllib.request.Request(f'https://tile.openstreetmap.org/{z}/{tx}/{ty}.png',headers={'User-Agent':'krisnamughni.com static map pictures (one-off)'});open(f,'wb').write(urllib.request.urlopen(r,timeout=20).read())
            tiles.append([f,tx*256-x0,ty*256-y0])
    out[k]={'tiles':tiles,'pins':[[p[0]-x0,p[1]-y0,l] for p,(_,_,l) in zip(xs,pts)]}
json.dump(out,open('layout.json','w'),indent=1); print({k:len(v['tiles']) for k,v in out.items()})


# ---------- the pictures ----------
import functools, http.server, io, os, threading
from playwright.sync_api import sync_playwright
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); WORK = os.path.join(HERE, '..', '..', 'work')
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(http.server.SimpleHTTPRequestHandler, directory=HERE)); threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':1280,'height':720})
    for k in M:
        for s in (0,):
            pg.goto(f'http://127.0.0.1:{srv.server_port}/map.html?k={k}&s={s}');pg.wait_for_function("document.title==='ready'");pg.evaluate("document.fonts.ready");pg.wait_for_timeout(300)
            im=Image.open(io.BytesIO(pg.screenshot())).convert('RGB')
            if s: im=im.crop((0,(720-598)//2,1280,(720-598)//2+598)).resize((460,215),Image.LANCZOS); im.save(f'{WORK}/{k}-s.webp','WEBP',quality=82,method=6)
            else: im.save(f'{WORK}/{k}.webp','WEBP',quality=80,method=6)
    b.close()
