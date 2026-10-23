const {test} = require('node:test');
const assert = require('node:assert/strict');
const {attach} = require('../src/js/gallery-fullscreen.js');

function node() {
  const attributes = {}, listeners = {}, classes = new Set();
  return {
    classList: {add:name => classes.add(name), remove:name => classes.delete(name), contains:name => classes.has(name)},
    addEventListener(type, callback) { (listeners[type] ||= []).push(callback); },
    emit(type, event = {}) { for (const callback of listeners[type] || []) callback(event); },
    setAttribute(name, value) { attributes[name] = value; },
    getAttribute(name) { return attributes[name]; }
  };
}
function setup(mode = 'native') {
  const dialog = node(), button = node(), shell = node(), document = node(), label = {};
  dialog.open = true;
  dialog.querySelector = () => shell;
  button.dataset = {enterLabel:'Tela cheia', exitLabel:'Sair da tela cheia'};
  button.querySelector = () => label;
  document.fullscreenElement = null;
  document.exitFullscreen = async () => { document.fullscreenElement = null; document.emit('fullscreenchange'); };
  if (mode !== 'absent') shell.requestFullscreen = async () => {
    if (mode === 'denied') throw new Error('NotAllowedError');
    document.fullscreenElement = shell;
    document.emit('fullscreenchange');
  };
  const controller = attach(dialog, button, {document, matchMedia:()=>({matches:mode==='mobile'})});
  return {dialog, button, shell, document, label, controller};
}
const flush = () => new Promise(resolve => setImmediate(resolve));

test('tela cheia usa o conteúdo do modal e sincroniza rótulo e botão', async () => {
  const app = setup();
  await app.controller.toggle();
  assert.equal(app.document.fullscreenElement, app.shell);
  assert.equal(app.button.getAttribute('aria-pressed'), 'true');
  assert.equal(app.label.textContent, 'Sair da tela cheia');
  await app.controller.toggle();
  assert.equal(app.document.fullscreenElement, null);
  assert.equal(app.button.getAttribute('aria-pressed'), 'false');
});

test('mobile expande na janela mesmo com API nativa disponível e restaura ao sair',async()=>{
  const app=setup('mobile');
  await app.controller.toggle();
  assert.equal(app.document.fullscreenElement,null);
  assert.equal(app.dialog.classList.contains('is-expanded'),true);
  assert.equal(app.button.getAttribute('aria-pressed'),'true');
  await app.controller.toggle();
  assert.equal(app.dialog.classList.contains('is-expanded'),false);
  assert.equal(app.button.getAttribute('aria-pressed'),'false');
});

test('sem API ou com bloqueio, expande na janela e Esc restaura o modal', async () => {
  for (const mode of ['absent', 'denied']) {
    const app = setup(mode);
    await app.controller.toggle();
    assert.equal(app.dialog.classList.contains('is-expanded'), true);
    let prevented = false;
    app.dialog.emit('cancel', {preventDefault() { prevented = true; }});
    await flush();
    assert.equal(prevented, true);
    assert.equal(app.dialog.classList.contains('is-expanded'), false);
  }
});

test('fechar o modal encerra a tela cheia sem afetar outras apresentações', async () => {
  const app = setup();
  await app.controller.toggle();
  app.dialog.open = false;
  app.dialog.emit('close'); await flush();
  assert.equal(app.document.fullscreenElement, null);
  assert.equal(app.button.getAttribute('aria-pressed'), 'false');
  const other = {};
  app.document.fullscreenElement = other;
  await app.controller.exit();
  assert.equal(app.document.fullscreenElement, other);
});

test('atalho F alterna somente com o modal aberto e fora de campos de texto', async () => {
  const app = setup();
  app.document.emit('keydown', {key:'f', target:{tagName:'INPUT'}, preventDefault() {}});
  assert.equal(app.document.fullscreenElement, null);
  app.document.emit('keydown', {key:'F', target:{tagName:'BUTTON'}, preventDefault() {}});
  await flush();
  assert.equal(app.document.fullscreenElement, app.shell);
});
