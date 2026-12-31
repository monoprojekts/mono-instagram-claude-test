import test from 'node:test';
import assert from 'node:assert/strict';
import { createCanvas } from '@napi-rs/canvas';
import { buildScene } from '../src/render.mjs';
import { simulate } from '../src/formats/track.mjs';
import { shuffleCups } from '../src/formats/cups.mjs';
import { plan } from '../src/formats/count.mjs';
import { rng } from '../src/rng.mjs';
import { currentSlot } from '../src/cli.mjs';
import { adCandidates, signals } from '../src/metrics.mjs';

const all = [
  ...['classic', 'short', 'brutal'].map((preset) => ({ format: 'track', params: { preset } })),
  ...['eyes', 'gap', 'moon', 'color'].map((kind) => ({ format: 'odd', params: { kind } })),
  ...['lilac', 'tusi', 'breathing', 'steps', 'munker', 'ebbinghaus'].map((kind) => ({ format: 'illusion', params: { kind } })),
  { format: 'change' }, { format: 'memory' }, { format: 'count' },
  ...['classic', 'short'].map((preset) => ({ format: 'cups', params: { preset } })),
];
for (const p of all) test(`escena ${p.format}/${p.params?.kind ?? p.params?.preset ?? 'base'}: determinista y sin errores en toda su duración`, async () => {
  const a = await buildScene({ id: 't1', ...p }), b = await buildScene({ id: 't1', ...p });
  assert.equal(a.answer, b.answer); assert.equal(a.duration, b.duration);
  assert.ok(a.duration >= 8 && a.duration <= 45, `duración ${a.duration}`);
  assert.ok(a.events.every((e) => e.t >= 0 && e.t < a.duration));
  const cv = createCanvas(1080, 1920), x = cv.getContext('2d');
  for (let t = 0; t < a.duration; t += 0.9) a.draw(x, t);
});
test('track: las bolas no se salen, no se solapan ni saltan (el juego es justo)', () => {
  for (let s = 0; s < 12; s++) {
    const r = 62, v = 900, { path } = simulate(rng(`j${s}`), { n: 13, v, s: 5 }, r);
    path.forEach((fr, f) => fr.forEach(([x, y], i) => {
      assert.ok(x >= 80 + r - 1 && x <= 1000 - r + 1 && y >= 530 + r - 1 && y <= 1450 - r + 1);
      if (f) assert.ok(Math.hypot(x - path[f - 1][i][0], y - path[f - 1][i][1]) < r, 'salto mayor que un radio');
      for (let j = i + 1; j < fr.length; j++) assert.ok(Math.hypot(x - fr[j][0], y - fr[j][1]) > r * 1.7, 'solape');
    }));
  }
});
test('turno actual', () => {
  const s = { a: '12:10', b: '17:40', c: '23:10' };
  assert.equal(currentSlot(s, new Date('2027-01-01T12:12:00Z')), '2027-01-01-a');
  assert.equal(currentSlot(s, new Date('2027-01-01T17:25:00Z')), '2027-01-01-b');
  assert.equal(currentSlot(s, new Date('2027-01-01T03:00:00Z')), '2026-12-31-c');
});
test('candidatas a anuncio: exige 24 h, 5 piezas y 3× la mediana', () => {
  const mk = (id, views, h) => ({ id, publishedAt: new Date(Date.now() - h * 36e5).toISOString(), s: signals({ duration: 20 }, { views, reach: views }) });
  const base = [100, 200, 300, 400].map((v, i) => mk(`p${i}`, v, 48));
  assert.equal(adCandidates([...base]).length, 0);
  assert.deepEqual(adCandidates([...base, mk('top', 5000, 48)]).map((r) => r.id), ['top']);
  assert.equal(adCandidates([...base, mk('reciente', 9000, 3), mk('x', 250, 48)]).length, 0);
});
test('el primer fotograma ya muestra el juego (nunca un fondo vacío)', async () => {
  for (const p of all) {
    const s = await buildScene({ id: 't2', ...p }), cv = createCanvas(1080, 1920), x = cv.getContext('2d');
    const ink = (t) => { s.draw(x, t); const d = x.getImageData(80, 560, 920, 860).data; let n = 0; for (let i = 0; i < d.length; i += 400) if (Math.abs(d[i] - d[0]) + Math.abs(d[i + 1] - d[1]) + Math.abs(d[i + 2] - d[2]) > 40) n++; return n; };
    assert.ok(ink(0) > 0.6 * ink(0.8) && ink(0) > 20, `${p.format}/${p.params?.kind ?? ''}: ${ink(0)} frente a ${ink(0.8)}`);
  }
});
test('cups: la respuesta coincide con seguir la bola intercambio a intercambio', () => {
  for (let s = 0; s < 50; s++) {
    const { seq, end } = shuffleCups(rng(`c${s}`), 4, 11, s % 4); let at = s % 4;
    for (const [a, b] of seq) at = at === a ? b : at === b ? a : at;
    assert.equal(at, end);
  }
});
test('count: el total es la suma real y la caja nunca queda en negativo', () => {
  for (let s = 0; s < 50; s++) {
    const { ev, total } = plan(rng(`n${s}`)); let n = 0;
    for (const e of ev) { n += e.d; assert.ok(n >= 0 && n <= 12); }
    assert.equal(n, total);
  }
});
test('arranque rápido: algo se mueve de forma visible en el primer medio segundo', async () => {
  for (const p of all) {
    const s = await buildScene({ id: 't3', ...p, params: { ...p.params, start: 'fast' } }), cv = createCanvas(1080, 1920), x = cv.getContext('2d');
    const px = (t) => { s.draw(x, t); return x.getImageData(60, 520, 960, 920).data; };
    const a = px(0), b = px(0.5); let n = 0, all_ = 0;
    for (let i = 0; i < a.length; i += 80) { all_++; if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 40) n++; }
    assert.ok(n / all_ > 0.01, `${p.format}/${p.params?.kind ?? p.params?.preset ?? ''}: ${(100 * n / all_).toFixed(2)} %`);
  }
});
test('arranque rápido: la bola roja se ve al menos 0,7 s antes de esconderse (juego limpio)', async () => {
  for (const p of all.filter((q) => ['cups', 'track'].includes(q.format))) {
    const s = await buildScene({ id: 't4', ...p, params: { ...p.params, start: 'fast' } }), cv = createCanvas(1080, 1920), x = cv.getContext('2d');
    for (const t of [0, 0.35, 0.7]) {
      s.draw(x, t); const d = x.getImageData(0, 520, 1080, 920).data; let n = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i] === 255 && d[i + 1] === 46 && d[i + 2] === 76) n++;
      assert.ok(n > 4000, `${p.format}/${p.params?.preset} en ${t} s: ${n} píxeles rojos`);
    }
  }
});
