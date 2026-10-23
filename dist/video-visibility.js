(function(root) {
  function attach(video, environment = root) {
    const {document, IntersectionObserver} = environment;
    if (!IntersectionObserver) return;
    let visible = false;
    let manualPause = false;
    let automaticPause = false;
    let pending = false;
    video.muted = true;
    video.defaultMuted = true;

    const shouldPlay = () => visible && !document.hidden && !manualPause && !video.ended && !document.querySelector('dialog[open]');
    function pause() {
      if (!video.paused) {
        automaticPause = true;
        video.pause();
      }
    }
    function update() {
      if (!shouldPlay()) { pause(); return; }
      if (!video.paused || pending) return;
      pending = true;
      // Alguns navegadores podem bloquear reprodução automática; os controles permanecem disponíveis.
      Promise.resolve().then(() => video.play()).then(() => {
        if (!shouldPlay()) pause();
      }).catch(() => {}).finally(() => { pending = false; });
    }
    const observer = new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting && entries[0].intersectionRatio >= 0.4;
      update();
    }, {threshold: [0, 0.4]});
    observer.observe(video);
    document.addEventListener('visibilitychange', update);
    document.querySelectorAll('dialog').forEach(dialog => {
      dialog.addEventListener('toggle', update);
      dialog.addEventListener('close', update);
    });
    video.addEventListener('pause', () => {
      if (automaticPause) { automaticPause = false; return; }
      if (visible && !document.hidden) manualPause = true;
    });
    video.addEventListener('play', () => { manualPause = false; });
    return observer;
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = {attach};
  if (root.document) root.document.querySelectorAll('[data-autoplay-on-view]').forEach(video => attach(video));
})(globalThis);
