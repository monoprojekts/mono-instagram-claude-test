import test from 'node:test';
import assert from 'node:assert/strict';
import { publishPost, validate, fullCaption, findLive, choose } from '../src/publish.mjs';
import { IgError } from '../src/ig.mjs';

const post = { id: '001-a', number: 1, format: 'track', caption: 'Hola', hashtags: ['#a', '#b'] };
function world(over = {}) {
  const w = { live: [], created: 0, published: 0, saves: [], paused: null, containers: {} };
  w.api = {
    media: async () => w.live, mediaInfo: async (id) => w.live.find((m) => m.id === id),
    quota: async () => ({ quota_usage: 0, config: { quota_total: 100 } }),
    createReel: async (_id, p) => { w.created++; const id = `c${w.created}`; w.containers[id] = { status_code: 'FINISHED', p }; return { id }; },
    container: async (id) => w.containers[id],
    publish: async (_id, cid) => { w.published++; const c = w.containers[cid]; c.status_code = 'PUBLISHED'; const id = `m${w.published}`; w.live.push({ id, caption: c.p.caption, permalink: `https://ig/${id}`, timestamp: '2027-01-01T00:00:00Z' }); return { id }; },
    ...over,
  };
  w.store = { state: () => ({ paused: !!w.paused, reason: w.paused }), save: (_p, m) => { w.saves.push(m); return true; }, pause: (r) => { w.paused = r; } };
  w.posts = [];
  w.run = (o = {}) => publishPost({ post, slot: 's1', posts: w.posts, account: { id: 'u' }, api: w.api, store: w.store, urls: { video: 'v', cover: 'c' }, sleep: async () => {}, log: () => {}, ...o });
  return w;
}

test('publica una vez y repetir la ejecución no duplica', async () => {
  const w = world();
  assert.equal((await w.run()).result, 'published');
  assert.equal((await w.run()).result, 'slot-used');
  assert.equal((await w.run({ slot: 's2' })).result, 'already-published');
  assert.equal(w.published, 1);
});
test('un turno usado rechaza cualquier otra pieza', async () => {
  const w = world(); await w.run();
  assert.equal((await w.run({ post: { ...post, id: '002-b', number: 2 } })).result, 'slot-used');
  assert.equal(w.published, 1);
});
test('si se pierde el registro local, reconoce la pieza ya publicada en la cuenta', async () => {
  const w = world(); await w.run(); w.posts.length = 0;
  assert.equal((await w.run({ slot: 's9' })).result, 'recovered');
  assert.equal(w.published, 1);
});
test('respuesta perdida al publicar: comprueba la cuenta y no repite', async () => {
  const w = world(), real = w.api.publish;
  w.api.publish = async (...a) => { await real(...a); throw new Error('socket hang up'); };
  assert.equal((await w.run()).result, 'published');
  assert.equal(w.published, 1);
});
test('la reserva se guarda antes de crear nada y perder la carrera no publica', async () => {
  const w = world(); w.store.save = () => false;
  assert.equal((await w.run()).result, 'lost-race');
  assert.equal(w.created + w.published, 0);
});
test('una reserva reciente de otra ejecución bloquea; una antigua se retoma', async () => {
  const w = world(); w.posts.push({ id: post.id, number: 1, slot: 's1', status: 'publishing', claimedAt: '2027-01-01T10:00:00Z' });
  assert.equal((await w.run({ now: () => '2027-01-01T10:05:00Z' })).result, 'in-progress');
  assert.equal((await w.run({ now: () => '2027-01-01T11:00:00Z' })).result, 'published');
});
test('retoma el contenedor existente en lugar de crear otro', async () => {
  const w = world(); w.containers.c0 = { status_code: 'FINISHED', p: { caption: fullCaption(post) } };
  w.posts.push({ id: post.id, number: 1, slot: 's1', status: 'failed', containerId: 'c0' });
  assert.equal((await w.run()).result, 'published');
  assert.equal(w.created, 0);
});
test('una restricción de Instagram pausa la cuenta', async () => {
  const w = world({ publish: async () => { throw new IgError({ code: 368, message: 'blocked' }, 400); } });
  await assert.rejects(w.run());
  assert.match(w.paused, /restricción/);
  assert.equal((await w.run()).result, 'paused');
});
test('un contenedor con error libera el turno y registra el fallo', async () => {
  const w = world({ container: async () => ({ status_code: 'ERROR', status: 'mal vídeo' }) });
  await assert.rejects(w.run(), /mal vídeo/);
  assert.equal(w.posts[0].status, 'failed'); assert.equal(w.posts[0].slot, undefined);
});
test('sin cupo no publica', async () => {
  const w = world({ quota: async () => ({ quota_usage: 100, config: { quota_total: 100 } }) });
  assert.equal((await w.run()).result, 'quota'); assert.equal(w.created, 0);
});
test('validación: etiqueta de IA, hashtags y menciones', () => {
  assert.deepEqual(validate(post), []);
  assert.match(validate({ ...post, realisticAi: true }).join(), /sin etiqueta/);
  assert.match(validate({ ...post, hashtags: ['#a', '#b', '#c', '#d', '#e', '#f'] }).join(), /hashtags/);
  assert.match(validate({ ...post, caption: 'hola @alguien' }).join(), /menciona/);
});
test('la marca #001 no se confunde con #0012', () => {
  assert.equal(findLive([{ caption: 'Test #0012' }], post), undefined);
  assert.ok(findLive([{ caption: 'x\n\nTest #001\n#a' }], post));
});
test('la encuesta se envía y se valida', async () => {
  const w = world(), poll = { option_a: 'Yes', option_b: 'No' };
  await w.run({ post: { ...post, poll } });
  assert.deepEqual(w.containers.c1.p.poll_attachment, poll);
  assert.match(validate({ ...post, poll: { option_a: 'x'.repeat(26), option_b: 'No' } }).join(), /encuesta/);
});
test('piezas con fecha: no salen antes, tienen prioridad al llegar y no se pierden si se salta su turno', () => {
  const q = [{ id: 'a' }, { id: 't2', from: '2027-01-02T16:40:00Z' }, { id: 't1', from: '2027-01-01T12:10:00Z' }, { id: 'b' }], at = (s) => choose(q, Date.parse(s))?.id;
  assert.equal(at('2027-01-01T02:10:30Z'), 'a');
  assert.equal(at('2027-01-01T12:10:30Z'), 't1');
  assert.equal(at('2027-01-01T11:52:00Z'), 't1');
  assert.equal(at('2027-01-03T00:00:00Z'), 't1');
  assert.equal(choose([q[1]], Date.parse('2027-01-01T00:00:00Z')).id, 't2');
  assert.equal(choose([]), undefined);
  assert.ok(validate({ ...post, from: 'mañana' }).length);
});
test('música: se adjunta con sus volúmenes y queda en el historial', async () => {
  const w = world(), p = { ...post, audioName: 'Propio', audio: { id: '123', title: 'T', artist: 'A' } };
  assert.equal((await w.run({ post: p })).result, 'published');
  const q = w.containers.c1.p; assert.deepEqual(q.audio_configuration, { audio_id: '123', audio_volume: 80, video_volume: 45 }); assert.equal(q.audio_name, undefined);
  assert.equal(w.posts[0].audio.id, '123'); assert.ok(validate({ ...p, audio: { id: 'x', title: 'T' } }).length);
});
test('música retirada: publica una sola vez, sin ella; una restricción nunca se reintenta', async () => {
  const p = { ...post, audioName: 'Propio', audio: { id: '123', title: 'T' } }, w = world(), ok = w.api.createReel;
  w.api.createReel = async (id, q) => { if (q.audio_configuration) throw new IgError({ message: 'audio', code: 100 }, 400); return ok(id, q); };
  assert.equal((await w.run({ post: p })).result, 'published');
  assert.equal(w.published, 1); assert.equal(w.posts[0].audio, undefined); assert.ok(w.posts[0].audioError);
  const r = world(); let n = 0; r.api.createReel = async () => { n++; throw new IgError({ message: 'bloqueo', code: 368 }, 400); };
  await r.run({ post: p }).catch(() => {}); assert.equal(n, 1); assert.ok(r.paused);
});
test('el bloqueo de la API por parte de Meta pausa la cuenta y no se reintenta', async () => {
  const w = world(); let n = 0; w.api.createReel = async () => { n++; throw new IgError({ message: 'API access blocked.', code: 200, error_subcode: 5258005 }, 400); };
  await w.run({ post: { ...post, audio: { id: '1', title: 'T' } } }).catch(() => {}); assert.equal(n, 1); assert.ok(w.paused);
});
test('la marca «Reel #NNN» de los personajes también evita duplicados', async () => {
  const { fullCaption, findLive } = await import('../src/publish.mjs'), duo = { ...post, format: 'duo', number: 23 }, c = fullCaption(duo);
  assert.match(c, /\n\nReel #023(\n|$)/); assert.doesNotMatch(c, /Test #/); assert.match(fullCaption({ ...post, format: 'track', number: 23 }), /Test #023/);
  assert.equal(findLive([{ id: 'a', caption: c }], duo)?.id, 'a'); assert.equal(findLive([{ id: 'a', caption: c }], { ...duo, number: 24 }), undefined);
});
