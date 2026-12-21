# krisnamughni.com

Personal portfolio of Krisna Mughni. The page opens with a portrait surrounded by the projects, shows three groups of work (one per swipe), then goes on to the about section, the full project list, skills and pinned repositories.

It is a static site: no build step, no framework and no 3D engine in the browser. The moving pictures at the top are short looping videos rendered in advance.

## Run it

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening `index.html` straight from disk does not work, because the page fetches its videos.

## Deploy

Import the repository in Vercel with the **Other** preset, leave the build command empty, and add `krisnamughni.com` under **Settings > Domains**.

## Files

| Path | What it is |
| --- | --- |
| `index.html` | All fixed text: opening, three steps, about, skills, pinned repositories, contact |
| `site.js` | Project list, looping videos, dotted transitions, theme and scrolling (about 18 KB) |
| `style.css` | All styles: the opening (dark and light) and the white pages after it |
| `karya/` | Real screenshots of the projects; `karya/kecil/` holds the square thumbnails |
| `media/<variant>/` | Loops (`.mp4`) and their first frames (`.webp`), for wide and tall screens, dark and light |
| `media/penutup-*.webp` | Closing picture |
| `og.jpg`, `favicon.svg` | Link preview (1200 x 630) and site icon |
| `vercel.json`, `.vercelignore` | Cache time for pictures and videos, and what stays off the public site |
| `studio/` | Source of the loops: a three.js scene and the script that renders it. Not deployed |

## Common edits

- **Add or change a project:** edit the `WORKS` table in `site.js` and put a 1280 px wide screenshot in `karya/`. The figure in the `.sums` section of `index.html` is typed by hand.
- **Change the about text, skills or repositories:** edit `index.html`. The content follows the GitHub profile README.
- **Move a glass card in the opening:** the `PINS` table in `site.js`, in percent of the picture's width and height.
- **Theme:** the page opens dark. The toggle in the header (or in the menu, on phones) switches to light and is remembered in `localStorage`.

## Re-render the loops

Needed only when a screenshot or the scene itself changes.

```sh
pip install playwright opencv-python-headless && playwright install chromium   # plus ffmpeg
python3 studio/render.py                        # every version
python3 studio/render.py wide-dark --only=ai    # one loop in one version
```

The scene is in `studio/js/scene.js`: `WORKS` lists the floating cards, and `SET` holds the four pictures `awal`, `ai`, `game` and `alat`.

## Credits

The avatars come from [Kokoro.AI](https://github.com/krisnamughni24/kokoro.ai). Typeface: Host Grotesk. The page structure is inspired by launch.joinautopilot.com; all pictures and text are original.
