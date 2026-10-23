(function(root) {
  function attach(dialog, button, environment = root) {
    if (!dialog || !button) return;
    const document = environment.document;
    // A API não aceita o próprio <dialog>; a apresentação usa seu conteúdo.
    const shell = dialog.querySelector('.lightbox-shell');
    const isNative = () => document.fullscreenElement === shell;
    const expanded = () => isNative() || dialog.classList.contains('is-expanded');
    function sync() {
      const active = expanded();
      const label = active ? button.dataset.exitLabel : button.dataset.enterLabel;
      button.setAttribute('aria-pressed', String(active));
      button.setAttribute('aria-label', label);
      button.title = `${label} (F)`;
      button.querySelector('[data-fullscreen-label]').textContent = label;
    }
    async function exit() {
      if (isNative() && document.exitFullscreen) {
        try { await document.exitFullscreen(); } catch {}
      }
      dialog.classList.remove('is-expanded');
      sync();
    }
    async function toggle() {
      if (!dialog.open) return;
      if (expanded()) { await exit(); return; }
      // On phones use the viewport-sized presentation: native fullscreen can
      // change the layout viewport and break mobile media queries/orientation.
      const mobilePresentation = environment.matchMedia?.('(max-width: 900px), (pointer: coarse)').matches;
      if (!mobilePresentation && shell.requestFullscreen) {
        try {
          await shell.requestFullscreen();
          if (!dialog.open) await exit();
          else sync();
          return;
        } catch {}
      }
      // Alternativa para navegadores sem tela cheia: ocupar toda a janela.
      dialog.classList.add('is-expanded');
      sync();
    }
    button.addEventListener('click', toggle);
    document.addEventListener('fullscreenchange', sync);
    document.addEventListener('keydown', event => {
      if (!dialog.open || event.ctrlKey || event.metaKey || event.altKey) return;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(event.target?.tagName) || event.target?.isContentEditable) return;
      if (event.key?.toLowerCase() === 'f') { event.preventDefault(); toggle(); }
    });
    dialog.addEventListener('cancel', event => {
      if (expanded()) { event.preventDefault(); exit(); }
    });
    dialog.addEventListener('close', exit);
    sync();
    return {toggle, exit};
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = {attach};
  if (root.document) attach(root.document.getElementById('lightbox'), root.document.getElementById('gallery-fullscreen'));
})(globalThis);
