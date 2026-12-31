// COUNT: entran y salen bolas de una caja. ¿Cuántas quedan dentro? Se responde con un número en comentarios.
import { C, W, bg, disc, text, timerBar, clamp, lerp, easeOut, easeBack } from '../theme.mjs';
import { endCard, header } from './common.mjs';

const BX = { l: 290, r: 790, t: 930, b: 1330 }, R = 44, FLY = 0.62;

/** Secuencia de entradas (+1) y salidas (−1) cada vez más rápida; el total nunca baja de 0 ni pasa de 12. */
export function plan(rand, { steps = 17, from = 0.8, to = 0.36, first = 0.7, burst = 0 } = {}) {
  const ev = []; let n = 0, t = first;
  for (let i = 0; i < steps; i++) {
    const out = i >= burst && n >= 2 && (n >= 10 || rand() < 0.36), d = out ? -1 : 1;
    n += d; ev.push({ t, d, side: rand() < 0.5 ? -1 : 1, off: rand.range(-0.8, 0.8) });
    if (i < burst - 1) { t += 0.3; continue; }
    t += lerp(from, to, i / (steps - 1)) * (i > steps * 0.55 && rand() < 0.25 ? 0.35 : 1);
  }
  return { ev, total: n, end: t + FLY };
}

export function build({ rand, params, handle }) {
  let p; do p = plan(rand, { ...params, ...(params.start === 'normal' ? {} : { first: -0.3, burst: 3 }) }); while (p.total < 3);
  const color = C[params.color ?? 'cream'], endColor = C[params.endColor ?? 'mint'], ASK = 3, REV = 3, END = 2.3, ask = p.end + 0.2, rev = ask + ASK, fin = rev + REV;
  const events = [{ t: 0.05, type: 'pop' }];
  for (const e of p.ev) events.push(e.d > 0 ? { t: e.t + FLY * 0.85, type: 'pop', f: 430, g: 0.17 } : { t: e.t, type: 'knock', f: 700, g: 0.17, pan: e.side * 0.6 });
  for (let k = 0; k < 3; k++) events.push({ t: ask + k, type: 'tick' });
  for (let k = 0; k < p.total; k++) events.push({ t: rev + 0.3 + k * 0.13, type: 'pop', f: 420 + k * 45 });
  events.push({ t: rev + 0.35 + p.total * 0.13, type: 'ding' }, { t: fin, type: 'low' });
  return {
    duration: fin + END, cover: 0, events, bed: { to: fin + END, g: 0.55, bpm: 112 }, answer: String(p.total),
    draw(x, now) {
      if (now >= fin) return endCard(x, now - fin, { color: endColor, handle, title: params.endTitle ?? 'What did\nyou count?', share: "Send it to someone\nwho can't count" });
      bg(x, color);
      const shown = clamp(Math.floor((now - rev - 0.3) / 0.13) + 1, 0, p.total), done = now >= rev + 0.35 + p.total * 0.13;
      header(x, { label: 'COUNTING TEST', title: now >= rev ? (done ? `${p.total}!` : 'Count with me') : now >= ask ? 'How many are inside?' : now < 2.9 ? (params.hook ?? 'The box is empty.\nCount what stays in.') : 'Some go in.\nSome come out.' });
      const col = (i) => [C.red, C.violet, C.sky, C.mint][i % 4];
      const open = now >= rev ? easeOut((now - rev) / 0.3) : 0;
      p.ev.forEach((e, i) => {
        const u = (now - e.t) / FLY; if (u <= 0 || u >= 1) return;
        if (e.d > 0) disc(x, W / 2 + e.off * 170, lerp(520, BX.t + 90, u * u), R, col(i));
        else { const a = u * 620; disc(x, W / 2 + e.side * (190 + a), 1120 - Math.sin(u * Math.PI) * 190 + u * u * 120, R, col(i)); }
      });
      x.fillStyle = `rgba(21,18,26,${lerp(1, 0.1, open)})`; x.beginPath(); x.roundRect(BX.l, BX.t, BX.r - BX.l, BX.b - BX.t, 36); x.fill();
      if (open < 1) { x.globalAlpha = 1 - open; x.beginPath(); x.roundRect(BX.l + 90, BX.t + 24, BX.r - BX.l - 180, 30, 15); x.fillStyle = '#3A3444'; x.fill(); text(x, '?', 1150, { size: 190, color: C.yellow }); x.globalAlpha = 1; }
      for (let k = 0; k < shown; k++) { const s = easeBack((now - rev - 0.3 - k * 0.13) / 0.2); disc(x, BX.l + 85 + (k % 4) * 110, BX.b - 80 - Math.floor(k / 4) * 110, R * s, col(k)); }
      if (now >= ask && now < rev) timerBar(x, (now - ask) / ASK, 1450, C.ink, 'rgba(21,18,26,0.12)');
    },
  };
}
