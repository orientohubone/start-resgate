const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const dist = path.resolve(__dirname, '../dist');

for (const locale of ['', 'en', 'es', 'fr', 'sw']) {
  test('filme do Drive com tela cheia e acesso direto em ' + (locale || 'pt'), () => {
    const html = fs.readFileSync(path.join(dist, locale, 'index.html'), 'utf8');
    assert.equal(html.match(/id="filme"/g)?.length, 1);
    assert.equal(html.match(/href="#filme"/g)?.length, 2);
    const player = html.match(/<iframe id="mission-player"[^>]*>/)?.[0];
    const drive = 'https://drive.google.com/file/d/1-SGuX32IuEt9emFFfo4qbfR09jPY0hic';
    assert.ok(player?.includes('src="' + drive + '/preview"'));
    assert.match(player, /allowfullscreen/);
    assert.match(player, /loading="lazy"/);
    assert.match(html, /class="btn film-watch"/);
    assert.ok(html.includes('href="' + drive + '/view?usp=sharing"'));
    assert.ok(!html.includes('no-dia-seguinte.mp4'));
    assert.ok(!fs.existsSync(path.join(dist, 'filme/no-dia-seguinte.mp4')));
    assert.ok(!fs.existsSync(path.join(dist, 'fotos/filme-start-resgate')));
    assert.ok(fs.statSync(path.join(dist, 'filme/no-dia-seguinte.webp')).size > 0);
  });
}
