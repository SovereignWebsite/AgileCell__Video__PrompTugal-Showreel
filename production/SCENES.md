# Scene smiths: the brief every scene builder works from

The film is a 90 s branded promo for **PrompTugal.news**: an advert for the site, cut to the music. Dinis Cruz (the owner)
asked for it to be "well designed ... a lot of montages ... show the website in action ... almost basically an advert",
with WebGL and HTML animation, and for the earlier productions' best pieces to be reused: the newsreel ident, the map of
Portugal from the weather scene, and the Europe map (PrompTugal also covers sovereignty across Europe).

## How the reel works

- `production/timeline.json` is the edit: 20 shots, each with `at`, `dur`, `scene`, `params`. Every cut is on a
  downbeat of the music (111.5 bpm, 4/4, one bar = 2.157 s). `music/branco-beats.json` has the beats in film seconds.
- `production/reel/index.html` + `reel.js` composite the shots at 1920x1080. **Read reel.js and scenes/clip.js first**:
  clip.js is the reference scene.
- Scene contract (`reel/scenes/<scene>.js`):
  ```js
  export const meta = { id, title };
  export async function create(ctx) -> { render(t, d), dispose() }
  // ctx: root (div 1920x1080, the shot's own), canvas() (new full-frame canvas in root), THREE (three.js r187),
  //      params, shot, film (the timeline), beats ({downbeats, beats} in FILM seconds: local = film - shot.at),
  //      img(path) (cached, decoded Image; paths relative to reel/, so media is '../media/...'), json(path), W, H, seed
  ```
  `render(t, d)` draws the frame at t seconds into the shot (t can be slightly < 0 or > d during a transition: clamp).
  **Deterministic**: the same t gives the same frame. No Math.random, Date, performance.now, CSS animations or
  transitions, requestAnimationFrame loops or video elements. Use `lib/kit.js` (ease, keys, prng(seed), beat()).
  It may return a promise (to await an image). DOM, CSS, Canvas 2D and WebGL (THREE) are all fine; each WebGL scene
  makes at most one renderer and disposes it in dispose().
- The overlay (the AI label top left, subtitles bottom centre, the capture stamp top right) is drawn by reel.js.
  **Keep clear**: the top-left 560x150 px (label), the top-right 700x110 px when the shot has `stamp`, and the bottom
  band from y 900 (subtitles). Title-safe margin is 96 px left and right.
- Look at your frames: `node production/render.mjs /home/user/media/stills/<you> --stills 18,19.5,21` writes PNGs at those
  film times (about 10 s per call). Open them with the Read tool. **Do at least three rounds of look, critique, fix.**
  A short moving check: `node production/render.mjs /home/user/media/renders/<you>.mp4 --from 17.8 --to 24.4 --draft --silent`.

## Brand (from the live sites, `reel/brand.css`)

paper #f6f3ec, panel #fffdf8, ink #121317, muted #666860, rule #d8d4cb, **green #006600**, **red #c52830**, sea #e6eef2,
land #ece7da; weather warning colours green #3a8f3a, yellow #f2c200, orange #ec7a00, red #d0202a. Film-only light:
sun #f3b648, ochre #d98e3a, atlantic #0f3b4c, dusk #3b2a4a. Type: **Newsreader** (serif, headlines, the wordmark),
**IBM Plex Sans** (UI, labels), **IBM Plex Mono** (sources, URLs, times). The wordmark is set "PrompTugal.news" in
Newsreader; the site writes ".news" in the same colour, so use ink (or paper on dark) with the dot in green.
The recurring motif is the **source chip**: a mono pill with a small link mark, the page's host and path, and
"read 2 Dec 2026". It says "every fact sourced" without words.
Motion language: confident, editorial, warm. Ease out (outExpo/outCubic) on entrances, hits on downbeats, small
anticipations on the beat before. Algarve light: warm low sun, long soft gradients, a little grain. No neon, no cyan
sci-fi; the earlier Studio scenes were navy and teal, ours are paper, ink, green and sun.

## Truth rules (non-negotiable)

- Only facts that are on the live pages (production/checks/facts-2026-12-02.json and the capture records in
  /home/user/media/capture/<id>.json). Never invent a number, a quote, a customer or a value.
- A captured page is shown as itself (it may be framed, tilted, zoomed, scrolled, highlighted), never redrawn or edited.
- The weather map shows the 17 places and their names, **never values** (no temperatures or warnings), so nothing reads as
  today's forecast.
- Maps are illustrations; no "illustrative" tag is needed when nothing on them is a claim. Don't put quotes or numbers
  from the earlier films on them.
- Plain British English, no em dashes. Don't name a private person.

## Media (never in git)

- Captures: /home/user/media/capture/ (`<id>.full.png`, `<id>.viewport.png`, `<id>.json` with url, captured_at,
  highlights[] boxes in page coordinates; ask/frames/%05d.png for the typing; sisters: `sister-<name>.viewport.png`).
  From reel/ the path is `../media/capture/...`.
- Clips: /home/user/media/clips/<reel-id>/%05d.jpg (1280x720, 24 fps) and .wav.
- Earlier scenes to adapt (Apache-2.0, keep a "from" line in your file's header):
  /home/user/ref/Site__Agent__Studio/site/productions/lab/<id>/scene.js (newsreel-ident-a/b/c, newsreel-weather-pt with
  data.js, dc1-europe-2). Their frames: /home/user/media/scout/*.png. Copy what you need into reel/lib/ or your scene.
- Geography: reel/lib/geo.json (Portugal and Spain outlines from ptmap 1.0.2, the 17 Algarve places with lon/lat).

## Your lane

Write only your own files in `production/reel/scenes/` (and `production/reel/lib/<yourscene>-*.js` if needed). Do not
edit reel.js, render.mjs, timeline.json, brand.css or another smith's scene; if you need a change there, say so in your
report. Do not commit or push. When done, report: files, what each scene does, the stills you checked (paths), anything
you could not do, and any request to the editor (b.showreel).

## v0.4: the constant backdrop and transitions (Dinis, after v0.3)

- reel.js now draws ONE persistent WebGL backdrop under every shot except the ident (s01) and the end card (s20): warm
  paper with slow, drifting Algarve light and faint contour lines. **Scenes must not paint a full-frame background any
  more**: leave the shot's root transparent and float your elements (cards, maps, text) over the backdrop. Soft shadows
  under floating cards are good.
- Every shot now enters with `in: {kind: 'glide', d: 0.5}`: for the first 0.5 s the incoming shot fades and lifts in
  while the outgoing one fades out above the same backdrop. Design your first 0.5 s and your last 0.3 s for that:
  elements already placed (no blank first frame), calm.
- No flashes at all (Dinis: "every now and then a little bit of flickering"), no jitter: motion only on smooth eased
  curves, no per-beat shakes, no pops of more than a few px; cuts inside a shot become slides or dissolves of 0.3 s or more.
