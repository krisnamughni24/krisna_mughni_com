# krisnamughni.com

Personal site of Krisna Mughni, built step by step. It currently has two parts: the loading screen and the landing page.

It is a static site: no build step, no framework and no 3D engine in the browser. The moving portrait is a short looping video rendered in advance.

## Run it

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening `index.html` straight from disk does not work, because the page fetches its video.

## Deploy

Import the repository in Vercel with the **Other** preset, leave the build command empty, and add `krisnamughni.com` under **Settings > Domains**.

## Files

| Path | What it is |
| --- | --- |
| `index.html` | Header, landing text and loading screen |
| `site.js` | Loading screen, portrait video, theme and pointer trail |
| `style.css` | All styles, dark and light |
| `media/<variant>/` | The portrait (`awal.mp4`) and its first frame (`awal.webp`), for wide and tall screens, dark and light |
| `og.jpg`, `favicon.svg` | Link preview (1200 x 630) and site icon |
| `vercel.json`, `.vercelignore` | Cache time for the videos, and what stays off the public site |
| `studio/` | Source of the portrait: a three.js scene, the pictures on its cards, and the script that renders it. Not deployed |

## Common edits

- **Text and links:** `index.html`. The tagline appears twice, on the landing page and on the loading screen.
- **Moving row of tools:** `STACK` in `site.js`.
- **Theme:** the page opens dark. The toggle in the header switches to light and is remembered in `localStorage`.

## Re-render the portrait

Needed only when a card picture or the scene itself changes.

```sh
pip install playwright opencv-python-headless && playwright install chromium   # plus ffmpeg
python3 studio/render.py              # every version
python3 studio/render.py wide-dark    # one version
```

`WORKS` in `studio/js/scene.js` lists the floating cards; their pictures are in `studio/karya/`.

Earlier versions with the project, about and contact sections are in the Git history (`9907d5e`).

## Credits

The avatar comes from [Kokoro.AI](https://github.com/krisnamughni24/kokoro.ai). Typeface: Host Grotesk. The layout is inspired by launch.joinautopilot.com; all pictures and text are original.
