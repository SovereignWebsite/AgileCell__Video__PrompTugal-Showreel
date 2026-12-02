#!/usr/bin/env python3
"""Build production/timeline-vertical.json: the approved edit (production/timeline.json) at 1080x1920 for Instagram.

    python3 tools/vertical.py

Same shots, same cuts, same voices, music and subtitles: only the frame and the layout change. Every difference lives in
production/vertical.json ({"top": {...}, "shots": {"<shot id>": {...}}}), merged key by key over the edit, so the
vertical film can never drift from the one Dinis approved. Scenes read ctx.portrait and lay themselves out for the tall frame.
"""
import json, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = os.path.join(ROOT, 'production')
tl, ov = json.load(open(os.path.join(P, 'timeline.json'))), json.load(open(os.path.join(P, 'vertical.json')))
def merge(a, b):
    for k, v in b.items():
        if v is None: a.pop(k, None)
        elif isinstance(v, dict) and isinstance(a.get(k), dict): merge(a[k], v)
        else: a[k] = v
    return a
merge(tl, ov.get('top', {}))
ids = {s['id'] for s in tl['shots']}
for sid, o in ov.get('shots', {}).items():
    assert sid in ids, f'vertical.json names a shot not in the edit: {sid}'
    merge(next(s for s in tl['shots'] if s['id'] == sid), o)
tl['derived_from'] = f"production/timeline.json {tl['version']} + production/vertical.json (tools/vertical.py)"
json.dump(tl, open(os.path.join(P, 'timeline-vertical.json'), 'w'), indent=1, ensure_ascii=False)
print('production/timeline-vertical.json:', tl['size'], len(tl['shots']), 'shots,', tl['duration'], 's')
