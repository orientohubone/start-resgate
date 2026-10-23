const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const enhance = require('../scripts/enhance-page.cjs');
const {attach} = require('../src/js/scroll-effects.js');

test('prepara seções sem substituir IDs e sem adicionar setas', () => {
  const html = enhance('<main><section id="inicio"><h1>Início</h1></section><section><h2>Sobre</h2></section></main><footer>Fim</footer>', 'pt');
  assert.match(html, /id="inicio"/);
  assert.match(html, /id="secao-2"/);
  assert.equal((html.match(/data-scroll-section/g) || []).length, 2);
  assert.ok(!html.includes('section-next'));
});

test('as 20 páginas carregam o efeito de scroll sem setas entre as seções', () => {
  for (const language of ['', 'en/', 'es/', 'fr/', 'sw/']) {
    for (const region of ['', 'brasil/', 'africa/', 'asia/']) {
      const html = fs.readFileSync(path.join(__dirname, '../dist', language, region, 'index.html'), 'utf8');
      assert.ok(!html.includes('section-next'));
      assert.ok(!html.includes('section-bridge'));
      assert.ok(html.includes('src="/scroll-effects.js"'));
    }
  }
});

function setup(reduced = false, supported = true) {
  let callback, observed = [], disconnected = false, motionChange;
  const media = {matches:reduced, addEventListener(type, handler) { motionChange = handler; }};
  const make = top => {
    const classes = new Set();
    return {classes, style:{setProperty() {}}, classList:{add:value => classes.add(value)}, getBoundingClientRect:() => ({top})};
  };
  const targets = [make(60), make(1100), make(1200)];
  targets.forEach(element => { element.parentElement = {children:targets}; });
  const observer = class {
    constructor(handler) { callback = handler; }
    observe(element) { observed.push(element); }
    unobserve(element) { observed = observed.filter(item => item !== element); }
    disconnect() { disconnected = true; }
  };
  attach({document:{querySelectorAll:() => targets}, innerHeight:800,
    IntersectionObserver:supported ? observer : undefined,
    matchMedia:() => media
  });
  return {targets, get observed() { return observed; }, get disconnected() { return disconnected; },
    reveal(element) { callback([{target:element,isIntersecting:true}]); },
    reduceMotion() { media.matches = true; motionChange(); }};
}

test('anima só o conteúdo ainda fora da tela, uma vez por elemento', () => {
  const app = setup();
  assert.equal(app.targets[0].classes.size, 0);
  assert.equal(app.observed.length, 2);
  app.reveal(app.targets[1]);
  assert.ok(app.targets[1].classes.has('is-revealed'));
  assert.equal(app.observed.length, 1);
});

test('movimento reduzido e ausência de suporte mantêm todo o conteúdo visível', () => {
  for (const app of [setup(true), setup(false, false)]) {
    assert.equal(app.observed.length, 0);
    assert.ok(app.targets.every(element => element.classes.size === 0));
  }
  const app = setup();
  app.reduceMotion();
  assert.equal(app.disconnected, true);
  assert.ok(app.targets.every(element => element.classes.has('is-revealed')));
});
