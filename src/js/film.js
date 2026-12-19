(() => {
  const stage = document.querySelector('.mission-film .film-stage');
  if (!stage) return;
  const watch = document.querySelector('.mission-film .film-watch');
  const close = stage.querySelector('.film-close');
  const player = stage.querySelector('iframe');

  function expandInPage() {
    stage.classList.add('film-expanded');
    close.focus({preventScroll: true});
  }

  function exit() {
    if (document.fullscreenElement === stage) {
      document.exitFullscreen();
    } else {
      stage.classList.remove('film-expanded');
      watch.focus({preventScroll: true});
    }
  }

  watch.addEventListener('click', async event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    player.loading = 'eager';
    // Do not move or recreate the iframe. This preserves the playback position.
    try {
      if (stage.requestFullscreen && document.fullscreenEnabled !== false) {
        await stage.requestFullscreen();
        close.focus({preventScroll: true});
      } else {
        expandInPage();
      }
    } catch {
      expandInPage();
    }
  });
  close.addEventListener('click', exit);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && stage.classList.contains('film-expanded')) exit();
  });
})();
