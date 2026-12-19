(() => {
  const player = document.getElementById('mission-player');
  if (!player) return;
  const section = player.closest('.mission-film');
  const stage = player.parentElement;
  const watch = section.querySelector('.film-watch');
  const theater = section.querySelector('.film-theater');
  const close = theater.querySelector('button');

  const play = stage.querySelector('.film-play');
  play.hidden = false;
  player.controls = false;
  function revealControls() {
    play.hidden = true;
    player.controls = true;
  }
  player.addEventListener('play', revealControls, {once: true});
  play.addEventListener('click', () => {
    revealControls();
    player.play().catch(() => {});
    player.focus({preventScroll: true});
  });

  // Preserve playback position when moving into the fallback theater.
  function moveTo(container) {
    const playing = !player.paused;
    container.appendChild(player);
    if (playing) player.play().catch(() => {});
  }

  function expand() {
    if (theater.open || document.fullscreenElement) return;
    if (!theater.showModal) {
      window.location.assign(watch.href);
      return;
    }
    theater.showModal();
    moveTo(theater);
    close.focus();
  }

  close.addEventListener('click', () => theater.close());
  theater.addEventListener('close', () => {
    moveTo(stage);
    watch.focus({preventScroll: true});
  });

  watch.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    revealControls();
    player.play().catch(() => player.focus());
    // Both actions must start within the user gesture on mobile browsers.
    try {
      if (player.requestFullscreen && document.fullscreenEnabled !== false) {
        player.requestFullscreen().catch(expand);
      } else if (player.webkitEnterFullscreen) {
        player.webkitEnterFullscreen();
      } else {
        expand();
      }
    } catch {
      expand();
    }
  });

  document.addEventListener('play', event => {
    if (event.target === player) {
      document.querySelectorAll('video').forEach(video => {
        if (video !== player && !video.paused) video.pause();
      });
    } else if (event.target.tagName === 'VIDEO' && !event.target.muted) {
      player.pause();
    }
  }, true);
})();
