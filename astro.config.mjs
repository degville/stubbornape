import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';

const VECTORS_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'src/data/vectors');
const KEY_RE = /^[a-z0-9][a-z0-9-]{0,40}$/;

function vecSavePlugin() {
  return {
    name: 'vec-save-dev',
    configureServer(server) {
      server.middlewares.use('/__vec-save', (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: false, error: 'Method not allowed' }));
          return;
        }

        let body = '';
        req.on('data', (chunk) => {
          body += chunk;
          if (body.length > 131072) req.destroy();
        });

        req.on('end', () => {
          res.setHeader('Content-Type', 'application/json');
          try {
            const { key, content } = JSON.parse(body || '{}');
            if (typeof key !== 'string' || !KEY_RE.test(key)) {
              res.statusCode = 400;
              res.end(JSON.stringify({ ok: false, error: 'Invalid vector key (use lowercase letters, numbers, hyphens)' }));
              return;
            }
            if (typeof content !== 'string' || content.length > 65536) {
              res.statusCode = 400;
              res.end(JSON.stringify({ ok: false, error: 'Invalid or oversized .vec content' }));
              return;
            }
            const target = path.resolve(VECTORS_DIR, `${key}.vec`);
            if (!target.startsWith(VECTORS_DIR + path.sep)) {
              res.statusCode = 400;
              res.end(JSON.stringify({ ok: false, error: 'Path outside src/data/vectors/' }));
              return;
            }
            fs.writeFileSync(target, content.replace(/\s*$/, '\n'), 'utf8');
            res.statusCode = 200;
            res.end(JSON.stringify({ ok: true, file: `src/data/vectors/${key}.vec` }));
          } catch (err) {
            res.statusCode = 400;
            res.end(JSON.stringify({ ok: false, error: err instanceof Error ? err.message : 'Bad request' }));
          }
        });
      });
    },
  };
}

function vecStudioIntegration() {
  return {
    name: 'vec-studio-dev-only',
    hooks: {
      'astro:config:setup'({ command, injectRoute }) {
        if (command === 'dev') {
          injectRoute({
            pattern: '/_vectors',
            entrypoint: './src/dev/VectorStudio.astro',
          });
        }
      },
    },
  };
}

export default defineConfig({
  site: 'https://stubbornape.com',
  output: 'static',
  integrations: [vecStudioIntegration()],
  vite: {
    plugins: [vecSavePlugin()],
  },
});
