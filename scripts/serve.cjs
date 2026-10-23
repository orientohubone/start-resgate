const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const languagePreference = require('../src/js/language-preference.js');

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
  '.mp4': 'video/mp4',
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
  const requested = new URL(request.url, 'http://localhost');
  let pathname;
  try { pathname = decodeURIComponent(requested.pathname); }
  catch { response.writeHead(400).end('Bad Request'); return; }
  if (request.method === 'GET' || request.method === 'HEAD') {
    const country = String(request.headers['cf-ipcountry'] || request.headers['x-vercel-ip-country'] || '').toUpperCase();
    const language = languagePreference.readCookie(request.headers.cookie) || languagePreference.countryLanguage(country);
    if (/^[A-Z]{2}$/.test(country)) response.setHeader('Set-Cookie', `start_resgate_country=${country}; Path=/; Max-Age=3600; SameSite=Lax`);
    // Sem país informado pelo provedor, o cliente resolve a localização antes do idioma.
    const destination = languagePreference.target(pathname, language, true);
    if (destination) {
      response.writeHead(302, {
        Location: destination + requested.search,
        Vary: 'CF-IPCountry, X-Vercel-IP-Country, Cookie',
        'Cache-Control': 'private, no-store'
      }).end();
      return;
    }
  }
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
    const headers = {
      'Content-Type': types[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Content-Length': stat.size,
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'no-cache'
    };
    let start = 0, end = stat.size - 1;
    if (request.headers.range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(request.headers.range);
      if (match && (match[1] || match[2])) {
        start = match[1] ? Number(match[1]) : Math.max(0, stat.size - Number(match[2]));
        end = match[1] && match[2] ? Math.min(Number(match[2]), stat.size - 1) : stat.size - 1;
      } else start = -1;
      if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || start >= stat.size || end < start) {
        response.writeHead(416, {'Content-Range': `bytes */${stat.size}`}).end();
        return;
      }
      headers['Content-Range'] = `bytes ${start}-${end}/${stat.size}`;
      headers['Content-Length'] = end - start + 1;
    }
    response.writeHead(request.headers.range ? 206 : 200, headers);
    if (request.method === 'HEAD') response.end();
    else fs.createReadStream(file, stat.size ? {start, end} : {}).on('error', () => response.destroy()).pipe(response);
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
