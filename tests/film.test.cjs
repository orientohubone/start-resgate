const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const dist = path.resolve(__dirname, '../dist');

const filmUrl = 'https://github.com/orientohubone/start-resgate/releases/download/filme-v2/Start-Resgate-No-dia-seguinte.mp4';

for (const locale of ['', 'en', 'es', 'fr', 'sw']) {
  test('filme com controles e acesso direto em ' + (locale || 'pt'), () => {
    const html = fs.readFileSync(path.join(dist, locale, 'index.html'), 'utf8');
    assert.equal(html.match(/id="filme"/g)?.length, 1);
    assert.equal(html.match(/href="#filme"/g)?.length, 2);
    const player = html.match(/<video id="mission-player"[^>]*>/)?.[0];
    assert.match(player, /controls playsinline preload="none"/);
    assert.doesNotMatch(player, /autoplay|muted/);
    assert.match(html, /class="btn film-watch"/);
    assert.ok(!fs.existsSync(path.join(dist, 'fotos/filme-start-resgate')));
    assert.ok(!fs.existsSync(path.join(dist, 'filme/Start-Resgate-No-dia-seguinte.mp4')));
    assert.ok(html.includes('<source src="' + filmUrl + '" type="video/mp4">'));
    assert.ok(html.includes('/filme/no-dia-seguinte.webp'));
    assert.ok(fs.statSync(path.join(dist, 'filme/no-dia-seguinte.webp')).size > 0);
  });
}
