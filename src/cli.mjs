#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
const isMain = fs.realpathSync(process.argv[1] ?? '.') === fileURLToPath(import.meta.url);
if (isMain && process.env.HTTPS_PROXY && !process.env.NODE_USE_ENV_PROXY) {
  const r = spawnSync(process.execPath, ['--no-warnings', ...process.argv.slice(1)], { stdio: 'inherit', env: { ...process.env, NODE_USE_ENV_PROXY: '1' } });
  process.exit(r.status ?? 1);
}
const { ROOT } = await import('./theme.mjs');
const { read, write, append, git } = await import('./store.mjs');
const { ig } = await import('./ig.mjs');
const { publishPost, fullCaption, validate, choose } = await import('./publish.mjs');
const M = await import('./metrics.mjs');

const [cmd, ...rest] = process.argv.slice(2);
const flags = {}, args = [];
for (let i = 0; i < rest.length; i++) rest[i].startsWith('--') ? (flags[rest[i].slice(2)] = rest[i + 1] && !rest[i + 1].startsWith('--') ? rest[++i] : true) : args.push(rest[i]);

const config = read('config.json', {});
const queue = () => read('cola.json', []);
const posts = () => read('publicaciones.json', []);
const state = () => read('estado.json', { paused: false });
const media = (id, ext) => path.join(ROOT, 'media', `${id}.${ext}`);
const find = (id) => { const p = queue().find((q) => q.id === id); if (!p) throw new Error(`No existe ${id} en data/cola.json`); return p; };
const pending = () => { const done = new Set(posts().filter((p) => p.status === 'published').map((p) => p.id)); return queue().filter((q) => !done.has(q.id)); };
/** Turno actual: el último horario programado (UTC) que ya ha empezado, con 20 min de margen. */
export function currentSlot(slots, d = new Date()) {
  const min = d.getUTCHours() * 60 + d.getUTCMinutes() + 20, day = d.toISOString().slice(0, 10);
  const s = Object.entries(slots).map(([k, v]) => [k, v.split(':').reduce((h, m) => h * 60 + Number(m), 0)]).sort((a, b) => a[1] - b[1]);
  const hit = s.filter(([, v]) => v <= min).at(-1);
  return hit ? `${day}-${hit[0]}` : `${new Date(d - 864e5).toISOString().slice(0, 10)}-${s.at(-1)[0]}`;
}

const cmds = {
  async check() {
    const need = ['instagram_basic', 'instagram_content_publish', 'instagram_manage_insights'], have = await ig.permissions(), missing = need.filter((p) => !have.includes(p));
    const a = await ig.account(); if (!a) throw new Error('El token no tiene ninguna cuenta de Instagram asignada');
    if (missing.length) throw new Error(`Faltan permisos: ${missing.join(', ')}`);
    const q = await ig.quota(a.id); await M.accountMetrics(a.id);
    console.log(`OK · @${a.username} · ${a.followers_count} seguidores · ${a.media_count} publicaciones · cupo ${q.quota_usage}/${q.config.quota_total}`);
    console.log(`Nombre: ${a.name ?? '–'}\nDescripción: ${a.biography ?? '–'}\nFoto: ${a.profile_picture_url ? 'sí' : 'no'}`);
    if (config.handle && config.handle !== a.username) console.log(`AVISO: data/config.json dice @${config.handle}`);
  },
  async status() {
    const s = state(), slot = currentSlot(config.slots), used = posts().find((p) => p.slot === slot);
    console.log(`Estado: ${s.paused ? `PAUSADO (${s.reason})` : 'activo'}\nTurno: ${slot} ${used ? `→ ${used.status} (${used.id})` : '→ libre'}\nPendientes: ${pending().map((p) => `${p.id}${p.from ? ` [desde ${p.from.slice(0, 16)}]` : ''}${fs.existsSync(media(p.id, 'mp4')) ? '' : ' (sin vídeo)'}`).join(', ') || 'ninguna'}`);
  },
  async render() {
    const { render } = await import('./render.mjs');
    for (const p of args.length ? args.map(find) : pending().filter((q) => flags.force || !fs.existsSync(media(q.id, 'mp4')))) {
      const e = validate(p); if (e.length) throw new Error(`${p.id}: ${e.join('; ')}`);
      const r = await render(p, undefined, config);
      const q = queue(); q.find((v) => v.id === p.id).duration = Number(r.duration.toFixed(2)); write('cola.json', q);
      console.log(`${p.id}: ${r.duration.toFixed(1)} s · ${(r.bytes / 1e6).toFixed(1)} MB · ${r.width}x${r.height} ${r.vcodec}/${r.acodec} · respuesta: ${r.answer}`);
    }
  },
  /** Tira de fotogramas para revisar a ojo antes de publicar: .tmp/<id>.png */
  async sheet() {
    const { buildScene } = await import('./render.mjs'), { createCanvas } = await import('@napi-rs/canvas');
    fs.mkdirSync(path.join(ROOT, '.tmp'), { recursive: true });
    for (const p of args.length ? args.map(find) : pending()) {
      const s = await buildScene(p, config), n = 8, cv = createCanvas(1080, 1920), x = cv.getContext('2d'), o = createCanvas(n * 280, 490), y = o.getContext('2d');
      for (let i = 0; i < n; i++) { x.globalAlpha = 1; s.draw(x, Math.min(s.duration - 0.1, (s.duration * i) / (n - 1))); y.drawImage(cv, i * 280 + 5, 5, 270, 480); }
      fs.writeFileSync(path.join(ROOT, '.tmp', `${p.id}.png`), o.toBuffer('image/png')); console.log(`.tmp/${p.id}.png · respuesta: ${s.answer}`);
    }
  },
  async publish() {
    if (git.branch() !== 'main') throw new Error('Publica siempre desde main');
    git.pull();
    if (git.run('status', '--porcelain')) throw new Error('Hay cambios sin guardar: haz commit y push antes de publicar');
    if (git.run('log', 'origin/main..HEAD', '--oneline')) throw new Error('Hay commits sin subir a main');
    const slot = flags.slot ?? currentSlot(config.slots), account = await ig.account();
    if (!config.identityConfirmed) throw new Error('Falta confirmar la identidad de la cuenta (data/config.json → identityConfirmed)');
    const reserved = posts().find((p) => p.slot === slot && p.status !== 'published');
    const post = args[0] ? find(args[0]) : reserved ? find(reserved.id) : choose(pending());
    if (!post) throw new Error('No hay piezas pendientes');
    const base = `https://raw.githubusercontent.com/${git.repo()}/${git.head()}/media/${post.id}`, urls = { video: `${base}.mp4`, cover: `${base}.jpg` };
    for (const u of Object.values(urls)) { const r = await fetch(u, { method: 'HEAD' }); if (!r.ok) throw new Error(`No accesible (HTTP ${r.status}): ${u}`); }
    if (flags['dry-run']) return console.log(JSON.stringify({ slot, id: post.id, urls, caption: fullCaption(post) }, null, 2));
    const store = {
      state,
      save: (all, msg, opt) => { write('publicaciones.json', all); return git.save(msg, ['data/publicaciones.json', 'data/estado.json'].filter((f) => fs.existsSync(path.join(ROOT, f))), opt); },
      pause: (reason) => write('estado.json', { paused: true, reason, at: new Date().toISOString() }),
    };
    const r = await publishPost({ post, slot, posts: posts(), account, api: ig, store, urls });
    console.log(`${r.result}${r.post ? ` · ${r.post.id} · ${r.post.permalink ?? ''}` : ''}${r.reason ? ` · ${r.reason}` : ''}`);
  },
  async verify() {
    const a = await ig.account(), live = await ig.media(a.id, 100), done = posts().filter((p) => p.status === 'published');
    const lost = done.filter((p) => !live.some((m) => m.id === p.mediaId)).slice(-100), marks = live.map((m) => m.caption?.match(/(?:Test|Reel) (#\d{3})/)?.[1]).filter(Boolean), dup = marks.filter((m, i) => marks.indexOf(m) !== i);
    console.log(`En línea: ${live.length} · registradas: ${done.length} · desaparecidas: ${lost.map((p) => p.id).join(', ') || 'ninguna'} · duplicadas: ${dup.join(', ') || 'ninguna'}`);
    if (lost.length || dup.length) process.exitCode = 2;
  },
  async metrics() {
    const at = new Date().toISOString(), a = await ig.account(), day = await M.accountMetrics(a.id);
    append('metricas/cuenta.jsonl', { at, followers: a.followers_count, follows: a.follows_count, media: a.media_count, ...day });
    const history = fs.readFileSync(path.join(ROOT, 'data/metricas/cuenta.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
    // Se remiden 30 días; lo anterior conserva su última medición.
    const last = read('metricas/ultimas.json', {}), done = posts().filter((p) => p.status === 'published' && p.mediaId);
    for (const p of done) {
      if (last[p.id] && Date.now() - Date.parse(p.publishedAt) > 30 * 864e5) continue;
      try { const m = await M.mediaMetrics(p.mediaId, 'REELS'); last[p.id] = { at, ...m }; append('metricas/piezas.jsonl', { at, id: p.id, ...m }); }
      catch (e) { console.log(`Sin métricas de ${p.id}: ${e.message}`); }
    }
    write('metricas/ultimas.json', last);
    const rows = done.filter((p) => last[p.id]).map((p) => ({ ...p, m: last[p.id], s: M.signals(p, last[p.id]) }));
    fs.writeFileSync(path.join(ROOT, 'memoria/metricas.md'), M.report({ account: a, day, rows, history, at }));
    console.log(fs.readFileSync(path.join(ROOT, 'memoria/metricas.md'), 'utf8'));
  },
  async save() { if (!git.save(args[0] ?? 'Actualiza la memoria', ['.'])) throw new Error('Push rechazado: ejecuta git pull --rebase origin main y repite'); console.log('Guardado en main'); },
};
if (isMain) {
  if (!cmds[cmd]) { console.log(`Órdenes: ${Object.keys(cmds).join(', ')}`); process.exit(1); }
  await cmds[cmd]().catch((e) => { console.error(`ERROR: ${e.message}`); process.exit(1); });
}
