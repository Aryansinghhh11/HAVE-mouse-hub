'use strict';
// Local preview of the same static files published by Vercel. No admin API.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const config = require('./vercel.json');
const { build } = require('./build');
const headers = Object.fromEntries(config.headers[0].headers.map(h => [h.key, h.value]));
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.json': 'application/json',
  '.png': 'image/png', '.webp': 'image/webp', '.jpeg': 'image/jpeg', '.jpg': 'image/jpeg',
  '.avif': 'image/avif', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8'
};
function startServer() {
  build();
  const folder = path.join(__dirname, 'public');
  const paths = new Map([['/', 'index.html'], ['/api/mice', 'catalogue.json']]);
  for (const prefix of ['', 'images/', 'fonts/']) {
    for (const file of fs.readdirSync(path.join(folder, prefix), { withFileTypes: true })) {
      if (file.isFile() && types[path.extname(file.name)] && !file.name.startsWith('.')) {
        paths.set('/' + prefix + file.name, prefix + file.name);
      }
    }
  }
  return http.createServer((req, res) => {
    for (const [key, value] of Object.entries(headers)) res.setHeader(key, value);
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, {Allow: 'GET, HEAD'}).end();
      return;
    }
    const file = paths.get(req.url.split('?')[0]);
    if (!file) return res.writeHead(404).end();
    res.setHeader('Content-Type', types[path.extname(file)]);
    res.setHeader('Cache-Control', 'no-cache');
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(path.join(folder, file)).on('error', () => res.destroy()).pipe(res);
  });
}
if (require.main === module) {
  const port = Number(process.env.PORT || 3000);
  startServer().listen(port, '127.0.0.1', () => console.log('HAVE preview at http://127.0.0.1:' + port));
}
module.exports = { startServer };
