// s04 montage: the Now page and The Algarve page on floating cards (slide and scroll), then a wall of the sister sites that
// assembles column by column on the beats while the camera pulls back, then the tagline lands on the downbeat.
// Every capture is the real PNG, framed and scaled, never redrawn. Deterministic in t.
import { clamp, smooth, outExpo, outCubic, outBack, lerp, keys, el } from '../lib/kit.js';
export const meta = { id: 'montage', title: 'Beat-cut montage of the live sites' };
const SISTERS = ['data', 'videos', 'civic', 'startups', 'travel', 'events', 'signals', 'library', 'live', 'cyber', 'bulletins'];
const CAP = '../media/capture/';
export async function create({ root, params, shot, beats, img, json }) {
  await document.fonts.load('600 96px Newsreader'); await document.fonts.load('400 22px "IBM Plex Mono"');
  const bt = (beats?.beats || []).map((b) => b - shot.at).filter((b) => b > -1 && b < shot.dur + 1);
  const down = (beats?.downbeats || []).map((b) => b - shot.at);
  const bg = el(root, 'div', { position: 'absolute', inset: '0', background: 'radial-gradient(90% 70% at 70% 20%, #fbe9c4 0%, #f6f3ec 45%, #ece7da 100%)' });
  // wall
  const wall = el(root, 'div', { position: 'absolute', left: '0', top: '0', width: '1920px', height: '1080px', transformOrigin: '0 0' });
  const hosts = []; const now = await json(CAP + 'now.json'), alg = await json(CAP + 'algarve.json');
  const host = (u) => new URL(u).host + (new URL(u).pathname.replace(/\/$/, ''));
  const tiles = [];
  for (const s of SISTERS) { try { const j = await json(`${CAP}sister-${s}.json`); const im = await img(`${CAP}sister-${s}.viewport.png`); tiles.push({ host: new URL(j.url).host, src: im.src }); } catch { /* not captured */ } }
  { const im = await img(CAP + 'now.viewport.png'); tiles.push({ host: new URL(now.url).host, src: im.src }); }
  const TW = 400, TH = 225, G = 24, X0 = (1920 - (4 * TW + 3 * G)) / 2, Y0 = 156, cols = 4;
  const nodes = tiles.slice(0, 12).map((t, i) => {
    const c = i % cols, r = Math.floor(i / cols);
    const box = el(wall, 'div', { position: 'absolute', left: `${X0 + c * (TW + G)}px`, top: `${Y0 + r * (TH + G)}px`, width: `${TW}px`, height: `${TH}px`, background: '#fffdf8', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 14px 34px rgba(60,40,10,.28), 0 0 0 1px rgba(18,19,23,.12)' });
    const im = el(box, 'img', { width: '100%', height: '100%', display: 'block' }); im.src = t.src;
    const chip = el(box, 'div', { position: 'absolute', left: '10px', bottom: '10px', padding: '4px 10px 5px', background: 'rgba(255,253,248,.95)', border: '1px solid #d8d4cb', borderRadius: '999px', font: '400 17px/1.2 "IBM Plex Mono",monospace', color: '#121317' }, t.host);
    return { box, c, r, at: 2.16 + c * 0.54 + r * 0.06 };
  });
  // cards
  const mkCard = (png, url, w, h) => {
    const card = el(root, 'div', { position: 'absolute', left: '0', top: '0', width: `${w}px`, height: `${h}px`, background: '#fffdf8', borderRadius: '10px', overflow: 'hidden', boxShadow: '0 30px 70px rgba(60,40,10,.35), 0 0 0 1px rgba(18,19,23,.14)', willChange: 'transform' });
    const page = el(card, 'img', { position: 'absolute', left: '0', top: '0', width: `${w}px`, display: 'block' });
    const chip = el(card, 'div', { position: 'absolute', left: '14px', bottom: '14px', padding: '5px 14px 6px', background: 'rgba(255,253,248,.96)', border: '1px solid #d8d4cb', borderRadius: '999px', font: '400 21px/1.2 "IBM Plex Mono",monospace', color: '#121317' }, url);
    return { card, page, png };
  };
  const nowC = mkCard('now.full.png', host(now.url) + ' · live', 1100, 640), algC = mkCard('algarve.full.png', host(alg.url), 1100, 640);
  for (const c of [nowC, algC]) { const im = await img(CAP + c.png); c.page.src = im.src; c.ph = im.naturalHeight * 1100 / im.naturalWidth; }
  const flash = el(root, 'div', { position: 'absolute', inset: '0', background: '#fbe3a8', opacity: '0', mixBlendMode: 'screen', pointerEvents: 'none' });
  const wash = el(root, 'div', { position: 'absolute', inset: '0', background: 'rgba(246,243,236,.55)', opacity: '0' });
  const tag = el(root, 'div', { position: 'absolute', left: '0', right: '0', top: '425px', height: '190px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(255,253,248,.96)', boxShadow: '0 24px 60px rgba(60,40,10,.35)', borderTop: '6px solid #006600', opacity: '0' });
  const parts = String(params.tagline || 'Portugal · town by town · Independent').split(' · ');
  const line = el(tag, 'div', { font: '500 84px/1.05 Newsreader,Georgia,serif', color: '#121317', whiteSpace: 'nowrap', letterSpacing: '-0.5px' });
  parts.forEach((p, i) => { if (i) el(line, 'span', { color: '#006600', padding: '0 .35em' }, '·'); el(line, 'span', {}, p); });
  const TAG = 4.32;
  return {
    render(t) {
      t = clamp(t, -0.2, shot.dur + 0.2);
      // cards: Now flies in at 0, Algarve at 1.08, both leave at 2.16
      const showCard = (c, t0, side, rot, y) => {
        const k = outExpo((t - t0) / 0.7), out = smooth((t - 2.0) / 0.2) , life = t - t0;
        const x = lerp(side * 1500, side * -60, k) + side * out * 1700 + (t - t0) * side * -22;
        const bump = 1 + 0.025 * Math.max(0, 1 - ((t - bt.filter((b) => b <= t).pop()) / 0.18)) * (t > t0 + 0.4 ? 1 : 0);
        const sc = clamp(life / 1.1, 0, 1);
        const scroll = Math.min(c.ph - 640, Math.max(0, life) * 300);
        c.page.style.transform = `translateY(${-Math.max(0, scroll) * 1}px)`;
        c.card.style.transform = `translate(${960 - 550 + x}px, ${y}px) rotate(${rot + side * -1.2 * (1 - k)}deg) scale(${bump})`;
        c.card.style.visibility = (t < t0 - 0.02 || out >= 1) ? 'hidden' : 'visible';
      };
      showCard(nowC, 0, 1, -3, 120 - 20); showCard(algC, 1.08, -1, 2.5, 330);
      // cards sit on paper; wall appears from 2.16
      const wallOn = t >= 2.16 - 1e-6; wall.style.visibility = wallOn ? 'visible' : 'hidden';
      const cam = clamp((t - 2.16) / (TAG - 2.16));
      const e = outCubic(cam), s = lerp(2.15, 1, e), fx = lerp(X0 + TW / 2, 960, e), fy = lerp(Y0 + TH / 2 + 60, 516, e);
      const drift = 1 - 0.015 * smooth((t - TAG) / 2.1);
      wall.style.transform = `translate(960px,540px) scale(${(s * drift).toFixed(4)}) translate(${-fx}px,${-fy}px)`;
      for (const n of nodes) {
        const k = (t - n.at) / 0.5, a = outBack(k, 1.1);
        n.box.style.opacity = clamp(k * 4);
        n.box.style.transform = `translateY(${(1 - outExpo(k)) * 140}px) scale(${clamp(lerp(0.82, 1, a), 0.5, 1.06)})`;
        n.box.style.visibility = k <= 0 ? 'hidden' : 'visible';
      }
      // beat hit: a warm flash that decays
      let f = 0; for (const b of bt) { const a = t - b; if (a >= 0 && a < 0.16 && b > 0.01) f = Math.max(f, 1 - a / 0.16); }
      flash.style.opacity = (f * (b2(t, down) ? 0.22 : 0.08)).toFixed(3);
      // tagline on the downbeat
      const tk = (t - TAG) / 0.5, ta = outExpo(tk);
      wash.style.opacity = (smooth((t - TAG + 0.3) / 0.5) * 0.32).toFixed(3);
      tag.style.opacity = clamp(tk * 5).toFixed(3);
      line.style.transform = `translateY(${(1 - ta) * 40}px) scale(${lerp(1.18, 1, outBack(tk, 1.2) > 1 ? 1 : outBack(tk, 1.2)).toFixed(4)})`;
      tag.style.clipPath = `inset(0 ${(1 - outExpo(tk * 1.4)) * 50}% 0 ${(1 - outExpo(tk * 1.4)) * 50}%)`;
      void bg; void keys;
    },
    dispose() {},
  };
  function b2(t, down) { return down.some((d) => Math.abs(t - d) < 0.17 && t >= d); }
}
