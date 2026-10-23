const test=require('node:test');
const assert=require('node:assert/strict');
const origin=require('../scripts/site-origin.cjs');
test('domínio público tem prioridade sobre URLs de preview',()=>{
  assert.equal(origin({SITE_URL:'https://startresgate.org.br/',VERCEL_URL:'preview.vercel.app'}),'https://startresgate.org.br');
  assert.equal(origin({VERCEL_PROJECT_PRODUCTION_URL:'start-resgate.vercel.app',VERCEL_URL:'preview.vercel.app'}),'https://start-resgate.vercel.app');
  assert.equal(origin({VERCEL_URL:'preview.vercel.app'}),'https://preview.vercel.app');
});
test('rejeita origem inválida para os metadados HTML',()=>{
  for(const SITE_URL of ['javascript:alert(1)','https://example.com/path','https://user:pass@example.com','https://example.com/?q=x'])assert.throws(()=>origin({SITE_URL}));
});
test('Vercel publica o build estático sem reescrever páginas para a home',()=>{
  const config=require('../vercel.json');
  assert.equal(config.framework,null);
  assert.equal(config.outputDirectory,'dist');
  assert.equal(config.trailingSlash,true);
  assert.equal(config.rewrites,undefined);
});
