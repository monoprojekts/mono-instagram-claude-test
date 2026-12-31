// Audio 100 % sintetizado aquí: sin música de terceros ni derechos que gestionar.
export const SR = 48000;
const TAU = Math.PI * 2;

export class Mix {
  constructor(seconds) { this.n = Math.ceil(seconds * SR); this.L = new Float32Array(this.n); this.R = new Float32Array(this.n); }
  tone(t, f, d, { g = 0.2, type = 'sine', pan = 0, a = 0.004, to = f, curve = 5 } = {}) {
    const s = Math.floor(t * SR), n = Math.floor(d * SR);
    const gl = g * Math.cos((pan + 1) * Math.PI / 4), gr = g * Math.sin((pan + 1) * Math.PI / 4);
    let ph = 0;
    for (let i = 0; i < n; i++) {
      const j = s + i; if (j < 0) continue; if (j >= this.n) break;
      const k = i / n; ph += (f + (to - f) * k) / SR;
      const env = Math.min(1, i / (a * SR)) * Math.exp(-curve * k) * Math.min(1, (n - i) / (0.004 * SR));
      const p = ph % 1;
      let v = type === 'sine' ? Math.sin(TAU * p) : type === 'tri' ? 4 * Math.abs(p - 0.5) - 1 : Math.sin(TAU * p) + 0.35 * Math.sin(2 * TAU * p) + 0.15 * Math.sin(3 * TAU * p);
      this.L[j] += v * env * gl; this.R[j] += v * env * gr;
    }
  }
  noise(t, d, { g = 0.1, pan = 0, hp = 0.6, curve = 7 } = {}) {
    const s = Math.floor(t * SR), n = Math.floor(d * SR); let prev = 0, seed = 1 + s;
    for (let i = 0; i < n; i++) {
      const j = s + i; if (j < 0) continue; if (j >= this.n) break;
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const w = seed / 2147483648 - 1, v = w - prev * hp; prev = w;
      const env = Math.exp(-curve * i / n) * g;
      this.L[j] += v * env * (1 - pan) / 2; this.R[j] += v * env * (1 + pan) / 2;
    }
  }
  play({ t, type, ...o }) {
    const pan = o.pan ?? 0;
    switch (type) {
      case 'tick': this.tone(t, o.f ?? 1150, 0.06, { g: 0.16, type: 'tri', pan }); break;
      case 'tock': this.tone(t, 760, 0.08, { g: 0.2, type: 'tri', pan }); break;
      case 'pop': this.tone(t, o.f ?? 520, 0.09, { g: o.g ?? 0.13, to: (o.f ?? 520) * 1.7, pan }); break;
      case 'knock': this.tone(t, o.f ?? 330, 0.07, { g: o.g ?? 0.1, type: 'tri', to: (o.f ?? 330) * 0.7, pan }); break;
      case 'whoosh': this.noise(t, 0.28, { g: 0.12, hp: 0.2, curve: 3 }); break;
      case 'ding': [659.3, 987.8, 1318.5].forEach((f, i) => this.tone(t + i * 0.055, f, 0.6, { g: 0.15, type: 'soft', pan: (i - 1) * 0.3 })); break;
      case 'low': this.tone(t, 150, 0.4, { g: 0.35, to: 70 }); break;
      case 'level': [392, 523.3].forEach((f, i) => this.tone(t + i * 0.08, f, 0.22, { g: 0.13, type: 'soft' })); break;
      default: throw new Error(`Evento de audio desconocido: ${type}`);
    }
  }
  /** Base rítmica generada: bombo, plato y arpegio pentatónico. */
  bed(rand, { from = 0, to, bpm = 116, g = 1, root = 55 } = {}) {
    const beat = 60 / bpm, penta = [0, 3, 5, 7, 10, 12, 15];
    const roots = rand.pick([[0, 0, -4, -2], [0, 3, -2, 0], [0, -5, -4, -2]]);
    const pat = Array.from({ length: 8 }, () => (rand() < 0.72 ? rand.pick(penta) : null));
    for (let b = 0, t = from; t < to - 0.05; b++, t = from + b * beat / 2) {
      const bar = roots[Math.floor(b / 8) % 4], f = root * 2 ** (bar / 12);
      if (b % 2 === 0) this.tone(t, 120, 0.2, { g: 0.3 * g, to: 45, curve: 6 });
      else this.noise(t, 0.05, { g: 0.05 * g, hp: 0.95 });
      if (b % 4 === 0 || b % 8 === 3) this.tone(t, f, beat * 0.9, { g: 0.2 * g, type: 'soft', curve: 3 });
      const p = pat[b % 8];
      if (p !== null) this.tone(t, f * 8 * 2 ** (p / 12), 0.22, { g: 0.05 * g, type: 'tri', pan: b % 2 ? 0.4 : -0.4 });
    }
  }
  wav() {
    const b = Buffer.alloc(44 + this.n * 4);
    b.write('RIFF', 0); b.writeUInt32LE(36 + this.n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16);
    b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 4, 28);
    b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(this.n * 4, 40);
    for (let i = 0; i < this.n; i++) {
      b.writeInt16LE(Math.round(Math.tanh(this.L[i] * 1.3) * 30000), 44 + i * 4);
      b.writeInt16LE(Math.round(Math.tanh(this.R[i] * 1.3) * 30000), 46 + i * 4);
    }
    return b;
  }
}
