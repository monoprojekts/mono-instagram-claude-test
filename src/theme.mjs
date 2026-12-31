import { GlobalFonts } from '@napi-rs/canvas';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const font = (p, n) => {
  if (!GlobalFonts.registerFromPath(path.join(ROOT, 'node_modules/@fontsource', p), n)) throw new Error(`Falta la fuente ${n}: ejecuta npm ci`);
};
font('dela-gothic-one/files/dela-gothic-one-latin-400-normal.woff2', 'Dela');
font('rubik/files/rubik-latin-800-normal.woff2', 'RubikX');

export const W = 1080, H = 1920, FPS = 30;
// Zona segura de Reels: la interfaz tapa ~220 px arriba, ~400 px abajo y ~110 px a la derecha en la mitad inferior.
export const SAFE = { top: 230, bottom: 1500, left: 70, right: 1010 };
export const C = {
  ink: '#15121A', cream: '#FFF6E3', yellow: '#FFD404', red: '#FF2E4C',
  violet: '#5A31F4', mint: '#12C9A0', sky: '#2FB5FF', grey: '#8E8A96',
};

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export const easeOut = (k) => 1 - (1 - clamp(k)) ** 3;
export const easeBack = (k) => { k = clamp(k); const c = 1.70158; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; };

export function bg(x, color) { x.fillStyle = color; x.fillRect(0, 0, W, H); }

export function disc(x, cx, cy, r, color) { x.fillStyle = color; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill(); }

/** Texto centrado que se ajusta al ancho. Acepta saltos de línea. Devuelve la Y inferior. */
export function text(x, str, cy, { size = 96, color = C.ink, max = 920, family = 'Dela', lh = 1.12, cx = W / 2, scale = 1, alpha = 1 } = {}) {
  const lines = String(str).split('\n');
  x.save();
  x.globalAlpha *= alpha;
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = color;
  x.font = `${size}px ${family}`;
  const widest = Math.max(...lines.map((l) => x.measureText(l).width));
  if (widest > max) { size *= max / widest; x.font = `${size}px ${family}`; }
  x.translate(cx, cy); x.scale(scale, scale);
  const h = size * lh;
  lines.forEach((l, i) => x.fillText(l, 0, (i - (lines.length - 1) / 2) * h));
  x.restore();
  return cy + (lines.length * h) / 2;
}

export function pill(x, str, cy, { bgc = C.ink, color = C.cream, size = 44, cx = W / 2, padX = 34, h = 84 } = {}) {
  x.save();
  x.font = `${size}px RubikX`; x.textAlign = 'center'; x.textBaseline = 'middle';
  const w = x.measureText(str).width + padX * 2;
  x.fillStyle = bgc; x.beginPath(); x.roundRect(cx - w / 2, cy - h / 2, w, h, h / 2); x.fill();
  x.fillStyle = color; x.fillText(str, cx, cy + 3);
  x.restore();
}

export function timerBar(x, k, cy, color, track) {
  const w = 640, h = 22, l = W / 2 - w / 2;
  x.fillStyle = track; x.beginPath(); x.roundRect(l, cy - h / 2, w, h, h / 2); x.fill();
  const ww = Math.max(h, w * clamp(1 - k));
  x.fillStyle = color; x.beginPath(); x.roundRect(l, cy - h / 2, ww, h, h / 2); x.fill();
}

/** Ojo de la marca: esclerótica clara y pupila que mira a (dx,dy) en [-1,1]. lid 0 abierto, 1 cerrado. */
export function eye(x, cx, cy, r, { dx = 0, dy = 0, lid = 0, white = C.cream, iris = C.ink, lidColor = C.ink } = {}) {
  x.save();
  x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.clip();
  x.fillStyle = white; x.fillRect(cx - r, cy - r, r * 2, r * 2);
  disc(x, cx + dx * r * 0.42, cy + dy * r * 0.42, r * 0.5, iris);
  disc(x, cx + dx * r * 0.42 - r * 0.16, cy + dy * r * 0.42 - r * 0.18, r * 0.13, white);
  if (lid > 0) { x.fillStyle = lidColor; x.fillRect(cx - r, cy - r, r * 2, r * 2 * lid); }
  x.restore();
}
