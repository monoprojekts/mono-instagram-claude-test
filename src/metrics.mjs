import { ig } from './ig.mjs';

const REEL = ['views', 'reach', 'viewers', 'likes', 'comments', 'saved', 'shares', 'reposts', 'total_interactions', 'ig_reels_avg_watch_time', 'ig_reels_video_view_total_time', 'reels_skip_rate'];
const FEED = ['views', 'reach', 'viewers', 'likes', 'comments', 'saved', 'shares', 'reposts', 'total_interactions', 'follows', 'profile_visits'];
const DAY = ['views', 'reach', 'accounts_engaged', 'total_interactions', 'likes', 'comments', 'saves', 'shares', 'follows_and_unfollows', 'profile_links_taps'];
const val = (m) => m.total_value?.value ?? m.values?.at(-1)?.value ?? null;

/** Pide todas las métricas juntas; si una no existe para esa pieza, las pide de una en una y anota las que fallan. */
export async function mediaMetrics(id, product, api = ig) {
  const names = product === 'REELS' ? REEL : FEED;
  try { return Object.fromEntries((await api.insights(id, names.join(','))).map((m) => [m.name, val(m)])); }
  catch {
    const out = {}, missing = [];
    await Promise.all(names.map((n) => api.insights(id, n).then((d) => { out[n] = val(d[0] ?? {}); }, () => missing.push(n))));
    return missing.length ? { ...out, _missing: missing } : out;
  }
}
export async function accountMetrics(id, api = ig) {
  const d = await api.insights(id, DAY.join(','), { period: 'day', metric_type: 'total_value' });
  return Object.fromEntries(d.map((m) => [m.name, val(m)]));
}

export const median = (a) => { const s = a.filter((v) => typeof v === 'number').sort((x, y) => x - y); if (!s.length) return null; const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

/** Señales por pieza. avg_watch_time llega en milisegundos. */
export function signals(p, m) {
  const reach = m.reach || 0, rate = (v) => (reach ? (v ?? 0) / reach : null);
  return { views: m.views ?? 0, reach, sends: rate(m.shares), saves: rate(m.saved), likes: rate(m.likes), comments: rate(m.comments), watch: m.ig_reels_avg_watch_time && p.duration ? m.ig_reels_avg_watch_time / 1000 / p.duration : null, skip: m.views ? m.reels_skip_rate ?? null : null };
}

/** Candidatas a anuncio: ≥24 h publicadas, ≥3× la mediana de visualizaciones y al menos 5 piezas con las que comparar. */
export function adCandidates(rows, now = Date.now()) {
  const old = rows.filter((r) => now - Date.parse(r.publishedAt) >= 864e5);
  if (old.length < 5) return [];
  const med = median(old.map((r) => r.s.views));
  return old.filter((r) => r.s.views >= Math.max(3 * med, 1000)).sort((a, b) => b.s.views - a.s.views);
}

export function groupBy(rows, key) {
  const g = {};
  for (const r of rows) (g[key(r) ?? '—'] ??= []).push(r);
  return Object.entries(g).map(([k, v]) => ({ k, n: v.length, views: median(v.map((r) => r.s.views)), sends: median(v.map((r) => r.s.sends)), saves: median(v.map((r) => r.s.saves)), watch: median(v.map((r) => r.s.watch)), skip: median(v.map((r) => r.s.skip)) })).sort((a, b) => (b.views ?? 0) - (a.views ?? 0));
}

const pc = (v) => (v === null || v === undefined ? '–' : `${(v * 100).toFixed(1)} %`);
export function report({ account, day, rows, history, at }) {
  const first = history.find((h) => Date.parse(at) - Date.parse(h.at) <= 7 * 864e5) ?? { followers: account.followers_count };
  const tbl = (t, g) => `### ${t}\n\n| ${t} | Piezas | Visualiz. (mediana) | Compartidos/alcance | Guardados/alcance | % visto | Saltos 3 s |\n| --- | --- | --- | --- | --- | --- | --- |\n${g.map((r) => `| ${r.k} | ${r.n} | ${r.views ?? '–'} | ${pc(r.sends)} | ${pc(r.saves)} | ${pc(r.watch)} | ${r.skip ?? '–'} |`).join('\n')}\n`;
  const ads = adCandidates(rows, Date.parse(at)), old = rows.filter((r) => Date.parse(at) - Date.parse(r.publishedAt) >= 864e5);
  return `# Métricas\n\n> Generado por \`npm run ig -- metrics\`. No editar a mano.\n\n- **Actualizado:** ${at}\n- **Seguidores:** ${account.followers_count} (${account.followers_count - first.followers >= 0 ? '+' : ''}${account.followers_count - first.followers} en los últimos 7 días)\n- **Publicaciones:** ${account.media_count}\n- **Últimas 24 h:** ${Object.entries(day).map(([k, v]) => `${k} ${v ?? '–'}`).join(' · ')}\n\n${rows.length ? `## Por pieza\n\n| # | Formato | Publicada | Visualiz. | Alcance | Compart. | Guard. | Me gusta | Coment. | % visto | Saltos 3 s |\n| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |\n${[...rows].reverse().map((r) => `| [${r.id}](${r.permalink}) | ${r.format} | ${r.publishedAt.slice(0, 16)} | ${r.s.views} | ${r.s.reach} | ${r.m.shares ?? 0} | ${r.m.saved ?? 0} | ${r.m.likes ?? 0} | ${r.m.comments ?? 0} | ${pc(r.s.watch)} | ${r.s.skip ?? '–'} |`).join('\n')}\n\n## Comparativas (solo piezas con 24 h o más: ${old.length})\n\n${tbl('Formato', groupBy(old, (r) => r.format))}\n${tbl('Variante', groupBy(old, (r) => `${r.format}/${r.params?.kind ?? r.params?.preset ?? 'base'}`))}\n${tbl('Arranque', groupBy(old.filter((r) => r.format !== 'illusion'), (r) => r.params?.start ?? 'normal'))}\n${tbl('Música', groupBy(old, (r) => (r.audio ? 'en tendencia' : 'propia')))}\n${tbl('Turno', groupBy(old, (r) => r.slot?.slice(-1)))}` : 'Aún no hay piezas publicadas.\n'}\n## Candidatas a anuncio\n\n${ads.length ? ads.map((r) => `- **${r.id}**: ${r.s.views} visualizaciones, ${pc(r.s.sends)} compartidos/alcance. ${r.permalink}`).join('\n') : 'Ninguna todavía (hace falta ≥3× la mediana, ≥1.000 visualizaciones y 24 h).'}\n`;
}
