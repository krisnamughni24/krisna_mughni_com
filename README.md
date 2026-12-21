# krisnamughni.com

Personal site of Krisna Mughni: a scroll-driven 3D world built with [three.js](https://threejs.org). Every model is generated from code, so there are no 3D asset files to load.

## Structure

| Path | What it holds |
| --- | --- |
| `index.html` | Page markup, copy (Indonesian), links and all CSS |
| `js/world.js` | Materials, geometry helpers and the 12 scenes (one function each) |
| `js/app.js` | Scroll journey, camera, day/night mode, input and WebAudio sound |
| `og.jpg` | Link preview image, 1200 x 630 |
| `favicon.svg` | Site icon |

three.js 0.170.0 is loaded from jsDelivr through the import map in `index.html`. Fonts come from Google Fonts.

## Run locally

There is no build step. ES modules need a web server, so opening the file directly will not work:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Deploy to Vercel

Import the repository, keep **Framework Preset** on **Other**, and leave the build command and output directory empty. Then add `krisnamughni.com` under **Settings > Domains**.

## Common edits

- **Text and links:** edit the matching `<section>` in `index.html`.
- **Scene background colours:** the `BG` array in `js/app.js`, as `[day, night]` pairs.
- **Object colours:** the `C` palette at the top of `js/world.js`.
- **Add a scene:** export a function from `js/world.js` that returns `{g, tick, hits, need, y, el, az}`, add it to the `make`, `BG` and `POOL` arrays in `js/app.js`, and add a `<section>` at the same position in `index.html`.

## Behaviour notes

- Day/night follows the system setting until the visitor uses the toggle; the choice is kept in `localStorage`.
- Rendering quality drops in steps when frames are slow.
- `prefers-reduced-motion` turns idle motion off. Without WebGL the text and links still work.
- `?test` stops the render loop and exposes `shot(index, night)` for taking stills.
