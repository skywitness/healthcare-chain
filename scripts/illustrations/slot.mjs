// Several people render pictures on the same machine: at most three heavy jobs run at once, the others wait their turn.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
export async function slot(max = 3) {
  if (process.env['SLOT'] === 'now') return () => {}; // one quick picture that somebody is waiting for
  for (let told = false; ; ) {
    for (let i = 0; i < max; i++) {
      const d = join(tmpdir(), `healthcare-chain-slot-${i}`), f = join(d, 'pid');
      if (existsSync(f) && !alive(Number(readFileSync(f, 'utf8')))) rmSync(d, { recursive: true, force: true });
      try { mkdirSync(d); } catch { continue; }
      writeFileSync(f, String(process.pid));
      const free = () => rmSync(d, { recursive: true, force: true });
      process.on('exit', free); for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(1));
      return free;
    }
    if (!told) { console.log('waiting for a free render slot…'); told = true; }
    await new Promise((r) => setTimeout(r, 1500 + Math.random() * 1500));
  }
}
