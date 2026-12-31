// ILLUSION: fenómenos perceptivos clásicos, recreados desde cero en código. Siempre con comprobación honesta en pantalla.
import { C, W, bg, disc, text, clamp, lerp, easeOut, easeBack } from '../theme.mjs';
import { endCard, header } from './common.mjs';

const TAU = Math.PI * 2, CY = 990;

const KINDS = {
  // Persecución lila (Jeremy Hinton, 2005): la imagen residual crea un punto verde que no existe.
  lilac({ params }) {
    const n = 12, rad = 360, STARE = params.stare ?? 13, REV = 4.2, step = 0.1;
    const g = '#C9C6CC';
    return {
      color: 'yellow', len: STARE + REV, cover: 1.2, bed: { g: 0.45, bpm: 100 }, endTitle: 'There was\nno green dot', share: 'Send it to someone\nwho saw it too',
      events: [{ t: STARE, type: 'ding' }],
      draw(x, t) {
        bg(x, g);
        const rev = t >= STARE;
        header(x, { label: rev ? 'PROOF' : 'STARE TEST', title: rev ? 'Only pink dots.\nThe whole time.' : t < 5 ? 'Stare at the cross.\nDo not look away.' : t < 9 ? 'A green dot\nis coming…' : 'See it?\nIt does not exist.', size: 78 });
        // En la comprobación el ciclo se ralentiza: se ve que solo hay huecos.
        const k = rev ? Math.floor((t - STARE) / 0.7) % n : Math.floor(t / step) % n;
        for (let i = 0; i < n; i++) {
          if (i === k) continue;
          const a = i / n * TAU - TAU / 4, cx = W / 2 + Math.cos(a) * rad, cy = CY + 30 + Math.sin(a) * rad;
          const gr = x.createRadialGradient(cx, cy, 0, cx, cy, 74);
          gr.addColorStop(0, 'rgba(236,72,214,0.95)'); gr.addColorStop(0.45, 'rgba(230,96,212,0.6)'); gr.addColorStop(1, 'rgba(201,198,204,0)');
          x.fillStyle = gr; x.fillRect(cx - 80, cy - 80, 160, 160);
        }
        x.fillStyle = C.ink; x.fillRect(W / 2 - 24, CY + 30 - 5, 48, 10); x.fillRect(W / 2 - 5, CY + 30 - 24, 10, 48);
      },
    };
  },
  // Puntos que van y vienen en línea recta y parecen una rueda girando (principio de Tusi, s. XIII).
  tusi({ params }) {
    const n = 8, R = 410, w = params.speed ?? 0.42, A = 5, B = 11.5, len = 16;
    const cols = [C.red, C.yellow, C.mint, C.sky, '#FF8A1F', '#FF7BC8', '#FFFFFF', '#9BE15D'];
    return {
      color: 'violet', len, cover: 1, bed: { g: 0.7 }, endTitle: 'Nothing\never turned', share: 'Send it to someone\nwho swears it spins',
      events: [{ t: A, type: 'pop' }, ...Array.from({ length: n }, (_, i) => ({ t: A + 0.35 * i, type: 'pop', f: 380 + i * 55 })), { t: B, type: 'ding' }],
      draw(x, t) {
        bg(x, C.ink);
        disc(x, W / 2, CY, R + 48, '#25202E');
        header(x, { label: 'ILLUSION', pillBg: C.cream, pillText: C.ink, color: C.cream, size: 78, title: t < A ? 'This wheel\nis not turning.' : t < B ? 'Every dot moves in\na straight line.' : 'Now try to\nunsee the wheel.' });
        for (let i = 0; i < n; i++) {
          const a = i / n * Math.PI, show = t >= B ? 0.25 : clamp((t - A - 0.35 * i) / 0.3);
          if (show > 0) { x.globalAlpha = show; x.strokeStyle = cols[i]; x.lineWidth = 6; x.beginPath(); x.moveTo(W / 2 - Math.cos(a) * R, CY - Math.sin(a) * R); x.lineTo(W / 2 + Math.cos(a) * R, CY + Math.sin(a) * R); x.stroke(); x.globalAlpha = 1; }
        }
        for (let i = 0; i < n; i++) { const a = i / n * Math.PI, d = Math.cos(t * w * TAU - a) * R; disc(x, W / 2 + Math.cos(a) * d, CY + Math.sin(a) * d, 36, cols[i]); }
      },
    };
  },
  // Cuadrado que "respira": gira a velocidad constante detrás de cuatro tapas.
  breathing({ params }) {
    const side = 560, w = params.speed ?? 0.22, A = 6, B = 10.5, len = 15, cap = 372;
    return {
      color: 'mint', len, cover: 1, bed: { g: 0.7, bpm: 104 }, endTitle: 'It never\nchanged size', share: "Send it to someone\nwho won't believe it",
      events: [{ t: A, type: 'whoosh' }, { t: A + 0.6, type: 'ding' }, { t: B, type: 'whoosh' }],
      draw(x, t) {
        bg(x, C.mint);
        header(x, { label: 'ILLUSION', size: 78, title: t < A ? 'Is this square\ngrowing?' : t < B ? 'It only rotates.\nSame size.' : 'Your brain\nfalls for it again.' });
        x.save(); x.translate(W / 2, CY + 20); x.rotate(t * w * TAU); x.fillStyle = C.ink; x.fillRect(-side / 2, -side / 2, side, side); x.restore();
        const open = t < A ? 0 : t < B ? easeOut((t - A) / 0.6) : 1 - easeOut((t - B) / 0.6);
        const off = 40 + cap / 2 + open * 420;
        x.globalAlpha = 1 - open; x.fillStyle = C.yellow;
        for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { x.beginPath(); x.roundRect(W / 2 + sx * off - cap / 2, CY + 20 + sy * off - cap / 2, cap, cap, 10); x.fill(); }
        x.globalAlpha = 1;
      },
    };
  },
  // Efecto Munker (Hans Munker, 1970): las rayas de delante tiñen bolas idénticas.
  munker({ params }) {
    const fast = params.start !== 'normal';
    const A = 6, B = 11, len = 15.5, h = 14, top = 560, bot = 1420, st = ['#FF2E4C', '#12C24A', '#2F55FF'], ball = '#F7DCA8';
    const balls = [[300, 720, 0], [540, 720, 1], [780, 720, 2], [300, 990, 1], [540, 990, 2], [780, 990, 0], [300, 1260, 2], [540, 1260, 0], [780, 1260, 1]];
    return {
      color: 'yellow', len, cover: 1, bed: { g: 0.7, bpm: 110 }, endTitle: 'Nine balls.\nOne color.', share: 'Send it to someone\nwho saw three colors',
      events: [{ t: A, type: 'whoosh' }, { t: A + 0.7, type: 'ding' }, { t: B, type: 'whoosh' }],
      draw(x, t) {
        bg(x, C.ink);
        header(x, { label: 'ILLUSION', pillBg: C.cream, pillText: C.ink, color: C.cream, size: 78, title: fast && t < 2.6 ? 'Same nine balls.\nWatch their color.' : t < A ? 'How many colors\nare the balls?' : t < B ? 'One. They are all\nthe same.' : 'Stripes back.\nColors back.' });
        const op = t < A ? 1 : t < B ? 1 - easeOut((t - A) / 0.7) : easeOut((t - B) / 0.7);
        const edge = fast ? lerp(top + 300, bot + h, easeOut((t - 0.1) / 1)) : bot;
        const lines = (only) => { for (let i = 0, y = top; y < Math.min(bot, edge); i++, y += h) if (only === undefined || i % 3 === only) { x.fillStyle = st[i % 3]; x.fillRect(80, y, 920, Math.min(h, bot - y)); } };
        x.globalAlpha = op; lines(); x.globalAlpha = 1;
        for (const [cx, cy, k] of balls) { disc(x, cx, cy, 104, ball); x.save(); x.beginPath(); x.arc(cx, cy, 105, 0, TAU); x.clip(); x.globalAlpha = op; lines(k); x.restore(); }
      },
    };
  },
  // Ebbinghaus dinámico (Mullen, Blair y Caplovitz, 2014): el punto central no cambia; su entorno sí.
  ebbinghaus({ params }) {
    const A = 6.5, B = 11, len = 15.5, r0 = 92, w = params.speed ?? 0.36;
    return {
      color: 'sky', len, cover: 1.4, bed: { g: 0.7, bpm: 104 }, endTitle: 'It never\nchanged size', share: "Send it to someone\nwho won't believe it",
      events: [{ t: A, type: 'whoosh' }, { t: A + 0.5, type: 'ding' }, { t: B, type: 'whoosh' }],
      draw(x, t) {
        bg(x, C.sky);
        header(x, { label: 'ILLUSION', size: 78, title: t < A ? 'Watch the red dot.\nIs it growing?' : t < B ? 'It never changes.\nLook.' : 'Now it does it\nagain.' });
        const op = t < A ? 1 : t < B ? 1 - easeOut((t - A) / 0.5) : easeOut((t - B) / 0.5), ph = t * w + 0.3, k = (1 - Math.cos(ph * TAU)) / 2;
        const drift = Math.sin(ph * TAU) * 110, cx = W / 2 + drift, cy = CY + 30 + drift * 0.55, r = lerp(38, 128, k), d = lerp(r0 + 58, r0 + 175, k);
        x.globalAlpha = op; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; disc(x, cx + Math.cos(a) * d, cy + Math.sin(a) * d, r, C.ink); } x.globalAlpha = 1;
        disc(x, cx, cy, r0, C.red);
        if (op < 1) { x.globalAlpha = 1 - op; x.strokeStyle = C.cream; x.lineWidth = 10; x.beginPath(); x.arc(cx, cy, r0 + 14, 0, TAU); x.stroke(); x.globalAlpha = 1; }
      },
    };
  },
  // Pasos (Stuart Anstis, 2003): dos bloques a la misma velocidad parecen ir a trompicones sobre las rayas.
  steps({ params }) {
    const A = 6.5, B = 11, len = 16, sw = 44, bw = sw * 4, l = 60, r = 1020, v = params.speed ?? 92;
    return {
      color: 'yellow', len, cover: 1.5, bed: { g: 0.8, bpm: 124 }, endTitle: 'Same speed.\nThe whole time.', share: 'Send it to someone\nwho picked a winner',
      events: [{ t: A, type: 'whoosh' }, { t: A + 0.6, type: 'ding' }, { t: B, type: 'whoosh' }],
      draw(x, t) {
        bg(x, C.cream);
        header(x, { label: 'ILLUSION', size: 78, title: t < A ? 'Which one\nmoves smoothly?' : t < B ? 'Both. Look without\nthe stripes.' : 'And the stutter\nis back.' });
        const op = t < A ? 1 : t < B ? 1 - easeOut((t - A) / 0.6) : easeOut((t - B) / 0.6);
        x.save(); x.beginPath(); x.roundRect(l, 600, r - l, 760, 30); x.clip();
        x.fillStyle = '#B9B4BE'; x.fillRect(l, 600, r - l, 760);
        x.globalAlpha = op;
        for (let i = 0, px = l; px < r; i++, px += sw) { x.fillStyle = i % 2 ? '#FFFFFF' : '#000000'; x.fillRect(px, 600, sw, 760); }
        x.globalAlpha = 1;
        const span = r - l - bw, d = (t * v) % (span * 2), px = l + (d < span ? d : span * 2 - d);
        x.fillStyle = '#FFE54A'; x.fillRect(px, 760, bw, 110);
        x.fillStyle = '#1B1B6B'; x.fillRect(px, 1090, bw, 110);
        x.restore();
      },
    };
  },
};

export function build({ rand, params, handle }) {
  const make = KINDS[params.kind ?? 'lilac'];
  if (!make) throw new Error(`Ilusión desconocida: ${params.kind}`);
  const k = make({ rand, params }), END = 2.3, duration = k.len + END;
  return {
    duration, cover: k.cover, bed: { ...k.bed, to: duration }, answer: k.endTitle.replace('\n', ' '),
    events: [{ t: 0.05, type: 'pop', f: 440 }, ...k.events, { t: k.len, type: 'low' }],
    draw(x, t) { if (t < k.len) k.draw(x, t); else endCard(x, t - k.len, { color: C[k.color], ink: k.color === 'violet' ? C.cream : C.ink, title: params.endTitle ?? k.endTitle, share: k.share, handle }); },
  };
}
