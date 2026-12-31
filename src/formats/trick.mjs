// TRICK: un truco de cálculo mental. Reto → truco paso a paso → ahora tú → solución.
// Marcas de color en los textos: *amarillo* y _rojo_. Todo lo que se afirma lo comprueba test/scenes.test.mjs.
import { C, W, bg, text, timerBar, clamp, lerp, easeOut, easeBack } from '../theme.mjs';
import { endCard, header } from './common.mjs';

export const BOARD = '#0E5748';
const CORAL = '#FF8FA0', DIM = 'rgba(255,246,227,0.18)';

export const TRICKS = {
  fives: {
    n: 1, q: '35 × 35', a: 1225, show: '*3*5 × *3*5',
    steps: [['First digit times\nthe next number.', '*3 × 4 = 12*'], ['Then write 25\nat the end.', '*12* and _25_'], ['Any number ending\nin 5, times itself.', '*12*_25_']],
    you: { q: '65 × 65', a: 4225, how: ['*6 × 7 = 42*', '*42* and _25_'], fin: '*42*_25_' },
  },
  percent: {
    n: 2, q: '16% of 25', a: 4, show: '*16*% of _25_',
    steps: [['Swap the numbers.', '_25_% of *16*'], ['25% is just\na quarter.', '*16 ÷ 4 = 4*'], ['Swapping never\nchanges the answer.', '*4*']],
    you: { q: '28% of 50', a: 14, how: ['_50_% of *28*', '*28 ÷ 2 = 14*'], fin: '*14*' },
  },
  hundred: {
    n: 3, q: '97 × 96', a: 9312, show: '*97* × _96_',
    steps: [['How far is each\none from 100?', '*3* and _4_'], ['Take both away\nfrom 100.', '100 - *3* - _4_ = 93'], ['Now multiply them.', '*3* × _4_ = 12'], ['Put them together.', '93*12*']],
    you: { q: '98 × 93', a: 9114, how: ['100 - *2* - _7_ = 91', '*2* × _7_ = 14'], fin: '91*14*' },
  },
  thousand: {
    n: 4, q: '1000 - 387', a: 613, show: '1000 - *38*_7_',
    steps: [['First digits:\ntake them from 9.', '*9 - 3 = 6*'], ['Same for the next.', '*9 - 8 = 1*'], ['Last digit:\ntake it from 10.', '_10 - 7 = 3_'], ['No borrowing.', '*61*_3_']],
    you: { q: '1000 - 642', a: 358, how: ['*9 - 6 = 3*   *9 - 4 = 5*', '_10 - 2 = 8_'], fin: '*35*_8_' },
  },
  eleven: {
    n: 5, q: '72 × 11', a: 792, show: '*7*_2_ × 11',
    steps: [['Pull the two\ndigits apart.', '*7*     _2_'], ['Add them.', '*7* + _2_ = 9'], ['Drop it in\nthe middle.', '*7*9_2_']],
    you: { q: '54 × 11', a: 594, how: ['*5*     _4_', '*5* + _4_ = 9'], fin: '*5*9_4_' },
  },
};
export const plain = (s) => s.replace(/[*_]/g, '');

/** Línea centrada con tramos de color; se encoge si no cabe. */
function rich(x, str, cy, { size, max = 920, scale = 1, alpha = 1, base = C.cream }) {
  const parts = []; let mode = '';
  for (const ch of str) { if (ch === '*' || ch === '_') { mode = mode === ch ? '' : ch; continue; } const last = parts.at(-1); if (last?.m === mode) last.s += ch; else parts.push({ m: mode, s: ch }); }
  x.save(); x.globalAlpha *= alpha; x.textAlign = 'left'; x.textBaseline = 'middle'; x.font = `${size}px Dela`;
  let w = x.measureText(plain(str)).width;
  if (w > max) { size *= max / w; x.font = `${size}px Dela`; }
  const ws = parts.map((p) => x.measureText(p.s).width); w = ws.reduce((a, b) => a + b, 0);
  x.translate(W / 2, cy); x.scale(scale, scale);
  let px = -w / 2; parts.forEach((p, i) => { x.fillStyle = p.m === '*' ? C.yellow : p.m === '_' ? CORAL : base; x.fillText(p.s, px, 0); px += ws[i]; });
  x.restore();
}

export function build({ params, handle }) {
  const tr = TRICKS[params.trick ?? 'fives'], fast = params.start !== 'normal', ASK = 3, STEP = 2.2, LAST = 2.8, YOU = 5, SOL = 3, END = 2.5;
  const n = tr.steps.length, t1 = ASK, at = (i) => t1 + i * STEP, t2 = at(n - 1) + LAST, t3 = t2 + YOU, t4 = t3 + SOL;
  const events = [{ t: 0.05, type: 'pop' }, ...[0.02, 1, 2].map((t) => ({ t, type: 'tick' })), ...tr.steps.map((_, i) => ({ t: at(i) + 0.05, type: i === n - 1 ? 'ding' : 'pop', f: i === n - 1 ? undefined : 460 + i * 90 })),
    { t: t2, type: 'level' }, ...[1, 2, 3, 4].map((d) => ({ t: t2 + d, type: 'tick' })), { t: t3 + 0.05, type: 'ding' }, { t: t4, type: 'low' }];
  const gap = n === 4 ? 165 : 195, y0 = 850;
  return {
    duration: t4 + END, cover: 1, events, bed: { to: t4 + END, g: 0.55, bpm: 108 }, answer: `${tr.q} = ${tr.a}; ${tr.you.q} = ${tr.you.a}`,
    draw(x, t) {
      if (t >= t4) return endCard(x, t - t4, { color: BOARD, ink: C.cream, handle, title: 'Did you\nget it?', share: 'Save this trick\nbefore you forget it' });
      bg(x, BOARD);
      const head = (title) => header(x, { label: `MATH TRICK ${tr.n}`, title, color: C.cream, pillBg: C.yellow, pillText: C.ink });
      const count = (left, cy) => { const f = left - Math.ceil(left) + 1; text(x, Math.max(1, Math.ceil(left)), cy, { size: 230, color: C.yellow, scale: 0.8 + 0.3 * easeOut(1 - f), alpha: lerp(0.35, 1, clamp(f * 3)) }); };
      if (t < t1) {
        head(params.hook ?? 'You have\n3 seconds.');
        rich(x, tr.q, 800, { size: 250, scale: fast ? lerp(1.15, 1, easeBack(t / 0.38)) : 1 });
        count(Math.max(0.01, t1 - t), 1120); timerBar(x, t / t1, 1370, C.yellow, DIM);
        return;
      }
      if (t < t2) {
        const i = Math.min(n - 1, Math.floor((t - t1) / STEP));
        head(tr.steps[i][0]);
        const k = easeOut((t - t1) / 0.35);
        rich(x, tr.show, lerp(800, 625, k), { size: lerp(250, 150, k) });
        x.fillStyle = DIM; x.beginPath(); x.roundRect(140, 722, 800, 8, 4); x.fill();
        for (let j = 0; j <= i; j++) {
          const last = j === n - 1, s = easeBack((t - at(j)) / 0.32);
          rich(x, tr.steps[j][1], y0 + j * gap + (last ? 45 : 0), { size: last ? 230 : 118, scale: s, alpha: j === i ? 1 : 0.55 });
        }
        return;
      }
      const sol = t >= t3;
      head(sol ? 'Got it?' : 'Now you.');
      rich(x, tr.you.q, sol ? lerp(800, 660, easeOut((t - t3) / 0.3)) : 800, { size: sol ? 190 : 250, scale: easeBack((t - t2) / 0.35) });
      if (!sol) { count(Math.max(0.01, t3 - t), 1120); timerBar(x, (t - t2) / YOU, 1370, C.yellow, DIM); return; }
      tr.you.how.forEach((h, j) => rich(x, h, 880 + j * 175, { size: 112, scale: easeBack((t - t3 - 0.1 - j * 0.25) / 0.3) }));
      rich(x, tr.you.fin, 1290, { size: 250, scale: easeBack((t - t3 - 0.6) / 0.35) });
    },
  };
}
