// CUPS: el juego de los vasos. ¿Dónde acabó la bola?
import { C, W, bg, disc, text, timerBar, clamp, lerp, easeOut, easeBack } from '../theme.mjs';
import { endCard, header } from './common.mjs';

const PRESETS = {
  classic: [{ n: 3, k: 5, s: 0.46 }, { n: 3, k: 9, s: 0.31 }, { n: 4, k: 11, s: 0.26 }],
  short: [{ n: 4, k: 14, s: 0.27 }],
};
const Y = 1090, SHOW = 1.5, ASK = 2.4, REV = 1.5, END = 2.3;

const mix = (a, b, k) => '#' + [1, 3, 5].map((i) => Math.round(lerp(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), k)).toString(16).padStart(2, '0')).join('');

function cup(x, cx, cy, s, col, edge) {
  const w = 104 * s, b = 128 * s, h = 270 * s;
  // Contorno del color de fondo: separa los vasos cuando se cruzan.
  x.strokeStyle = edge; x.lineWidth = 16; x.lineJoin = 'round'; x.beginPath(); x.moveTo(cx - w, cy - h); x.lineTo(cx + w, cy - h); x.lineTo(cx + b, cy - 30 * s); x.lineTo(cx + b * 1.08, cy); x.lineTo(cx - b * 1.08, cy); x.lineTo(cx - b, cy - 30 * s); x.closePath(); x.stroke();
  x.fillStyle = col; x.beginPath(); x.moveTo(cx - w, cy - h); x.lineTo(cx + w, cy - h); x.lineTo(cx + b, cy); x.lineTo(cx - b, cy); x.closePath(); x.fill();
  x.fillStyle = col === C.ink ? C.cream : edge; x.fillRect(cx - b * 0.955, cy - h * 0.27, b * 1.91, h * 0.12);
  x.fillStyle = col; x.beginPath(); x.roundRect(cx - b * 1.08, cy - 34 * s, b * 2.16, 34 * s, 14 * s); x.fill();
}

/** Baraja: nunca repite la misma pareja dos veces seguidas y mueve la bola a menudo. */
export function shuffleCups(rand, n, k, start) {
  const seq = []; let at = start, last = '';
  for (let i = 0; i < k; i++) {
    let a, b, key;
    do { a = rand.int(0, n - 1); b = rand.int(0, n - 1); key = [a, b].sort().join(); } while (a === b || key === last || (i % 3 === 0 && a !== at && b !== at));
    last = key; seq.push([a, b]);
    if (a === at) at = b; else if (b === at) at = a;
  }
  return { seq, end: at };
}

export function build({ rand, params, handle }) {
  const levels = PRESETS[params.preset ?? 'classic'], color = C[params.color ?? 'sky'], events = [{ t: 0.05, type: 'pop' }], parts = [], fast = params.start !== 'normal';
  let t = 0;
  levels.forEach((lv, i) => {
    let start, r; do { start = rand.int(0, lv.n - 1); r = shuffleCups(rand, lv.n, lv.k, start); } while (r.end === start || r.end === parts.at(-1)?.end);
    const quick = fast && i === 0, show = quick ? 1.3 : SHOW, move = t + show, ask = move + lv.k * lv.s + 0.15;
    parts.push({ t0: t, quick, lv, i, start, ...r, move, ask, rev: ask + ASK, fin: ask + ASK + REV });
    if (i) events.push({ t, type: 'level' });
    // Arranque rápido: caen primero los vasos vacíos (se ve que solo hay una bola) y al final el de la bola.
    if (quick) events.push({ t: t + 0.36, type: 'knock', f: 330, g: 0.2 });
    events.push({ t: quick ? move - 0.22 : move - 0.45, type: 'knock', f: 260, g: 0.2 });
    r.seq.forEach((_, k) => events.push({ t: move + k * lv.s, type: 'knock', f: 300 + (k % 3) * 60, g: 0.13, pan: k % 2 ? 0.4 : -0.4 }));
    for (let k = 0; k < 3; k++) events.push({ t: ask + k * 0.8, type: 'tick' });
    events.push({ t: ask + ASK, type: 'ding' });
    t = ask + ASK + REV;
  });
  events.push({ t, type: 'low' });
  return {
    duration: t + END, cover: 0, events, bed: { to: t + END, g: 0.75, bpm: 120 }, answer: parts.map((p) => p.end + 1).join(', '),
    draw(x, now) {
      const p = parts.find((q) => now < q.fin);
      if (!p) return endCard(x, now - t, { color, handle, title: params.endTitle ?? (levels.length > 1 ? `How many\nout of ${levels.length}?` : 'Did you\nfind it?') });
      const { n, s } = p.lv, gap = n === 3 ? 310 : 245, sc = n === 3 ? 1 : 0.8, pos = (k) => W / 2 + (k - (n - 1) / 2) * gap;
      const asking = now >= p.ask, rev = now >= p.rev;
      bg(x, color);
      header(x, { label: levels.length > 1 ? `LEVEL ${p.i + 1} OF ${levels.length}` : 'FOCUS TEST', title: rev ? `Cup ${p.end + 1}!` : asking ? 'Where is it?' : now < p.move + (p.i ? 0 : 1.2) ? (p.i ? 'Again. Faster.' : params.hook ?? 'Watch the ball') : "Don't blink" });
      x.fillStyle = 'rgba(21,18,26,0.12)'; x.beginPath(); x.roundRect(60, Y - 20, W - 120, 60, 30); x.fill();
      const lift = now < p.move ? 1 - easeOut(p.quick ? (now - p.move + 0.48) / 0.28 : (now - p.move + 0.75) / 0.3) : 0, empty = p.quick && now < p.move ? 1 - easeOut((now - p.t0 - 0.1) / 0.28) : 0, rl = rev ? easeBack((now - p.rev) / 0.35) : 0;
      const ball = now < p.move ? p.start : rev ? p.end : -1;
      if (ball >= 0) disc(x, pos(ball), Y - 58 * sc, 58 * sc, C.red);
      const step = clamp((now - p.move) / s, 0, p.seq.length), k = Math.min(Math.floor(step), p.seq.length - 1), u = now < p.move ? 0 : clamp(step - k);
      const mv = p.seq[k], e = u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2, active = now >= p.move && step < p.seq.length;
      const list = [];
      for (let q = 0; q < n; q++) {
        let cx = pos(q), dy = 0, z = 0;
        if (active && q === mv[0]) { cx = lerp(pos(q), pos(mv[1]), e); z = Math.sin(e * Math.PI); dy = z * 95; }
        if (active && q === mv[1]) { cx = lerp(pos(q), pos(mv[0]), e); z = -Math.sin(e * Math.PI); dy = z * 75; }
        const up = (q === ball ? (now < p.move ? lift : rl) : empty) * 230;
        list.push({ q, cx, cy: Y + dy - up, z });
      }
      for (const c of list.sort((a, b) => a.z - b.z)) {
        cup(x, c.cx, c.cy, sc * (1 + c.z * 0.07), rev && c.q !== p.end ? mix(color, C.ink, 0.35) : C.ink, color);
        if (asking) text(x, c.q + 1, Y + 105, { cx: c.cx, size: 76, color: C.ink });
      }
      if (asking && !rev) timerBar(x, (now - p.ask) / ASK, 1400, C.ink, 'rgba(21,18,26,0.15)');
    },
  };
}
