import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT } from './theme.mjs';

const file = (n) => path.join(ROOT, 'data', n);
export const read = (n, def) => (fs.existsSync(file(n)) ? JSON.parse(fs.readFileSync(file(n), 'utf8')) : def);
export const write = (n, v) => { fs.mkdirSync(path.dirname(file(n)), { recursive: true }); fs.writeFileSync(file(n), JSON.stringify(v, null, 2) + '\n'); };
export const append = (n, v) => { fs.mkdirSync(path.dirname(file(n)), { recursive: true }); fs.appendFileSync(file(n), JSON.stringify(v) + '\n'); };

const run = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
export const git = {
  run,
  branch: () => run('rev-parse', '--abbrev-ref', 'HEAD'),
  head: () => run('rev-parse', 'HEAD'),
  pull: () => run('pull', '--ff-only', 'origin', 'main'),
  repo: () => run('remote', 'get-url', 'origin').replace(/\.git$/, '').split(/[/:]/).slice(-2).join('/'),
  /** Guarda rutas concretas y sube a main. Devuelve false si otra ejecución se adelantó (push rechazado). */
  save(msg, paths, { claim = false } = {}) {
    run('add', '--', ...paths);
    if (!run('diff', '--cached', '--name-only')) return true;
    run('commit', '-m', process.env.IG_COMMIT_TRAILER ? `${msg}\n\n${process.env.IG_COMMIT_TRAILER}` : msg);
    for (let i = 0; i < 4; i++) {
      try { run('push', 'origin', 'HEAD:main'); return true; }
      catch (e) {
        if (/rejected|non-fast-forward|fetch first/i.test(String(e.stderr))) {
          // Una reserva rechazada significa que otra ejecución se adelantó; cualquier otro guardado se integra y se reintenta.
          if (claim) { run('fetch', 'origin', 'main'); run('reset', '--hard', 'origin/main'); return false; }
          if (i === 3) return false;
          run('pull', '--rebase', 'origin', 'main'); continue;
        }
        if (i === 3) throw e;
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 2000 * 2 ** i);
      }
    }
  },
};
