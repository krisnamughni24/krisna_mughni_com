# krisnamughni.com

Personal site of Krisna Mughni, built step by step. It currently has five parts: the loading screen, the entrance, the landing page, about me and see my work. The site is in English and has one theme, dark.

It is a static site: no build step and no framework. The 3D scene (three.js with a VRM avatar, from `studio/js/`) runs live in the browser, so a change to it shows on the next reload, with nothing to render. Visitors who ask their device for less motion or less data, or whose browser cannot draw it, get still pictures. The loading screen is an SVG, the headline and the pointer trail are drawn with CSS and a small WebGL shader, and the sound is three MP3 files.

## Run it

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening `index.html` straight from disk does not work, because the page fetches its scene and avatar.

## Deploy

Import the repository in Vercel with the **Other** preset, leave the build command empty, and add `krisnamughni.com` under **Settings > Domains**.

## Files

| Path | What it is |
| --- | --- |
| `index.html` | Header, landing text, loading screen, about me, the empty inventory of see my work, the frequencies and message form of contact me, and the Arcade of Play (its three games and the canvas they are drawn on) |
| `work.js` | What is in see my work: the four bags and every project in them, with its pictures in `work/` (and a game's Steam screenshots in `work/steam/`) |
| `work/` | The projects' pictures: `<slug>-s.webp` for the grid and the list, `<slug>.webp` for a project's page |
| `site.js` | The order of loading screen, entrance, loop, about me, see my work, contact me and Play, the drawing size and its pace, the sound, and the pointer trail |
| `play/` | The Arcade's games, one module each (`dash.js`, `wave.js`, `bugs.js`), what they share (`core.js`), the melody of Wave Rider's song (`songs.json`), his pictures in them (`sprites/`) and the pictures of the games (`thumbs/`) |
| `style.css` | All styles |
| `media/` | Stills for wide and tall screens, of the portrait (`.webp`), of him swimming (`-about.webp`) of him in the space of Contact me (`-contact.webp`) and of him in the Arcade (`-arcade.webp`); the cues of the entrance (`sound.mp3`), of about me and contact me (`about.mp3`), of Play (`play.mp3`), the song of Wave Rider (`wave-<part>.mp3`, six parts and the whole) and the loop under the page (`ambient.mp3`) |
| `og.jpg`, `favicon.svg` | Link preview (1200 x 630) and site icon |
| `vercel.json`, `.vercelignore` | Cache time for the media, and what stays off the public site |
| `studio/` | The scene: `js/scene.js` (camera, light, cards, every moment), `js/buddy.js` (his body language), `models/krisna.glb` (the avatar) and `cards/` (the pictures on the cards), all loaded by the page. Also, not deployed: `render.py` and `about.py`, which draw the scene frame by frame for the stills, `mesh.py`, which makes the wireframes of the headline, `sound.py`, which makes all sound, and `play_sound.py`, which makes the sound and songs of Play |

## Common edits

- **Text and links:** `index.html`. After changing the name or the role, also change them in the two `::before` rules in `style.css`, then rebuild their wireframes: `python3 studio/mesh.py <font 600> <font 500>`. Both fonts are Host Grotesk `.woff2` files, for example from the npm package `@fontsource/host-grotesk`.
- **Moving row of skills:** the `aria-label` of `.stack` in `index.html`.
- **About me:** the `#me` section in `index.html`, taken from the LinkedIn profile.
- **See my work:** `work.js`. Each project has a `slug` (its pictures in `work/`, or a `cover` colour for a business without photos yet), a name, a short `meta` line, `chips`, `desc` and a `link`; `role` and `about` (what I did) show on its page only once they are filled in. A game has `steam` (its app, its trailer and how many screenshots are in `work/steam/`) `date` its release (GameDev is shown newest first, under the year it came out, those coming soon without a date first), `soon` while it is not out yet, and `stores` in place of a link: its page on Steam, Epic Games Store, PlayStation Store, Xbox, Nintendo eShop, itch.io, Google Play and App Store, whichever it is on (`null` where it is coming but has no page yet). The 24 games and their pictures come from their Steam pages. A business has its kind in `group`.
- **The businesses:** as the Linktree of the businesses has them (linktr.ee/krisnamughni24), without its Edu, Tech, and Entertainment collection: Pet and Poultry, Distro and Clothing, Resto and Caffè, and Hobby. In the list each shows its own mark from there (`work/<slug>-s.webp`); on its card, each with a known place shows its map (`studio/maps/maps.py`): Giras, Disable and Kizaru's stores, Rumah Budhe and Rumatada. Shumi shows its shop's front page. ATJastip, Lunatica Store, Figure Consign (its mark from its own Linktree) and Gakufu sell online and show their mark.
- **Maps of the businesses:** `python3 studio/maps/maps.py` draws them again from OpenStreetMap tiles (© OpenStreetMap contributors, written in each map's corner); the places and zooms are in `M` at its top. It is not deployed.
- **Cards on the landing page:** `WORKS` in `studio/js/scene.js`, with their pictures in `studio/cards/` (800 × 600 is drawn, so anything about 1280 × 800 is plenty): eleven: the six GameDev games still to come (Ahoy, Fourteen Years of Flames, Sunny Side Crossing, Project: Jurit, Ugly Within, Tanasurga), MBA Lab and MBA Draw, Rumatada and Disable Wardrobe from Gurita Bisnis, and Stronghold: Nusantara. Each card says which bag of see my work it belongs to; where each floats (angle round him, height, size) is `at` in `setup`. The still pictures (`media/wide.webp`, `media/tall.webp`) are drawn from the same scene, so they are made again when the cards change.
- **Contact me:** the frequencies are the `#ct` section in `index.html` (each a link with its mark from [Simple Icons](https://simpleicons.org), LinkedIn's from Font Awesome Free); the email address is also `MAIL` in `site.js`, and the topics of a message are the radio buttons of its form.
- **Play:** a game's name, what it says on its card and how to play it are `GAMES` in `site.js`; its card in the Arcade is in `index.html` (`#pl .games`). Each game is its own module in `play/`; the song of Wave Rider is in `studio/play_sound.py`.
- **Avatar:** replace `studio/models/krisna.glb` with another VRM file, then put its size in bytes in the `loadBuddy` call in `studio/js/scene.js`; the loading heart follows the download by that number, because Vercel compresses the file and sends no length.

## The entrance

He is made, wakes up and floats free, about 12 seconds from the whole heart to rest:

1. **Loading:** the heart-shaped curl on his head is drawn in one stroke, following the real download. The whole heart waits for a touch, **Enter with sound** or **Enter without sound**.
1. **Sync** (3.6 s, `sync` in `site.js`): the heart beats softly twice while a pink scan line runs down the screen and a count under it goes up, `SYNCING 0%` to `SYNCED`; then it beats once more, big, and the entrance starts 0.42 s later.
2. **Wireframe:** the scene opens on that same curl, in the same place. A line runs down from it and draws the rest of him as a wireframe.
3. **Life:** curled up in empty space with his eyes closed, he gathers light in his hands. It spreads through him as clay, then colour.
4. **Awake:** the camera moves in and he opens his eyes.
5. **Free:** he opens his arms, the project cards fly out, and the camera circles him once while he floats.
6. **Landing:** everything stops exactly on the first frame of the loop, and his name is made the way he was: a line draws it as a wireframe, shrinks to the pink full stop, and the letters fill from there.
7. **Hello:** he waves to the visitor (`WAVE`, 1.9 s, in `studio/js/scene.js`) before the page counts him as resting.

A click, a tap or a key skips to the end, and so does **Skip** (below). The heart in the header plays it all again from the loading screen, without loading the page again. Visitors who ask for reduced motion or less data get a still picture at once.

The moments live in two places that must agree: `LOOSE`, `WORDS` and `SETTLED` in `site.js`, and the tracks in `shots()` in `studio/js/scene.js`. Each track is a list of `[second, value]` points for the camera, the body or the light. The size of the loading curl (`--w` in `style.css`) is its width in the first picture of the scene; measure it again after changing the first camera point. The picture is drawn in the shape it is framed for, 16:9 on wide screens and 9:16 on tall ones, and covers the window the way a video would (`object-fit` on `#c` in `style.css`); a slow device draws fewer pixels.

## Sound

Browsers keep a page silent until someone touches it; no code can change that. So the whole heart waits: a click anywhere, Enter or the space bar starts the entrance with sound, and **Enter without sound** starts it silently. Where the browser already allows sound, for example on a second visit, the entrance starts by itself, unless the sound was switched off last time. The button in the header is an on/off switch; after a silent entrance it reads **Play with sound** and plays the entrance again. People who ask their device for less motion or less data go straight to the landing page, in silence.

The music is a short battle score in D minor at 150 beats a minute (a beat is 0.4 s, a bar 1.6 s). Before he lets go it runs on his heartbeat: low strings hammer sixteenths, the brass, a timpani roll, a snare roll and a cymbal swell grow, and the violins climb a semitone with each beat. Everything stops for 35 ms, then he lets go on the first beat of the battle: drums, gong and the whole brass section on D, and the horns play the theme over strings galloping in spiccato and big drums. The loop under the landing page carries the same battle on, quieter, for 16 bars.

`python3 studio/sound.py` makes the sound files from recordings of real instruments: string sections (spiccato and tremolo), horns, trombones, tuba, trumpets, timpani, big ethnic drums, tenor drums, bass drum, snare, cymbals, gong, xylophone and glockenspiel. They come from the [Versilian Studios Chamber Orchestra 2 Community Edition](https://github.com/sgossner/VSCO-2-CE), public domain under CC0. The script fetches only the samples it needs into `studio/.samples` (about 1.5 GB, not in this repository) the first time, then reuses them. It needs `numpy`, `scipy`, `soundfile`, git and ffmpeg.

To use your own recordings instead, keep the file names and put each cue at the same place in `media/sound.mp3`:

| Cue | Starts in the file | Plays when | Moments, in seconds from its start |
| --- | --- | --- | --- |
| `draw` | 0 s | the heart is drawn | 0 to 0.95 stroke |
| `beat` | 2 s | the sync is over (the heart's third, big beat) | 0 beat; the entrance starts 0.42 s later |
| `enter` | 5 s | the entrance starts | 0.1 to 0.8 line, 1.12 / 1.52 / 1.92 / 2.32 heartbeats, 2.46 eyes open, 2.765 to 2.8 silence, 2.8 he lets go (bar 1 of the battle), 2.8 to 5.3 camera circles |
| `words` | 16 s | the name appears, 4.4 s into the entrance (bar 2) | 0.1 to 0.68 line, 1.0 full stop, 1.2 to 2.0 letters fill |
| `sync` | 21 s | the heart is whole | 0 and 1.3 soft heartbeats, 0.3 to 3.4 a thin tone climbing with ticks as the count goes up, 3.4 and 3.5 two bright notes (synced); `beat` follows at 3.6 |

`media/ambient.mp3` keeps the entrance's clock: its second *t* is second *t* of the entrance, so bar 1 starts at 2.8 s, and it loops from 0.25 s to 25.85 s (16 bars, 25.6 s). When the entrance plays with sound, the page starts the loop at the point where the entrance is and fades it in from 2.8 s, so the two play the same beats. The same numbers are in `CUES` and `ROUND` in `site.js` and in `studio/sound.py`. Raise `v` in the `fetch` of the sound files after a change (now `v=4`, and `v=5` for `about.mp3`).

## About me

**About me**, in plain words beside **See my work** at the bottom of the landing page, opens it; the home icon in the header (there only while it is open) or Escape closes it, and a link to `#about` opens it after the entrance.

About 12 seconds in all to rest (`PRE` 1.6 s, then `IN` 10.4 s; the windows come in at 10.2 s), 6 seconds home (`BACK`):

1. **Cracks, then bursts** (0 to 1.78 s, `PRE` and then into the fall): startled, he watches the floating cards crack one after another, alternately right and left of him, then burst one after another into shards of glass, each with sparks and a shock bubble (`abCrack`, `abBurst`, `AB_ORDER`); the last bursts in the blast that throws him on his back.
2. **Falling:** he falls back first, past streaks of dust, while the landing words stay behind. Startled, he looks behind him, then swings round and steadies himself, face down with arms and legs spread like a skydiver.
3. **Scan:** a ring of white light opens below him and slows him down. As he sinks through it, every part that has passed turns into a white wireframe mesh, as in the entrance.
4. **The portal closes:** he comes to rest just below it, all mesh, and it closes over him.
5. **And opens again:** the portal opens again in the same place above him, pink now, the colour of the other side; he rises up through it and is made whole again from the head down, into the plum empty space.
6. **Swimming:** he swims with slow breaststrokes, and the windows of his life fly out of him and float round him (below).
7. **Back:** the windows fly back into him, and the same the other way round: down through the pink portal as a mesh, it closes and opens again above him, white, up through it whole again, on up fast while the shards fly back together into the cards around him, and he lands on the first frame of the portrait loop.

Each part starts at once, from wherever the scene is: the fall from any moment of the portrait loop, the way back from any moment of the swimming. **Back** during the fall closes the text at once, and he turns back as soon as he swims. The times live in `IN`, `AWAY`, `BACK`, `BLAST`, `PASS`, `STOP`, `KEND`, the tracks in `setup()` and `AB.scan` in `studio/js/scene.js`, and `TEXT` and `HOME` in `site.js`. Visitors who ask for reduced motion get a still of him swimming.

**The index and the tables:** while he swims, the parts of his life are an index of plain text (`#me .index`, filled by `site.js` from the cards of `#me`): a row for each part with its icon, name, how many things are in it and the first of them, between thin lines. On wide screens the index is a column right of the middle, kept well clear of the right edge and about halfway down, and the camera frames him on the left at the same height (`ASIDE` and `LOWER` in `studio/js/scene.js`); on phones it sits under him, at the bottom, over a dark fade.

- **Hover** a row (or focus it with the keyboard) and it gets a glass bar.
- **Pick** a row and it rises to become the glass title of a table (its icon, name, how many, and a close button), the other rows fade, and what is in it comes in below as plain text, a row at a time: role, where and years; for Skillset see below. Each role and each study starts with the mark of the company or school (from `logos.js`, under the place's name before any comma), a link to its site. On phones, where goes under each role. He looks at the title while it is open. On wide screens the open table sits in the middle of the screen, top to bottom, with the same room above and below, and glides back to the middle when a group of Skillset opens or shuts; taller than that room, it scrolls under its title.
- Each place (company, museum, university, issuer) links to its own site, opening in a new tab; the links are in the cards of `#me`, so the still page has them too.
- **Skillset** is three groups that open and close, one at a time: Skills starts open, and opening Languages or Certifications shuts the group that was open. Every tool of a skill is a mark, named when pointed at or tapped; every certification is its issuer's mark (a link to the issuer, in the issuer's colour) and then its title and date. The marks live in `logos.js` (`window.LOGOS`, name to `{c: colour, v: viewBox, b: SVG body}`): most come from [Simple Icons](https://simpleicons.org) (CC0), a few from Devicon (MIT) and Tabler Icons (MIT), and the brands those sets lack (Resolume, TouchDesigner, Native Instruments, DeepLearning.AI, Stanford, Imperial, Berklee, ABRSM, EF SET, RevoU) are traced from the brand's own site icon. A tool takes its brand colour when pointed at. To add a tool, name it in the skill's list in the card and add its mark to `logos.js` under the same name; a name with no mark shows as a word. The skills cover his LinkedIn skills and certifications, his GitHub (profile skill set and repository languages) and the advanced tools of each field: robotics, computer vision and NLP for AI, AAA pipelines for GameDev, fintech-grade platform work for DevOps, AI research for RnD, show visuals and synthetic data for audio, and the brands a composer works in. The certifications are his full LinkedIn list, newest first. A table taller than the screen scrolls under its title, and opening a group scrolls to it.
- **Close** with the button, a click on empty space or Escape: the title goes back down to its row and the index comes back; a second Escape closes about me.

The scene can still float windows round him and show the ones in front of him as sharp canvases in the page (`studio.windows`, `studio.skin`, `studio.rest`); about me no longer uses them. The cards stay in the page for screen readers, and visitors who get the still picture see them as before: all four at once on wide screens, one at a time on phones.

**Sound:** `media/about.mp3` holds the cues of About me, Contact me and See my work from `studio/sound.py`: `hang` (a sharp crack of glass as each card cracks over a climbing tremble, then a small explosion as each bursts: war drum, bass drum and timpani, a low boom, glass shattering and a high note, alternately right and left, a little under the blast that ends them in `fall`), `fall` (the cards crack and burst, a deep shock, rushing air with the violins falling step by step, uneasy horns as he looks behind, D major as he steadies, a glockenspiel and a cymbal swell into the portal, a quick climb on xylophone as he turns into a mesh, the glockenspiel falling back and a soft low hit as the portal closes, a roll and a swell as it opens again, a hit and a bright D major as he comes out whole, then a soft, far-off space), `home` (the same journey backwards, glass breaking backwards as the shards return, and a bright chord as the cards close), `pick` (a glass tick when a window is grabbed) `fly` (air and a climbing glockenspiel when a part of his life gathers), and Contact me's `rise` (a timpani heartbeat quickening with the pulse, glass ticks as the cards crack, air drawn in and a cymbal swell into the blast, three bars of the battle with the horns climbing as he flies, a rush of air for each card he dodges, swinging from side to side in the barrel rolls, the portal's hit and a bright D major, the far-off space and a soft chord as he is whole again) and `drop` (the pink portal, a falling xylophone, rushing air, the cards rushing back up and a short chord as he lands), `bye` (a radio chirp as he salutes the frequencies before diving home), and See my work's `chest` (the thrusters, a clank and a hiss of steam as it lands, beeps, a hiss and the whir of the doors as it opens with a swell, a tick for each card going in, a pop for each folder and its landing chime, a fanfare for GameDev, a rising note for each skill) and `chestout` (the folders going back, the doors whirring shut and locking, the bits of its dissolving, the cards rushing out, a soft chord). `python3 studio/sound.py about` makes only this file. The battle loop under the page drops back for the blast and sounds far away in the empty space, then comes back on the way home.

## See my work

**See my work**, beside About me at the bottom of the landing page, turns the empty space into an inventory, as in a game, through a sci-fi supply crate in his own look (matte black armour with straps and silver buckles like his suit, pink neon seams like his curl, the orange light of the tag at his belt, a heart on its display): about 12 seconds in (`WIN`), 6 home (`WBACK`), in `wkAt` in `studio/js/scene.js` and `wkFollow` in `site.js`:

- **In** (only the way there is new; the inventory and everything in it are as they always were): the name and the moving skills leave and the camera stands back so that he is seen whole (to 1.2 s). The crate comes down beside him on four thrusters and lands with a ring of light on the floor and a hiss of steam (1.95 s); he floats over to it, its display turns from LOCKED to OPEN, its lid unlocks and slides apart in two halves, and a pink hologram rises out of it (3.5 to 4.25 s); the cards stream into it (4.4 to 5.8 s). The inventory comes in (6.3 s) and the four folders come out one after another, rise, hang a moment and fly to their tabs, each tab flashing in its rarity's colour with a +1 as its folder lands, GameDev last (5.6 to 9.1 s). He floats back to his place while the crate dissolves into a pink wireframe, as he is made in the entrance (9 to 10.8 s), and the items' cards come out round him (11.2 s). On wide screens the crate stands on the floor on the inventory's side; on phones it floats beside his chest, smaller, clear of the inventory.
- **Home:** the inventory goes at once, as it always has; the crate is made again, the folders fly back into it, the lid slides shut and locks with a click, the crate dissolves and the cards burst out of it back to their places, and the camera comes back. Leaving for another part, or asking for home before the last folder lands, takes it all back quickly instead.

There are four bags: **Gurita Bisnis**, **GameDev**, **Research and Development** and **E-Learning** (`work.js`). The inventory sits on the left on wide screens and along the bottom on phones, with a faint floor grid round him; GameDev is open first.

1. **The bags:** each project is an item in the bag's list, with its picture at 4:3, its name and what it is (`meta`), the picture framed in the colour of its rarity: legendary (gold) for a game out on Steam, locked and grey for one still to come, rare (blue) for a business; what I made myself (research and development, e-learning) shows no rarity. GameDev is newest first, by release date (`date`; a game still to come first), Gurita Bisnis is under the name of each kind of business (`group`, in the order `work.js` lists them), and the rest go by name. The rarities in the open bag are listed under the list. The panel is called My Work.
2. **Floating cards:** the open bag's projects float round him as cards, like the cards of the landing page (`bag` in `studio/js/scene.js`): GameDev's games while GameDev is open, the businesses for Gurita Bisnis, and so on. On wide screens none of them floats higher than the top of his hair (`HAIR`). They fly out of the bag's button; opening another bag sends them back into theirs and that bag's fly out. The equipped item's card comes to a spot beside him, on the side of the item's card, for him to touch, and the others dim; it faces the way he looks, turning with him; it is drawn over them, the ones that would cross it fade away, and it stays clear of the item's card on the page: smaller first, then slid towards him where the room is narrow (`bagFit`, `fit` in `studio/js/scene.js`). On phones it only comes forward.
3. **Equip:** pick an item and its card opens; on wide screens he turns towards it and moves over from a little right of the middle of the screen (halfway to the middle of the room the inventory leaves) to the middle of the room between the inventory and the card, the item's floating card comes to him and he touches it (it gives a little and lights up), and he turns and moves back when the card is put away.
4. **The item's card:** wide, as a preview: its rarity, name and maker, picture, chips, what it is, what I did (`about`), places for a business (its map, and each outlet as a link to Google Maps), its link (for a game, the marks of the stores it is sold on, each a link to its page there, from Simple Icons; greyed where it is still coming), and Next for the next item. A game shows its Steam trailer and five of its Steam screenshots, in a strip with an arrow at either end while there are more pictures that way: the trailer plays from Steam's own servers (HLS, as it is where the browser can, through hls.js loaded from jsDelivr where it cannot; where neither works, a link to it on Steam), and the music under the page drops back while it plays. The card stands on the right on wide screens and is a sheet from below on phones.

Q and E (or [ and ]) switch bags, the arrows move between slots and bags, Enter equips, and Escape puts the item away, then leaves; the home icon in the header leaves too, and a link to `#work` opens it after the entrance. Over the still picture, for visitors who get no motion, an item's card opens at once.

How far the camera stands back is in the camera of `frame` in `studio/js/scene.js` (`sb`); where he stands and the point he reaches for are worked out in `room` in `site.js`, and how he glides there is `WK.sx` in `studio/js/scene.js`. The screenshots are `work/steam/<slug>-<n>.webp` (1280 wide) and `-<n>s.webp` (384 wide), taken from each game's store page; the trailer's address is `steam.trailer` in `work.js`.

## Shapes

Nothing is a plain rounded box: panels (the About me cards, the inventory, the item's card, the frequencies, the Arcade's games, a game's card, the toast) have two corners cut, their cut edges drawn in, pink brackets on the other two corners and a short pink mark on the top edge; on phones the sheets along the bottom have both top corners cut. Buttons, tabs, slots, fields, chips and pictures have a small cut at the top right and bottom left, and their focus rings are drawn inside. All of it is the last block of `style.css`; sizes and layout are untouched by it. The panels floating in the scene follow the same shapes: the project cards, About me's windows and Play's signs are drawn with `round` (a box with its top right and bottom left cut) and `marks` (the pink brackets and stroke) in `studio/js/scene.js`, and the still pictures `media/wide.webp` and `media/tall.webp` are drawn from the same scene.

## Sharpness

The scene is drawn at the screen's own pixel density, up to 2, and at most about five million pixels (`fit` in `site.js`); a slow device steps that down by itself (`pace`). The cards' and windows' pictures use the sharpest texture filtering the device has. The still pictures are 2560 × 1440 and 1080 × 1920.

## Skip

While a long animation plays (the sync and the entrance, the way into About me, Contact me, Play or See my work until he rests there, and every way home), a small **Skip** pill sits at the bottom right (`#skip`, `longs` in `site.js`). It jumps to where that animation ends (`skipTo` in `studio/js/scene.js`): he rests there with the part's panel open, or stands on the landing again; its sound stops and the loop under the page goes straight to where it would be.

## Contact me

**Contact me** in the header sends him up through a portal into the empty space of About me (`contact` in `studio/js/scene.js`, `contact` in `site.js`), 12 seconds in all (`CIN`), with its own music (`rise`, then `drop` on the way home):

1. **The pulse** (0 to 3.3 s): the heart-shaped curl on his head turns pink and pulses, slowly and then faster and faster, sending rings out, with a timpani heartbeat. He starts, looks up at it and reaches towards it; the cards shiver and pink cracks run over them, sparks are drawn in to his curl, the camera creeps in, the light sinks, and he crouches.
2. **The blast** (3.3 s): a flash and a shock wave along the ground; the cards are thrown down and away, each throwing off sparks and a shock bubble as in About me; the camera shakes, is thrown back and sees wider.
3. **Up** (3.3 to 8.4 s): he flies straight up, fast (`LAUNCH`, about 10 units a second), a pink glow trailing under him, past streaks of air, through three bars of the battle music, dodging six cards that come at him: steps aside to either side and two barrel rolls.
4. **The portal** (7.5 to 10.2 s): a white portal opens above him, he slows and goes up through it at 8.5 s, a mesh, and it closes below him in the empty space, in the colours of About me.
5. **Whole again** (10.5 to 11.7 s): the pulse dies away and he becomes whole again from the head down, then turns towards the frequencies.
6. **The frequencies:** he is framed whole, as in Play: on wide screens left of the frequencies and clear of the title, on tall ones in the room between the title and the frequencies (`contactBox`, from `ctBoxSet` in `site.js`). The title and the **Frequencies** come in: Instagram, LinkedIn, X, Facebook and Email (with Copy). He says nothing. The frequency under the pointer (or the keys) lights up and its waveform comes alive; he reaches for it and looks at it. A press opens it.
7. **Send a message:** a topic, a name and the message; his eyes follow the typing. **Send** opens the visitor's email app at once with the message, addressed to me, while it folds into a paper plane that he throws off into the space.
8. **Home** (`CBACK`, 6 s): the home icon in the header, Contact me again or Escape (Escape closes the message first). He salutes the frequencies first (`SAL`, 0.8 s, with a radio chirp, `bye`); then a pink portal opens under him, he sinks through it, a mesh again, falls fast past the streaks and is whole again from the head down, while the cards fly back up to their places, and lands among them 4.45 s after the salute. Asked for on his way up, it starts as soon as he is in the space.

Contact me opens from See my work and About me too: See my work closes at once, and About me takes him home first. A link to `#contact` opens it after the entrance. For visitors who get no motion it opens over a still picture of him in the space (`media/wide-contact.webp`, `media/tall-contact.webp`, drawn from the same scene with `studio.contact(true)`). The timings are in `ctAt` (his speed `vUp`, from which `ctUp` is worked out, `ctDown`, the dodges `ctX`, `ctRoll`, `ctSpin`, the cards he dodges `JUNK`), and the portals' heights `Y1` and `Y2` follow from them. The music is `rise()` and `drop()` in `studio/sound.py`, in `media/about.mp3`; if the timings change, change them there too and run `python3 studio/sound.py about`.

## Play

**Play** in the header (gamepad icon) takes him off to the Arcade (`arcade` in `studio/js/scene.js`, `arcade` in `site.js`), 12 seconds (`PIN`), like starting an arcade game: a coin flips out of his hand into the slot under an INSERT COIN sign, which turns to PLAYER 1 (0 to 2 s); SELECT YOUR FIGHTER comes up, a P1 frame closes round him and his name plate slides in, and he cheers (2 to 4.5 s); then, from 4.5 s, sinking lower as 3, 2 and 1 come up big beside him, behind (`COUNT`, at 0.9, 1.6 and 2.3 s), then GO! 3 s later (`GO`): the camera shakes, he springs off the right of the screen leaving streaks of air and pink and violet afterimages of himself, as in a fighting game, and pushing the cards away; the pink empty space of About me and Contact me comes in behind, and while he is off the screen a STAGE 1 · ARCADE banner fills its loading bar; he flies back in from the left, afterimages trailing, READY? flashes over him (10 to 12 s; the banner, READY?, SAVING… and THANKS FOR PLAYING are small signs, not full-screen ones; the fighter select is drawn over him), and he hovers on the left of the screen, beside the three games, which come in at 11.4 s; he and the block of the title and the games are both at the middle of the screen's height. On a tall screen the page tells the scene the room left between the title and the games (`arcadeBox`, from `plBoxSet` in `site.js`), and he is framed whole in the middle of it, however tall the browser leaves the page. The way home (`PBACK`, 6 s): a SAVING… sign with a floppy disk fills its bar, he dashes off to the right, THANKS FOR PLAYING, the space goes, and he comes back in from the left, landing as the cards come back one by one. The home icon, the Play button again or Escape take him home; About me, See my work and Contact me leave the Arcade at once. A link to `#play` opens it after the entrance, and for visitors who get no motion it opens over a still picture of him in the Arcade (`media/wide-arcade.webp`, `media/tall-arcade.webp`, drawn with `studio.arcade(true)`). The timings are in `plAt`, the numbers in `plCount` and the afterimages in `GHOSTS` (how long ago, colour, strength), drawn in `Making`; the sound follows the same times in `_in` in `studio/play_sound.py` (`COUNT`, `GO`).

A game opens over the Arcade on its own canvas, drawn on the floor of See my work (the page's dark grey and its faint grid, scrolling with the play: `grid` in `play/core.js`), while the scene rests behind it: its card (how to play), a count of three, the run, and its result (Play again, Back to Arcade, Share score). P, Escape or the pause button (top right) pause it, and so does leaving the tab; a resize redraws it as it was. On a touch screen a game is played in landscape: full screen and locked there where the browser allows it (Android), and on a phone held upright where it does not (iPhone) the game is drawn turned a quarter round (`.pl-turn` in `style.css`, with the touches turned back in `play/core.js`), so the phone is simply turned to play; leaving the game turns it back. Best scores are kept in the visitor's browser (`km-arcade` in `localStorage`). A game is a module in `play/` with `make(env)`, which returns `start`, `pause`, `resume`, `stop` and `preview` (the still behind its card, and its picture in the Arcade, `play/thumbs/`); `env` and the result it hands back are described at the top of `play/core.js` and in `endGame` in `site.js`.

1. **Sky Dash** (`dash.js`): hold to rise, let go to drift down; the windows of my projects come at him, cracked, and touching one ends the run. Ten pink pulses in a row give a boost: twice the distance, and he smashes through the windows. The result shows the windows he flew past; each opens in See my work.
2. **Wave Rider** (`wave.js`): the melody of *Battle of Nusantara* runs across the screen as a glowing line, high notes high. He keeps a ring on it, and every few seconds on it one part of the band comes in (drums, strings, bass, brass, gamelan); off it for a while, the last one falls away again. The song is six parts played together, each through its own volume. The result is how much of the song he was on it, and the whole song to listen to.
3. **Bug Blaster** (`bugs.js`): he flies right and fires by himself through six waves of bugs (NullPointer, InfiniteLoop, RaceCondition, MemoryLeak that splits, DependencyHell that fires back), then the boss, a MERGE CONFLICT in two halves that split apart. Three lives; power-ups: CI green (spread shot), Docker (a shield) and Cache (twice the fire rate). The result is the build's log.

**Sound:** `media/play.mp3` holds the cues of Play (`PLAY` in `studio/play_sound.py`, `pl-*` in `CUES` in `site.js`): the flight there (the low strings and air rising to GO, a drum, a stab of brass and a bell for each number, the whole band at GO and the rush of air, and bells as he arrives) and back, the count and the go of a game, and each game's hits, misses, power-ups, the boss and winning or losing. `python3 studio/play_sound.py` makes it and the six parts of *Battle of Nusantara* (`media/wave-<part>.mp3`, and `wave-full.mp3`), written for Wave Rider from the same recordings as the rest, and writes the notes the wave follows to `play/songs.json`. The cues load when Play is first wanted, or a few seconds after the entrance when the sound is on; Wave Rider's song loads when the game is opened. The battle loop under the page is silent while a game is open, from its card to its result, and comes back when it closes.

## Change the scene

Edit `studio/js/scene.js` or `studio/js/buddy.js` and reload the page. Each track is a list of `[second, value]` points.

The stills in `media/` are only for visitors who get no motion. After a change that shows in them, draw them again:

```sh
pip install playwright opencv-python-headless && playwright install chromium   # plus ffmpeg
python3 studio/render.py         # both shapes; the portrait still (wide.webp, tall.webp)
python3 studio/about.py          # the still of him swimming (-about.webp)
```

Both scripts still write videos into `media/` as well; the page does not use them, so delete them before a commit. After any change to a file in `media/`, raise `v` in `file()` and in the `fetch` of the sound files in `site.js`, because browsers keep media for a day.

`WORKS` in `studio/js/scene.js` lists the floating cards; their pictures are in `studio/cards/`.

An earlier version with project, about and contact sections, in Indonesian and with a light theme, is in the Git history (`9907d5e`).

## Credits

The avatar comes from [Kokoro.AI](https://github.com/krisnamughni24/kokoro.ai). Typeface: Host Grotesk. The layout is inspired by launch.joinautopilot.com; all pictures and text are original.
