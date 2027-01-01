import test from 'node:test';
import assert from 'node:assert/strict';
import { createCanvas } from '@napi-rs/canvas';
import { buildScene } from '../src/render.mjs';
import { simulate } from '../src/formats/track.mjs';
import { shuffleCups } from '../src/formats/cups.mjs';
import { plan } from '../src/formats/count.mjs';
import { TRICKS, plain } from '../src/formats/trick.mjs';
import { EPISODES, timing } from '../src/formats/duo.mjs';
import { rng } from '../src/rng.mjs';
import { currentSlot } from '../src/cli.mjs';
import { adCandidates, signals } from '../src/metrics.mjs';

const all = [
  ...['classic', 'short', 'brutal'].map((preset) => ({ format: 'track', params: { preset } })),
  ...['eyes', 'gap', 'moon', 'color'].map((kind) => ({ format: 'odd', params: { kind } })),
  ...['lilac', 'tusi', 'breathing', 'steps', 'munker', 'ebbinghaus'].map((kind) => ({ format: 'illusion', params: { kind } })),
  { format: 'change' }, { format: 'memory' }, { format: 'count' },
  ...['classic', 'short'].map((preset) => ({ format: 'cups', params: { preset } })),
  ...Object.keys(TRICKS).map((trick) => ({ format: 'trick', params: { trick } })),
  ...Object.keys(EPISODES).map((episode) => ({ format: 'duo', params: { episode } })),
];
for (const p of all) test(`escena ${p.format}/${p.params?.kind ?? p.params?.preset ?? p.params?.trick ?? p.params?.episode ?? 'base'}: determinista y sin errores en toda su duración`, async () => {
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
// Evalúa «16% of 25», «97 × 96», «100 - 3 - 4»… con aritmética propia, sin usar los datos de la pieza.
const calc = (s) => { const e = s.replace(/% of/g, '/100*').replace(/×/g, '*').replace(/÷/g, '/'); assert.match(e, /^[\d+\-*/ .]+$/, s); return Number(Function(`return ${e}`)().toFixed(9)); };
test('trick: todas las operaciones que salen en pantalla son correctas', () => {
  let checked = 0;
  for (const [id, tr] of Object.entries(TRICKS)) {
    for (const p of [tr, tr.you]) assert.equal(calc(p.q), p.a, `${id}: ${p.q}`);
    assert.equal(plain(tr.show), tr.q); assert.equal(Number(plain(tr.you.fin)), tr.you.a);
    assert.equal(Number(plain(tr.steps.at(-1)[1])), tr.a, `${id}: el último paso debe ser la respuesta`);
    for (const l of [...tr.steps.map((s) => s[1]), ...tr.you.how]) for (const eq of plain(l).split(/ {3,}/).filter((q) => q.includes('='))) { const [a, b] = eq.split('='); assert.equal(calc(a), Number(b), `${id}: ${eq}`); checked++; }
  }
  assert.ok(checked >= 14, `solo ${checked} operaciones comprobadas`);
});
test('trick: las reglas que se afirman valen para todos los casos a los que se refieren', () => {
  for (let a = 1; a < 100; a++) assert.equal((a * 10 + 5) ** 2, Number(`${a * (a + 1)}25`));
  for (let a = 1; a <= 100; a++) for (let b = 1; b <= 100; b++) assert.ok(Math.abs((a / 100) * b - (b / 100) * a) < 1e-9);
  for (let a = 91; a < 100; a++) for (let b = 91; b < 100; b++) assert.equal(a * b, (100 - (100 - a) - (100 - b)) * 100 + (100 - a) * (100 - b));
  for (let v = 100; v < 1000; v++) if (v % 10) { const [p, q, r] = String(v).split('').map(Number); assert.equal(1000 - v, (9 - p) * 100 + (9 - q) * 10 + (10 - r)); }
  for (let p = 1; p < 10; p++) for (let q = 0; p + q < 10; q++) assert.equal((p * 10 + q) * 11, Number(`${p}${p + q}${q}`));
});
test('duo: cada frase da tiempo a leerse, cabe en pantalla y el episodio dura de 8 a 15 s', () => {
  const x = createCanvas(10, 10).getContext('2d'); x.font = '78px RubikX';
  for (const [id, ep] of Object.entries(EPISODES)) {
    const b = timing(ep), end = b.at(-1).t + b.at(-1).d; assert.ok(end >= 8 && end <= 15, `${id}: ${end} s`);
    for (const q of b.filter((v) => v.str)) {
      assert.ok(q.d >= 0.5 + q.str.split(/\s+/).length * 0.27, `${id}: «${q.str}» dura ${q.d} s`);
      for (const l of q.str.split('\n')) assert.ok(x.measureText(l).width + 110 <= 960, `${id}: «${l}» no cabe`);
      assert.ok(q.str.split('\n').length <= 2);
    }
  }
});
