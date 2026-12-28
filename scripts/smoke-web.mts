import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';

// Verify the serverless API entry without starting the development server.
// This test contacts loopback only. Do not invoke AI, media or upstream fetch APIs.
process.env.VERCEL = '1';
const { default: app } = await import('../api/index.ts');
const server = createServer(app);
await new Promise<void>((resolve, reject) => {
  server.once('error', reject);
  server.listen(0, '127.0.0.1', resolve);
});

try {
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  const base = `http://127.0.0.1:${address.port}`;
  const health = await fetch(`${base}/api/health`, { signal: AbortSignal.timeout(5000) });
  assert.equal(health.status, 200);
  assert.match(health.headers.get('content-type') ?? '', /application\/json/);
  const payload = await health.json();
  assert.equal(payload.ok, true);
  assert.equal(payload.app, 'iMix Browser');
  assert.equal(payload.domain, 'imix.asia');
  assert.match(payload.version, /^\d+\.\d+\.\d+/);

  const missing = await fetch(`${base}/api/_smoke_missing`, { signal: AbortSignal.timeout(5000) });
  assert.equal(missing.status, 404);
  assert.match(missing.headers.get('content-type') ?? '', /application\/json/);
  await missing.json();

  const html = await readFile('dist/index.html', 'utf8');
  assert.match(html, /iMix Browser/);
  const manifest = JSON.parse(await readFile('dist/manifest.webmanifest', 'utf8'));
  assert.equal(manifest.short_name, 'iMix');
  assert.equal(manifest.start_url, '/');
  assert.ok((await stat('dist/sw.js')).isFile());
  console.log('PASS: serverless API health / 404 + production HTML / PWA manifest / service worker');
} finally {
  await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
}
