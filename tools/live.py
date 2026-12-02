#!/usr/bin/env python3
"""Build the live draft: site/drafts/live/ plays the showreel in the viewer's browser, on their GPU, from the same
scenes and timeline the render uses. Media are web copies, each under 2 MB (the repository's limit):
clips as small silent MP4s (their frames are read in step with the film), captures as JPEGs, the soundtrack as the
render's own mix (node production/render.mjs <out.m4a> --audio-only), whose clock drives the picture.

    python3 tools/live.py          # needs /home/user/media (the working media) and ffmpeg

The film's master is still the frame-exact render; this page is for watching the draft quickly.
"""
import glob, html, json, os, re, shutil, subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P, OUT, MEDIA = os.path.join(ROOT, 'production'), os.path.join(ROOT, 'site/drafts/live'), '/home/user/media'
LIMIT = 1_900_000
run = lambda *a: subprocess.run(a, check=True, capture_output=True)

shutil.rmtree(os.path.join(OUT, 'reel'), ignore_errors=True)
shutil.copytree(os.path.join(P, 'reel'), os.path.join(OUT, 'reel'))
os.makedirs(os.path.join(OUT, 'music'), exist_ok=True)
for f in glob.glob(os.path.join(P, 'music/*.json')): shutil.copy(f, os.path.join(OUT, 'music', os.path.basename(f)))
TL = json.load(open(os.path.join(P, 'timeline.json')))
json.dump(TL, open(os.path.join(OUT, 'timeline.json'), 'w'), ensure_ascii=False)
for f in glob.glob(os.path.join(P, 'data-*.json')): shutil.copy(f, OUT)  # data the scenes read (the weather snapshot): it was missing, so s05 threw in the live player
if os.path.exists(os.path.join(P, 'timeline-vertical.json')):  # the vertical cut for Instagram: same edit, 1080x1920
    shutil.copy(os.path.join(P, 'timeline-vertical.json'), os.path.join(OUT, 'timeline-vertical.json'))

# clips: every clip the timeline names, as the frames the render uses (cropped 32 px, 1280x720), silent, small
clips = set()
def walk(o):
    if isinstance(o, dict): [walk(v) for v in o.values()]
    elif isinstance(o, list): [walk(v) for v in o]
    elif isinstance(o, str) and o.startswith('media/clips/'): clips.add(o.split('/')[2].split('.')[0])
walk(TL)  # shots and voices: a line heard only over a website shot still needs its clip for the presenter window
cdir = os.path.join(OUT, 'media/clips'); shutil.rmtree(cdir, ignore_errors=True); os.makedirs(cdir, exist_ok=True)
for c in sorted(clips):
    out = os.path.join(cdir, c + '.mp4')
    for crf in (27, 30, 33, 36):  # the clip as sharp as fits under the limit
        run('ffmpeg', '-v', 'error', '-y', '-framerate', '24', '-i', f'{MEDIA}/clips/{c}/%05d.jpg', '-c:v', 'libx264', '-crf', str(crf), '-preset', 'slow',
            '-g', '12', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', out)
        if os.path.getsize(out) < LIMIT: break
    assert os.path.getsize(out) < LIMIT, out

# captures: the JSON records, and a JPEG for every PNG a scene may read
kdir = os.path.join(OUT, 'media/capture'); os.makedirs(kdir, exist_ok=True)
for f in glob.glob(f'{MEDIA}/capture/*.json'): shutil.copy(f, kdir)
for f in glob.glob(f'{MEDIA}/capture/*.png'):
    out = os.path.join(kdir, os.path.basename(f)[:-4] + '.jpg')
    if os.path.basename(f).startswith('viz-'):  # 2x captures: half size is plenty on screen, and a phone has the memory for it (showcase scales by naturalWidth)
        run('ffmpeg', '-v', 'error', '-y', '-i', f, '-vf', 'scale=1920:-1', '-q:v', '4', out); continue
    for q in (4, 6, 8, 11, 15):
        run('ffmpeg', '-v', 'error', '-y', '-i', f, '-q:v', str(q), out)
        if os.path.getsize(out) < LIMIT: break
    else:
        run('ffmpeg', '-v', 'error', '-y', '-i', f, '-vf', 'scale=1440:-1', '-q:v', '10', out)
run('ffmpeg', '-v', 'error', '-y', '-i', f'{MEDIA}/capture/ask.mp4', '-c:v', 'libx264', '-crf', '28', '-g', '15', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', os.path.join(kdir, 'ask.mp4'))
shutil.copy(os.path.join(MEDIA, 'renders/mix.m4a'), os.path.join(OUT, 'media/mix.m4a'))

# the page: the reel's own page, marked live, with a full head (Open Graph and Twitter tags) and a play button
base = open(os.path.join(ROOT, 'site/video/index.html'), encoding='utf-8').read()
title, desc = 'Live draft and review: PrompTugal showreel', 'The PrompTugal.news showreel draft, playing live in your browser from the same code as the render. Presenters and voices made by AI.'
head = base.split('<style>')[0]
head = re.sub(r'<title>.*?</title>', f'<title>{html.escape(title)}</title>', head)
head = re.sub(r'(<meta (?:name|property)="(?:og:|twitter:)?title" content=")[^"]*', lambda m: m.group(1) + html.escape(title), head)
head = re.sub(r'(<meta (?:name|property)="(?:og:|twitter:)?description" content=")[^"]*', lambda m: m.group(1) + html.escape(desc), head)
head = head.replace('/video/"', '/drafts/live/reel/"').replace('<html lang="en-GB">', '<html lang="en-GB" data-live="1">')
head = head.replace('<meta name="viewport" content="width=device-width, initial-scale=1">', '<meta name="viewport" content="width=device-width, initial-scale=1">')
page = head + '''<link rel="stylesheet" href="brand.css">
<link rel="stylesheet" href="reel.css">
<style>
html,body{background:#121317;color:#f6f3ec;font-family:'IBM Plex Sans',Arial,sans-serif}
body{display:flex;flex-direction:column;align-items:center;min-height:100vh;overflow:auto}
.wrap{position:relative;contain:strict;isolation:isolate;transform:translateZ(0);width:min(100vw,177.78vh - 120px);aspect-ratio:16/9;margin-top:8px}
.wrap>#stage{position:absolute;left:0;top:0;transform-origin:0 0}
.bar{position:relative;z-index:2;transform:translateZ(0);display:flex;gap:16px;align-items:center;width:min(100vw,177.78vh - 120px);padding:12px 16px;box-sizing:border-box}
.bar button{font:600 18px/1 'IBM Plex Sans',Arial,sans-serif;padding:12px 22px;border-radius:8px;border:0;background:#006600;color:#fff;cursor:pointer;min-width:120px}
.bar button:disabled{background:#44453f;cursor:wait}
.track{flex:1;height:14px;cursor:pointer;contain:strict;background:#2c2d29;border-radius:3px;overflow:hidden}.track div{height:100%;width:100%;transform-origin:0 50%;transform:scaleX(0);background:#f3b648;will-change:transform}
.bar button.ghost{background:transparent;border:1px solid #66685f;color:#f6f3ec;min-width:0}.bar button.ghost[aria-pressed=true]{background:#f3b648;color:#121317;border-color:#f3b648}
.clock{font:15px/1.4 'IBM Plex Mono',monospace;color:#f6f3ec;margin:8px 0 0;width:min(100vw,177.78vh - 120px);padding:0 16px;box-sizing:border-box}
.shots{display:flex;flex-wrap:wrap;gap:6px;padding:10px 16px;width:min(100vw,177.78vh - 120px);box-sizing:border-box}
.shots button{font:14px/1.2 'IBM Plex Mono',monospace;padding:7px 10px;border-radius:6px;border:1px solid #44453f;background:#1b1c21;color:#ecebe6;cursor:pointer}
.shots button[aria-current=true]{background:#006600;border-color:#006600;color:#fff}
.note{font-size:14px;color:#b4b6ad;padding:0 16px 24px;width:min(100vw,177.78vh - 120px);box-sizing:border-box}
.note a{color:#f3b648}
</style>
</head>
<body>
<main id="main" style="display:contents">
<h1 style="position:absolute;left:-9999px">PrompTugal.news showreel, live draft</h1>
<div class="bar"><button type="button" data-act="play" aria-pressed="false" disabled>Loading…</button><button type="button" data-act="loop" aria-pressed="false" class="ghost">Loop scene</button><div class="track" data-role="track" title="Click or drag to move through the film"><div data-role="progress"></div></div></div>
<p class="clock" data-role="clock" aria-live="off"></p>
<div class="wrap" data-wrap>
<div id="stage" data-reel>
  <div id="shots"></div>
  <div id="overlay">
    <div class="ai-label" data-role="label"><span lang="pt-PT">Apresentadores e vozes feitos por IA</span><span>Presenters and voices made by AI</span></div>
    <div class="stamp" data-role="stamp" hidden></div>
    <div class="subs" data-role="subs" hidden><span data-role="sub-en"></span></div>
  </div>
</div>
</div>
<audio data-mix preload="auto" src="../media/mix.m4a"></audio>
<nav class="shots" aria-label="Scenes" data-role="shots"></nav>
<p class="note"><strong>Keys:</strong> Mouse: click or drag the bar to scrub; the wheel over the picture steps a frame (Shift: a second). Space play or pause · ← → one second (Shift: one frame; , . one frame) · ↑ ↓ or [ ] previous or next scene · R back to the start of the scene · L loop the scene · Home, End. The address keeps the time (#t=), so a link can point at a moment.</p>
<p class="note">A draft, not for posting. Drawn live by your browser from the film's own code (WebGL and HTML); the presenters and their voices are made by AI; the website shots are captures of the live sites, dated on screen. Space plays and pauses. <a href="/drafts/">Back to the drafts</a>.</p>
</main>
<script>
// fit the 1920x1080 stage to the window
const fit = () => { const w = document.querySelector('[data-wrap]').clientWidth; document.getElementById('stage').style.transform = `scale(${w / 1920})`; };
addEventListener('resize', fit); fit();
</script>
<script type="module" src="reel.js"></script>
<script type="module">
// enable Play once the first frame is drawn and the soundtrack can play through
const btn = document.querySelector('[data-act=play]'), au = document.querySelector('audio[data-mix]');
const t0 = Date.now(); // iOS Safari loads no sound before a tap, so after 2 s the drawn picture is enough: the tap loads the sound
const ready = () => document.querySelector('[data-reel]').dataset.ready === '1' && (au.readyState >= 3 || Date.now() - t0 > 2000);
const poll = setInterval(() => { if (ready()) { clearInterval(poll); btn.disabled = false; btn.textContent = 'Play'; } }, 200);
</script>
</body>
</html>
'''
open(os.path.join(OUT, 'reel/index.html'), 'w', encoding='utf-8').write(page)
# the vertical cut: the same player, the tall timeline (reel.js reads window.REEL_TIMELINE), a 9:16 picture
vpage = page.replace('<script type="module" src="reel.js"></script>', '<script>window.REEL_TIMELINE = "timeline-vertical.json";</script>\n<script type="module" src="reel.js"></script>')
vpage = vpage.replace('.wrap{position:relative;contain:strict;isolation:isolate;transform:translateZ(0);width:min(100vw,177.78vh - 120px);aspect-ratio:16/9;', '.wrap{position:relative;contain:strict;isolation:isolate;transform:translateZ(0);width:min(100vw,(100vh - 140px) * 0.5625);aspect-ratio:9/16;')
vpage = vpage.replace("style.transform = `scale(${w / 1920})`", "style.transform = `scale(${w / 1080})`")
vpage = vpage.replace(html.escape(title), html.escape('Live draft, vertical cut: PrompTugal showreel')).replace('/drafts/live/reel/"', '/drafts/live/reel/vertical.html"')
assert 'REEL_TIMELINE' in vpage and 'w / 1080' in vpage and 'aspect-ratio:9/16' in vpage
open(os.path.join(OUT, 'reel/vertical.html'), 'w', encoding='utf-8').write(vpage)
for f in glob.glob(os.path.join(OUT, 'reel/fonts/README.md')): pass
big = [f for f in glob.glob(OUT + '/**/*', recursive=True) if os.path.isfile(f) and os.path.getsize(f) >= 2_000_000]
total = sum(os.path.getsize(f) for f in glob.glob(OUT + '/**/*', recursive=True) if os.path.isfile(f))
print(f'site/drafts/live: {total / 1e6:.1f} MB, {len(clips)} clips; files over 2 MB: {big}')
