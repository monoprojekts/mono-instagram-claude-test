// FACT: por qué tu cerebro hace cosas raras. Información con fuente, explicada por Ojo y Cerebro. El mismo guion sale como reel o como carrusel (recorte 4:5).
import { C, W, H, bg, disc, text, pill, clamp, lerp, easeOut, easeBack } from '../theme.mjs';
import { E, B, eyeGuy, brainGuy } from './duo.mjs';

/** Cada pantalla: [texto, dibujo, gesto de Ojo, gesto de Cerebro, extras]. Solo afirmaciones comprobadas; la fuente va en la última. */
export const FACTS = {
  clock: { bg: C.yellow, source: 'Yarrow et al., Nature, 2001', slides: [
    ['Look at a clock.\nThe first second\nfeels too long.', 'frozen', 'wide', 'evil'], ["It's not the clock.\nIt's your brain.", 'clock', 'wide', 'happy'], ['When your eyes jump,\nyour view blurs\nfor a moment.', 'jump', 'wide', 'calm'],
    ['Your brain hides\nthat gap.', 'gap', 'calm', 'shy'], ['It pretends you were\nalready looking\nat the clock.', 'clock', 'tired', 'happy'], ['So that second\nfeels longer.\nTry it now.', 'frozen', 'happy', 'evil']] },
  mirror: { bg: C.violet, dark: 1, source: 'Dodge, Psychological Review, 1900', slides: [
    ["You can't see\nyour own eyes move\nin a mirror.", 'mirror', 'wide', 'evil'], ['Try it. Look at\nyour left eye.\nThen your right.', 'mirror', 'calm', 'happy', { look: 1 }], ['Your eyes moved.\nBut you never\nsaw it happen.', 'jump', 'wide', 'calm'],
    ['Your brain turns\nyour vision down\nwhile your eyes jump.', 'gap', 'dead', 'happy'], ['Now try your selfie\ncamera. This time\nyou can catch it.', 'phone', 'happy', 'panic', { sub: 'The video arrives a moment late.' }], ['Send this to\nsomeone near\na mirror.', 'mirror', 'happy', 'evil', { look: -1 }]] },
  tickle: { bg: C.mint, source: 'Blakemore et al., Nature Neuroscience, 1998', slides: [
    ['Try to tickle\nyourself.', 'hand', 'calm', 'evil'], ["It barely works.\nHere's why.", 'hand', 'dead', 'happy'], ['Your brain predicts\nhow your own touch\nwill feel.', 'predict', 'calm', 'happy'],
    ['So it turns\nthat feeling down.', 'down', 'sleepy', 'calm'], ["Someone else's hand?\nNo prediction.\nFull tickle.", 'hands', 'wide', 'panic'], ['Send this to\nthe person who\ntickles you.', 'hands', 'happy', 'panic']] },
  yawn: { bg: C.sky, source: 'Research by R. R. Provine', slides: [
    ['This post is trying\nto make you yawn.', 'yawn0', 'calm', 'evil'], ['Yaaaaawn.', 'yawn1', 'sleepy', 'evil'], ['Yawns spread.\nSeeing one can\nset you off.', 'yawn1', 'asleep', 'happy'],
    ['Hearing one can too.\nSo can reading\nabout one.', 'yawn2', 'sleepy', 'calm'], ['Scientists still\nargue about why.', 'yawn0', 'tired', 'blank'], ['Which slide got you?\nSend it to someone\nand wait.', 'yawn1', 'asleep', 'evil']] },
};
export const CROP = { y: 200, h: 1350 };
export const timing = (f) => { let t = 0; return f.slides.map(([head, prop, eye, brain, o = {}]) => { const d = Math.max(1.7, 0.9 + `${head} ${o.sub ?? ''}`.split(/\s+/).filter(Boolean).length * 0.28), r = { head, prop, eye, brain, ...o, t, d }; t += d; return r; }); };

const PX = W / 2, PY = 850, R = 168, ring = (x, r, c) => { disc(x, PX, PY, r + 16, C.ink); disc(x, PX, PY, r, c); };
const stroke = (x, w, c, ...p) => { x.strokeStyle = c; x.lineWidth = w; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke(); };
function bigEye(x, cx, r, dx, lid = 0) { disc(x, cx, PY, r + 14, C.ink); disc(x, cx, PY, r, C.cream); x.save(); x.beginPath(); x.arc(cx, PY, r, 0, 7); x.clip(); disc(x, cx + dx, PY, r * 0.52, C.sky); disc(x, cx + dx, PY, r * 0.3, C.ink); disc(x, cx + dx - r * 0.15, PY - r * 0.17, r * 0.11, C.cream); if (lid) { x.fillStyle = C.ink; x.globalAlpha = 0.82 * lid; x.fillRect(cx - r, PY - r, r * 2, r * 2); } x.restore(); }
function hand(x, cx, cy, s, t, col, flip = 1) {
  x.save(); x.translate(cx, cy); x.scale(s * flip, s);
  for (const [w, c] of [[74, C.ink], [48, col]]) { for (let i = 0; i < 4; i++) { const a = -0.42 + i * 0.28, k = 150 + (i === 1 || i === 2 ? 26 : 0) + Math.sin(t * 11 + i * 1.5) * 20; stroke(x, w, c, [-54 + i * 36, 0], [-54 + i * 36 + Math.sin(a) * k, -Math.cos(a) * k]); } stroke(x, w, c, [50, 50], [132, -18 + Math.sin(t * 9) * 8]); x.fillStyle = c; x.beginPath(); x.roundRect(-80 - (w > 50 ? 13 : 0), -30 - (w > 50 ? 13 : 0), 160 + (w > 50 ? 26 : 0), 150 + (w > 50 ? 26 : 0), 56); x.fill(); } x.restore();
}
function prop(x, kind, t, look = 0) {
  if (kind === 'clock' || kind === 'frozen') {
    ring(x, R, C.cream); for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; stroke(x, i % 3 ? 8 : 15, C.ink, [PX + Math.sin(a) * 148, PY - Math.cos(a) * 148], [PX + Math.sin(a) * (i % 3 ? 134 : 122), PY - Math.cos(a) * (i % 3 ? 134 : 122)]); }
    stroke(x, 17, C.ink, [PX, PY], [PX - 62, PY - 44]); stroke(x, 13, C.ink, [PX, PY], [PX + 50, PY - 92]);
    const n = kind === 'frozen' ? Math.max(0, Math.floor(t - 0.9)) : Math.floor(t * 1.4), shake = kind === 'frozen' && t < 1.9 ? Math.sin(t * 34) * 0.035 : 0, a = 1.05 + n * 0.105 + shake; stroke(x, 9, C.red, [PX - Math.sin(a) * 30, PY + Math.cos(a) * 30], [PX + Math.sin(a) * 132, PY - Math.cos(a) * 132]); disc(x, PX, PY, 15, C.red);
  }
  const jump = Math.floor(t / 0.8) % 2 ? 1 : -1, mid = clamp((t % 0.8) / 0.13), dx = lerp(-jump, jump, easeOut(mid)) * 52;
  if (kind === 'jump') { bigEye(x, PX - 185, 138, dx); bigEye(x, PX + 185, 138, dx); if (mid < 1) for (const s of [-1, 1]) stroke(x, 12, C.cream, [PX + s * 185 - 50, PY + 172], [PX + s * 185 + 50, PY + 172]); }
  if (kind === 'gap') { const k = mid < 1 ? 1 : clamp(1 - ((t % 0.8) - 0.13) / 0.2); bigEye(x, PX - 185, 138, dx, Math.max(k, 0.35)); bigEye(x, PX + 185, 138, dx, Math.max(k, 0.35)); }
  if (kind === 'mirror') { x.save(); x.fillStyle = C.ink; x.beginPath(); x.roundRect(PX - 276, PY - 176, 552, 352, 70); x.fill(); x.fillStyle = C.yellow; x.beginPath(); x.roundRect(PX - 260, PY - 160, 520, 320, 58); x.fill(); x.fillStyle = '#BFE9FF'; x.beginPath(); x.roundRect(PX - 230, PY - 130, 460, 260, 40); x.fill(); x.restore(); const d = look ? look * 30 : Math.floor(t / 0.9) % 2 ? 30 : -30; bigEye(x, PX - 108, 84, d); bigEye(x, PX + 108, 84, d); }
  if (kind === 'phone') { x.fillStyle = C.ink; x.beginPath(); x.roundRect(PX - 250, PY - 156, 500, 312, 46); x.fill(); x.fillStyle = C.red; x.beginPath(); x.roundRect(PX - 226, PY - 132, 452, 264, 26); x.fill(); bigEye(x, PX - 102, 82, dx * 0.6); bigEye(x, PX + 102, 82, dx * 0.6); disc(x, PX, PY - 145, 6, C.cream); }
  if (kind === 'hand') hand(x, PX, PY + 50, 1, t, '#FFC79A'); if (kind === 'hands') { hand(x, PX - 180, PY + 50, 0.95, t, '#FFC79A'); hand(x, PX + 180, PY + 50, 0.95, t + 0.4, '#B9794F', -1); }
  if (kind === 'predict' || kind === 'down') {
    hand(x, PX - 190, PY + 50, 0.85, t, '#FFC79A'); const on = kind === 'down' ? clamp(1 - t / 0.8, 0.2) : 1; x.fillStyle = C.ink; x.beginPath(); x.roundRect(PX + 20, PY - 130, 330, 250, 40); x.fill();
    for (let i = 0; i < 5; i++) { const h = (60 + 110 * Math.abs(Math.sin(i * 1.3 + t * 3))) * on; x.fillStyle = kind === 'down' ? C.red : C.yellow; x.beginPath(); x.roundRect(PX + 52 + i * 56, PY + 90 - h, 38, h, 12); x.fill(); }
  }
  if (kind.startsWith('yawn')) {
    const k = kind === 'yawn0' ? 0.28 + 0.06 * Math.sin(t * 3) : 0.62 + 0.38 * easeOut(t / 0.9) + 0.03 * Math.sin(t * 4); ring(x, R + 8, C.yellow);
    for (const s of [-1, 1]) { x.strokeStyle = C.ink; x.lineWidth = 14; x.lineCap = 'round'; x.beginPath(); x.arc(PX + s * 74, PY - 62, 28, kind === 'yawn0' ? 0.1 : Math.PI + 0.1, kind === 'yawn0' ? Math.PI - 0.1 : -0.1); x.stroke(); if (k > 0.6) { x.fillStyle = C.sky; x.beginPath(); x.ellipse(PX + s * 124, PY - 28, 12, 18, 0, 0, 7); x.fill(); } }
    x.fillStyle = C.ink; x.beginPath(); x.ellipse(PX, PY + 62, 40 + 28 * k, 78 * k, 0, 0, 7); x.fill(); x.save(); x.clip(); x.fillStyle = C.red; x.beginPath(); x.ellipse(PX, PY + 62 + 62 * k, 44, 40 * k, 0, 0, 7); x.fill(); x.restore();
    if (kind === 'yawn2') for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { x.strokeStyle = C.ink; x.lineWidth = 12; x.beginPath(); x.arc(PX + s * 190, PY + 20, 30 + i * 34 + Math.sin(t * 6) * 4, s > 0 ? -0.6 : Math.PI - 0.6, s > 0 ? 0.6 : Math.PI + 0.6); x.stroke(); }
  }
}
function guy(x, fn, cx, g, o) { x.save(); x.translate(cx, 1222); x.scale(0.66, 0.66); fn(x, 0, 0, g, o); x.restore(); }
function screen(x, f, s, i, u, now, handle, still) {
  const fg = f.dark ? C.cream : C.ink, lines = s.head.split('\n'), pop = still ? 1 : i === 0 && u < 0.3 ? lerp(0.9, 1, easeBack(u / 0.3)) : lerp(0.72, 1, easeBack(u / 0.24)), size = lines.length > 2 ? 92 : 108, lh = size * 1.16, mid = s.sub ? 410 : 440;
  bg(x, f.bg); x.fillStyle = 'rgba(21,18,26,0.16)'; x.fillRect(0, 1385, W, H - 1385);
  lines.forEach((l, k) => text(x, l, mid + (k - (lines.length - 1) / 2) * lh, { size, color: fg, scale: pop, max: 960 })); if (s.sub) text(x, s.sub, 620, { size: 50, family: 'RubikX', color: fg, max: 920 });
  prop(x, s.prop, still ? 1.25 : u, s.look); const hop = (p) => (still ? 0 : 0.08 * Math.exp(-u * 5) * Math.cos(u * 20 + p) + Math.sin(now * 2.6 + p) * 0.012);
  guy(x, eyeGuy, 250, E[s.eye], { t: still ? 0.5 : now, talk: 0, k: hop(0), look: 1 }); guy(x, brainGuy, 830, B[s.brain], { t: still ? 0.5 : now, talk: 0, k: hop(1.4), look: -1 });
}
const tag = (handle) => (handle ? `@${handle}` : 'EYES VS BRAIN');

export function build({ params, handle }) {
  const f = FACTS[params.topic ?? 'clock'], beats = timing(f), end = beats.at(-1).t + beats.at(-1).d, events = [];
  beats.forEach((b, i) => { events.push({ t: b.t + 0.03, type: i ? 'whoosh' : 'pop', g: 0.3 }); if (/clock|frozen/.test(b.prop)) for (let k = b.prop === 'frozen' ? 1.9 : 0.71; k < b.d; k += b.prop === 'frozen' ? 1 : 0.714) events.push({ t: b.t + k, type: 'knock', f: 900, g: 0.25 }); });
  return {
    duration: end, cover: 0.5, events, bed: { to: end, g: 0.3, bpm: 100 }, answer: beats[0].head.replace(/\n/g, ' '),
    draw(x, now) { const i = Math.max(0, beats.findLastIndex((q) => now >= q.t)), b = beats[i]; screen(x, f, b, i, now - b.t, now, handle, false); pill(x, i === beats.length - 1 ? f.source : tag(handle), 1458, { bgc: 'rgba(21,18,26,0.6)', color: C.cream, size: 36, h: 70 }); },
  };
}
/** Carrusel: una imagen de 1080×1350 por pantalla. */
export function slides({ params, handle }) {
  const f = FACTS[params.topic ?? 'mirror'], all = timing(f);
  return all.map((b, i) => (x) => { x.save(); x.translate(0, -CROP.y); screen(x, f, b, i, 9, 0.5, handle, true); pill(x, i === 0 ? 'SWIPE  →' : i === all.length - 1 ? f.source : tag(handle), 1458, { bgc: i === 0 ? C.ink : 'rgba(21,18,26,0.6)', color: i === 0 ? C.yellow : C.cream, size: i === 0 ? 48 : 36, h: i === 0 ? 84 : 70 }); x.restore(); });
}
