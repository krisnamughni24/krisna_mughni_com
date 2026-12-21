# krisnamughni.com

Personal site of Krisna Mughni, told as a short 3D film. One swipe (or scroll, or arrow key) moves to the next shot; the play button runs the whole film by itself. Built with [three.js](https://threejs.org) and the [Kokoro.AI](https://github.com/krisnamughni24/kokoro.ai) avatars.

## Story

A ruined city has lost its pulse. Krisna finds one small heart still beating in the sand, wakes Irelin with it, and carries it from project to project. Each place comes back to life, the noise wakes something in the dark, and the last beat has to restart the whole city.

## Structure

| Path | What it holds |
| --- | --- |
| `index.html` | Subtitles, titles and links (Indonesian), plus all CSS. One `<section>` per shot |
| `js/film.js` | **The script.** `SHOTS` lists the 19 shots: camera, cast positions, events and timing. Also the heart, the shockwave and the drone swarm |
| `js/world.js` | Materials, geometry helpers, the wasteland and the 12 stations (one function each) |
| `js/buddy.js` | Avatar engine: gestures, expressions, lip-sync, running, sitting, sleeping |
| `js/app.js` | Film clock, camera, light, sound, autoplay, input and the scripted chat |
| `models/*.glb` | Krisna and Irelin avatars, slimmed from the Kokoro.AI VRM files (about 3.4 MB each) |
| `og.jpg`, `favicon.svg` | Link preview (1200 x 630) and site icon |

three.js 0.170.0 and @pixiv/three-vrm 3.5.5 load from jsDelivr through the import map in `index.html`. Fonts come from Google Fonts. Everything except the two avatars is generated from code.

## Run locally

There is no build step. ES modules need a web server, so opening the file directly will not work:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Deploy to Vercel

Import the repository, keep **Framework Preset** on **Other**, and leave the build command and output directory empty. Then add `krisnamughni.com` under **Settings > Domains**.

## Common edits

- **Subtitle, title or link:** edit the matching `<section>` in `index.html`.
- **Timing:** in `SHOTS`, `dur` is the autoplay length in seconds, `ev` lists events as `[second, action, ...]`, and `on` is the second a station wakes up.
- **Camera:** `cam` is where a shot ends and `from` is where it starts. `need` is the `[width, height]` that must fit on screen, so framing adapts to any screen. `port` overrides values on portrait screens.
- **Cast:** `k` (Krisna), `i` (Irelin) and `d` (robot mouse-deer) are `[x, y, z, height, turn]`.
- **Add a shot:** add an entry to `SHOTS` and a `<section>` with the same `id` at the same position in `index.html`.
- **Chat answers:** the `QA` list in `js/app.js`. Answers are written in advance; no AI service is called.

## Behaviour notes

- Day/night follows the system setting until the visitor uses the toggle; the choice is kept in `localStorage`.
- Sound is synthesised with WebAudio and starts only after the first tap or key press.
- Bloom and rendering resolution step down when frames are slow.
- `prefers-reduced-motion` jumps between shots without camera moves or shake. Without WebGL the story, titles and links show as a normal page.
- `?test` stops the render loop and exposes `shot(index, night, seconds)` for stills, and `go(from, to)` with `step(seconds)` for playing a transition frame by frame.

## Avatars

The Krisna and Irelin models are made by Krisna Mughni for Kokoro.AI. They are not licensed for reuse or redistribution outside these projects.
