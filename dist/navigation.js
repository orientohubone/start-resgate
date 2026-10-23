(() => {
  const dropdowns = [...document.querySelectorAll('.nav-world, .language-picker')];
  dropdowns.forEach(dropdown => {
  const trigger = dropdown.querySelector('summary');
  dropdown.addEventListener('toggle', () => {
    if (dropdown.open) dropdowns.forEach(other => { if (other !== dropdown) other.open = false; });
  });
  document.addEventListener('click', event => {
    if (!dropdown.contains(event.target)) dropdown.open = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && dropdown.open) {
      dropdown.open = false;
      trigger.focus();
    }
  });
  dropdown.addEventListener('focusout', () => {
    requestAnimationFrame(() => {
      if (!dropdown.contains(document.activeElement)) dropdown.open = false;
    });
  });
  dropdown.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => { dropdown.open = false; });
  });
  });
  const syncHash = () => document.querySelectorAll('[data-language]').forEach(link => { link.hash = location.hash; });
  syncHash();
  window.addEventListener('hashchange', syncHash);
  document.querySelectorAll('[data-language]').forEach(link => {
    link.addEventListener('click', () => {
      window.StartResgateLanguage?.remember(link.dataset.language);
    });
  });
})();
