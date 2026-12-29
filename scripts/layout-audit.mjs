#!/usr/bin/env node
/**
 * Programmatic mobile & desktop layout audit for stubborn ape.
 * Launches headless Chrome via CDP using Node's built-in WebSocket/fetch.
 */

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const argUrl = process.argv.find((a) => a.startsWith('--url='));
const BASE_URL = (argUrl ? argUrl.slice('--url='.length) : process.env.AUDIT_URL || 'http://localhost:4322').replace(
  /\/+$/,
  '',
);

const ROUTES = [
  { path: '/', expectedNavHref: '/' },
  { path: '/letters', expectedNavHref: '/letters' },
  { path: '/archive', expectedNavHref: '/archive' },
  { path: '/boards', expectedNavHref: '/boards' },
  { path: '/b/craft', expectedNavHref: '/boards' },
  { path: '/tag/music', expectedNavHref: '/boards' },
  { path: '/t/012', expectedNavHref: null },
  { path: '/t/013', expectedNavHref: null },
  { path: '/t/014', expectedNavHref: null },
  { path: '/e/042', expectedNavHref: '/archive' },
  { path: '/colophon', expectedNavHref: '/colophon' },
  { path: '/subscribe', expectedNavHref: null },
  { path: '/~graham', expectedNavHref: null },
];

const VIEWPORTS = [
  { name: 'small-mobile', width: 360, height: 800, deviceScaleFactor: 2, mobile: true },
  { name: 'mobile', width: 390, height: 844, deviceScaleFactor: 2, mobile: true },
  { name: 'tablet', width: 920, height: 860, deviceScaleFactor: 1, mobile: false },
  { name: 'desktop', width: 1280, height: 860, deviceScaleFactor: 1, mobile: false },
];

function findChromeBinary() {
  const candidates = [
    process.env.CHROME_BIN,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);

  for (const bin of candidates) {
    if (fs.existsSync(bin)) return bin;
  }
  throw new Error('Could not find Chrome/Chromium binary. Set CHROME_BIN to override.');
}

async function launchChrome(chromeBin, userDataDir) {
  return new Promise((resolve, reject) => {
    const proc = spawn(
      chromeBin,
      [
        '--headless=new',
        '--disable-gpu',
        '--no-first-run',
        '--no-default-browser-check',
        '--disable-extensions',
        '--remote-debugging-port=0',
        `--user-data-dir=${userDataDir}`,
        'about:blank',
      ],
      { stdio: ['ignore', 'pipe', 'pipe'] },
    );

    let stderr = '';
    const timer = setTimeout(() => {
      proc.kill('SIGKILL');
      reject(new Error(`Timed out waiting for headless Chrome DevTools URL.\nStderr:\n${stderr}`));
    }, 15000);

    const onData = (chunk) => {
      stderr += chunk.toString('utf8');
      const match = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (match) {
        clearTimeout(timer);
        proc.stderr.off('data', onData);
        resolve({ proc, browserWsUrl: match[1] });
      }
    };

    proc.stderr.on('data', onData);
    proc.on('exit', (code) => {
      clearTimeout(timer);
      reject(new Error(`Chrome exited prematurely (${code}).\nStderr:\n${stderr}`));
    });
  });
}

class CDPClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();
  }

  async connect() {
    await new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', (e) => reject(e.error || new Error('WebSocket error')), {
        once: true,
      });
    });

    this.ws.addEventListener('message', (event) => {
      const msg = JSON.parse(event.data.toString());
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) {
          reject(new Error(`CDP ${msg.error.code}: ${msg.error.message}`));
        } else {
          resolve(msg.result);
        }
      } else if (msg.method) {
        const handlers = this.listeners.get(msg.method);
        if (handlers) {
          for (const h of handlers) h(msg.params, msg.sessionId);
        }
      }
    });
  }

  on(method, handler) {
    if (!this.listeners.has(method)) this.listeners.set(msgMethodKey(method), new Set());
    this.listeners.get(method).add(handler);
    return () => this.listeners.get(method)?.delete(handler);
  }

  send(method, params = {}, sessionId = undefined) {
    const id = this.nextId++;
    const payload = { id, method, params };
    if (sessionId) payload.sessionId = sessionId;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify(payload));
    });
  }

  close() {
    try {
      this.ws.close();
    } catch (_) {}
  }
}

function msgMethodKey(method) {
  return method;
}

function buildDomAuditExpression(expectedNavHref) {
  return `(() => {
    const innerW = window.innerWidth;
    const scrollW = document.documentElement.scrollWidth;
    const textLen = (document.body?.innerText || '').trim().length;
    const issues = [];

    if (textLen < 40) {
      issues.push('Empty or near-empty body text (' + textLen + ' chars)');
    }

    if (scrollW > innerW + 1) {
      issues.push('Horizontal overflow: scrollWidth=' + scrollW + ' > innerWidth=' + innerW);
    }

    const isClippedByAncestor = (el) => {
      let cur = el.parentElement;
      while (cur && cur !== document.documentElement) {
        const cs = getComputedStyle(cur);
        const ox = cs.overflowX;
        if (ox === 'hidden' || ox === 'auto' || ox === 'scroll' || ox === 'clip') {
          return true;
        }
        cur = cur.parentElement;
      }
      return false;
    };

    const describeEl = (el) => {
      const tag = el.tagName.toLowerCase();
      const cls = typeof el.className === 'string' && el.className.trim()
        ? '.' + el.className.trim().split(/\\s+/).slice(0, 2).join('.')
        : '';
      return tag + cls;
    };

    // 3. Viewport protrusion check
    const protruding = [];
    for (const el of document.querySelectorAll('body *')) {
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || cs.position === 'fixed') continue;
      if (el.classList.contains('skip-link')) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (r.right > innerW + 1 && !isClippedByAncestor(el)) {
        protruding.push(describeEl(el) + ' (right=' + Math.round(r.right) + ' > ' + innerW + ')');
      }
      if (
        (cs.overflowX === 'hidden' || cs.overflowX === 'clip') &&
        !el.closest('[aria-hidden="true"]') &&
        !el.classList.contains('sr-only')
      ) {
        if (el.scrollWidth > el.clientWidth + 2) {
          protruding.push(
            describeEl(el) + ' clipped internally (scrollWidth=' + el.scrollWidth + ' > clientWidth=' + el.clientWidth + ')',
          );
        }
      }
    }
    if (protruding.length > 0) {
      issues.push('Viewport protrusion: ' + protruding.slice(0, 5).join(', '));
    }

    // 4. Flex/Grid sibling overlap check
    const overlaps = [];
    for (const container of document.querySelectorAll('body *')) {
      const cs = getComputedStyle(container);
      const isFlex = cs.display === 'flex' || cs.display === 'inline-flex';
      const isGrid = cs.display === 'grid' || cs.display === 'inline-grid';
      if (!isFlex && !isGrid) continue;
      if (cs.visibility === 'hidden') continue;

      const children = Array.from(container.children).filter((ch) => {
        const ccs = getComputedStyle(ch);
        if (ccs.display === 'none' || ccs.visibility === 'hidden') return false;
        if (ccs.position === 'absolute' || ccs.position === 'fixed') return false;
        if (ccs.float !== 'none') return false;
        const r = ch.getBoundingClientRect();
        return r.width > 1 && r.height > 1;
      });

      for (let i = 0; i < children.length; i++) {
        const r1 = children[i].getBoundingClientRect();
        for (let j = i + 1; j < children.length; j++) {
          const r2 = children[j].getBoundingClientRect();
          const ox = Math.min(r1.right, r2.right) - Math.max(r1.left, r2.left);
          const oy = Math.min(r1.bottom, r2.bottom) - Math.max(r1.top, r2.top);
          if (ox > 2 && oy > 2) {
            overlaps.push(
              describeEl(children[i]) + ' overlaps ' + describeEl(children[j]) +
              ' inside ' + describeEl(container) + ' (' + Math.round(ox) + 'x' + Math.round(oy) + 'px)'
            );
          }
        }
      }
    }
    if (overlaps.length > 0) {
      issues.push('Sibling overlap: ' + overlaps.slice(0, 5).join('; '));
    }

    // 5. Image integrity
    for (const img of document.querySelectorAll('img')) {
      if (!img.complete || img.naturalWidth === 0) {
        issues.push('Broken image: ' + (img.getAttribute('src') || 'unknown'));
      }
      const r = img.getBoundingClientRect();
      if (r.width > innerW + 1) {
        issues.push('Oversized image (' + Math.round(r.width) + 'px > ' + innerW + '): ' + img.getAttribute('src'));
      }
    }

    // 6. Active nav state check
    const expected = ${JSON.stringify(expectedNavHref)};
    if (expected !== null) {
      const activeLinks = Array.from(document.querySelectorAll('nav a[aria-current="page"]'));
      if (activeLinks.length !== 1) {
        issues.push('Expected 1 active nav link, found ' + activeLinks.length);
      } else {
        const href = activeLinks[0].getAttribute('href');
        if (href !== expected) {
          issues.push('Active nav link href=' + href + ', expected ' + expected);
        }
      }
    }

    return { innerW, scrollW, issues };
  })()`;
}

async function runAudit() {
  const chromeBin = findChromeBinary();
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bbs-layout-audit-'));
  let chrome = null;
  let client = null;

  try {
    chrome = await launchChrome(chromeBin, tmpDir);
    client = new CDPClient(chrome.browserWsUrl);
    await client.connect();

    const { targetId } = await client.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await client.send('Target.attachToTarget', {
      targetId,
      flatten: true,
    });

    await client.send('Page.enable', {}, sessionId);
    await client.send('Runtime.enable', {}, sessionId);
    await client.send('Network.enable', {}, sessionId);

    const results = [];

    for (const vp of VIEWPORTS) {
      await client.send(
        'Emulation.setDeviceMetricsOverride',
        {
          width: vp.width,
          height: vp.height,
          deviceScaleFactor: vp.deviceScaleFactor,
          mobile: vp.mobile,
        },
        sessionId,
      );

      for (const route of ROUTES) {
        const url = `${BASE_URL}${route.path}`;
        const runtimeErrors = [];
        let docStatus = null;

        const offException = client.on('Runtime.exceptionThrown', (params, sid) => {
          if (sid !== sessionId) return;
          const desc =
            params.exceptionDetails?.exception?.description ||
            params.exceptionDetails?.text ||
            'Unknown runtime exception';
          runtimeErrors.push(desc.split('\n')[0]);
        });

        const offResponse = client.on('Network.responseReceived', (params, sid) => {
          if (sid !== sessionId) return;
          if (params.type === 'Document' && docStatus === null) {
            docStatus = params.response?.status ?? null;
          }
        });

        let loadPromise = new Promise((resolve) => {
          const offLoad = client.on('Page.loadEventFired', (_params, sid) => {
            if (sid !== sessionId) return;
            offLoad();
            resolve();
          });
        });

        await client.send('Page.navigate', { url }, sessionId);
        await loadPromise;
        // Trigger lazy images by scrolling through & switching to eager, then await decode
        await client.send(
          'Runtime.evaluate',
          {
            expression: `Promise.all(Array.from(document.images).map((img) => {
              if (img.complete && img.naturalWidth > 0) return Promise.resolve();
              img.loading = 'eager';
              img.scrollIntoView({ behavior: 'instant', block: 'center' });
              return new Promise((res) => {
                img.addEventListener('load', res, { once: true });
                img.addEventListener('error', res, { once: true });
                setTimeout(res, 5000);
              });
            })).then(() => window.scrollTo(0, 0))`,
            awaitPromise: true,
          },
          sessionId,
        );
        await new Promise((r) => setTimeout(r, 150));

        offException();
        offResponse();

        const evalRes = await client.send(
          'Runtime.evaluate',
          {
            expression: buildDomAuditExpression(route.expectedNavHref),
            returnByValue: true,
          },
          sessionId,
        );

        const data = evalRes.result?.value || {
          innerW: vp.width,
          scrollW: -1,
          issues: ['Evaluation returned no value'],
        };

        const issues = [...data.issues];
        if (docStatus !== null && docStatus >= 400) {
          issues.unshift(`HTTP ${docStatus}`);
        }
        for (const err of runtimeErrors) {
          issues.push(`JS exception: ${err}`);
        }

        results.push({
          viewport: `${vp.name} (${vp.width}x${vp.height})`,
          path: route.path,
          status: docStatus ?? 'ok',
          scrollW: data.scrollW,
          innerW: data.innerW,
          issues,
        });
      }
    }

    let failures = 0;
    console.log(`\nLayout audit against ${BASE_URL}`);
    console.log('='.repeat(78));
    for (const r of results) {
      const pass = r.issues.length === 0;
      if (!pass) failures++;
      const badge = pass ? 'PASS' : 'FAIL';
      console.log(
        `[${badge}] ${r.viewport.padEnd(20)} ${r.path.padEnd(14)} HTTP=${String(r.status).padEnd(4)} width=${r.scrollW}/${r.innerW}`,
      );
      for (const issue of r.issues) {
        console.log(`       -> ${issue}`);
      }
    }
    console.log('='.repeat(78));
    console.log(`Summary: ${results.length - failures}/${results.length} passed, ${failures} failed.`);

    process.exitCode = failures > 0 ? 1 : 0;
  } finally {
    client?.close();
    if (chrome?.proc) {
      await new Promise((resolve) => {
        if (chrome.proc.exitCode !== null) return resolve();
        chrome.proc.once('exit', resolve);
        chrome.proc.kill('SIGTERM');
        setTimeout(() => {
          try {
            chrome.proc.kill('SIGKILL');
          } catch (_) {}
          resolve();
        }, 2000);
      });
    }
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    } catch (_) {}
  }
}

runAudit().catch((err) => {
  console.error('Layout audit failed to run:', err);
  process.exit(2);
});
