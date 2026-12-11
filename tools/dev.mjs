#!/usr/bin/env node
// Starts the web app (Vite) and the API side by side for local development; no extra dependency.
// `npm run dev` runs both, `npm run dev:web` the web app alone (anonymous mode needs no API).
import { spawn } from 'node:child_process';

const procs = [
  ['web', ['run', 'dev', '-w', '@poiana/web']],
  ['api', ['run', 'dev', '-w', '@poiana/api']],
].map(([name, args]) => {
  const child = spawn('npm', args, { detached: true, stdio: ['inherit', 'pipe', 'pipe'], env: { ...process.env, VITE_PLATFORM: process.env.VITE_PLATFORM ?? 'on' } });
  const prefix = (stream, out) => {
    let rest = '';
    stream.on('data', (chunk) => {
      const lines = (rest + chunk).split('\n');
      rest = lines.pop() ?? '';
      for (const line of lines) out.write(`[${name}] ${line}\n`);
    });
  };
  prefix(child.stdout, process.stdout);
  prefix(child.stderr, process.stderr);
  child.on('exit', (code) => {
    process.stderr.write(`[${name}] exited with ${code}\n`);
    stop(code ?? 1);
  });
  return child;
});

let stopping = false;
function stop(code) {
  if (stopping) return;
  stopping = true;
  // Each child leads its own process group, so npm's grandchildren (vite, tsx watch) stop with it.
  for (const p of procs) {
    try { process.kill(-p.pid, 'SIGTERM'); } catch { /* already gone */ }
  }
  setTimeout(() => process.exit(code), 500).unref();
}
process.on('SIGINT', () => stop(0));
process.on('SIGTERM', () => stop(0));
