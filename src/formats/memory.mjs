// MEMORY: memoriza las casillas; después aparece una nueva. ¿Cuál?
import { C, W, bg, timerBar, lerp, easeOut, easeBack, clamp } from '../theme.mjs';
import { endCard, header } from './common.mjs';

const LEVELS = [{ g: 3, on: 3, see: 1.9 }, { g: 4, on: 5, see: 2.2 }, { g: 4, on: 7, see: 2.4 }, { g: 5, on: 10, see: 2.8 }];
const GAP = 0.7, ASK = 2.8, REV = 1.2, END = 2.3, BOX = 860, CY = 985;

export function build({ rand, params, handle }) {
  const color = C[params.color ?? 'red'], ink = C.ink, events = [{ t: 0.05, type: 'pop' }], parts = [], fast = params.start !== 'normal';
  let t = 0;
  LEVELS.forEach((level, i) => {
    const quick = fast && i === 0, lv = quick ? { ...level, see: 1.2 } : level, gap = quick ? 0.35 : GAP, wait = quick ? 1.9 : ASK, sol = quick ? 0.8 : REV;
    const cells = rand.shuffle(Array.from({ length: lv.g ** 2 }, (_, k) => k)), on = new Set(cells.slice(0, lv.on)), fresh = cells[lv.on];
    const p = { t0: t, lv, i, on, fresh, hide: t + lv.see, wait, ask: t + lv.see + gap, rev: t + lv.see + gap + wait, fin: t + lv.see + gap + wait + sol };
    parts.push(p);
    if (i) events.push({ t, type: 'level' });
    events.push({ t: p.hide, type: 'whoosh' }, { t: p.ask, type: 'pop', f: 600 }, { t: p.ask + 0.9, type: 'tick' }, { t: p.ask + (quick ? 1.4 : 1.8), type: 'tick' }, { t: p.rev, type: 'ding' });
    t = p.fin;
  });
  events.push({ t, type: 'low' });
  return {
    duration: t + END, cover: 0.6, events, bed: { to: t + END, g: 0.65, bpm: 108 },
    answer: parts.map((p) => `fila ${Math.floor(p.fresh / p.lv.g) + 1}, columna ${(p.fresh % p.lv.g) + 1}`).join(' | '),
    draw(x, now) {
      const p = parts.find((q) => now < q.fin);
      if (!p) return endCard(x, now - t, { color, handle, title: params.endTitle ?? 'What level\ndid you reach?', share: 'Send it to someone\nwho forgets everything' });
      const { g } = p.lv, cell = BOX / g, pad = cell * 0.07, l = (W - BOX) / 2, tp = CY - BOX / 2, rev = now >= p.rev, asking = now >= p.ask;
      bg(x, color);
      header(x, { label: `LEVEL ${p.i + 1} OF ${LEVELS.length}`, title: rev ? 'This one.' : asking ? 'Which one is new?' : now >= p.hide ? 'Got it?' : p.i ? 'Memorize this' : params.hook ?? 'Memorize this' });
      for (let k = 0; k < g * g; k++) {
        const cx = l + (k % g + 0.5) * cell, cy = tp + (Math.floor(k / g) + 0.5) * cell, isNew = k === p.fresh, lit = now < p.hide ? p.on.has(k) : asking && (p.on.has(k) || isNew);
        const s = (cell / 2 - pad) * (fast && p.i === 0 && now < p.hide ? lerp(0.72, 1, easeBack(now / 0.35)) : 1) * (rev && isNew ? 1 + 0.08 * easeBack((now - p.rev) / 0.3) : 1);
        x.fillStyle = 'rgba(21,18,26,0.16)'; x.beginPath(); x.roundRect(cx - cell / 2 + pad, cy - cell / 2 + pad, cell - pad * 2, cell - pad * 2, cell * 0.16); x.fill();
        if (!lit) continue;
        const since = now < p.hide ? (p.i ? now - p.t0 : 1) : now - p.ask;
        x.globalAlpha = clamp(since / 0.12) * (rev && !isNew ? lerp(1, 0.3, easeOut((now - p.rev) / 0.2)) : 1);
        x.fillStyle = rev && isNew ? C.yellow : ink; x.beginPath(); x.roundRect(cx - s, cy - s, s * 2, s * 2, cell * 0.16); x.fill(); x.globalAlpha = 1;
      }
      if (asking && !rev) timerBar(x, (now - p.ask) / p.wait, 1500, ink, 'rgba(21,18,26,0.18)');
    },
  };
}
