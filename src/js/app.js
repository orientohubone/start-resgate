(() => {
  const { document, navigator, location, window } = globalThis;

  const lang = document.documentElement.lang === 'pt-BR' ? 'pt' : document.documentElement.lang;
  const translations = window.TRANSLATIONS || {};
  const t = translations[lang] || translations.pt || {};

  const menu = document.querySelector('.menu-toggle');
  const nav = document.querySelector('nav');

  if (menu && nav) {
    menu.addEventListener('click', () => {
      const isOpen = nav.classList.toggle('open');
      menu.setAttribute('aria-expanded', String(isOpen));
    });
  }

  let toastTimer;

  function toast(text) {
    const toastElement = document.getElementById('toast');
    if (!toastElement) {
      return;
    }

    toastElement.textContent = text;
    toastElement.hidden = false;

    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastElement.hidden = true;
    }, 4000);
  }

  async function copy(value) {
    try {
      await navigator.clipboard.writeText(value);
      toast(t.copied || 'Copiado!');
      return;
    } catch (error) {
      const input = document.createElement('textarea');
      input.value = value;
      input.setAttribute('readonly', '');
      input.style.position = 'fixed';
      input.style.top = '-9999px';
      input.style.opacity = '0';
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      input.remove();
      toast(t.copied || 'Copiado!');
    }
  }

  const toastElement = document.getElementById('toast');
  if (toastElement) {
    toastElement.hidden = true;
  }

  const copyKeyButton = document.getElementById('copy-key');
  if (copyKeyButton) {
    copyKeyButton.addEventListener('click', () => copy('68.952.657/0001-92'));
  }

  const copyPayloadButton = document.getElementById('copy-payload');
  if (copyPayloadButton) {
    copyPayloadButton.addEventListener('click', () => copy(window.PIX_PAYLOAD));
  }

  const lightbox = document.getElementById('lightbox');
  const photos = Array.isArray(window.START_RESGATE?.gallery) ? window.START_RESGATE.gallery : [];
  let currentPhotoIndex = 0;
  const localText = value => typeof value === 'object' && value ? (value[lang] || value.pt || '') : (value || '');

  function getPhotoCaption(photo) {
    if (!photo) {
      return '';
    }

    if (typeof photo.caption === 'object') {
      return photo.caption[lang] || photo.caption.pt || '';
    }

    return photo.caption || '';
  }

  function showPhoto(index) {
    if (!photos.length) {
      return;
    }

    currentPhotoIndex = (index + photos.length) % photos.length;
    const photo = photos[currentPhotoIndex];
    const caption = getPhotoCaption(photo);

    const lightboxImage = document.getElementById('full-photo');
    const lightboxVideo = document.getElementById('full-video');
    if (lightboxVideo) {
      lightboxVideo.pause();
      lightboxVideo.hidden = !photo.video;
      if (photo.video) {
        if (photo.photo) lightboxVideo.poster = photo.photo;
        else lightboxVideo.removeAttribute('poster');
        lightboxVideo.preload = 'auto';
        lightboxVideo.src = photo.video;
        lightboxVideo.setAttribute('aria-label', localText(photo.title));
        if (typeof lightboxVideo.currentTime === 'number' && lightboxVideo.currentTime === 0 && lightboxVideo.paused) {
          try { lightboxVideo.currentTime = 0.001; } catch (_) {}
        }
      } else {
        lightboxVideo.removeAttribute('src');
        lightboxVideo.removeAttribute('poster');
      }
    }
    if (lightboxImage) {
      lightboxImage.hidden = !!photo.video;
      lightboxImage.src = photo.photo;
      lightboxImage.alt = localText(photo.alt) || caption;
    }

    const lightboxCaption = document.getElementById('photo-caption');
    if (lightboxCaption) {
      lightboxCaption.textContent = caption;
    }
    document.getElementById('photo-count').textContent = `${currentPhotoIndex + 1} / ${photos.length}`;
    const album = window.START_RESGATE.albums.find(item => item.photos.includes(photo));
    document.getElementById('lightbox-album-title').textContent = localText(album?.title) || t.fullGallery;
    document.getElementById('photo-title').textContent = localText(photo.title) || caption;
    document.getElementById('photo-reflection').textContent = localText(photo.reflection);
    document.querySelectorAll('[data-thumb]').forEach(button => {
      const selected = Number(button.dataset.thumb) === currentPhotoIndex;
      button.classList.toggle('active', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
  }

  function openPhoto(index) {
    document.querySelectorAll('.album-inline-video').forEach(video => video.pause());
    showPhoto(index);

    if (lightbox && !lightbox.open) {
      lightbox.showModal();
      document.documentElement.classList.add('photo-modal-open');
    }
  }

  document.querySelectorAll('[data-photo]').forEach((button) => {
    button.addEventListener('click', () => openPhoto(Number(button.dataset.photo)));
  });

  document.querySelectorAll('[data-thumb]').forEach((button) => {
    button.addEventListener('click', () => showPhoto(Number(button.dataset.thumb)));
  });

  document.querySelectorAll('.unified-album').forEach((album, index) => {
    const albumData = window.START_RESGATE.albums[index];
    if (!albumData) return;
    const cover = album.querySelector('.album-cover');
    if (!cover) return;
    const offset = window.START_RESGATE.albums.slice(0, index).reduce((sum, item) => sum + item.photos.length, 0);
    const stage = album.querySelector('.album-stage');
    const image = cover.querySelector('img');
    const inlineVideo = album.querySelector('.album-inline-video');
    const dots = album.querySelector('.album-dots');
    const previous = album.querySelector('[data-album-prev]');
    const next = album.querySelector('[data-album-next]');
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let selected = Number(cover.dataset.photo) - offset;
    let sequence = [];
    let hovered = false;
    let focused = false;
    let visible = !('IntersectionObserver' in window);
    let timer;

    function sequenceFor(photoIndex) {
      const photo = albumData.photos[photoIndex];
      if (photo.sequence) return albumData.photos.map((item, i) => item.sequence === photo.sequence ? i : -1).filter(i => i >= 0);
      const starts = (albumData.highlightedPhotos || []).map(src => albumData.photos.findIndex(item => (item.video || item.photo) === src)).filter(i => i >= 0).sort((a, b) => a - b);
      const start = starts.filter(i => i <= photoIndex).pop() ?? 0;
      const end = starts.find(i => i > photoIndex) ?? albumData.photos.length;
      return Array.from({length: end - start}, (_, i) => start + i);
    }

    function schedule() {
      clearInterval(timer);
      const running = !album.hidden && !albumData.photos[selected]?.video && !motion.matches && !hovered && !focused && visible && !document.hidden && !lightbox?.open && sequence.length > 1;
      if (running) timer = setInterval(() => {
        if (lightbox?.open || document.hidden || album.hidden) { schedule(); return; }
        advance(1, false);
      }, 5000);
    }

    function renderDots() {
      dots.replaceChildren();
      sequence.forEach((photoIndex, position) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.setAttribute('aria-label', `${t.enlarge}: ${position + 1} / ${sequence.length}`);
        dot.addEventListener('click', () => select(photoIndex, true));
        dots.appendChild(dot);
      });
    }

    function select(photoIndex, manual = false, changeSequence = false) {
      if (changeSequence) {
        sequence = sequenceFor(photoIndex);
        renderDots();
      }
      selected = photoIndex;
      const photo = albumData.photos[selected];
      if (inlineVideo) {
        inlineVideo.pause();
        inlineVideo.hidden = !photo.video;
        cover.hidden = !!photo.video;
        if (photo.video) {
          if (photo.photo) inlineVideo.poster = photo.photo;
          else inlineVideo.removeAttribute('poster');
          inlineVideo.preload = 'auto';
          if (inlineVideo.getAttribute('src') !== photo.video) {
            inlineVideo.src = photo.video;
            inlineVideo.load();
          }
          inlineVideo.setAttribute('aria-label', localText(photo.title));
          if (typeof inlineVideo.currentTime === 'number' && inlineVideo.currentTime === 0 && inlineVideo.paused) {
            try { inlineVideo.currentTime = 0.001; } catch (_) {}
          }
          // Start within the tab/arrow click so browsers allow playback with sound.
          if (manual) {
            try { Promise.resolve(inlineVideo.play()).catch(() => {}); } catch (_) {}
          }
        } else {
          inlineVideo.removeAttribute('src');
          inlineVideo.removeAttribute('poster');
        }
      }
      cover.dataset.photo = String(offset + selected);
      cover.setAttribute('aria-label', `${t.enlarge}: ${localText(photo.title)}`);
      if (image.getAttribute('src') !== photo.photo) image.src = photo.photo;
      image.alt = localText(photo.alt) || getPhotoCaption(photo);
      album.querySelector('.album-selected-story').setAttribute('aria-live', manual ? 'polite' : 'off');
      album.querySelector('[data-album-title]').textContent = localText(photo.title);
      album.querySelector('[data-album-story]').textContent = localText(selected === 0 ? albumData.story : photo.reflection);
      album.querySelector('[data-album-count]').textContent = `${selected + 1} / ${albumData.photos.length}`;
      album.querySelector('[data-album-slide-count]').textContent = `${sequence.indexOf(selected) + 1} / ${sequence.length}`;
      album.querySelector('.album-view').dataset.photo = String(offset + selected);
      album.querySelectorAll('[data-album-preview]').forEach(button => {
        button.setAttribute('aria-pressed', String(sequence.includes(Number(button.dataset.albumPreview) - offset)));
      });
      [...dots.children].forEach((dot, position) => dot.setAttribute('aria-pressed', String(sequence[position] === selected)));
      previous.disabled = next.disabled = sequence.length < 2;
      const upcoming = albumData.photos[sequence[(sequence.indexOf(selected) + 1) % sequence.length]];
      if (upcoming) { const preload = new Image(); preload.src = upcoming.photo; }
      schedule();
    }

    function advance(direction, manual = true) {
      const position = (sequence.indexOf(selected) + direction + sequence.length) % sequence.length;
      select(sequence[position], manual);
    }

    previous.addEventListener('click', () => advance(-1));
    next.addEventListener('click', () => advance(1));
    album.querySelectorAll('[data-album-preview]').forEach(button => {
      button.addEventListener('click', () => select(Number(button.dataset.albumPreview) - offset, true, true));
    });
    stage.addEventListener('mouseenter', () => { hovered = true; schedule(); });
    stage.addEventListener('mouseleave', () => { hovered = false; schedule(); });
    cover.addEventListener('focus', () => {
      focused = true;
      schedule();
    });
    cover.addEventListener('blur', () => { focused = false; schedule(); });
    album.addEventListener('keydown', event => {
      if (event.target?.tagName === 'VIDEO') return;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        advance(event.key === 'ArrowLeft' ? -1 : 1);
      }
    });
    let touch;
    let suppressCoverClick = false;
    cover.addEventListener('click', event => {
      if (!suppressCoverClick) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      suppressCoverClick = false;
    }, true);
    stage.addEventListener('touchstart', event => { touch = [event.touches[0].clientX, event.touches[0].clientY]; }, {passive:true});
    stage.addEventListener('touchend', event => {
      if (!touch) return;
      const x = event.changedTouches[0].clientX - touch[0], y = event.changedTouches[0].clientY - touch[1];
      if (Math.abs(x) > 50 && Math.abs(x) > Math.abs(y)) {
        suppressCoverClick = true;
        advance(x < 0 ? 1 : -1);
        setTimeout(() => { suppressCoverClick = false; }, 400);
      }
      touch = null;
    });
    document.addEventListener('visibilitychange', schedule);
    lightbox?.addEventListener('close', schedule);
    lightbox?.addEventListener('toggle', schedule);
    motion.addEventListener('change', schedule);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(entries => { visible = entries[0].isIntersecting; if (!visible) inlineVideo?.pause(); schedule(); }, {threshold:0.1}).observe(album);
    }
    image.addEventListener('load', () => {
      if (!motion.matches && image.animate) image.animate([{opacity:0.65},{opacity:1}], {duration:350});
    });
    select(selected, false, true);
    document.addEventListener('gallery-switch', () => {
      if (album.hidden) {
        inlineVideo?.pause();
      }
      schedule();
    });
  });

  const galleryTabs = document.querySelectorAll('[data-gallery-tab]');
  const galleryAlbums = document.querySelectorAll('.unified-album');
  if (galleryTabs.length > 1) {
    galleryTabs.forEach(tab => {
      tab.addEventListener('click', () => {
        const targetIndex = Number(tab.dataset.galleryTab);
        galleryTabs.forEach((btn, i) => {
          const active = i === targetIndex;
          btn.classList.toggle('active', active);
          btn.setAttribute('aria-selected', String(active));
        });
        galleryAlbums.forEach((alb, i) => {
          const active = i === targetIndex;
          alb.hidden = !active;
          if (!active) {
            alb.querySelectorAll('.album-inline-video').forEach(v => v.pause());
          }
        });
        document.dispatchEvent?.(new CustomEvent('gallery-switch', { detail: { targetIndex } }));
      });
    });
  }

  document.addEventListener('keydown', event => {
    if (!lightbox?.open) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      showPhoto(currentPhotoIndex + (event.key === 'ArrowLeft' ? -1 : 1));
    }
  });

  const photoPrevButton = document.getElementById('photo-prev');
  if (photoPrevButton) {
    photoPrevButton.addEventListener('click', () => showPhoto(currentPhotoIndex - 1));
  }

  const photoNextButton = document.getElementById('photo-next');
  if (photoNextButton) {
    photoNextButton.addEventListener('click', () => showPhoto(currentPhotoIndex + 1));
  }

  const closeLightboxButton = document.getElementById('close-lightbox');
  lightbox?.addEventListener('close', () => {
    document.documentElement.classList.remove('photo-modal-open');
    document.getElementById('full-video')?.pause();
  });
  lightbox?.addEventListener('click', event => {
    if (event.target !== lightbox) return;
    const bounds = lightbox.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) lightbox.close();
  });
  document.querySelector('.lightbox-support')?.addEventListener('click', () => lightbox.close());
  if (closeLightboxButton && lightbox) {
    closeLightboxButton.addEventListener('click', () => lightbox.close());
  }

  const galleryTrack = document.getElementById('gallery-track');
  document.getElementById('open-gallery')?.addEventListener('click', () => openPhoto(0));
  if (galleryTrack) {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function moveGallery(direction) {
      const firstCard = galleryTrack.querySelector('.gallery-photo');
      if (!firstCard) {
        return;
      }

      const gap = Number.parseFloat(getComputedStyle(galleryTrack).gap || '0');
      const scrollAmount = firstCard.offsetWidth + gap;

      galleryTrack.scrollBy({
        left: direction * scrollAmount,
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      });
    }

    document.querySelectorAll('#gallery-prev').forEach((button) => {
      button.addEventListener('click', () => moveGallery(-1));
    });

    document.querySelectorAll('#gallery-next').forEach((button) => {
      button.addEventListener('click', () => moveGallery(1));
    });
  }

  let touchStartX = null;
  const lightboxStage = document.querySelector('.lightbox-stage');

  if (lightboxStage) {
    lightboxStage.addEventListener(
      'touchstart',
      (event) => {
        touchStartX = event.touches[0].clientX;
      },
      { passive: true }
    );

    lightboxStage.addEventListener('touchend', (event) => {
      if (touchStartX === null) {
        return;
      }

      const diff = event.changedTouches[0].clientX - touchStartX;
      if (Math.abs(diff) > 50) {
        showPhoto(diff < 0 ? currentPhotoIndex + 1 : currentPhotoIndex - 1);
      }

      touchStartX = null;
    });
  }

})();
