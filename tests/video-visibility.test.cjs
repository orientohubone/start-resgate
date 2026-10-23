const {test} = require('node:test');
const assert = require('node:assert/strict');
const {attach} = require('../src/js/video-visibility.js');

function setup(blocked = false) {
  const listeners = {}, docListeners = {};
  let intersection, plays = 0, pauses = 0;
  const video = {
    paused:true, ended:false,
    addEventListener(type, callback) { listeners[type] = callback; },
    play() {
      plays++;
      if (blocked) return Promise.reject(new Error('NotAllowedError'));
      this.paused = false; listeners.play(); return Promise.resolve();
    },
    pause() { pauses++; this.paused = true; listeners.pause(); }
  };
  const document = {
    hidden:false, querySelector:() => null, querySelectorAll:() => [],
    addEventListener(type, callback) { docListeners[type] = callback; }
  };
  attach(video, {document, IntersectionObserver:class {
    constructor(callback) { intersection = callback; }
    observe() {}
  }});
  return {video, document, docListeners, listeners,
    view(ratio) { intersection([{isIntersecting:ratio > 0, intersectionRatio:ratio}]); },
    get plays() { return plays; }, get pauses() { return pauses; }};
}
const flush = () => new Promise(resolve => setImmediate(resolve));

test('começa mudo somente ao entrar na tela e pausa ao sair', async () => {
  const app = setup();
  assert.equal(app.video.muted, true);
  assert.equal(app.plays, 0);
  app.view(0.8); await flush();
  assert.equal(app.plays, 1);
  app.view(0); await flush();
  assert.equal(app.pauses, 1);
  app.view(0.7); await flush();
  assert.equal(app.plays, 2);
});

test('pausa com a aba oculta e respeita pausa manual do visitante', async () => {
  const app = setup();
  app.view(1); await flush();
  app.document.hidden = true; app.docListeners.visibilitychange();
  assert.equal(app.video.paused, true);
  app.document.hidden = false; app.docListeners.visibilitychange(); await flush();
  assert.equal(app.plays, 2);
  app.video.pause();
  app.view(0); app.view(1); await flush();
  assert.equal(app.plays, 2);
});

test('bloqueio de autoplay não produz rejeição não tratada', async () => {
  const app = setup(true);
  app.view(1); await flush();
  assert.equal(app.plays, 1);
  assert.equal(app.video.paused, true);
});
