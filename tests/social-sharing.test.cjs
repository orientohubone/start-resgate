const test=require('node:test');
const assert=require('node:assert/strict');
const enhance=require('../scripts/enhance-page.cjs');
const fs=require('node:fs');
const path=require('node:path');
test('a capa existe e as dimensões PNG correspondem aos metadados',()=>{
  const png=fs.readFileSync(path.join(__dirname,'../public/assets/og-start-resgate-square.png'));
  assert.equal(png.subarray(1,4).toString(),'PNG');
  assert.equal(png.readUInt32BE(16),1254);
  assert.equal(png.readUInt32BE(20),1254);
});
test('compartilhamento usa URL absoluta e metadados da página antes do JavaScript',()=>{
  const html=enhance('<html lang="fr"><head><title>Afrique · Start Resgate</title><meta name="description" content="Une mission"><link rel="canonical" href="https://example.org/fr/africa/"></head><body></body></html>');
  assert.match(html, /property="og:image" content="https:\/\/example.org\/assets\/og-start-resgate-square.png"/);
  assert.match(html, /name="twitter:image" content="https:\/\/example.org\/assets\/og-start-resgate.png"/);
  assert.match(html, /property="og:url" content="https:\/\/example.org\/fr\/africa\/"/);
  assert.match(html, /property="og:locale" content="fr_FR"/);
  assert.match(html, /name="twitter:card" content="summary_large_image"/);
  assert.match(html, /property="og:title" content="Afrique · Start Resgate"/);
});
test('as 20 páginas incluem a capa e a URL pública no HTML estático',()=>{
  for(const lang of ['','en/','es/','fr/','sw/'])for(const region of ['','brasil/','africa/','asia/']){
    const html=fs.readFileSync(path.join(__dirname,'../dist',lang,region,'index.html'),'utf8');
    assert.match(html,/property="og:image" content="https?:\/\/[^" ]+\/assets\/og-start-resgate-square.png"/);
    assert.match(html,/name="twitter:card" content="summary_large_image"/);
    assert.match(html,/property="og:image:width" content="1254"/);
    assert.match(html,/property="og:image:height" content="1254"/);
  }
});
