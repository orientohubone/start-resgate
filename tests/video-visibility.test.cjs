const {test} = require('node:test');
const assert = require('node:assert/strict');
const {attach, attachAudio} = require('../src/js/video-visibility.js');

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

test('aviso ativa áudio com um toque e acompanha os controles nativos', async () => {
  const handlers={},attributes={},label={textContent:''};
  const button={hidden:true,dataset:{unmuteLabel:'Ativar áudio do vídeo',muteLabel:'Silenciar vídeo'},querySelector:()=>label,setAttribute:(key,value)=>attributes[key]=value,addEventListener:(event,fn)=>handlers[event]=fn};
  let volumeChange,plays=0;
  const video={muted:true,volume:0,addEventListener:(event,fn)=>{volumeChange=fn;},play:()=>{plays++;return Promise.resolve();}};
  attachAudio(video,button);
  assert.equal(button.hidden,false);
  assert.equal(label.textContent,'Ativar áudio do vídeo');
  handlers.click();await flush();
  assert.equal(video.muted,false);
  assert.equal(video.volume,1);
  assert.equal(plays,1);
  assert.equal(attributes['aria-pressed'],'true');
  assert.equal(label.textContent,'Silenciar vídeo');
  video.muted=true;volumeChange();
  assert.equal(attributes['aria-pressed'],'false');
  assert.equal(label.textContent,'Ativar áudio do vídeo');
});

test('falha ao reproduzir pelo botão de áudio é tratada', async () => {
  let click;
  const button={dataset:{unmuteLabel:'Som',muteLabel:'Mudo'},querySelector:()=>null,setAttribute:()=>{},addEventListener:(_,fn)=>click=fn};
  attachAudio({muted:true,volume:1,addEventListener:()=>{},play:()=>Promise.reject(Error('Blocked'))},button);
  click();await flush();
});
