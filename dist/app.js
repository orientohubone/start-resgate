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

  const languageSelect = document.getElementById('language');
  if (languageSelect) {
    languageSelect.addEventListener('change', (event) => {
      const selectedValue = event.target.value;
      const basePath = selectedValue === 'pt' ? '/' : `/${selectedValue}/`;
      location.href = `${basePath}${location.hash}`;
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

    const lightboxImage = document.getElementById('lightbox-image');
    if (lightboxImage) {
      lightboxImage.src = photo.src;
      lightboxImage.alt = caption;
    }

    const lightboxCaption = document.getElementById('lightbox-caption');
    if (lightboxCaption) {
      lightboxCaption.textContent = caption;
    }
  }

  function openPhoto(index) {
    showPhoto(index);

    if (lightbox && !lightbox.open) {
      lightbox.showModal();
    }
  }

  document.querySelectorAll('[data-photo]').forEach((button) => {
    button.addEventListener('click', () => openPhoto(Number(button.dataset.photo)));
  });

  document.querySelectorAll('[data-thumb]').forEach((button) => {
    button.addEventListener('click', () => showPhoto(Number(button.dataset.thumb)));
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
  if (closeLightboxButton && lightbox) {
    closeLightboxButton.addEventListener('click', () => lightbox.close());
  }

  const galleryTrack = document.getElementById('gallery-track');
  if (galleryTrack) {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function moveGallery(direction) {
      const firstCard = galleryTrack.querySelector('.gallery-card');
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

    document.querySelectorAll('[data-gallery-move="prev"]').forEach((button) => {
      button.addEventListener('click', () => moveGallery(-1));
    });

    document.querySelectorAll('[data-gallery-move="next"]').forEach((button) => {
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

  const videoTrack = document.getElementById('video-track');
  if (videoTrack) {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function moveVideo(direction) {
      const firstCard = videoTrack.querySelector('.video-card');
      if (!firstCard) {
        return;
      }

      const gap = Number.parseFloat(getComputedStyle(videoTrack).gap || '0');
      const scrollAmount = firstCard.offsetWidth + gap;

      videoTrack.scrollBy({
        left: direction * scrollAmount,
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      });
    }

    document.querySelectorAll('[data-video-move="prev"]').forEach((button) => {
      button.addEventListener('click', () => moveVideo(-1));
    });

    document.querySelectorAll('[data-video-move="next"]').forEach((button) => {
      button.addEventListener('click', () => moveVideo(1));
    });
  }

  const videoModal = document.getElementById('video-modal');
  const videoPlayer = document.getElementById('video-player');
  const videos = (window.START_RESGATE?.videos || []).filter((video) => /^[\w-]{11}$/.test(video.youtubeId));
  let activeVideoIndex = 0;

  function getVideoTitle(video) {
    if (!video) {
      return '';
    }

    if (typeof video.title === 'object') {
      return video.title[lang] || video.title.pt || '';
    }

    return video.title || '';
  }

  function showVideo(index) {
    if (!videos.length) {
      return;
    }

    activeVideoIndex = (index + videos.length) % videos.length;
    const video = videos[activeVideoIndex];
    const title = getVideoTitle(video);

    if (videoPlayer) {
      videoPlayer.src = `https://www.youtube.com/embed/${video.youtubeId}?autoplay=1&rel=0`;
      videoPlayer.title = title;
    }

    const videoTitle = document.getElementById('video-title');
    if (videoTitle) {
      videoTitle.textContent = title;
    }
  }

  document.querySelectorAll('[data-video]').forEach((button) => {
    button.addEventListener('click', () => {
      showVideo(Number(button.dataset.video));

      if (videoModal && !videoModal.open) {
        videoModal.showModal();
      }
    });
  });

  document.querySelectorAll('[data-video-choice]').forEach((button) => {
    button.addEventListener('click', () => showVideo(Number(button.dataset.videoChoice)));
  });

  const videoPrevButton = document.getElementById('video-prev');
  if (videoPrevButton) {
    videoPrevButton.addEventListener('click', () => showVideo(activeVideoIndex - 1));
  }

  const videoNextButton = document.getElementById('video-next');
  if (videoNextButton) {
    videoNextButton.addEventListener('click', () => showVideo(activeVideoIndex + 1));
  }

  const closeVideoModalButton = document.getElementById('close-video-modal');
  if (closeVideoModalButton && videoModal) {
    closeVideoModalButton.addEventListener('click', () => videoModal.close());
  }
})();
