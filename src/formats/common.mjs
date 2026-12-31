import { C, W, bg, text, pill, easeBack, easeOut, eye } from '../theme.mjs';

/** Cierre común: pregunta + invitación a compartir y seguir. */
export function endCard(x, t, { color, title, share = "Send it to someone\nwho'd do worse", handle, ink = C.ink }) {
  bg(x, color);
  const look = Math.sin(t * 5);
  eye(x, W / 2 - 130, 470, 110 * easeBack(t / 0.35), { dx: look, dy: 0.2 });
  eye(x, W / 2 + 130, 470, 110 * easeBack((t - 0.06) / 0.35), { dx: look, dy: 0.2 });
  text(x, title, 790, { size: 112, color: ink, scale: easeBack((t - 0.08) / 0.35) });
  text(x, share, 1100, { size: 62, color: ink, alpha: easeOut((t - 0.25) / 0.3) });
  pill(x, handle ? `New test daily · @${handle}` : 'New test every day', 1330, { bgc: ink, color: ink === C.ink ? C.cream : C.ink, size: 40 });
}

export function header(x, { label, title, color = C.ink, pillBg = C.ink, pillText = C.cream, size = 92 }) {
  if (label) pill(x, label, 222, { bgc: pillBg, color: pillText });
  if (title) text(x, title, 385, { size: title.includes('\n') ? Math.min(size, 80) : size, color });
}
