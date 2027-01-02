import { createCanvas } from '@napi-rs/canvas';
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { once } from 'node:events';
import { W, H, FPS, ROOT } from './theme.mjs';
import { rng } from './rng.mjs';
import { Mix } from './audio.mjs';

export const FORMATS = {
  track: () => import('./formats/track.mjs'),
  odd: () => import('./formats/odd.mjs'),
  illusion: () => import('./formats/illusion.mjs'),
  change: () => import('./formats/change.mjs'),
  cups: () => import('./formats/cups.mjs'),
  memory: () => import('./formats/memory.mjs'),
  count: () => import('./formats/count.mjs'),
  trick: () => import('./formats/trick.mjs'),
  duo: () => import('./formats/duo.mjs'),
  fact: () => import('./formats/fact.mjs'),
};

export async function buildScene(post, config = {}) {
  if (!FORMATS[post.format]) throw new Error(`Formato desconocido: ${post.format}`);
  const { build } = await FORMATS[post.format]();
  return build({ rand: rng(post.seed ?? post.id), params: post.params ?? {}, handle: config.handle ?? null });
}

export async function still(post, t, file, config) {
  const scene = await buildScene(post, config);
  const cv = createCanvas(W, H), x = cv.getContext('2d');
  scene.draw(x, t ?? scene.cover);
  fs.writeFileSync(file, file.endsWith('.png') ? cv.toBuffer('image/png') : cv.toBuffer('image/jpeg', 92));
}

/** Carrusel: media/<id>-1.jpg, -2.jpg… en 1080×1350. */
export async function renderCarousel(post, outDir = path.join(ROOT, 'media'), config = {}) {
  const { slides } = await FORMATS[post.format](); if (!slides) throw new Error(`El formato ${post.format} no tiene carrusel`);
  fs.mkdirSync(outDir, { recursive: true });
  return slides({ params: post.params ?? {}, handle: config.handle ?? null }).map((draw, i) => { const cv = createCanvas(W, 1350), file = path.join(outDir, `${post.id}-${i + 1}.jpg`); draw(cv.getContext('2d')); fs.writeFileSync(file, cv.toBuffer('image/jpeg', 92)); return file; });
}

export async function render(post, outDir = path.join(ROOT, 'media'), config = {}) {
  const scene = await buildScene(post, config);
  const tmp = path.join(ROOT, '.tmp'); fs.mkdirSync(tmp, { recursive: true }); fs.mkdirSync(outDir, { recursive: true });
  const wav = path.join(tmp, `${post.id}.wav`), mp4 = path.join(outDir, `${post.id}.mp4`), jpg = path.join(outDir, `${post.id}.jpg`);
  const mix = new Mix(scene.duration);
  if (scene.bed !== false && !post.audio) mix.bed(rng(`${post.id}-audio`), { to: scene.duration, ...(scene.bed ?? {}) });
  for (const e of scene.events) mix.play(e);
  fs.writeFileSync(wav, mix.wav());

  const cv = createCanvas(W, H), x = cv.getContext('2d');
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-', '-i', wav,
    '-c:v', 'libx264', '-preset', 'fast', '-crf', '20', '-maxrate', '8M', '-bufsize', '16M', '-pix_fmt', 'yuv420p',
    '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-g', String(FPS * 2), '-flags', '+cgop', '-af', 'loudnorm=I=-15:TP=-1.5:LRA=9', '-c:a', 'aac', '-b:a', '128k', '-ar', '48000',
    '-shortest', '-use_editlist', '0', '-movflags', '+faststart', mp4], { stdio: ['pipe', 'inherit', 'inherit'] });
  const closed = once(ff, 'close');
  const frames = Math.round(scene.duration * FPS);
  for (let f = 0; f < frames; f++) {
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1;
    scene.draw(x, f / FPS);
    if (!ff.stdin.write(cv.data())) await once(ff.stdin, 'drain');
  }
  ff.stdin.end();
  const [code] = await closed;
  if (code !== 0) throw new Error(`ffmpeg terminó con código ${code}`);
  await still(post, scene.cover, jpg, config);
  fs.rmSync(wav);
  return { mp4, jpg, ...probe(mp4), answer: scene.answer };
}

export function probe(file) {
  const j = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', file]));
  const v = j.streams.find((s) => s.codec_type === 'video'), a = j.streams.find((s) => s.codec_type === 'audio');
  return { width: v.width, height: v.height, vcodec: v.codec_name, pix: v.pix_fmt, fps: v.r_frame_rate.split('/').reduce((n, d) => n / d), acodec: a?.codec_name, rate: Number(a?.sample_rate), duration: Number(j.format.duration), bytes: Number(j.format.size) };
}
