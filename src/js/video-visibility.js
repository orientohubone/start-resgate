(function(root) {
  if (root.document) {
    root.document.querySelectorAll('[data-video-select]').forEach(button => {
      button.addEventListener('click', () => {
        const gallery = button.closest('.video-gallery') || root.document.querySelector('.video-gallery');
        if (!gallery) return;
        gallery.querySelectorAll('[data-video-select]').forEach(tab => tab.setAttribute('aria-pressed', String(tab.dataset.videoSelect === button.dataset.videoSelect)));
        gallery.querySelectorAll('.video-gallery-panel').forEach(panel => {
          panel.hidden = panel.id !== button.getAttribute('aria-controls');
          if (panel.hidden) panel.querySelectorAll('video').forEach(video => video.pause());
        });
      });
    });
  }
  function attachAudio(video, button) {
    if (!button) return;
    const label = button.querySelector('[data-audio-label]');
    function sync() {
      const audible = !video.muted && video.volume > 0;
      button.setAttribute('aria-pressed', String(audible));
      const text = audible ? button.dataset.muteLabel : button.dataset.unmuteLabel;
      button.setAttribute('aria-label', text);
      if (label) label.textContent = text;
    }
    button.hidden = false;
    button.addEventListener('click', () => {
      const enable = video.muted || video.volume === 0;
      video.muted = !enable;
      if (enable) {
        if (video.volume === 0) video.volume = 1;
        // Call play synchronously inside the user gesture, including on iOS.
        try { Promise.resolve(video.play()).catch(() => {}); } catch (_) {}
      }
      sync();
    });
    video.addEventListener('volumechange', sync);
    sync();
  }
  function attach(video, environment = root) {
    const {document, IntersectionObserver} = environment;
    let visible = false;
    let manualPause = false;
    let automaticPause = false;
    let pending = false;
    video.muted = true;
    video.defaultMuted = true;
    attachAudio(video, video.closest?.('figure')?.querySelector('[data-video-audio]'));
    if (!IntersectionObserver) return;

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
  if (typeof module !== 'undefined' && module.exports) module.exports = {attach, attachAudio};
  if (root.document) root.document.querySelectorAll('[data-autoplay-on-view]').forEach(video => attach(video));
})(globalThis);
