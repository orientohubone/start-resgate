const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

// DOM mínimo para exercitar os eventos do app e o relógio sem dependências.
function element() {
  const attributes = {}, events = {}, queries = {};
  return {
    dataset: {}, children: [], disabled: false, queries,
    classList: {add() {}, remove() {}, toggle() {}},
    setAttribute(name, value) { attributes[name] = value; },
    getAttribute(name) { return attributes[name]; },
    addEventListener(name, callback) { (events[name] ||= []).push(callback); },
    dispatchEvent(event) { for (const callback of events[event?.name || event?.type] || []) callback(event); },
    emit(name, event = {}) { for (const callback of events[name] || []) callback(event); },
    querySelector(selector) { return queries[selector] || null; },
    querySelectorAll(selector) { return queries[selector] || []; },
    appendChild(child) { this.children.push(child); },
    replaceChildren() { this.children = []; }
  };
}

function setup(reduced = false) {
  const context = {window: {}};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../src/js/content.js'), 'utf8'), context);
  context.window.TRANSLATIONS = {pt: {enlarge: 'Ampliar'}};
  const album = element(), cover = element(), image = element();
  const video = Object.assign(element(), {
    pause() { this.pauses = (this.pauses || 0) + 1; },
    load() { this.loads = (this.loads || 0) + 1; },
    play() { this.plays = (this.plays || 0) + 1; return Promise.resolve(); },
    removeAttribute() { this.src = ''; }
  });
  const dots = element(), previous = element(), next = element(), stage = element(), view = element();
  const albumData = context.window.START_RESGATE.albums[0];
  // Os testes de rotação começam na canoa, independentemente da capa editorial.
  cover.dataset.photo = String(albumData.photos.findIndex(photo => photo.sequence === 'canoa'));
  cover.queries.img = image;
  const highlights = albumData.highlightedPhotos.map(src => {
    const button = element();
    button.dataset.albumPreview = String(albumData.photos.findIndex(photo => (photo.video || photo.photo) === src));
    return button;
  });
  Object.assign(album.queries, {
    '.album-cover': cover, '.album-stage': stage, '.album-dots': dots,
    '.album-inline-video': video,
    '[data-album-prev]': previous, '[data-album-next]': next,
    '.album-selected-story': element(), '[data-album-title]': element(), '[data-album-story]': element(),
    '[data-album-count]': element(), '[data-album-slide-count]': element(), '.album-view': view,
    '[data-album-preview]': highlights
  });
  const document = element(), lightbox = element(), media = element();
  document.documentElement = Object.assign(element(), {lang: 'pt-BR'});
  document.hidden = false;
  document.getElementById = id => id === 'lightbox' ? lightbox : null;
  document.createElement = () => element();
  document.queries['.unified-album'] = [album];
  media.matches = reduced;
  context.window.matchMedia = () => media;
  const timers = new Map();
  let timerId = 0;
  Object.assign(context, {
    document, navigator: {}, location: {}, Image: function() {},
    setInterval(callback) { const id = ++timerId; timers.set(id, callback); return id; },
    clearInterval(id) { timers.delete(id); }, setTimeout() {}, clearTimeout() {}
  });
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../src/js/app.js'), 'utf8'), context);
  return {album, cover, view, image, video, stage, dots, highlights, previous, next, lightbox, document, timers, albumData,
    tick() { for (const callback of [...timers.values()]) callback(); }};
}

test('a sequência da canoa alterna quatro fotos e volta ao início sem sair do relato', () => {
  const app = setup();
  const initial = app.cover.dataset.photo;
  assert.equal(app.dots.children.length, 4);
  app.tick();
  assert.notEqual(app.cover.dataset.photo, initial);
  assert.equal(app.view.dataset.photo, app.cover.dataset.photo);
  app.tick(); app.tick(); app.tick();
  assert.equal(app.cover.dataset.photo, initial);
});

test('Linvuso mantém vídeo e dormitório na mesma sequência sem avançar durante o vídeo', () => {
  const app = setup();
  const linvusoIndex = app.albumData.photos.findIndex(photo => photo.video === '/fotos/aldeia-linvuso.mp4');
  const linvusoHighlight = app.highlights.find(b => b.dataset.albumPreview === String(linvusoIndex));
  linvusoHighlight.emit('click');
  assert.equal(app.video.src, '/fotos/aldeia-linvuso.mp4');
  assert.equal(app.video.hidden, false);
  assert.equal(app.video.preload, 'auto');
  assert.equal(app.video.loads, 1);
  assert.equal(app.video.plays, 1);
  assert.equal(app.cover.hidden, true);
  assert.equal(app.dots.children.length, 7);
  assert.equal(app.timers.size, 0);
  app.next.emit('click');
  assert.equal(app.image.src, '/fotos/dormitorio-aldeia.jpg');
  assert.equal(app.video.hidden, true);
  assert.equal(app.cover.hidden, false);
  assert.ok(app.video.pauses > 0);
  app.next.emit('click');
  assert.equal(app.image.src, '/fotos/dormitorio e igreja/dormitorio-igreja.jpg');
  app.previous.emit('click');
  app.previous.emit('click');
  assert.equal(app.video.src, '/fotos/aldeia-linvuso.mp4');
});

test('navegação manual e troca de destaque mantêm a reprodução automática, sem play', () => {
  const app = setup();
  app.next.emit('click');
  assert.equal(app.timers.size, 1);
  const selected = app.cover.dataset.photo;
  app.tick();
  assert.notEqual(app.cover.dataset.photo, selected);
  app.highlights[0].emit('click');
  assert.equal(app.timers.size, 1);
  assert.equal(app.dots.children.length, 4);
});

test('um destaque de foto única não avança e a canoa pode ser selecionada novamente', () => {
  const app = setup();
  app.highlights[2].emit('click');
  assert.equal(app.dots.children.length, 1);
  assert.equal(app.next.disabled, true);
  assert.equal(app.timers.size, 0);
  app.highlights[3].emit('click');
  assert.equal(app.dots.children.length, 4);
  assert.equal(app.next.disabled, false);
  assert.equal(app.timers.size, 1);
});

test('respeita movimento reduzido e pausa durante hover, foco, aba oculta ou modal', () => {
  assert.equal(setup(true).timers.size, 0);
  const app = setup();
  app.stage.emit('mouseenter');
  assert.equal(app.timers.size, 0);
  app.stage.emit('mouseleave');
  assert.equal(app.timers.size, 1);
  app.document.hidden = true;
  app.document.emit('visibilitychange');
  assert.equal(app.timers.size, 0);
  app.document.hidden = false;
  app.document.emit('visibilitychange');
  const initial = app.cover.dataset.photo;
  app.lightbox.open = true;
  app.tick();
  assert.equal(app.cover.dataset.photo, initial);
  assert.equal(app.timers.size, 0);
  app.lightbox.open = false;
  app.lightbox.emit('close');
  assert.equal(app.timers.size, 1);
  app.cover.emit('focus');
  assert.equal(app.timers.size, 0);
  app.cover.emit('blur');
  assert.equal(app.timers.size, 1);
});

test('a sequência do banheiro reúne as 4 fotos na mesma aba e alterna sem sair do relato', () => {
  const app = setup();
  const bathroomIndex = app.albumData.photos.findIndex(photo => photo.sequence === 'banheiro');
  const bathroomHighlight = app.highlights.find(b => b.dataset.albumPreview === String(bathroomIndex));
  bathroomHighlight.emit('click');
  assert.equal(app.dots.children.length, 4);
  assert.equal(app.image.src, '/fotos/banheiro/ba01.jpg');
  app.next.emit('click');
  assert.equal(app.image.src, '/fotos/banheiro/ba2.jpg');
  app.next.emit('click');
  assert.equal(app.image.src, '/fotos/banheiro/ba3.jpg');
  app.next.emit('click');
  assert.equal(app.image.src, '/fotos/banheiro/ba4.jpg');
  app.next.emit('click');
  assert.equal(app.image.src, '/fotos/banheiro/ba01.jpg');
});

test('duas galerias estão disponíveis e o seletor alterna entre elas sem empilhá-las', () => {
  const context = {window: {}};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../src/js/content.js'), 'utf8'), context);
  const albums = context.window.START_RESGATE.albums;
  assert.equal(albums.length, 2);
  assert.equal(albums[1].id, 'missionaria-dalva');
  assert.equal(albums[1].photos[0].video, '/fotos/missionaria-dalva/colirio-olhos.mp4');

  const tab1 = element();
  tab1.dataset.galleryTab = '0';
  const tab2 = element();
  tab2.dataset.galleryTab = '1';

  const alb1 = Object.assign(element(), {hidden: false});
  const alb2 = Object.assign(element(), {hidden: true});

  const document = element();
  document.documentElement = Object.assign(element(), {lang: 'pt-BR'});
  document.getElementById = () => null;
  document.createElement = () => element();
  document.queries['.unified-album'] = [alb1, alb2];
  document.queries['[data-gallery-tab]'] = [tab1, tab2];

  Object.assign(context, {
    document, navigator: {}, location: {}, Image: function() {},
    setInterval() { return 1; }, clearInterval() {}, setTimeout() {}, clearTimeout() {},
    CustomEvent: function(name, opts) { this.name = name; this.detail = opts?.detail; }
  });
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../src/js/app.js'), 'utf8'), context);

  assert.equal(alb1.hidden, false);
  assert.equal(alb2.hidden, true);

  tab2.emit('click');
  assert.equal(alb1.hidden, true);
  assert.equal(alb2.hidden, false);

  tab1.emit('click');
  assert.equal(alb1.hidden, false);
  assert.equal(alb2.hidden, true);
});

test('vídeos da galeria possuem poster e preload auto para evitar quadro cinza inicial', () => {
  const context = {window: {}};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../src/js/content.js'), 'utf8'), context);
  const albums = context.window.START_RESGATE.albums;
  const dalvaAlbum = albums.find(a => a.id === 'missionaria-dalva');
  assert.ok(dalvaAlbum);
  const videoPhoto = dalvaAlbum.photos.find(p => p.video);
  assert.ok(videoPhoto);
  assert.ok(videoPhoto.photo, 'o vídeo deve ter uma foto/poster definida');
  assert.ok(fs.existsSync(path.join(__dirname, '../public', videoPhoto.photo)), 'o arquivo de poster do vídeo deve existir em public/');

  // Checa se o HTML estático gerado contém o atributo poster e preload="auto" para o vídeo
  const html = fs.readFileSync(path.join(__dirname, '../dist/index.html'), 'utf8');
  assert.match(html, /class="album-inline-video"[^>]*preload="auto"/);
  assert.match(html, new RegExp(`poster="${videoPhoto.photo}"`));
});
