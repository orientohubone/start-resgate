(function(root) {
  function attach(environment = root) {
    const {document, IntersectionObserver} = environment;
    const motion = environment.matchMedia('(prefers-reduced-motion: reduce)');
    if (!IntersectionObserver || motion.matches) return;
    const selectors = [
      '.values-heading', '.value-card', '.about-content', '.about-photo',
      '.participation-band > a', '#galeria > .section-top', '.album-heading',
      '.album-visual', '.album-narrative', '.worship-story', '.worship-film',
      '.movement .section-top', '.map-holder', '.regions > article',
      '.support-content', '.donation-card', '.region-stats > article',
      '.region-chart', '.challenge-grid > article', '.region-mission > div',
      '.impact-note', '.region-cta > .wrap', '.region-sources > .wrap'
    ].map(selector => `main ${selector}`).join(',');
    const targets = [...document.querySelectorAll(selectors)];
    const reveal = element => element.classList.add('is-revealed');
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        reveal(entry.target);
        observer.unobserve(entry.target);
      });
    }, {threshold:0.06, rootMargin:'0px 0px -20px 0px'});
    targets.forEach(element => {
      // Não esconde conteúdo que o visitante já está lendo, inclusive ao abrir uma âncora.
      if (element.getBoundingClientRect().top < environment.innerHeight * 0.95) return;
      const siblings = [...element.parentElement.children];
      element.style.setProperty('--reveal-delay', `${Math.min(siblings.indexOf(element), 3) * 70}ms`);
      element.classList.add('scroll-reveal');
      observer.observe(element);
    });
    motion.addEventListener('change', () => {
      if (motion.matches) { targets.forEach(reveal); observer.disconnect(); }
    });
    return observer;
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = {attach};
  if (root.document) attach(root);
})(globalThis);
