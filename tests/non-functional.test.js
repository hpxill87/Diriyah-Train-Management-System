// Non-functional tests: performance (response time, page size) and basic page quality checks.
// A small local web server serves the project files, and each page is requested like a browser would.
const test = require('node:test');
const assert = require('node:assert');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const PAGES = ['booking.html', 'my-reservations.html', 'about.html'];
const MAX_RESPONSE_MS = 1000;      // a page must be served in less than 1 second
const MAX_PAGE_BYTES = 200 * 1024; // a page must be smaller than 200 KB

let server;
let baseUrl;

test.before(async () => {
  server = http.createServer((req, res) => {
    const file = path.join(root, decodeURIComponent(req.url.split('?')[0]));
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404); res.end('Not found'); return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = 'http://127.0.0.1:' + server.address().port;
});

test.after(() => server.close());

for (const page of PAGES) {
  test('performance: ' + page + ' is served with HTTP 200 in under ' + MAX_RESPONSE_MS + ' ms', async () => {
    const start = Date.now();
    const res = await fetch(baseUrl + '/' + page);
    const body = await res.text();
    const elapsed = Date.now() - start;
    console.log('  ' + page + ': ' + elapsed + ' ms, ' + body.length + ' bytes');
    assert.strictEqual(res.status, 200);
    assert.ok(elapsed < MAX_RESPONSE_MS, 'took ' + elapsed + ' ms');
  });

  test('performance: ' + page + ' is smaller than 200 KB', () => {
    const size = fs.statSync(path.join(root, page)).size;
    assert.ok(size < MAX_PAGE_BYTES, 'size is ' + size + ' bytes');
  });

  test('quality: ' + page + ' has a title, a language and a viewport tag', () => {
    const html = fs.readFileSync(path.join(root, page), 'utf8');
    assert.match(html, /<title>[^<]+<\/title>/i, 'missing <title>');
    assert.match(html, /<html[^>]*\blang=/i, 'missing lang attribute');
    assert.match(html, /<meta[^>]*name=["']viewport["']/i, 'missing viewport meta');
  });
}
