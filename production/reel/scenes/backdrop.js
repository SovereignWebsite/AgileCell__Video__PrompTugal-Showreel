// A shot that is only the film's backdrop: the presenter window (reel.js) carries it, e.g. the welcome.
// Portrait (the vertical cut) only, mode 'welcome': the doorway plays in the big presenter window at the top, and the
// tall space below it names the four who wave you in, one card per beat (their names as the film's window tags give them).
import { clamp, smooth, outCubic } from '../lib/kit.js';
export const meta = { id: 'backdrop', title: 'Backdrop only' };
export async function create({ canvas, params, shot, film, portrait, W, H }) {
  if (!portrait || params.mode !== 'welcome') return { render() {}, dispose() {} };
  await document.fonts.load('600 52px Newsreader'); await document.fonts.load('400 34px "IBM Plex Sans"');
  const cv = canvas(), g = cv.getContext('2d');
  // the four, in the order they speak in the film, named as the presenter window names them
  const seen = new Map(); for (const v of film?.audio?.voices || []) if (v.who && !seen.has(v.who[0])) seen.set(v.who[0], v.who[1]);
  const four = [...seen].slice(0, 4);
  const BEAT = 60 / 111.5, x0 = 60, y0 = 900, cw = 442, ch = 200, gp = 16;
  const cards = four.map(([pt, en], i) => ({ pt, en, x: x0 + (i % 2) * (cw + gp), y: y0 + Math.floor(i / 2) * (ch + gp), at: 0.15 + i * BEAT }));
  return {
    render(t) {
      t = clamp(t, 0, shot.dur); g.clearRect(0, 0, W, H);
      for (const c of cards) {
        const k = (t - c.at) / 0.7; if (k <= 0) continue; const e = outCubic(k);
        g.save(); g.globalAlpha = smooth(k * 1.5); g.translate(c.x, c.y + (1 - e) * 50);
        g.shadowColor = 'rgba(60,40,10,.30)'; g.shadowBlur = 36; g.shadowOffsetY = 14; g.fillStyle = '#fffdf8'; g.beginPath(); g.roundRect(0, 0, cw, ch, 10); g.fill();
        g.shadowColor = 'transparent'; g.fillStyle = '#006600'; g.fillRect(0, 0, 8, ch);
        g.textBaseline = 'alphabetic'; g.fillStyle = '#121317'; g.font = '600 52px Newsreader, Georgia, serif'; g.fillText(c.pt, 38, 92);
        g.fillStyle = '#3d3e39'; g.font = '400 34px "IBM Plex Sans", sans-serif'; g.fillText(c.en, 38, 148, cw - 56);
        g.restore();
      }
    },
    dispose() {},
  };
}
