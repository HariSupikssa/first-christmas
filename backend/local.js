// Local dev: serves ../web and routes /api/* to the same Lambda handler, with an in-memory store.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { handler } = require('./src/lambda');

const WEB = path.join(__dirname, '..', 'web');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png' };

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname.startsWith('/api/')) {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', async () => {
      const out = await handler({
        rawPath: url.pathname,
        requestContext: { http: { method: req.method } },
        headers: req.headers,
        body: chunks.length ? Buffer.concat(chunks).toString() : undefined,
      });
      res.writeHead(out.statusCode, out.headers);
      res.end(out.body);
    });
    return;
  }
  const rel = url.pathname === '/' ? 'index.html' : path.normalize(url.pathname).replace(/^([/\\]|\.\.)+/, '');
  const file = path.join(WEB, rel);
  if (!file.startsWith(WEB) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end('Not found'); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
}).listen(3000, () => console.log('http://localhost:3000'));
