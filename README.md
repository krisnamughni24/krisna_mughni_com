# krisnamughni.com

Personal site of Krisna Mughni, built step by step. It currently has three parts: the loading screen, the entrance and the landing page. The site is in English and has one theme, dark.

It is a static site: no build step, no framework and no 3D engine in the browser. The entrance and the portrait are short videos rendered in advance. Only the loading screen (an SVG), the headline and the pointer trail (a small WebGL shader) are drawn live. The sound is two short MP3 files.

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
| `site.js` | The order of loading screen, entrance and loop, and the pointer trail |
| `style.css` | All styles |
| `media/` | For wide and tall screens: the entrance (`-intro.mp4`), the loop (`.mp4`), and a still of the loop (`.webp`). The cues of the entrance (`sound.mp3`) and the loop under the page (`ambient.mp3`) |
| `og.jpg`, `favicon.svg` | Link preview (1200 x 630) and site icon |
| `vercel.json`, `.vercelignore` | Cache time for the videos, and what stays off the public site |
| `studio/` | Source of both videos: a three.js scene, the pictures on its cards, and the script that renders it. Also `mesh.py`, which makes the wireframes of the headline, and `sound.py`, which makes all sound. Not deployed |

## Common edits

- **Text and links:** `index.html`. After changing the name or the role, also change them in the two `::before` rules in `style.css`, then rebuild their wireframes: `python3 studio/mesh.py <font 600> <font 500>`. Both fonts are Host Grotesk `.woff2` files, for example from the npm package `@fontsource/host-grotesk`.
- **Moving row of skills:** the `aria-label` of `.stack` in `index.html`.

## The entrance

He is made, wakes up and floats free:

1. **Loading:** the heart-shaped curl on his head is drawn in one stroke, following the real download. The whole heart waits for a touch, **Enter with sound** or **Enter without sound**, then beats once.
2. **Wireframe:** the video opens on that same curl, in the same place. A line runs down from it and draws the rest of him as a wireframe.
3. **Life:** curled up in empty space with his eyes closed, he gathers light in his hands. It spreads through him as clay, then colour.
4. **Awake:** the camera moves in and he opens his eyes.
5. **Free:** he opens his arms, the project cards fly out, and the camera circles him once while he floats.
6. **Landing:** everything stops exactly on the first frame of the loop, and his name is made the way he was: a line draws it as a wireframe, shrinks to the pink full stop, and the letters fill from there.

A click, a tap or a key skips to the end. Visitors who ask for reduced motion or less data get a still picture at once.

The moments live in two places that must agree: `LOOSE`, `WORDS` and `SETTLED` in `site.js`, and the tracks in `shots()` in `studio/js/scene.js`. Each track is a list of `[second, value]` points for the camera, the body or the light. The size of the loading curl (`--w` in `style.css`) is its width in the first frame of the video; measure it again after changing the first camera point.

## Sound

Browsers keep a page silent until someone touches it; no code can change that. So the whole heart waits: a click anywhere, Enter or the space bar starts the entrance with sound, and **Enter without sound** starts it silently. Where the browser already allows sound, for example on a second visit, the entrance starts by itself, unless the sound was switched off last time. The button in the header is an on/off switch; after a silent entrance it reads **Play with sound** and plays the entrance again. People who ask their device for less motion or less data go straight to the landing page, in silence.

`python3 studio/sound.py` makes both files from recordings of real instruments: string sections, harp, horns, timpani, bass drum, cymbals, glockenspiel and an upright piano. They come from the [Versilian Studios Chamber Orchestra 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) (public domain under CC0; the upright piano was sampled by Simon Dalzell of Ivy Audio). The script fetches only the samples it needs into `studio/.samples` (about 1 GB, not in this repository) the first time, then reuses them. It needs `numpy`, `scipy`, `soundfile`, git and ffmpeg.

To use your own recordings instead, keep the file names and put each cue at the same place in `media/sound.mp3`:

| Cue | Starts in the file | Plays when | Moments, in seconds from its start |
| --- | --- | --- | --- |
| `draw` | 0 s | the heart is drawn | 0 to 0.95 stroke |
| `beat` | 2 s | the heart is whole | 0 beat |
| `enter` | 5 s | the video starts | 0.1 to 0.8 line, 1.12 / 1.52 / 1.92 / 2.32 pulses, 2.46 eyes open, 2.8 he lets go, 2.8 to 5.3 camera circles |
| `words` | 16 s | the name appears | 0.1 to 0.68 line, 1.0 full stop, 1.22 to 2.02 letters fill |

`media/ambient.mp3` loops from 0.25 s to 24.25 s. The same numbers are in `CUES` in `site.js` and `studio/sound.py`. Raise `v` in the `fetch` of the sound files after a change (now `v=2`).

## Re-render the videos

Needed only when a card picture or the scene itself changes.

```sh
pip install playwright opencv-python-headless && playwright install chromium   # plus ffmpeg
python3 studio/render.py         # both shapes
python3 studio/render.py wide    # one shape
```

After a render, raise `v` in `file()` in `site.js`, because browsers keep the videos for a day.

`WORKS` in `studio/js/scene.js` lists the floating cards; their pictures are in `studio/cards/`.

An earlier version with project, about and contact sections, in Indonesian and with a light theme, is in the Git history (`9907d5e`).

## Credits

The avatar comes from [Kokoro.AI](https://github.com/krisnamughni24/kokoro.ai). Typeface: Host Grotesk. The layout is inspired by launch.joinautopilot.com; all pictures and text are original.
