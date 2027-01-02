// DUO: Ojo y Cerebro, dos personajes propios en escenas cortas de humor cotidiano. Acaba en el remate, sin cierre, para que enlace en bucle.
// Diseño propio: Ojo es un globo ocular con párpado; Cerebro, una masa rosa con cejas. Nada de corazones ni gafas (ya hay tiras famosas con eso).
import { C, W, H, bg, disc, text, pill, clamp, lerp, easeOut, easeBack } from '../theme.mjs';

const PINK = '#FF9DB0', FOLD = '#DB5F7C', LID = '#FFC23D';
// Gestos de Ojo: lid párpado, p pupila, dx/dy mirada, m boca, red venas. De Cerebro: brow cejas, m boca, lid ojos, dx mirada.
export const E = {
  calm: { lid: 0.16, p: 1, m: 'flat' }, sleepy: { lid: 0.5, p: 1, m: 'smile' }, asleep: { lid: 0.8, p: 1, m: 'flat' }, wide: { lid: 0, p: 0.55, m: 'o' },
  tired: { lid: 0.42, p: 0.9, m: 'frown', red: 1 }, wired: { lid: 0, p: 0.45, m: 'wavy', red: 1 }, happy: { lid: 0.1, p: 1.15, m: 'smile' }, dead: { lid: 0.45, p: 0.8, m: 'flat', front: 1 },
};
export const B = {
  calm: { brow: 0, m: 'smile' }, evil: { brow: 1, m: 'grin' }, happy: { brow: -0.5, m: 'grin' }, blank: { brow: -0.7, m: 'flat', front: 1 }, panic: { brow: -1, m: 'o', arms: 1 }, asleep: { brow: 0, m: 'smile', lid: 1 }, shy: { brow: -0.9, m: 'wavy', away: 1 },
};
/** Cada línea: [quién, texto, gesto de Ojo, gesto de Cerebro, extras]. quién: E Ojo, B Cerebro, X alguien fuera de plano, null nadie. */
export const EPISODES = {
  night: { n: 1, title: 'My brain at 3 AM', bg: '#2B2358', scene: 'night', lines: [
    ['E', 'Finally. Sleep.', 'sleepy', 'calm', { clock: '3:07 AM' }], ['B', 'Hey. Quick question.', 'asleep', 'evil'], ['E', 'No.', 'asleep', 'evil'],
    ['B', 'Remember what\nyou said in 2014?', 'wide', 'happy'], ['E', "Please don't.", 'wide', 'evil'], ['B', 'I saved it in 4K.', 'wide', 'evil'], [null, '', 'wired', 'asleep', { clock: '5:42 AM', d: 2.1, zzz: 1 }]] },
  scroll: { n: 2, title: 'Just one more video', bg: '#173B57', scene: 'phone', lines: [
    ['E', "I'm burning. Stop.", 'tired', 'happy', { clock: '11:48 PM' }], ['B', 'One more.', 'tired', 'happy'], ['E', 'You said that\nhours ago.', 'tired', 'calm', { clock: '2:31 AM' }],
    ['B', 'That was a different\none more.', 'dead', 'evil'], ['E', 'We get up at 6.', 'tired', 'blank'], ['B', 'Then sleeping now\nmakes no sense.', 'wired', 'happy', { extra: 1 }]] },
  room: { n: 3, title: 'Walking into a room', bg: '#12C9A0', scene: 'kitchen', lines: [
    ['E', "OK. We're here.", 'calm', 'happy'], ['B', 'Great.', 'calm', 'happy'], ['E', 'What did we need?', 'calm', 'calm'],
    ['B', 'I thought you knew.', 'wide', 'blank'], [null, '', 'dead', 'blank', { d: 1 }], ['B', 'Open the fridge.\nLook busy.', 'dead', 'shy', { extra: 1.1 }]] },
  phone: { n: 4, title: 'Looking for my phone', bg: '#3A2A6B', scene: 'dark', lines: [
    ['E', "I can't find it.", 'wide', 'calm'], ['B', 'PANIC.', 'wide', 'panic'], ['E', "It's too dark.", 'calm', 'panic'], ['B', "Use the phone's\nflashlight.", 'calm', 'happy'],
    ['E', "Good idea.\nStill can't see it.", 'calm', 'calm', { beam: 1 }], [null, '', 'dead', 'blank', { beam: 1, d: 1.2 }], ['B', 'We tell no one.', 'dead', 'shy', { beam: 1, extra: 1.1 }]] },
  names: { n: 5, title: 'Meeting someone new', bg: '#FF7A3D', scene: 'street', lines: [
    ['X', "Hi! I'm Daniel!", 'happy', 'happy'], ['E', 'Got the face.', 'happy', 'calm'], ['B', 'Got the shoes.', 'happy', 'happy'], ['E', 'And the name?', 'calm', 'calm'],
    ['B', 'Great shoes.', 'wide', 'blank'], ['X', 'See you around!', 'wide', 'panic'], ['E', 'Bye... buddy!', 'dead', 'shy', { extra: 1.1 }]] },
};
export function timing(ep) {
  let t = 0, clock = null;
  return ep.lines.map(([who, str, eye, brain, o = {}]) => {
    clock = o.clock ?? clock; const words = str ? str.split(/\s+/).length : 0, d = o.d ?? Math.max(1.05, 0.62 + words * 0.27) + (o.extra ?? 0), r = { who, str, eye, brain, ...o, clock, t, d }; t += d; return r;
  });
}

const line = (x, pts, w, col) => { x.strokeStyle = col; x.lineWidth = w; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(pts[0], pts[1]); if (pts.length === 6) x.quadraticCurveTo(...pts.slice(2)); else x.lineTo(pts[2], pts[3]); x.stroke(); };
function mouth(x, kind, cy, w, open) {
  if (open > 0.15) { x.fillStyle = C.ink; x.beginPath(); x.ellipse(0, cy, w * 0.55, 10 + open * 24, 0, 0, 7); x.fill(); x.fillStyle = C.red; x.beginPath(); x.ellipse(0, cy + 6 + open * 10, w * 0.3, open * 10, 0, 0, 7); x.fill(); return; }
  if (kind === 'o') { x.fillStyle = C.ink; x.beginPath(); x.ellipse(0, cy, 17, 23, 0, 0, 7); x.fill(); return; }
  if (kind === 'grin') { x.fillStyle = C.ink; x.beginPath(); x.moveTo(-w, cy - 14); x.quadraticCurveTo(0, cy + 74, w, cy - 14); x.closePath(); x.fill(); x.fillStyle = C.cream; x.beginPath(); x.moveTo(-w * 0.8, cy - 8); x.quadraticCurveTo(0, cy + 24, w * 0.8, cy - 8); x.closePath(); x.fill(); return; }
  if (kind === 'wavy') { x.strokeStyle = C.ink; x.lineWidth = 12; x.lineCap = 'round'; x.beginPath(); for (let i = 0; i <= 20; i++) { const u = i / 20; x.lineTo(lerp(-w * 0.8, w * 0.8, u), cy + Math.sin(u * Math.PI * 3) * 9); } x.stroke(); return; }
  const k = kind === 'smile' ? 26 : kind === 'frown' ? -24 : 0; line(x, [-w * 0.7, cy - k / 3, 0, cy + k, w * 0.7, cy - k / 3], 12, C.ink);
}
function limbs(x, side, up, wob) {
  for (const s of [-1, 1]) {
    line(x, [s * 62, 150, s * 66, 236], 26, C.ink); x.fillStyle = C.ink; x.beginPath(); x.ellipse(s * 80, 244, 46, 20, 0, 0, 7); x.fill();
    line(x, up ? [s * 165, 0, s * 260, -30, s * 235, -150 + wob * 30 * s] : [s * 168, 40, s * 236, 70, s * 222, 138 + wob * 12 * s], 24, C.ink);
  }
}
/** Estira y encoge desde los pies: da vida al que habla. */
function stage(x, cx, cy, k, fn) { x.save(); x.translate(cx, cy + 260); x.scale(1 - k * 0.5, 1 + k); x.translate(0, -260); fn(); x.restore(); }

export function eyeGuy(x, cx, cy, g, { t, talk, k, look }) {
  stage(x, cx, cy, k, () => {
    limbs(x, -1, false, Math.sin(t * 3)); disc(x, 0, 0, 196, C.ink); disc(x, 0, 0, 180, C.cream);
    x.save(); x.beginPath(); x.arc(0, 0, 180, 0, 7); x.clip();
    if (g.red) for (const a of [0.15, 0.55, 2.6, 3.0, 3.5, 5.9]) { const c = Math.cos(a), s = Math.sin(a); line(x, [c * 180, s * 180, c * 145 + 12, s * 145 - 10, c * 112, s * 112], 7, '#FF6B7E'); }
    const dx = g.front ? 0 : look * 40, dy = -36;
    disc(x, dx, dy, 98, C.ink); disc(x, dx, dy, 85, C.sky); disc(x, dx, dy, 54 * g.p, C.ink); disc(x, dx - 26, dy - 30, 19, C.cream);
    const blink = (t + 0.9) % 2.7 < 0.11 && g.lid < 0.6 && g.p > 0.7 ? 0.78 : g.lid, ly = -180 + 330 * blink;
    if (blink > 0.02) { x.fillStyle = LID; x.beginPath(); x.moveTo(-200, -200); x.lineTo(200, -200); x.lineTo(200, ly); x.quadraticCurveTo(0, ly + (blink > 0.7 ? 46 : 12), -200, ly); x.fill(); line(x, [-200, ly, 0, ly + (blink > 0.7 ? 46 : 12), 200, ly], 14, C.ink); }
    x.restore(); mouth(x, g.m, 122, 50, talk);
  });
}
const BLOB = [[-98, -62, 92], [0, -112, 100], [98, -62, 92], [-134, 32, 84], [134, 32, 84], [-66, 92, 90], [66, 92, 90], [0, 0, 130]];
export function brainGuy(x, cx, cy, g, { t, talk, k, look }) {
  stage(x, cx, cy, k, () => {
    limbs(x, 1, g.arms, Math.sin(t * (g.arms ? 22 : 3))); for (const [a, b, r] of BLOB) disc(x, a, b, r + 15, C.ink); for (const [a, b, r] of BLOB) disc(x, a, b, r, PINK);
    for (const p of [[0, -205, 14, -165, 0, -118], [-120, -128, -70, -130, -62, -84], [120, -128, 70, -130, 62, -84], [-205, 20, -160, 10, -150, 52], [205, 20, 160, 10, 150, 52], [-110, 150, -96, 112, -124, 92], [110, 150, 96, 112, 124, 92]]) line(x, p, 13, FOLD);
    for (const s of [-1, 1]) {
      const ex = s * 54, ey = -18;
      if (g.lid || (t + 1.1) % 3.1 < 0.1) line(x, [ex - 34, ey, ex, ey + 22, ex + 34, ey], 12, C.ink);
      else { disc(x, ex, ey, 48, C.ink); disc(x, ex, ey, 39, C.cream); disc(x, ex + (g.front ? 0 : look * 15 * (g.away ? -1 : 1)), ey + (g.away ? -14 : 2), 18, C.ink); }
      line(x, [ex - 34, ey - 64 + s * -g.brow * -16, ex + 34, ey - 64 + s * g.brow * -16], 15, C.ink);
    }
    mouth(x, g.m, 74, 52, talk);
  });
}
function bubble(x, str, sx, cx, s, off) {
  const lines = str.split('\n'), size = 78; x.save(); x.font = `${size}px RubikX`;
  const w = Math.max(200, Math.max(...lines.map((l) => x.measureText(l).width)) + 110), h = lines.length * 92 + 74; cx = clamp(cx, 60 + w / 2, W - 60 - w / 2);
  const cy = 800 - h / 2, ty = off ? 560 : 880; x.translate(sx, ty); x.scale(s, s); x.translate(-sx, -ty);
  const shape = (g) => { x.beginPath(); x.roundRect(cx - w / 2 - g, cy - h / 2 - g, w + g * 2, h + g * 2, 52 + g); x.fill(); };
  const tail = (g) => { const bx = clamp(sx, cx - w / 2 + 90, cx + w / 2 - 90); if (off) return; x.beginPath(); x.moveTo(bx - 38 - g, 780); x.lineTo(sx, 872 + g * 1.5); x.lineTo(bx + 38 + g, 780); x.closePath(); x.fill(); };
  x.fillStyle = C.ink; shape(14); tail(14); x.fillStyle = off ? C.yellow : C.cream; shape(0); tail(0);
  lines.forEach((l, i) => text(x, l, cy + (i - (lines.length - 1) / 2) * 92 + 4, { size, family: 'RubikX', cx, color: C.ink, max: 900 })); x.restore();
}
function scenery(x, kind, t) {
  const floor = 1385;
  if (kind === 'night' || kind === 'dark' || kind === 'phone') {
    for (let i = 0; i < 16; i++) { const a = (i * 397) % 1000 + 40, b = 430 + (i * 263) % 420; disc(x, a, b, 4 + (i % 3) * 2, `rgba(255,246,227,${0.25 + 0.2 * Math.sin(t * 2 + i)})`); }
    if (kind === 'night') { disc(x, 900, 900, 62, C.cream); disc(x, 874, 884, 56, '#2B2358'); }
  }
  if (kind === 'kitchen') { x.fillStyle = C.ink; x.beginPath(); x.roundRect(396, 846, 288, 560, 40); x.fill(); x.fillStyle = C.cream; x.beginPath(); x.roundRect(410, 860, 260, 540, 30); x.fill(); x.fillStyle = C.ink; x.fillRect(410, 1040, 260, 12); x.fillRect(620, 920, 16, 80); x.fillRect(620, 1090, 16, 130); }
  if (kind === 'street') for (let i = 0; i < 3; i++) { x.fillStyle = 'rgba(21,18,26,0.12)'; x.beginPath(); x.roundRect(90 + i * 330, 880 - (i % 2) * 90, 240, floor - 880 + (i % 2) * 90, [20, 20, 0, 0]); x.fill(); }
  x.fillStyle = 'rgba(21,18,26,0.28)'; x.fillRect(0, floor, W, H - floor);
}

export function build({ params, handle }) {
  const ep = EPISODES[params.episode ?? 'night'], beats = timing(ep), end = beats.at(-1).t + beats.at(-1).d, events = [], EX = 292, BX = 782, CY = 1130;
  beats.forEach((b, i) => {
    if (b.clock && i && b.clock !== beats[i - 1].clock) events.push({ t: b.t, type: 'whoosh' });
    if (!b.who) { events.push({ t: b.t + 0.05, type: 'low' }); return; }
    const n = Math.min(12, Math.max(2, Math.round(b.str.length / 2.6)));
    for (let k = 0; k < n; k++) { const v = (k * 7 + i * 3) % 5; events.push({ t: b.t + 0.04 + k * 0.085, type: b.who === 'E' ? 'knock' : 'pop', f: b.who === 'E' ? 250 + v * 22 : b.who === 'B' ? 560 + v * 48 : 400 + v * 30, g: b.who === 'E' ? 0.3 : 0.17, pan: b.who === 'E' ? -0.35 : b.who === 'B' ? 0.35 : 0 }); }
  });
  const dark = ep.scene !== 'kitchen' && ep.scene !== 'street', fg = dark ? C.cream : C.ink;
  return {
    duration: end, cover: 0.5, events, bed: { to: end, g: 0.32, bpm: 96 }, answer: `${ep.title}: ${beats.filter((b) => b.str).at(-1).str.replace('\n', ' ')}`,
    draw(x, now) {
      const b = beats.findLast((q) => now >= q.t) ?? beats[0], u = now - b.t, n = b.str.length, speaking = b.who && u < Math.min(b.d - 0.25, 0.1 + n * 0.045), op = speaking ? Math.abs(Math.sin(u * 17)) : 0;
      bg(x, ep.bg); scenery(x, ep.scene, now); text(x, ep.title, 330, { size: 84, color: fg, max: 900 });
      if (b.clock) pill(x, b.clock, 452, { bgc: C.ink, color: C.red, size: 62, h: 104, padX: 44 });
      const hop = (w) => (b.who === w ? 0.09 * Math.exp(-u * 5) * Math.cos(u * 22) + op * 0.025 : 0) + Math.sin(now * 2.6 + (w === 'B' ? 1.6 : 0)) * 0.012, flinch = b.eye === 'wide' ? 0.1 * Math.exp(-u * 6) : 0;
      if (b.beam) { const k = easeOut(u / 0.3) || 1, sw = Math.sin(now * 2.2) * 50; x.fillStyle = 'rgba(255,212,4,0.28)'; x.beginPath(); x.moveTo(478, 1180); x.lineTo(lerp(478, 1080, k), 960 + sw); x.lineTo(lerp(478, 1080, k), 1380 + sw); x.closePath(); x.fill(); }
      eyeGuy(x, EX, CY, E[b.eye], { t: now, talk: b.who === 'E' ? op : 0, k: hop('E') + flinch, look: b.beam || b.who !== 'X' ? 1 : 0 });
      brainGuy(x, BX, CY, B[b.brain], { t: now, talk: b.who === 'B' ? op : 0, k: hop('B'), look: b.who === 'X' ? 0 : -1 });
      if (b.beam || ep.scene === 'phone') { const px = ep.scene === 'phone' ? 530 : 486, py = ep.scene === 'phone' ? 1230 : 1180; x.save(); x.translate(px, py); x.rotate(ep.scene === 'phone' ? -0.06 : 0.5); if (ep.scene === 'phone') disc(x, 0, 0, 150 + Math.sin(now * 9) * 8, 'rgba(47,181,255,0.25)'); x.fillStyle = C.ink; x.beginPath(); x.roundRect(-52, -90, 104, 180, 22); x.fill(); x.fillStyle = b.beam ? C.yellow : [C.sky, C.mint, C.red, C.yellow][Math.floor(now / 0.9) % 4]; x.beginPath(); x.roundRect(-40, -74, 80, 148, 10); x.fill(); x.restore(); }
      if (b.zzz) for (let i = 0; i < 3; i++) { const z = (now * 0.5 + i / 3) % 1; text(x, 'Z', lerp(900, 640, z), { cx: 860 + z * 110, size: 60 + z * 60, color: C.cream, alpha: 1 - z }); }
      if (b.who) { const s = now < 0.3 && b === beats[0] ? lerp(0.86, 1, easeBack(now / 0.3)) : easeBack(u / 0.22); bubble(x, b.str, b.who === 'E' ? EX : b.who === 'B' ? BX : W / 2, b.who === 'E' ? 420 : b.who === 'B' ? 660 : W / 2, Math.max(0.01, s), b.who === 'X'); }
      pill(x, handle ? `EYE & BRAIN ${ep.n} · @${handle}` : `EYE & BRAIN ${ep.n}`, 1458, { bgc: 'rgba(21,18,26,0.55)', color: C.cream, size: 36, h: 70 });
    },
  };
}
