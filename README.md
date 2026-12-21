# krisnamughni.com

Personal site of Krisna Mughni, told as a short 3D film. One swipe or scroll plays the next scene; the play button runs the whole film.

The film is **rendered in advance**. Visitors download small video clips instead of a 3D engine, so the page stays light on phones. Everything the browser runs is plain HTML, CSS and about 24 KB of JavaScript.

## Structure

| Path | What it holds |
| --- | --- |
| `index.html` | Subtitles, project lines, links, FAQ and footer (Indonesian) |
| `style.css` | All styles: the film stage (night and day) and the white pages after it |
| `site.js` | Player, scroll, dot transitions, sound toggle and the project cards |
| `cast/` | Square portraits for the cast marquee |
| `film/<variant>/` | 13 clips (`.mp4`, 720p) and their last frames in high resolution (`.webp`) |
| `studio/` | Source of the film: three.js scenes, avatars, render and build scripts. Not deployed |
| `og.jpg`, `favicon.svg` | Link preview (1200 x 630) and site icon |
| `vercel.json`, `.vercelignore` | Cache time for the clips, and what stays off the public site |

There are four variants: `wide` or `tall` screen, `dark` or `light` theme. A visitor only downloads the one that fits, one clip ahead of where they are.

## Run locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. There is no build step for the site itself.

## Deploy to Vercel

Import the repository, keep **Framework Preset** on **Other**, and leave the build command and output directory empty. Then add `krisnamughni.com` under **Settings > Domains**. `.vercelignore` keeps `studio/` off the public site.

## Common edits

- **Subtitles and links:** the `<article data-clip="...">` blocks in `index.html`.
- **Project cards:** the `WORKS` list in `site.js`.
- **When a subtitle changes:** the `CLIPS` table in `site.js` holds `[id, name, second line, project line, length]` in seconds.
- **Glass cards over a scene:** the `PINS` table in `site.js`, in percent of the picture's width and height. `studio/build.py` holds the same table and writes it back on every build, so change both.

## Changing the film

Scenes, camera, cast and timing are in `studio/js/film.js` (`SHOTS` and `CLIPS`). After an edit, render again from the repository root:

```bash
pip install playwright pillow && playwright install chromium   # ffmpeg is also needed
python3 studio/render.py plan
python3 studio/render.py frames wide-dark        # and wide-light, tall-dark, tall-light
rm film/wide-dark/*                              # clear the clips you want to rebuild
python3 studio/build.py .
```

One variant takes roughly 30 minutes on a single CPU core. Rendering is deterministic and can be stopped and resumed. The score is synthesised in the same step and mixed into the clips.

## Behaviour notes

- The film opens at night. The toggle in the header (or in the menu, on phones) switches it to day; the choice is kept in `localStorage`.
- Clips start muted. Sound needs a tap, as browsers require.
- `prefers-reduced-motion` and data saver show the last frame of each scene instead of video.

## Avatars

The Krisna and Irelin models in `studio/models/` are made by Krisna Mughni for Kokoro.AI. They are not licensed for reuse or redistribution outside these projects.
