// Publicación idempotente. Tres barreras contra duplicados:
//  1. Turno: cada turno (p. ej. 2027-01-01-b) admite una sola pieza.
//  2. Bloqueo: la reserva se sube a main ANTES de publicar; si el push se rechaza, otra ejecución se adelantó.
//  3. Cuenta real: antes de publicar se busca la marca única de la pieza (#001) en lo ya publicado.
import { isRestriction, sleep as realSleep } from './ig.mjs';

export const mark = (post) => `#${String(post.number).padStart(3, '0')}`;
export const fullCaption = (post) => `${post.caption.trim()}\n\n${post.format === 'duo' ? 'Reel' : 'Test'} ${mark(post)}\n${(post.hashtags ?? []).join(' ')}`.trim();
export const findLive = (media, post) => media.find((m) => new RegExp(`(?:Test|Reel) ${mark(post)}(?!\\d)`).test(m.caption ?? ''));

/** Siguiente pieza: primero las que tienen fecha (`from`) ya cumplida, con 20 min de margen como los turnos; luego, el orden de la cola. */
export function choose(list, now = Date.now()) {
  const due = list.filter((p) => p.from && Date.parse(p.from) <= now + 20 * 6e4).sort((a, b) => Date.parse(a.from) - Date.parse(b.from));
  return due[0] ?? list.find((p) => !p.from) ?? list[0];
}

export function validate(post) {
  const c = fullCaption(post), errs = [];
  if (!post.id || !post.number || !post.format) errs.push('faltan id, number o format');
  if (c.length > 2200) errs.push('descripción de más de 2200 caracteres');
  if ((c.match(/(^|\s)#[a-z]/gi) ?? []).length > 5) errs.push('más de 5 hashtags');
  if (/@\w/.test(c)) errs.push('la descripción menciona a otra cuenta');
  if (post.poll && (post.commentPrompt || Object.values(post.poll).some((v) => !v || v.length > 25) || !post.poll.option_a || !post.poll.option_b)) errs.push('encuesta no válida');
  if (post.audio && (!/^\d+$/.test(post.audio.id) || !post.audio.title || [post.audio.volume, post.audio.effects].some((v) => v !== undefined && !(v >= 1 && v <= 100)))) errs.push('música no válida: id, title y volúmenes de 1 a 100');
  if (post.from !== undefined && !(Date.parse(post.from) > 0)) errs.push('from no es una fecha válida');
  if (post.realisticAi && post.aiLabel !== true) errs.push('contenido realista con IA sin etiqueta');
  return errs;
}

export async function publishPost({ post, slot, posts, account, api, store, urls, now = () => new Date().toISOString(), sleep = realSleep, log = console.log }) {
  const state = store.state();
  if (state.paused) return { result: 'paused', reason: state.reason };
  const errs = validate(post);
  if (errs.length) throw new Error(`Pieza ${post.id} no válida: ${errs.join('; ')}`);

  const used = posts.find((p) => p.slot === slot);
  if (used?.status === 'published') return { result: 'slot-used', post: used };
  if (used && used.id !== post.id) return { result: 'slot-reserved', post: used };
  let rec = posts.find((p) => p.id === post.id || p.number === post.number);
  if (rec?.status === 'published') return { result: 'already-published', post: rec };

  const finish = async (mediaId, recovered) => {
    const m = await api.mediaInfo(mediaId);
    if (!m.permalink) throw new Error('Publicado sin enlace permanente: revisar a mano');
    Object.assign(rec, { status: 'published', mediaId, permalink: m.permalink, publishedAt: m.timestamp ?? now() });
    store.save(posts, `Publica ${post.id}`);
    return { result: recovered ? 'recovered' : 'published', post: rec };
  };

  // Reserva reciente de otra ejecución que puede seguir viva.
  if (rec?.status === 'publishing' && Date.parse(now()) - Date.parse(rec.claimedAt) < 15 * 6e4) return { result: 'in-progress', post: rec };

  if (!rec) { rec = { id: post.id, number: post.number, format: post.format, params: { start: 'fast', ...post.params }, experiment: post.experiment, duration: post.duration, ...(post.audio ? { audio: post.audio } : {}) }; posts.push(rec); }
  const live = findLive(await api.media(account.id), post);
  if (live) { rec.slot ??= slot; return finish(live.id, true); }

  // Reanudar un intento anterior a medias.
  if (rec.containerId) {
    const c = await api.container(rec.containerId).catch(() => null);
    if (c?.status_code === 'PUBLISHED') return { result: 'published-unverified', post: rec };
    if (c?.status_code !== 'FINISHED' && c?.status_code !== 'IN_PROGRESS') delete rec.containerId;
  }
  const q = await api.quota(account.id);
  if (q.quota_usage >= q.config.quota_total) return { result: 'quota' };

  Object.assign(rec, { status: 'publishing', slot, claimedAt: now() });
  if (!store.save(posts, `Reserva el turno ${slot} para ${post.id}`, { claim: true })) return { result: 'lost-race' };

  try {
    if (!rec.containerId) {
      const params = { video_url: urls.video, cover_url: urls.cover, caption: fullCaption(post), audio_name: post.audio ? undefined : post.audioName, audio_configuration: post.audio ? { audio_id: post.audio.id, audio_volume: post.audio.volume ?? 80, video_volume: post.audio.effects ?? 45 } : undefined, is_ai_generated: post.aiLabel === true ? true : undefined, poll_attachment: post.poll, is_comment_prompt_used: post.commentPrompt === true ? true : undefined };
      let c;
      try { c = await api.createReel(account.id, params); }
      catch (e) {
        // Una pista retirada no debe costar el turno: se publica solo con los efectos propios y queda anotado.
        if (!post.audio || isRestriction(e)) throw e;
        log(`La música no se pudo adjuntar (${e.message}); publico sin ella`); rec.audioError = e.message; delete rec.audio;
        c = await api.createReel(account.id, { ...params, audio_configuration: undefined, audio_name: post.audioName });
      }
      rec.containerId = c.id;
      store.save(posts, `Guarda el contenedor de ${post.id}`);
    }
    for (let i = 0; ; i++) {
      const c = await api.container(rec.containerId);
      if (c.status_code === 'FINISHED') break;
      if (c.status_code === 'ERROR' || c.status_code === 'EXPIRED') { delete rec.containerId; throw new Error(`Contenedor ${c.status_code}: ${c.status ?? ''}`); }
      if (i >= 60) throw new Error('El vídeo sigue procesándose tras 5 minutos: repite la orden más tarde');
      await sleep(5000);
    }
    let id;
    try {
      const r = await api.publish(account.id, rec.containerId); id = r.id;
      if (r.caption_add_on_attachment_status) { rec.addOnError = r.caption_add_on_attachment_status; log(`El añadido no se adjuntó: ${rec.addOnError}`); }
    }
    catch (e) {
      // Una respuesta perdida no significa que no se haya publicado: se comprueba en la cuenta real.
      if (isRestriction(e)) throw e;
      log(`Respuesta dudosa al publicar (${e.message}); compruebo la cuenta…`);
      await sleep(15000);
      const hit = findLive(await api.media(account.id), post);
      if (!hit) throw e;
      id = hit.id;
    }
    return await finish(id, false);
  } catch (e) {
    if (isRestriction(e)) store.pause(`Instagram avisó de una restricción: ${e.message}`);
    rec.status = rec.status === 'published' ? 'published' : 'failed'; rec.lastError = e.message; rec.failedAt = now();
    if (rec.status === 'failed' && !rec.containerId) delete rec.slot;
    store.save(posts, `Registra el fallo de ${post.id}`);
    throw e;
  }
}
