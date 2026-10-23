const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
test('Instagram oficial está no rodapé das 20 páginas com nova aba segura',()=>{
  for(const lang of ['','en/','es/','fr/','sw/'])for(const region of ['','brasil/','africa/','asia/']){
    const html=fs.readFileSync(path.join(__dirname,'../dist',lang,region,'index.html'),'utf8');
    const footer=html.match(/<footer[\s\S]*?<\/footer>/)?.[0];
    assert.match(footer,/<a class="footer-instagram" href="https:\/\/www.instagram.com\/projetostartresgate\/" target="_blank" rel="noopener noreferrer" aria-label="[^"]+"/);
  }
});
