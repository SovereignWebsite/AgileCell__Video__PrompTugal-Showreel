# Chronicle

The cell's story: decisions, reviews and versions, with dates and who decided. A case study is written from this.

## 2 Dec 2026

- About 00:55 UTC. Dinis asked b.maestro for "the actual proper show reel ... a proper studio, like the Sovereign Website Studio setup ... running a little bit with WebGL kind of also activities and animations". b.maestro started b.showreel as keeper of this cell.
- Inputs fixed: the script (Site__Agent__Maestro c43a7f7), the assembly brief (Site__Platform__Higgsfield 417d716), the music Dinis chose (Branco de Alentejo, Suno d517449d).
- Decision (b.showreel): 16:9 first; the 9:16 cut waits for Dinis's yes. The film is built as code: HTML and WebGL scenes rendered frame by frame, a timeline.json, ffmpeg. Working media in the vault, never in git.
- Waiting on Dinis: one Suno download credit to fetch the music file (13 left on the account). No paid generation is asked for without his yes.
- About 01:00 UTC. Dinis (via b.maestro): the team has named roles he can talk to: editor, designer, developer, WebGL expert, motion, capture, sound, checker (team/, /team/).
- Dinis: the film is "almost basically an advert" for PrompTugal.news: branded, WebGL, montage, the website in action; reuse the earlier films (the newsreel ident, the Portugal weather map, the Europe map). Done: the Studio's dc1-europe-2, newsreel-ident-a/c and newsreel-weather-pt re-skinned in the brand.
- Dinis: the music comes from SoundCloud, not a Suno download credit (via higgsfield-portfolio.b, who is getting its link). The beat grid comes from Suno's free analysis.
- Dinis (via higgsfield-portfolio.b): one clip per script line replaces the first clips; the cutaways are dropped. Dinis, here: "can you not use the dancing videos" ... "and music playing" (the dancer and the accordion player). Done: no dancer, couple or accordion in the cut.
- Dinis on lines F and G (via higgsfield-portfolio.b): "we are doing some fixes on the site", so both stay as scripted, and are re-checked against the live site before release. Dinis, here: the Ask page "needs fixing since it talks about the WebSummit"; passed to b.maestro for the site's keeper.
- Fix (developer): from shot 10 on, the shots covered the AI label and subtitles; fixed before any draft left the cell.
- About 01:30 UTC. Dinis: "no 9:16 for now, English subtitles only". The 9:16 card is dropped; subtitles stay English, burned in, with a separate .vtt.
- About 01:40 UTC. Dinis shared the music file (Branco de Alentejo, 191.2 s). The sound edit: the track to the downbeat at 76.12 s, then its own last bars, so its final hit lands on the last downbeat (80.43 s). Mix about -14.7 LUFS, true peak -0.1 dBFS.
- Dinis: "let's remove the newsletter reference for now". Done: line G, its harvester shot and the newsletter page are out; the cut closes up by four bars to 81.4 s, and the finale now opens on the music's B section. Line F moved 0.85 s earlier so the harvester's voice ends before the farmer's face appears.
- About 01:50 UTC. Dinis: build the live browser version ("it is just the WebGL that needs rendering and I can do that on my browser"). Done: /drafts/live/reel/ plays the film from the same scenes and timeline on the viewer's GPU; web copies of the media under 2 MB each (24.6 MB in all, in git as site files); the soundtrack is the render's own mix and its clock drives the picture.
- About 01:50 UTC. design.b reviewed the v0.1 board (Site__Agent__Design 580bf36). Done for v0.2: the AI label at 34 px on a solid dark box on every frame (end card included), capture stamps on the front-page and sister-site shots, a solid lower third with a 27 px second line; the title inside the first 3 s is with the WebGL smith.
- About 02:05 UTC. Dinis on v0.1: "really cool ... the music works really well ... the fading and going up and down". His notes, all done in v0.2: (1) "never lose the presenter when he's speaking": a framed presenter window, lips in sync, over every website shot; (2) line I ("os apresentadores e as vozes foram feitos por IA") removed: it sounds Brazilian and the label already says it (the label stays on every frame); the cut is 77.1 s; (3) a scene-by-scene review player on the live page with keyboard controls. He likes the closing collage of the four; he wonders about the actors waving (a paid Higgsfield clip: quote asked, nothing spent).
- Checker on v0.1 (production/checks/draft-v0.1-2026-12-02.json): failed on sound (the music rose under line H2; one full-scale peak). Fixed: music held at -15 dB under H1 and H2, limiter at -1.5 dBFS.
