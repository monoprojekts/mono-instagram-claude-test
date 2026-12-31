// ODD: encontrar el distinto. Cinco niveles, cada vez más difícil.
import { C, bg, disc, eye, timerBar, clamp, lerp, easeBack, easeOut } from '../theme.mjs';
import { endCard, header } from './common.mjs';

const hsl = (h, s, l) => `hsl(${h} ${s}% ${l}%)`;
const LEVELS = [{ c: 3, r: 3, s: 2.6 }, { c: 4, r: 4, s: 3 }, { c: 5, r: 5, s: 3.6 }, { c: 6, r: 7, s: 4.4 }, { c: 8, r: 9, s: 5.4 }];
// Diferencia del intruso por nivel: grande al principio, mínima al final.
const KINDS = {
  eyes: { delta: [180, 90, 60, 45, 35], draw(x, cx, cy, r, a) { eye(x, cx, cy, r * 0.92, { dx: Math.cos(a), dy: Math.sin(a) }); } },
  gap: { delta: [180, 90, 45, 45, 30], draw(x, cx, cy, r, a) { x.strokeStyle = C.cream; x.lineWidth = r * 0.38; x.lineCap = 'butt'; x.beginPath(); x.arc(cx, cy, r * 0.68, a + 0.42, a + Math.PI * 2 - 0.42); x.stroke(); } },
  moon: { delta: [180, 80, 45, 32, 22], draw(x, cx, cy, r, a) { const q = r * 0.88; x.save(); x.beginPath(); x.rect(cx - r * 2, cy - r * 2, r * 4, r * 4); x.arc(cx + Math.cos(a) * r * 0.42, cy + Math.sin(a) * r * 0.42, r * 0.72, 0, Math.PI * 2, true); x.clip('evenodd'); disc(x, cx, cy, q, C.yellow); x.restore(); } },
  color: { delta: [26, 15, 10, 7, 5], draw(x, cx, cy, r, _a, _b, hue, d) { x.fillStyle = hsl(hue + d * 0.4, 78, 56 + d * 0.75); x.beginPath(); x.roundRect(cx - r * 0.88, cy - r * 0.88, r * 1.76, r * 1.76, r * 0.42); x.fill(); } },
};

export function build({ rand, params, handle }) {
  const kind = KINDS[params.kind ?? 'eyes'], color = C[params.color ?? 'violet'], REV = 1.0, END = 2.3;
  const dark = params.color !== 'yellow' && params.color !== 'mint' && params.color !== 'cream', ink = dark ? C.cream : C.ink;
  const events = [{ t: 0.05, type: 'pop' }], parts = [], fast = params.start !== 'normal';
  let t = 0;
  LEVELS.forEach((level, i) => {
    const quick = fast && i === 0, lv = quick ? { ...level, s: 1.6 } : level;
    const base = rand.range(0, Math.PI * 2), sign = rand() < 0.5 ? -1 : 1, hue = rand.range(0, 360);
    // El intruso nunca cae en el centro exacto ni repite la esquina superior izquierda.
    let odd; do odd = rand.int(1, lv.c * lv.r - 1); while (lv.c % 2 && lv.r % 2 && odd === (lv.c * lv.r - 1) / 2);
    const p = { t0: t, lv, i, base, sign, hue, odd, rev: t + lv.s, end: t + lv.s + (quick ? 0.6 : REV) };
    parts.push(p);
    if (i) events.push({ t, type: 'level' });
    for (let k = 0; k < Math.floor(lv.s); k++) events.push({ t: t + lv.s - Math.floor(lv.s) + k, type: 'tick', f: 900 + i * 110 });
    events.push({ t: p.rev, type: 'ding' });
    t = p.end;
  });
  events.push({ t, type: 'low' });
  const duration = t + END, box = { l: 90, r: 990, t: 500, b: 1450 };

  return {
    duration, cover: fast ? 0.5 : 0.8, events, bed: { to: duration, g: 0.7, bpm: 122 },
    answer: parts.map((p) => `fila ${Math.floor(p.odd / p.lv.c) + 1}, columna ${(p.odd % p.lv.c) + 1}`).join(' | '),
    draw(x, now) {
      const p = parts.find((q) => now < q.end);
      if (!p) return endCard(x, now - t, { color, ink, handle, title: params.endTitle ?? 'What level\ndid you reach?' });
      bg(x, color);
      const { c, r } = p.lv, cell = Math.min((box.r - box.l) / c, (box.b - box.t) / r), rr = cell * 0.42;
      const ox = (box.l + box.r) / 2 - (c - 1) * cell / 2, oy = (box.t + box.b) / 2 - (r - 1) * cell / 2, rev = now >= p.rev;
      header(x, { label: `LEVEL ${p.i + 1} OF 5`, title: rev ? 'There.' : p.i === 0 ? (params.hook ?? 'Find the odd one') : p.i === 4 ? 'Last one. Good luck.' : 'And now?', color: ink, pillBg: ink, pillText: dark ? C.ink : C.cream, size: 84 });
      for (let k = 0; k < c * r; k++) {
        const cx = ox + (k % c) * cell, cy = oy + Math.floor(k / c) * cell, isOdd = k === p.odd;
        const inn = p.i === 0 ? (fast ? lerp(0.78, 1, easeBack(now / 0.4)) : 1) : easeBack((now - p.t0 - (k % c + Math.floor(k / c)) * 0.012) / 0.22);
        if (inn <= 0) continue;
        const d = isOdd ? kind.delta[p.i] : 0;
        x.globalAlpha = rev && !isOdd ? lerp(1, 0.22, easeOut((now - p.rev) / 0.2)) : 1;
        kind.draw(x, cx, cy, rr * clamp(inn, 0, 1.1), p.base + p.sign * d * Math.PI / 180 - (fast && p.i === 0 ? (1 - easeOut(now / 0.55)) * 3 : 0), color, p.hue, d);
        x.globalAlpha = 1;
        if (rev && isOdd) { x.strokeStyle = C.red; x.lineWidth = 14; x.beginPath(); x.arc(cx, cy, rr * lerp(2.6, 1.45, easeOut((now - p.rev) / 0.3)), 0, 7); x.stroke(); }
      }
      if (!rev) timerBar(x, (now - p.t0) / p.lv.s, 1535, ink, dark ? 'rgba(255,246,227,0.2)' : 'rgba(21,18,26,0.15)');
    },
  };
}
