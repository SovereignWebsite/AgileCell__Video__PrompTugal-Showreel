"""Word timings for the Portuguese karaoke line: the script's own words (the vault item.json speech.text, exactly as
approved) given the times Whisper hears them at. No paid service: faster-whisper 'small' runs here, on the clip's sound.
   python3 shorts/words.py <clip.mp4> <item.json> <out.json>
Whisper's spelling is never shown; it only lends its timings. A script word Whisper missed gets its time by
interpolation between its neighbours."""
import json, re, subprocess, sys, difflib, unicodedata, numpy as np
from faster_whisper import WhisperModel
clip, item, out = sys.argv[1:4]
text = json.load(open(item))['speech']['text']
script = text.split()
norm = lambda w: re.sub(r'[^a-z0-9]', '', unicodedata.normalize('NFKD', w.lower()).encode('ascii', 'ignore').decode())
pcm = subprocess.run(['ffmpeg', '-v', 'error', '-i', clip, '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], capture_output=True).stdout
audio = np.frombuffer(pcm, np.int16).astype(np.float32) / 32768
segs, _ = WhisperModel('small', device='cpu', compute_type='int8').transcribe(audio, language='pt', word_timestamps=True, beam_size=5,
                                                                           initial_prompt=text)
heard = [(w.start, w.end, w.word.strip()) for s in segs for w in s.words]
a, b = [norm(w) for w in script], [norm(h[2]) for h in heard]
times = [None] * len(script)
for tag, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
    if tag == 'equal' or (tag == 'replace' and i2 - i1 == j2 - j1):
        for k in range(i2 - i1): times[i1 + k] = [round(heard[j1 + k][0], 2), round(heard[j1 + k][1], 2)]
known = [i for i, t in enumerate(times) if t]
for i, t in enumerate(times):
    if t: continue
    lo = max([k for k in known if k < i], default=None); hi = min([k for k in known if k > i], default=None)
    s0 = times[lo][1] if lo is not None else 0.0; s1 = times[hi][0] if hi is not None else s0 + 0.4
    n = (hi if hi is not None else i + 1) - (lo if lo is not None else -1)
    k = i - (lo if lo is not None else -1); times[i] = [round(s0 + (s1 - s0) * (k - 1) / n, 2), round(s0 + (s1 - s0) * k / n, 2)]
json.dump({'text': text, 'words': [[w, *t] for w, t in zip(script, times)], 'matched': len(known), 'of': len(script)},
          open(out, 'w'), ensure_ascii=False, indent=0)
print(out, f'{len(known)}/{len(script)} words timed by ear')
