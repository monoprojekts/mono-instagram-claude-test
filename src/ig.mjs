// Cliente mínimo de la API oficial. El proxy de red añade la cabecera Authorization: aquí nunca hay credenciales.
export const API = 'https://graph.facebook.com/v27.0';

export class IgError extends Error {
  constructor(e, status) {
    super(`${e?.error_user_msg ?? e?.message ?? 'Error desconocido'} (código ${e?.code ?? '-'}/${e?.error_subcode ?? '-'}, HTTP ${status})`);
    this.code = e?.code; this.subcode = e?.error_subcode; this.status = status; this.transient = e?.is_transient === true || status >= 500;
  }
}
// Señales de restricción o infracción: ante cualquiera, se deja de publicar y se informa.
//  368 bloqueo temporal por política · 2207050 cuenta restringida · 2207051 acción bloqueada por posible spam
//  5258005 acceso a la API bloqueado por Meta («API access blocked»)
export const isRestriction = (e) => e?.code === 368 || [2207050, 2207051, 5258005].includes(e?.subcode);

async function call(method, path, params = {}, { tries = method === 'GET' ? 3 : 1 } = {}) {
  const url = new URL(`${API}/${path}`), opt = { method, signal: AbortSignal.timeout(60000) };
  const body = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== null).map(([k, v]) => [k, typeof v === 'object' ? JSON.stringify(v) : String(v)]));
  if (method === 'GET') url.search = body; else opt.body = body;
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url, { ...opt, signal: AbortSignal.timeout(60000) }), j = await r.json().catch(() => ({}));
      if (!r.ok || j.error) throw new IgError(j.error, r.status);
      return j;
    } catch (e) {
      const retry = e instanceof IgError ? e.transient : true;
      if (!retry || i >= tries) throw e;
      await sleep(2000 * i);
    }
  }
}
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const get = (p, q, o) => call('GET', p, q, o);
export const post = (p, q) => call('POST', p, q);

export const ig = {
  account: async () => (await get('me/assigned_instagram_accounts', { fields: 'id,username,name,biography,followers_count,follows_count,media_count,profile_picture_url' })).data?.[0],
  permissions: async () => (await get('me/permissions')).data.filter((p) => p.status === 'granted').map((p) => p.permission),
  quota: async (id) => (await get(`${id}/content_publishing_limit`, { fields: 'config,quota_usage' })).data[0],
  media: async (id, limit = 50) => (await get(`${id}/media`, { fields: 'id,caption,media_type,media_product_type,permalink,timestamp,like_count,comments_count', limit })).data,
  mediaInfo: (id) => get(id, { fields: 'id,caption,media_type,media_product_type,permalink,timestamp,like_count,comments_count' }),
  createReel: (id, p) => post(`${id}/media`, { media_type: 'REELS', share_to_feed: true, ...p }),
  createImage: (id, p) => post(`${id}/media`, p),
  createCarousel: (id, p) => post(`${id}/media`, { media_type: 'CAROUSEL', ...p }),
  container: (cid) => get(cid, { fields: 'id,status_code,status' }),
  publish: (id, cid) => post(`${id}/media_publish`, { creation_id: cid }),
  insights: async (path, metric, q = {}) => (await get(`${path}/insights`, { metric, ...q })).data,
};
