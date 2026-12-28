import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import dns from 'node:dns/promises';

// All upstream HTTP/DNS is deterministic and mocked. Local loopback is the only
// real network activity. No customer records, external media, or AI credentials.
process.env.VERCEL = '1';
delete process.env.GEMINI_API_KEY;
const nativeFetch = globalThis.fetch;
const nativeLookup = dns.lookup;
const publicHost = 'fixture.example';
const root = 'https://' + publicHost;
const upstreamCalls: string[] = [];
const dnsCalls: string[] = [];
const title = 'iMix parser fixture';
const xml = '<?xml version="1.0"?><rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/"><channel><title>Fixture RSS</title><item><title>Fixture headline &amp; context</title><link>' + root + '/news</link><pubDate>Mon, 28 Dec 2026 09:00:00 GMT</pubDate><description><![CDATA[<p>Fixture <b>summary</b>.</p>]]></description><media:content url="' + root + '/poster.png" /></item></channel></rss>';
const atom = '<feed xmlns="http://www.w3.org/2005/Atom"><title>Fixture Atom</title><entry><title>Fixture Atom entry</title><link rel="alternate" href="' + root + '/atom-entry"/><summary type="html">&lt;p&gt;Atom summary&lt;/p&gt;</summary><updated>2026-12-28T09:00:00Z</updated></entry></feed>';
const doc = '<!doctype html><html><head><title>' + title + '</title><meta property="og:title" content="' + title + '"><meta property="og:image" content="/poster.png"><link rel="icon" href="/fixture-icon.svg"><meta http-equiv="refresh" content="10;url=https://invalid.example"><script id="fixture-script">throw Error("not executed")</script></head><body><article><h1>Fixture heading</h1><p>Fixture reader paragraph should remain intact and readable after parsing.</p><ul><li>Fixture list first item</li><li>Fixture list second item</li></ul><img data-src="/poster.png" alt="Fixture art"><a href="/details">Fixture details</a><a href="javascript:void(0)">Unsafe link</a><div class="adsbygoogle">Fixture ad block</div><p onclick="void(0)">Fixture event attribute</p><form action="/submit"></form><table><caption>Fixture table</caption><thead><tr><th>Item</th><th>Qty</th></tr></thead><tbody><tr><td>Paper</td><td>3</td></tr></tbody></table><a href="/fixture.pdf">Fixture download</a><video poster="/poster.png"><source src="/sample-video.mp4" label="Sample"></video></article></body></html>';
const searchHtml = '<div class="result"><a class="result__a" href="' + root + '/search-result">Fixture web result</a><div class="result__snippet">Web fixture snippet</div></div>';
const googleRss = '<rss><channel><item><title>Fixture Google news</title><link>' + root + '/google-news</link><source>Fixture news source</source><pubDate>Mon, 28 Dec 2026 09:00:00 GMT</pubDate></item></channel></rss>';
const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><rect x="0" y="0" width="32" height="32" fill="blue"/></svg>';

function response(body: string, type = 'text/html', status = 200, headers: Record<string,string> = {}) {
  return new Response(body, { status, headers: { 'content-type': type, ...headers } });
}
function json(body: unknown) { return response(JSON.stringify(body), 'application/json'); }

dns.lookup = (async (name: string, opts?: unknown) => {
  dnsCalls.push(name);
  assert.equal(name, publicHost, 'unexpected DNS must never leave fixture');
  return [{ address: '203.0.113.10', family: 4 }];
}) as typeof dns.lookup;
globalThis.fetch = (async (input: Parameters<typeof fetch>[0]) => {
  const u = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url);
  upstreamCalls.push(u.href);
  if (u.hostname === publicHost) {
    if (u.pathname === '/blocked-redirect') return response('', 'text/plain', 302, { location: 'http://127.0.0.1/' });
    if (u.pathname === '/feed.xml') return response(xml, 'application/rss+xml');
    if (u.pathname === '/atom.xml') return response(atom, 'application/atom+xml');
    if (u.pathname === '/fixture-icon.svg') return response(svg, 'image/svg+xml');
    return response(doc);
  }
  if (u.hostname === 'html.duckduckgo.com') return response(searchHtml);
  if (u.hostname === 'news.google.com') return response(googleRss, 'application/rss+xml');
  if (u.hostname === 'vi.wikipedia.org') return json({ query: { search: [] } });
  if (u.hostname === 'en.wikipedia.org') return json(['fixture', [], [], []]);
  if (['vnexpress.net','thanhnien.vn','tuoitre.vn','dantri.com.vn'].includes(u.hostname)) return response(xml, 'application/rss+xml');
  if (u.hostname === 'api.mail.tm' && u.pathname === '/messages') return json({ 'hydra:member': [{ id: 'fixture-id', subject: 'Fixture message', intro: 'Fixture preview', createdAt: '2026-12-28T09:00:00Z' }] });
  if (u.hostname === 'api.mail.tm' && u.pathname === '/messages/fixture-id') return json({html: ['<div>Body <b>fixture</b></div><script>ignored-script</script><style>ignored-style</style>']});
  throw new Error('Unexpected upstream fixture: ' + u.href);
}) as typeof fetch;

const { loadMarkup } = await import('../server/markupParser.ts');
const repaired = loadMarkup('<table><tr><th>Fixture header</th></tr><tr><td>Fixture cell</td></tr></table>');
assert.equal(repaired('table').find('tbody tr, > tr').length, 2);
assert.equal(repaired('thead').length, 0);
assert.equal(repaired('table').find('td').first().text(), 'Fixture cell');
assert.throws(() => loadMarkup('x'.repeat(2_000_001)), /kích thước/);
assert.throws(() => loadMarkup('<div>'.repeat(270) + 'x' + '</div>'.repeat(270)), /cấu trúc/);
assert.throws(() => loadMarkup('<b>x</b>'.repeat(50_010)), /cấu trúc/);
assert.throws(() => loadMarkup('<!DOCTYPE root><root/>', {xmlMode:true}), /không được hỗ trợ/);
console.log('PASS: HTML5 repair and parser size/depth/node/DTD boundaries');

const { default: app } = await import('../api/index.ts');
const server = createServer(app);
await new Promise<void>((resolve, reject) => {
  server.once('error', reject);
  server.listen(0, '127.0.0.1', resolve);
});
try {
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  const port = address.port;
  const q = (path: string, url: string) => path + '?url=' + encodeURIComponent(url);
  async function get(path: string, expectedStatus = 200, options: RequestInit = {}) {
    const result = await nativeFetch('http://127.0.0.1:' + port + path, {...options, signal: AbortSignal.timeout(7000)});
    assert.equal(result.status, expectedStatus, path + ': HTTP');
    return result;
  }
  let result = await (await get(q('/api/browse', root + '/article') + '&adblock=strict')).json();
  assert.equal(result.title, title);
  assert.ok(result.readerBlocks.some((b: {text?: string}) => b.text?.includes('Fixture reader paragraph')));
  assert.ok(result.quickLinks.some((l: {href?: string}) => l.href === root + '/details'));
  assert.match(result.sanitizedHtml, /Content-Security-Policy/i);
  assert.match(result.sanitizedHtml, /imix|kairo-core-style/i);
  assert.doesNotMatch(result.sanitizedHtml, /id="fixture-script"|onclick=|javascript:void|class="adsbygoogle"|http-equiv="refresh"|action="\/submit"/i);
  assert.match(result.sanitizedHtml, /https:\/\/fixture\.example\/poster\.png/);
  console.log('PASS: browse HTML sanitization, reader blocks, links and bridge');

  result = await (await get('/api/newsstand?category=tonghop')).json();
  assert.equal(result.items[0].title, 'Fixture headline & context');
  assert.equal(result.items[0].summary, 'Fixture summary.');
  assert.equal(result.items[0].image, root + '/poster.png');
  console.log('PASS: Newsstand RSS, namespaced media and nested summary');

  result = await (await get(q('/api/rss', root + '/feed.xml'))).json();
  assert.equal(result.feedTitle, 'Fixture RSS');
  assert.equal(result.items[0].summary, 'Fixture summary.');
  result = await (await get(q('/api/rss', root + '/atom.xml'))).json();
  assert.equal(result.feedTitle, 'Fixture Atom');
  assert.equal(result.items[0].url, root + '/atom-entry');
  assert.equal(result.items[0].summary, 'Atom summary');
  console.log('PASS: custom RSS/Atom and nested HTML summary');

  result = await (await get(q('/api/extract', root + '/extract'))).json();
  assert.ok(result.tables.some((t: { headers: string[]; rows: string[][] }) => t.headers.join(',') === 'Item,Qty' && t.rows[0].join(',') === 'Paper,3'));
  assert.ok(result.headings.some((h: {text: string}) => h.text === 'Fixture heading'));
  assert.ok(result.files.some((f: {url: string}) => f.url === root + '/fixture.pdf'));
  assert.ok(result.images.some((i: {src:string}) => i.src === root + '/poster.png'));
  console.log('PASS: table/heading/file/image extraction');

  result = await (await get('/api/search?q=fixture')).json();
  assert.ok(result.results.some((r: {title: string}) => r.title === 'Fixture web result'));
  assert.ok(result.results.some((r: {title: string}) => r.title === 'Fixture Google news'));
  console.log('PASS: web HTML and Google RSS search');

  result = await (await get(q('/api/media/inspect', root + '/mock-media'))).json();
  assert.ok(result.items.some((v: {url: string}) => v.url === root + '/sample-video.mp4'));
  console.log('PASS: synthetic HTML media metadata (no media fetched)');

  result = await (await get('/api/tempmail/inbox', 200, {method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify({provider:'mailtm',token:'synthetic-fixture-token'})})).json();
  assert.equal(result.messages[0].text, 'Body fixture');
  assert.equal(result.messages[0].otp, null);
  console.log('PASS: synthetic mailbox HTML-to-text without a real account or code');

  const icon = await get(q('/api/favicon', root));
  assert.equal(icon.headers.get('content-type'), 'image/svg+xml');
  assert.equal(icon.headers.get('content-security-policy'), 'sandbox');
  assert.equal(icon.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(await icon.text(), svg);
  console.log('PASS: favicon scoring and SVG sandbox headers');

  let before = upstreamCalls.length;
  result = await (await get(q('/api/media/inspect','http://127.0.0.1/'), 400)).json();
  assert.equal(result.ok, false);
  assert.equal(upstreamCalls.length, before);
  await get(q('/api/extract',root+'/blocked-redirect'),502);
  assert.equal(upstreamCalls.length, before + 1);
  assert.ok(!upstreamCalls.some(u => u.includes('127.0.0.1')));
  console.log('PASS: mocked direct private-IP rejection and redirect rejection');
  
  before = upstreamCalls.length;
  result = await (await get('/api/ai/digest',503,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({title:'Fixture only',text:'A synthetic plain-text fixture that is intentionally longer than forty characters.'})})).json();
  assert.ok(result.error);
  assert.equal(upstreamCalls.length,before);
  console.log('PASS: no-key AI fail closed (not an authentication/quota verification)');
} finally {
  globalThis.fetch = nativeFetch;
  dns.lookup = nativeLookup;
  await new Promise<void>((resolve, reject) => server.close(err => err ? reject(err) : resolve()));
}
