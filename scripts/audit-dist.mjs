#!/usr/bin/env node
/**
 * Serves the built dist/ with `astro preview` on a free port and runs the
 * layout audit against it, so the audit checks exactly what ships.
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const preview = spawn(
  process.execPath,
  [path.join(ROOT, 'node_modules', 'astro', 'astro.js'), 'preview', '--host', '127.0.0.1', '--port', '4323'],
  { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] },
);

const stop = () => {
  try {
    preview.kill('SIGTERM');
  } catch (_) {}
};
process.on('exit', stop);
process.on('SIGINT', () => process.exit(130));

const url = await new Promise((resolve, reject) => {
  let out = '';
  const timer = setTimeout(() => reject(new Error(`astro preview did not start:\n${out}`)), 20000);
  const onData = (chunk) => {
    out += chunk.toString();
    const m = out.match(/http:\/\/127\.0\.0\.1:(\d+)/);
    if (m) {
      clearTimeout(timer);
      resolve(`http://127.0.0.1:${m[1]}`);
    }
  };
  preview.stdout.on('data', onData);
  preview.stderr.on('data', onData);
  preview.on('exit', (code) => reject(new Error(`astro preview exited early (${code}):\n${out}`)));
});

const audit = spawn(process.execPath, [path.join(ROOT, 'scripts', 'layout-audit.mjs'), `--url=${url}`], {
  cwd: ROOT,
  stdio: 'inherit',
});
audit.on('exit', (code) => {
  stop();
  process.exit(code ?? 1);
});
