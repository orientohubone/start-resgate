const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const preference = require('../src/js/language-preference.js');

test('identifica os cinco idiomas, variações regionais e prioridades do navegador', () => {
  for (const [header, expected] of [
    ['pt-PT,pt;q=0.9,en;q=0.8', 'pt'], ['en-US,en;q=0.9', 'en'],
    ['es-MX,es;q=0.9', 'es'], ['fr-CA,fr;q=0.9,en;q=0.5', 'fr'],
    ['sw-TZ,sw;q=0.9', 'sw'], ['pt;q=0.2,fr;q=0.9', 'fr'],
    ['fr;q=0,es;q=0.9', 'es'], ['de-DE,en;q=0.8', 'en'], ['ja-JP', 'en'], ['', 'pt']
  ]) assert.equal(preference.detect(header), expected, header);
  assert.equal(preference.detect(['fr-CA', 'en-US']), 'fr');
});

test('redireciona apenas páginas sem idioma explícito e nunca arquivos', () => {
  assert.equal(preference.target('/', 'fr'), '/fr/');
  assert.equal(preference.target('/africa/', 'sw'), '/sw/africa/');
  assert.equal(preference.target('/brasil/index.html', 'en'), '/en/brasil/');
  for (const route of ['/fr/', '/sw/asia/', '/fotos/video.mp4', '/style.css', '/inexistente/']) {
    assert.equal(preference.target(route, 'en'), null);
  }
  assert.equal(preference.target('/', 'pt'), null);
  assert.equal(preference.readCookie('other=1; start_resgate_language=fr'), 'fr');
  assert.equal(preference.readCookie('start_resgate_language=%invalid'), null);
});

async function browser({pathname = '/', cookie = '', languages = ['fr-FR'], blockedStorage = false, country = null, timezone = 'UTC'} = {}) {
  let destination;
  const storage = new Map();
  const context = {
    document: {cookie}, navigator: {languages, language: languages[0]},
    AbortController, setTimeout, clearTimeout,
    Intl: {DateTimeFormat: () => ({resolvedOptions: () => ({timeZone: timezone})})},
    fetch: async () => ({ok: true, json: async () => ({country})}),
    location: {pathname, search: '?origem=teste', hash: '#galeria', protocol: 'https:', replace(value) { destination = value; }},
    localStorage: {
      getItem(key) { if (blockedStorage) throw new Error('Storage blocked'); return storage.get(key); },
      setItem(key, value) { if (blockedStorage) throw new Error('Storage blocked'); storage.set(key, value); }
    }
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../src/js/language-preference.js'), 'utf8'), context);
  await context.StartResgateLanguage.ready;
  return {context, destination};
}

test('hospedagem estática preserva âncora e parâmetros, mesmo com storage bloqueado', async () => {
  assert.equal((await browser({pathname:'/africa/', blockedStorage:true})).destination, '/fr/africa/?origem=teste#galeria');
  assert.equal((await browser({pathname:'/es/africa/', country:'BR'})).destination, '/africa/?origem=teste#galeria');
});

test('a preferência manual tem prioridade e é salva para os próximos acessos', async () => {
  assert.equal((await browser({cookie:'start_resgate_language=pt'})).destination, undefined);
  assert.equal((await browser({cookie:'start_resgate_language=sw'})).destination, '/sw/?origem=teste#galeria');
  const {context} = await browser({pathname:'/fr/'});
  context.StartResgateLanguage.remember('pt');
  assert.match(context.document.cookie, /start_resgate_language=pt/);
  assert.match(context.document.cookie, /SameSite=Lax; Secure/);
  assert.equal(context.localStorage.getItem('start_resgate_language'), 'pt');
});

test('Brasil prevalece sobre navegador em inglês, inclusive após redirecionamento antigo', async () => {
  assert.equal((await browser({country:'BR',languages:['en-US']})).destination, undefined);
  assert.equal((await browser({pathname:'/en/',country:'BR',languages:['en-US']})).destination, '/?origem=teste#galeria');
  assert.equal((await browser({pathname:'/en/africa/',country:'BR',languages:['en-US']})).destination, '/africa/?origem=teste#galeria');
  assert.equal((await browser({pathname:'/en/',languages:['en-US'],timezone:'America/Sao_Paulo'})).destination, '/?origem=teste#galeria');
  assert.equal((await browser({pathname:'/en/',country:'BR',cookie:'start_resgate_language=en'})).destination, undefined);
});

test('mapeia países e mantém navegador como alternativa para localidades não mapeadas', async () => {
  assert.equal(preference.countryLanguage('BR'), 'pt');
  assert.equal(preference.countryLanguage('MZ'), 'pt');
  assert.equal(preference.countryLanguage('FR'), 'fr');
  assert.equal(preference.countryLanguage('TZ'), 'sw');
  assert.equal(preference.countryLanguage('MX'), 'es');
  assert.equal((await browser({country:'FR',languages:['en-US']})).destination, '/fr/?origem=teste#galeria');
  assert.equal((await browser({country:'DE',languages:['es-ES']})).destination, '/es/?origem=teste#galeria');
});
