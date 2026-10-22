const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..', 'dist');
const port = Number(process.env.PORT || '8000');
let activePort = port;
const maxPort = Math.min(port + 20, 65535);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error('PORT deve ser um número inteiro entre 1 e 65535.');
  process.exit(1);
}
const host = process.env.HOST || '127.0.0.1';
const types = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.webp': 'image/webp'
};

if (!fs.existsSync(path.join(root, 'index.html'))) {
  console.error('Build ausente. Execute `npm run build` antes de iniciar o servidor.');
  process.exit(1);
}

const server = http.createServer((request, response) => {
  const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
  let file = path.resolve(root, `.${pathname}`);
  if (!file.startsWith(`${root}${path.sep}`) && file !== root) {
    response.writeHead(403).end('Forbidden');
    return;
  }
  if (pathname.endsWith('/')) file = path.join(file, 'index.html');
  try {
    if (fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  } catch {}
  fs.stat(file, (error, stat) => {
    if (error || !stat.isFile()) {
      response.writeHead(404, {'Content-Type': 'text/plain; charset=utf-8'}).end('Página não encontrada');
      return;
    }
    response.writeHead(200, {
      'Content-Type': types[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Content-Length': stat.size,
      'Cache-Control': 'no-cache'
    });
    if (request.method === 'HEAD') response.end();
    else fs.createReadStream(file).pipe(response);
  });
});

server.on('error', error => {
  if (error.code === 'EADDRINUSE' && activePort < maxPort) {
    console.log(`Porta ${activePort} ocupada; tentando ${activePort + 1}...`);
    activePort += 1;
    server.listen(activePort, host);
    return;
  }
  console.error(`Não foi possível iniciar o servidor em ${host}:${activePort}: ${error.message}`);
  process.exitCode = 1;
});

server.on('listening', () => {
  console.log(`Start Resgate disponível em http://${host}:${activePort}`);
});

server.listen(activePort, host);
