import http from 'node:http';
import { createReadStream, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const files = new Map([
  ['/', ['index.html', 'text/html']], ['/index.html', ['index.html', 'text/html']],
  ['/style.css', ['style.css', 'text/css']], ['/script.js', ['script.js', 'text/javascript']],
  ['/src/game.js', ['src/game.js', 'text/javascript']],
  ['/src/results.js', ['src/results.js', 'text/javascript']],
  ['/src/accounts.js', ['src/accounts.js', 'text/javascript']],
  ['/src/accounts-ui.js', ['src/accounts-ui.js', 'text/javascript']],
  ['/favicon.svg', ['favicon.svg', 'image/svg+xml']],
  ['/favicon.png', ['favicon.png', 'image/png']],
  ['/apple-touch-icon.png', ['apple-touch-icon.png', 'image/png']],
  ['/favicon.ico', ['favicon.ico', 'image/x-icon']]
]);
const port = Number(process.env.PORT || 3188);
http.createServer((request, response) => {
  const file = files.get(new URL(request.url, 'http://localhost').pathname);
  if (!file || !['GET', 'HEAD'].includes(request.method)) { response.writeHead(404).end(); return; }
  const path = fileURLToPath(new URL(`../${file[0]}`, import.meta.url));
  if (!existsSync(path)) { response.writeHead(404).end(); return; }
  response.setHeader('Content-Type', `${file[1]}; charset=utf-8`);
  response.setHeader('Cache-Control', 'no-store');
  if (request.method === 'HEAD') response.end();
  else createReadStream(path).on('error', () => response.destroy()).pipe(response);
}).listen(port, '127.0.0.1', () => console.log(`Simon at http://127.0.0.1:${port}`));
