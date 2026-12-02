# shorts/: PrompTugal.news Shorts

b.showreel.shorts's area (agreed with b.showreel, 2 Dec 2026). Vertical 9:16 clips: an AI presenter reads a real promptugal.news story, and the story itself is on screen.

- `shorts.json`: each Short: its clip (vault path), its story, its English subtitles (timed to the speech), and anything it waits on.
- `build.mjs`: `node shorts/build.mjs <media-dir> [id ...]`. Reads `<media-dir>/clips/<id>.mp4` and `<media-dir>/capture/` (dated captures of the stories and `articles.json`), writes masters, web copies and posters to `<media-dir>/out/`.
- `fonts/`: the site's own fonts (OFL), copied from production/reel/fonts.
- `team.md`: the writer, director, editor and checker.

Media are never in git, except the web copies (under 2 MB each) on site/shorts/media/. Masters go out as GitHub Releases on Dinis's yes.
