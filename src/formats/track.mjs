// TRACK: seguir una bola entre bolas idénticas. Obliga a mirar hasta el final.
import { C, W, FPS, SAFE, bg, disc, text, timerBar, clamp, lerp, easeBack } from '../theme.mjs';
import { endCard, header } from './common.mjs';

const BOX = { l: 80, r: 1000, t: 530, b: 1450 };
const PRESETS = {
  classic: [{ n: 5, v: 420, s: 3.2 }, { n: 8, v: 560, s: 4.2 }, { n: 11, v: 720, s: 5.2 }],
  short: [{ n: 9, v: 640, s: 6 }],
  brutal: [{ n: 7, v: 560, s: 3.4 }, { n: 10, v: 760, s: 4.4 }, { n: 13, v: 900, s: 5.2 }],
};

export function simulate(rand, { n, v, s, moving = false }, r) {
  const p = [];
  for (let guard = 0; p.length < n; guard++) {
    if (guard > 20000) throw new Error('No caben las bolas');
    const q = { x: rand.range(BOX.l + r, BOX.r - r), y: rand.range(BOX.t + r, BOX.b - r) };
    if (p.every((o) => Math.hypot(o.x - q.x, o.y - q.y) > r * 2.25)) p.push(q);
  }
  for (const q of p) { const a = rand.range(0, Math.PI * 2); q.vx = Math.cos(a) * v; q.vy = Math.sin(a) * v; }
  const sub = 8, dt = 1 / FPS / sub, frames = Math.round(s * FPS), out = [p.map((q) => [q.x, q.y])], hits = [];
  for (let f = 0; f < frames; f++) {
    for (let k = 0; k < sub; k++) {
      // Arranque y frenada suaves para que el ojo no pierda la bola por un salto injusto.
      const u = (f + k / sub) / frames, ramp = (moving ? 1 : clamp(u / 0.12)) * clamp((1 - u) / 0.08);
      for (const q of p) {
        q.x += q.vx * dt * ramp; q.y += q.vy * dt * ramp;
        if (q.x < BOX.l + r) { q.x = BOX.l + r; q.vx = Math.abs(q.vx); } if (q.x > BOX.r - r) { q.x = BOX.r - r; q.vx = -Math.abs(q.vx); }
        if (q.y < BOX.t + r) { q.y = BOX.t + r; q.vy = Math.abs(q.vy); } if (q.y > BOX.b - r) { q.y = BOX.b - r; q.vy = -Math.abs(q.vy); }
      }
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
        const a = p[i], b = p[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1e-6;
        if (d >= r * 2) continue;
        const nx = dx / d, ny = dy / d, push = (r * 2 - d) / 2;
        a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
        const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (rel < 0) { a.vx += rel * nx; a.vy += rel * ny; b.vx -= rel * nx; b.vy -= rel * ny; hits.push({ f, x: (a.x + b.x) / 2 }); }
      }
      // Rapidez constante: nadie se queda parado ni se dispara.
      for (const q of p) { const m = Math.hypot(q.vx, q.vy) || 1, w = lerp(m, v, 0.06); q.vx *= w / m; q.vy *= w / m; }
    }
    out.push(p.map((q) => [q.x, q.y]));
  }
  return { path: out, hits };
}

export function build({ rand, params, handle }) {
  const levels = PRESETS[params.preset ?? 'classic'], r = params.radius ?? 62;
  const color = C[params.color ?? 'yellow'], target = C[params.target ?? 'red'];
  const fast = params.start !== 'normal', HIDE = 1.25;
  const SHOW = 1.3, ASK = 2.4, REV = 1.5, END = 2.3;
  const events = [], parts = [];
  let t = 0;
  levels.forEach((base, i) => {
    const quick = fast && i === 0, show = quick ? 0 : SHOW, lv = quick ? { ...base, s: base.s + HIDE, moving: true } : base;
    const sim = simulate(rand, lv, r), hit = rand.int(0, lv.n - 1);
    // La respuesta no se repite entre niveles: parecería amañado.
    let nums; do nums = rand.shuffle(Array.from({ length: lv.n }, (_, k) => k + 1)); while (parts.some((q) => q.nums[q.hit] === nums[hit]));
    const part = { t0: t, lv, sim, hit, nums, i, move: t + show, hide: t + (quick ? HIDE : show), ask: t + show + lv.s, rev: t + show + lv.s + ASK, end: t + show + lv.s + ASK + REV };
    parts.push(part);
    if (i) events.push({ t, type: 'level' }); else events.push({ t: 0.05, type: 'pop', f: 440 });
    events.push({ t: part.hide - 0.05, type: 'whoosh' });
    let last = -1;
    for (const h of sim.hits) if (h.f - last >= 2) { last = h.f; events.push({ t: part.move + h.f / FPS, type: 'knock', f: 240 + (h.x / W) * 260, pan: (h.x / W) * 1.6 - 0.8, g: 0.07 }); }
    for (let k = 0; k < 3; k++) events.push({ t: part.ask + k * 0.8, type: 'tick' });
    events.push({ t: part.rev, type: 'ding' });
    t = part.end;
  });
  const duration = t + END;
  events.push({ t, type: 'low' });
  const hook = params.hook ?? "Don't lose\nthe red ball";

  return {
    duration, cover: fast ? 0 : 0.7, events, bed: { to: duration, g: 0.8 }, answer: parts.map((p) => p.nums[p.hit]).join(', '),
    draw(x, now) {
      const p = parts.find((q) => now < q.end);
      if (!p) return endCard(x, now - t, { color, handle, title: params.endTitle ?? (levels.length > 1 ? `How many\nout of ${levels.length}?` : 'Did you\nkeep it?') });
      bg(x, color);
      x.fillStyle = 'rgba(21,18,26,0.07)'; x.beginPath(); x.roundRect(BOX.l - 24, BOX.t - 24, BOX.r - BOX.l + 48, BOX.b - BOX.t + 48, 56); x.fill();
      const f = clamp(Math.round((now - p.move) * FPS), 0, p.sim.path.length - 1), pos = p.sim.path[f];
      const asking = now >= p.ask, rev = now >= p.rev, showing = now < p.hide;
      const title = rev ? `Number ${p.nums[p.hit]}!` : asking ? 'Which one?' : p.i === 0 && now < p.hide + 1.2 ? hook : showing ? 'This one.' : "Don't blink";
      header(x, { label: levels.length > 1 ? `LEVEL ${p.i + 1} OF ${levels.length}` : 'FOCUS TEST', title });
      pos.forEach(([px, py], k) => {
        const isT = k === p.hit;
        let rr = r, col = C.ink;
        if (isT && showing) { rr = r * (1 + 0.13 * Math.abs(Math.sin((now - p.t0) * 6))); col = now > p.hide - 0.12 ? C.ink : target; }
        if (isT && rev) { rr = r * lerp(1, 1.3, easeBack((now - p.rev) / 0.3)); col = target; }
        x.globalAlpha = rev && !isT ? 0.28 : 1;
        disc(x, px, py, rr, col);
        if (asking) text(x, p.nums[k], py + 2, { cx: px, size: 60, color: C.cream, scale: easeBack((now - p.ask) / 0.25) });
        x.globalAlpha = 1;
      });
      if (asking && !rev) timerBar(x, (now - p.ask) / ASK, 1535, C.ink, 'rgba(21,18,26,0.15)');
    },
  };
}
