const {test} = require('node:test');
const assert = require('node:assert/strict');
const {spawn} = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

test('o MP4 é servido com tipo correto e suporta busca por intervalos de bytes', async () => {
  const root = path.resolve(__dirname, '..');
  const server = spawn(process.execPath, ['scripts/serve.cjs'], {
    cwd: root, env: {...process.env, PORT: '18360', HOST: '127.0.0.1'}, stdio: ['ignore', 'pipe', 'pipe']
  });
  try {
    const origin = await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Servidor não iniciou')), 10000);
      let output = '';
      server.stdout.on('data', chunk => {
        output += chunk;
        const url = output.match(/http:\/\/127\.0\.0\.1:\d+/);
        if (url) { clearTimeout(timeout); resolve(url[0]); }
      });
      server.on('error', error => { clearTimeout(timeout); reject(error); });
      server.on('exit', code => { clearTimeout(timeout); reject(new Error(`Servidor encerrou: ${code}`)); });
    });
    const url = `${origin}/fotos/criancas-cantando.mp4`;
    const bytes = fs.readFileSync(path.join(root, 'dist/fotos/criancas-cantando.mp4'));
    const head = await fetch(url, {method: 'HEAD'});
    assert.equal(head.status, 200);
    assert.equal(head.headers.get('content-type'), 'video/mp4');
    assert.equal(Number(head.headers.get('content-length')), bytes.length);
    const first = await fetch(url, {headers: {Range: 'bytes=0-31'}});
    assert.equal(first.status, 206);
    assert.equal(first.headers.get('content-range'), `bytes 0-31/${bytes.length}`);
    assert.deepEqual(Buffer.from(await first.arrayBuffer()), bytes.subarray(0, 32));
    const suffix = await fetch(url, {headers: {Range: 'bytes=-16'}});
    assert.equal(suffix.status, 206);
    assert.deepEqual(Buffer.from(await suffix.arrayBuffer()), bytes.subarray(-16));
    const invalid = await fetch(url, {headers: {Range: `bytes=${bytes.length}-`}});
    assert.equal(invalid.status, 416);
    const french = await fetch(`${origin}/africa/?campanha=teste`, {
      headers: {'CF-IPCountry': 'FR', 'Accept-Language': 'en-US'}, redirect: 'manual'
    });
    assert.equal(french.status, 302);
    assert.equal(french.headers.get('location'), '/fr/africa/?campanha=teste');
    assert.match(french.headers.get('vary'), /CF-IPCountry/);
    assert.match(french.headers.get('cache-control'), /no-store/);
    const portuguese = await fetch(`${origin}/`, {
      headers: {'Accept-Language': 'fr-FR', Cookie: 'start_resgate_language=pt'}, redirect: 'manual'
    });
    assert.equal(portuguese.status, 200);
    const explicit = await fetch(`${origin}/sw/asia/`, {
      headers: {'Accept-Language': 'en-US'}, redirect: 'manual'
    });
    assert.equal(explicit.status, 200);
    const brazil = await fetch(`${origin}/en/africa/`, {
      headers: {'CF-IPCountry': 'BR', 'Accept-Language': 'en-US'}, redirect:'manual'
    });
    assert.equal(brazil.status, 302);
    assert.equal(brazil.headers.get('location'), '/africa/');
  } finally {
    server.kill();
  }
});
