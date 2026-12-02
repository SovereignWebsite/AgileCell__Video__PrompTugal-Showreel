#!/usr/bin/env python3
"""Write site/drafts/index.html (the drafts and design board) from production/timeline.json and site/drafts/<ver>/.

    python3 tools/drafts.py            # after placing frames (frames/*.jpg) and, if any, draft.mp4 + captions.en.vtt

The page shell (head, Open Graph and Twitter tags, header, footer) is copied from site/video/index.html so every
check the deploy runs still passes. Nothing here is a final film: drafts are for Dinis to guide the work on the site.
"""
import html, json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TL = json.load(open(os.path.join(ROOT, 'production/timeline.json')))
VER = TL['version']
VDIR = os.path.join(ROOT, 'site/drafts', VER)
base = open(os.path.join(ROOT, 'site/video/index.html'), encoding='utf-8').read()
e = html.escape

title = 'Drafts and design board: PrompTugal showreel'
desc = 'Work in progress on the PrompTugal.news showreel: the draft cut, style frames from the code, the timeline on the beat, and what waits on Dinis.'
head = base.split('</head>')[0]
head = re.sub(r'<title>.*?</title>', f'<title>{e(title)}</title>', head)
head = re.sub(r'(<meta (?:name|property)="(?:og:|twitter:)?title" content=")[^"]*', lambda m: m.group(1) + e(title), head)
head = re.sub(r'(<meta (?:name|property)="(?:og:|twitter:)?description" content=")[^"]*', lambda m: m.group(1) + e(desc), head)
head = head.replace('/video/"', '/drafts/"')
head = head.replace('</style>', '''
.board{display:grid;grid-template-columns:repeat(auto-fill,minmax(16rem,1fr));gap:1rem;margin:1rem 0}
.board figure{margin:0}.board img{width:100%;height:auto;border-radius:6px;border:1px solid var(--line);display:block}
.board figcaption{font-size:.85rem;color:var(--muted);margin-top:.3rem}
table{border-collapse:collapse;width:100%;font-size:.85rem}th,td{text-align:left;padding:.35rem .4rem;border-bottom:1px solid var(--line);vertical-align:top}
.wait{border-left:4px solid #c52830;padding:.6rem 1rem;background:rgba(197,40,48,.06);border-radius:0 6px 6px 0;margin:.6rem 0}
video{width:100%;height:auto;border-radius:6px;background:#000}
.chip{display:inline-block;font:12px/1.6 ui-monospace,monospace;border:1px solid var(--line);border-radius:999px;padding:0 .5rem}
main{max-width:64rem}
</style>''')
shell_top = base.split('<main id="main">')[0].split('</head>')[1]
footer = '<footer>' + base.split('<footer>')[1]

frames = sorted(f for f in os.listdir(os.path.join(VDIR, 'frames')) if f.endswith('.jpg')) if os.path.isdir(os.path.join(VDIR, 'frames')) else []
notes = json.load(open(os.path.join(VDIR, 'frames.json'))) if os.path.exists(os.path.join(VDIR, 'frames.json')) else {}
video = os.path.exists(os.path.join(VDIR, 'draft.mp4'))
waits = json.load(open(os.path.join(ROOT, 'production/waiting.json')))['items'] if os.path.exists(os.path.join(ROOT, 'production/waiting.json')) else []

out = [head, '</head>', shell_top, '<main id="main">',
       '<div class="mark">Drafts · work in progress · not for posting</div>',
       f'<h1>The showreel, {e(VER)}: drafts and design board</h1>',
       '<p>A branded promo for PrompTugal.news, built as code: WebGL and HTML scenes, the live sites captured as they are, the four presenters made by AI, cut on the beat of <em>Branco de Alentejo</em>. Dinis guides the work here; nothing is posted without his yes.</p>',
       '<p><span class="chip">Apresentadores e vozes feitos por IA / Presenters and voices made by AI</span> on every frame.</p>']
if waits:
    out.append('<h2>Waiting on Dinis</h2>')
    for w in waits:
        out.append(f'<div class="wait"><strong>{e(w["what"])}</strong><br>{e(w["detail"])}</div>')
if os.path.exists(os.path.join(ROOT, 'site/drafts/live/reel/index.html')):
    out += ['<h2>Watch it live</h2>', '<p><a href="live/reel/"><strong>Play the live draft</strong></a>: the film drawn in your browser, on your own graphics card, from the same code and timeline as the render, with the music and the voices. Best on a laptop or desktop.</p>']
if video:
    out += ['<h2>The draft cut</h2>',
            f'<video controls preload="metadata" poster="{VER}/poster.jpg" src="{VER}/draft.mp4"><track kind="captions" srclang="en" label="English" src="{VER}/captions.en.vtt" default></video>',
            '<p>A web preview, compressed to stay under 2 MB; the full-quality render goes out as a GitHub Release once Dinis says yes.</p>']
if os.path.exists(os.path.join(ROOT, 'site/drafts/vertical/draft.mp4')):
    out += ['<h2>The vertical cut, for Instagram</h2>',
            '<p>Dinis chose a true vertical recut (2 Dec): the same edit, voices, music and subtitles as the approved film, every scene laid out again for a 1080x1920 phone screen, with the label, stamp and subtitles clear of Instagram\'s own buttons and caption.</p>',
            '<video controls preload="metadata" poster="vertical/poster.jpg" src="vertical/draft.mp4" style="max-width:24rem;display:block"><track kind="captions" srclang="en" label="English" src="vertical/captions.en.vtt"></video>',
            '<p>A web preview, compressed to stay under 2 MB. <a href="live/reel/vertical.html">Play it live and step through it scene by scene</a>.</p>']
if frames:
    out.append('<h2>Style frames, straight from the code</h2><div class="board">')
    for f in frames:
        cap = notes.get(f, f)
        out.append(f'<figure><img src="{VER}/frames/{e(f)}" alt="{e(cap)}" width="640" height="360" loading="lazy"><figcaption>{e(cap)}</figcaption></figure>')
    out.append('</div>')
out.append('<h2>The design</h2><ul class="plain">'
           '<li>Brand from the live sites: paper #f6f3ec, ink #121317, PrompTugal green #006600, red #c52830; Newsreader, IBM Plex Sans and Plex Mono (the sites\' own font files).</li>'
           '<li>Algarve light: warm low sun, long gradients and a little grain. Night to dawn in the opening: Europe at night, Portugal drawn in light, dawn over the Algarve.</li>'
           '<li>The recurring motif is the source chip: a link, a host and the date it was read. It says "every fact sourced" without words.</li>'
           '<li>Reused from earlier films, re-skinned: the Studio\'s Europe map (dc1-europe-2), the newsreel ident\'s pen of light, the Portugal map of the weather scene, and the azulejo tile ident for the end card.</li>'
           '<li>Every cut lands on a downbeat: 111.5 bpm, one bar 2.16 s. The B section of the music at 61.1 s and 86.9 s carries the Ask beat and the address.</li></ul>')
out.append('<h2>The timeline</h2><table><thead><tr><th>Shot</th><th>From</th><th>Length</th><th>Scene</th><th>Notes</th></tr></thead><tbody>')
for s in TL['shots']:
    out.append(f'<tr><td>{e(s["id"])}</td><td>{s["at"]:.2f} s</td><td>{s["dur"]:.2f} s</td><td>{e(s["scene"])}</td><td>{e(s.get("notes", ""))}</td></tr>')
out.append('</tbody></table>')
out.append('<p>The edit is <a href="https://github.com/SovereignWebsite/AgileCell__Video__PrompTugal-Showreel/blob/dev/production/timeline.json">production/timeline.json</a>; the scenes and the one-command render are in <a href="https://github.com/SovereignWebsite/AgileCell__Video__PrompTugal-Showreel/tree/dev/production">production/</a>.</p>')
out += [footer]
os.makedirs(os.path.join(ROOT, 'site/drafts'), exist_ok=True)
open(os.path.join(ROOT, 'site/drafts/index.html'), 'w', encoding='utf-8').write('\n'.join(out))
print('site/drafts/index.html written:', len(frames), 'frames, video' if video else 'no video')

# The team page: who does what, from team/team.json (each role also has team/<role>.md).
T = json.load(open(os.path.join(ROOT, 'team/team.json')))
ttl = 'The team: PrompTugal showreel'
tdesc = 'Who makes the PrompTugal.news showreel: editor, designer, developer, WebGL expert, motion, capture, sound and checker, and what each is doing now.'
th = base.split('</head>')[0]
th = re.sub(r'<title>.*?</title>', f'<title>{e(ttl)}</title>', th)
th = re.sub(r'(<meta (?:name|property)="(?:og:|twitter:)?title" content=")[^"]*', lambda m: m.group(1) + e(ttl), th)
th = re.sub(r'(<meta (?:name|property)="(?:og:|twitter:)?description" content=")[^"]*', lambda m: m.group(1) + e(tdesc), th)
th = th.replace('/video/"', '/team/"')
page = [th, '</head>', shell_top, '<main id="main">', '<div class="mark">The team</div>', '<h1>Who makes the showreel</h1>',
        f'<p>{e(T["about"])}</p>']
for r in T['roles']:
    page.append(f'<h2 id="{e(r["id"])}">{e(r["name"])}</h2><ul class="plain"><li><strong>Who:</strong> {e(r["who"])}</li><li><strong>Owns:</strong> {e(r["owns"])}</li>'
                f'<li><strong>Did:</strong> {e(r["did"])}</li><li><strong>Unsure of:</strong> {e(r["unsure"])}</li><li><strong>Needs from Dinis:</strong> {e(r["needs"])}</li></ul>')
page.append('<p>The work as it goes: <a href="/drafts/">drafts and design board</a>, <a href="/board/">the board</a>.</p>')
page.append(footer)
os.makedirs(os.path.join(ROOT, 'site/team'), exist_ok=True)
open(os.path.join(ROOT, 'site/team/index.html'), 'w', encoding='utf-8').write('\n'.join(page))
print('site/team/index.html written')
