# The production: the showreel as code

- `timeline.json`: the edit. Shots, times (every cut on a downbeat of the music), scenes and their parameters, the subtitles, the voice placements and the music level. A change to the film is a change to this file.
- `reel/`: the compositor page (`index.html`, `reel.js`) and the scenes (`scenes/*.js`), in the Studio's scene contract (see `SCENES.md`).
- `render.mjs`: one command, timeline to MP4. `node production/render.mjs` (full), `--draft`, `--from/--to`, `--stills t1,t2` for review frames.
- `capture/capture.mjs`: Playwright captures of the live PrompTugal sites (dated, with their URLs).
- `checks/`: the checker's fact checks against the live pages.
- `music/branco-beats.json`: the music's beat grid (Suno's analysis).
- `media/` is a link to the working media (captures, clips, renders). It is never in git: media live in the vault, and the final films go out as GitHub Releases (RELEASES.md).
