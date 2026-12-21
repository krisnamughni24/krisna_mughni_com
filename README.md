# krisnamughni.com

Personal site of Krisna Mughni, built step by step. It currently has two parts: the loading screen and the landing page. The site is in English and has one theme, dark.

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
| `site.js` | Loading screen, portrait video and pointer trail |
| `style.css` | All styles |
| `media/` | The portrait for wide and tall screens (`.mp4`), each with its first frame (`.webp`) |
| `og.jpg`, `favicon.svg` | Link preview (1200 x 630) and site icon |
| `vercel.json`, `.vercelignore` | Cache time for the videos, and what stays off the public site |
| `studio/` | Source of the portrait: a three.js scene, the pictures on its cards, and the script that renders it. Not deployed |

## Common edits

- **Text and links:** `index.html`. The tagline appears twice, on the landing page and on the loading screen.
- **Moving row of tools:** `STACK` in `site.js`.

## Re-render the portrait

Needed only when a card picture or the scene itself changes.

```sh
pip install playwright opencv-python-headless && playwright install chromium   # plus ffmpeg
python3 studio/render.py         # both shapes
python3 studio/render.py wide    # one shape
```

`WORKS` in `studio/js/scene.js` lists the floating cards; their pictures are in `studio/cards/`.

An earlier version with project, about and contact sections, in Indonesian and with a light theme, is in the Git history (`9907d5e`).

## Credits

The avatar comes from [Kokoro.AI](https://github.com/krisnamughni24/kokoro.ai). Typeface: Host Grotesk. The layout is inspired by launch.joinautopilot.com; all pictures and text are original.
