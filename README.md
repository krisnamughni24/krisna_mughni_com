# krisnamughni.com

Personal site of Krisna Mughni, built step by step. It currently has three parts: the loading screen, the entrance and the landing page. The site is in English and has one theme, dark.

It is a static site: no build step, no framework and no 3D engine in the browser. The entrance and the portrait are short videos rendered in advance; the dot matrix is drawn live over them by a small WebGL shader.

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
| `site.js` | Dot matrix, the order of loading screen, entrance and loop, and the pointer trail |
| `style.css` | All styles |
| `media/` | For wide and tall screens: the entrance (`-intro.mp4`), the loop (`.mp4`), and a still of each (`.webp`) |
| `og.jpg`, `favicon.svg` | Link preview (1200 x 630) and site icon |
| `vercel.json`, `.vercelignore` | Cache time for the videos, and what stays off the public site |
| `studio/` | Source of both videos: a three.js scene, the pictures on its cards, and the script that renders it. Not deployed |

## Common edits

- **Text and links:** `index.html`. The tagline appears twice, on the landing page and on the loading screen.
- **Moving row of tools:** `STACK` in `site.js`.

## The entrance

1. **Loading:** the first frame of the entrance (7 KB) appears as a dot matrix, one dot at a time, while the videos load.
2. **Matrix to model:** the video starts under the dots. He opens his eyes, and the dots grow, take their colour and let the picture through from the middle outwards.
3. **Camera:** a push-in to his glasses, then a burst. He opens his arms, the project cards fly out, and the camera circles him once.
4. **Landing:** everything stops exactly on the first frame of the loop, and the words come in.

A click, a tap or a key skips to the end. Visitors who ask for reduced motion or less data get a still picture at once.

The moments live in two places that must agree: `FROM`, `TO`, `WORDS` and `SETTLED` in `site.js`, and the tracks in `shots()` in `studio/js/scene.js`. Each track is a list of `[second, value]` points for the camera or the body.

## Re-render the videos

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
