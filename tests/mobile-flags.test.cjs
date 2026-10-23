const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
test('páginas regionais usam artes separadas para mobile e desktop nos cinco idiomas',()=>{
  for(const lang of ['','en/','es/','fr/','sw/'])for(const region of ['brasil','africa','asia']){
    const html=fs.readFileSync(path.join(__dirname,'../dist',lang,region,'index.html'),'utf8');
    assert.ok(html.includes(`/assets/flag-mobile-${region}.png`));
    assert.ok(html.includes(`/assets/flag-curtain-${region}.webp`));
    assert.ok(fs.existsSync(path.join(__dirname,`../dist/assets/flag-mobile-${region}.png`)));
  }
});
