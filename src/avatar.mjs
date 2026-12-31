// Foto de perfil: node src/avatar.mjs → marca/perfil.jpg (1080×1080, pensada para verse a 40 px y recortada en círculo)
import { createCanvas } from '@napi-rs/canvas';
import fs from 'node:fs';
import path from 'node:path';
import { C, ROOT, disc } from './theme.mjs';
const S = 1080, cv = createCanvas(S, S), x = cv.getContext('2d'), c = S / 2;
x.fillStyle = C.yellow; x.fillRect(0, 0, c, S); x.fillStyle = C.violet; x.fillRect(c, 0, c, S);
disc(x, c, c, 372, C.ink); disc(x, c, c, 338, C.cream);
disc(x, c + 62, c + 18, 208, C.ink);
// Mitad pupila, mitad espiral: ojo contra cerebro.
x.save(); x.beginPath(); x.arc(c + 62, c + 18, 208, 0, 7); x.clip(); x.strokeStyle = C.red; x.lineWidth = 30; x.lineCap = 'round'; x.beginPath();
for (let a = 0.6; a < Math.PI * 4.6; a += 0.04) { const r = 9.6 * a; x.lineTo(c + 62 + Math.cos(a) * r, c + 18 + Math.sin(a) * r); } x.stroke(); x.restore();
disc(x, c - 26, c - 92, 50, C.cream);
fs.writeFileSync(path.join(ROOT, 'marca/perfil.jpg'), cv.toBuffer('image/jpeg', 95));
const p = createCanvas(460, 200), y = p.getContext('2d'); y.fillStyle = '#fff'; y.fillRect(0, 0, 460, 200);
for (const [px, s] of [[100, 160], [250, 80], [350, 40]]) { y.save(); y.beginPath(); y.arc(px, 100, s / 2, 0, 7); y.clip(); y.drawImage(cv, px - s / 2, 100 - s / 2, s, s); y.restore(); }
if (process.argv[2]) fs.writeFileSync(process.argv[2], p.toBuffer('image/png'));
