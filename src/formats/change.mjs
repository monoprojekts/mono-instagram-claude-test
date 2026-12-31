// CHANGE: una sola cosa cambia muy despacio. Casi nadie la ve en directo y vuelve a verlo.
import { C, W, bg, timerBar, lerp, clamp, easeOut } from '../theme.mjs';
import { endCard, header } from './common.mjs';

const PAL = [[255, 46, 76], [255, 212, 4], [90, 49, 244], [47, 181, 255], [255, 138, 31], [255, 123, 200], [21, 18, 26]];
const css = (c) => `rgb(${c.map(Math.round).join(' ')})`;

function shape(x, s, col, k) {
  const r = s.r * k; x.save(); x.translate(s.x, s.y); x.rotate(s.a); x.fillStyle = css(col); x.beginPath();
  if (s.kind === 0) x.arc(0, 0, r, 0, 7);
  else if (s.kind === 1) x.roundRect(-r, -r, r * 2, r * 2, r * 0.3);
  else if (s.kind === 2) { x.moveTo(0, -r * 1.15); x.lineTo(r * 1.1, r * 0.8); x.lineTo(-r * 1.1, r * 0.8); x.closePath(); }
  else x.roundRect(-r * 1.1, -r * 0.5, r * 2.2, r, r * 0.5);
  x.fill(); x.restore();
}

export function build({ rand, params, handle }) {
  const color = C[params.color ?? 'cream'], cols = 4, rows = 5, fast = params.start !== 'normal', WATCH = params.watch ?? (fast ? 9 : 11), INTRO = fast ? 0.2 : 1.4, REV = 4.2, END = 2.3;
  const items = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) items.push({ x: 190 + i * 233 + rand.range(-22, 22), y: 610 + j * 198 + rand.range(-18, 18), r: rand.range(62, 82), a: rand.range(-0.5, 0.5), kind: rand.int(0, 3), c: rand.int(0, PAL.length - 1) });
  const odd = rand.int(0, items.length - 1), o = items[odd];
  o.kind = rand.int(0, 1); if (o.c === 6) o.c = 3;
  const to = PAL[(o.c + rand.int(2, 4)) % 6], from = PAL[o.c];
  const A = INTRO, B = INTRO + WATCH, E = B + REV;
  const events = [{ t: 0.05, type: 'pop' }, { t: A, type: 'whoosh' }, { t: B, type: 'low' }, { t: B + 0.9, type: 'ding' }];
  for (let k = 0; k < 4; k++) events.push({ t: B - 4 + k, type: 'tick' });
  events.push({ t: E, type: 'low' });
  return {
    duration: E + END, cover: 0.9, events, bed: { to: E + END, g: 0.55, bpm: 96 },
    answer: `fila ${Math.floor(odd / cols) + 1}, columna ${(odd % cols) + 1}`,
    draw(x, t) {
      if (t >= E) return endCard(x, t - E, { color: C[params.endColor ?? 'sky'], handle, title: params.endTitle ?? 'Did you\ncatch it?', share: 'Send it to someone\nwho misses everything' });
      bg(x, color);
      const rev = t >= B + 0.9;
      header(x, { label: 'ATTENTION TEST', size: 80, title: t < A + 2 ? (params.hook ?? (fast ? 'One of these is\nchanging color.' : 'One thing here\nwill change.')) : t < B ? 'It is changing\nright now.' : rev ? 'This one.' : 'Did you see it?' });
      // En la revelación alterna despacio (1 Hz) entre antes y después.
      const k = t < B + 0.9 ? clamp((t - A) / WATCH) : (Math.sin((t - B - 0.9) * Math.PI * 1.4 + Math.PI / 2) + 1) / 2;
      items.forEach((s, i) => {
        x.globalAlpha = rev && i !== odd ? lerp(1, 0.18, easeOut((t - B - 0.9) / 0.25)) : 1;
        shape(x, fast && t < B ? { ...s, a: s.a + Math.sin(t * 2.2 + i * 1.7) * 0.13 } : s, i === odd ? from.map((v, q) => lerp(v, to[q], k)) : PAL[s.c], 1);
        x.globalAlpha = 1;
      });
      if (rev) { x.strokeStyle = C.ink; x.lineWidth = 12; x.beginPath(); x.arc(o.x, o.y, lerp(240, 132, easeOut((t - B - 0.9) / 0.3)), 0, 7); x.stroke(); }
      if (t >= A && t < B) timerBar(x, (t - A) / WATCH, 1540, C.ink, 'rgba(21,18,26,0.12)');
    },
  };
}
