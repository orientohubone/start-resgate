(function(root) {
  const supported = ['pt', 'en', 'es', 'fr', 'sw'];
  const cookieName = 'start_resgate_language';
  const countryGroups = {
    pt: 'BR PT AO MZ CV GW ST TL',
    en: 'US GB AU NZ IE CA NG GH ZA ZM ZW BW NA LR SL UG',
    es: 'ES AR BO CL CO CR CU DO EC SV GQ GT HN MX NI PA PY PE UY VE PR',
    fr: 'FR MC BE CH SN CI BF BJ TG NE ML GN CD CG GA CM MG CF TD KM DJ RE',
    sw: 'TZ KE'
  };

  function countryLanguage(country) {
    const code = String(country || '').trim().toUpperCase();
    return Object.keys(countryGroups).find(language => countryGroups[language].split(' ').includes(code)) || null;
  }

  function timezoneLanguage(timezone) {
    if (/^America\/(Sao_Paulo|Manaus|Belem|Fortaleza|Recife|Bahia|Maceio|Araguaina|Campo_Grande|Cuiaba|Porto_Velho|Boa_Vista|Rio_Branco|Santarem|Noronha|Eirunepe)$/.test(timezone)) return 'pt';
    return ({'Brazil/East':'pt','Brazil/West':'pt','Brazil/Acre':'pt','Brazil/DeNoronha':'pt','Atlantic/Cape_Verde':'pt','Africa/Maputo':'pt','Europe/Lisbon':'pt','Europe/Paris':'fr','Europe/Madrid':'es','Africa/Dar_es_Salaam':'sw','Africa/Nairobi':'sw'})[timezone] || null;
  }

  function normalize(value) {
    const language = String(value || '').trim().toLowerCase().split(/[-_]/)[0];
    return supported.includes(language) ? language : null;
  }

  function detect(value) {
    const entries = Array.isArray(value) ? value : String(value || '').split(',');
    const choices = entries.map((entry, index) => {
      const [tag, ...parameters] = entry.trim().split(';');
      const weight = parameters.find(part => /^\s*q=/i.test(part));
      const quality = weight ? Number(weight.split('=')[1]) : 1;
      return {tag, quality, index};
    }).filter(item => Number.isFinite(item.quality) && item.quality > 0 && item.quality <= 1)
      .sort((a, b) => b.quality - a.quality || a.index - b.index);
    for (const {tag} of choices) {
      const language = normalize(tag);
      if (language) return language;
    }
    // Sem informação, preserva o português; para outros idiomas, usa inglês.
    return choices.some(item => item.tag && item.tag !== '*') ? 'en' : 'pt';
  }

  function readCookie(value) {
    const item = String(value || '').split(';').find(part => part.trim().startsWith(`${cookieName}=`));
    if (!item) return null;
    try { return normalize(decodeURIComponent(item.trim().slice(cookieName.length + 1))); }
    catch { return null; }
  }

  function target(pathname, language, replaceLocale = false) {
    const selected = normalize(language);
    if (!selected) return null;
    const original = pathname;
    if (replaceLocale) pathname = pathname.replace(/^\/(pt|en|es|fr|sw)(?=\/|$)/, '') || '/';
    // URLs explicitamente traduzidas e arquivos estáticos não são redirecionados.
    if (!/^\/(?:index\.html|(?:brasil|africa|asia)(?:\/index\.html|\/)?)?$/.test(pathname)) return null;
    const route = pathname.replace(/index\.html$/, '').replace(/\/?$/, '/');
    const destination = selected === 'pt' ? route : `/${selected}${route}`;
    return destination === original ? null : destination;
  }

  function remember(language) {
    const selected = normalize(language);
    if (!selected || !root.document) return;
    try { root.localStorage.setItem(cookieName, selected); } catch {}
    try {
      root.document.cookie = `${cookieName}=${selected}; Path=/; Max-Age=31536000; SameSite=Lax${root.location.protocol === 'https:' ? '; Secure' : ''}`;
    } catch {}
  }

  const api = {supported, detect, normalize, readCookie, target, remember, countryLanguage, timezoneLanguage};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (!root.document || !root.location) return;
  root.StartResgateLanguage = api;
  let saved = readCookie(root.document.cookie);
  if (!saved) {
    try { saved = normalize(root.localStorage.getItem(cookieName)); } catch {}
  }
  function navigate(language) {
    const destination = target(root.location.pathname, language, true);
    if (destination) root.location.replace(destination + root.location.search + root.location.hash);
  }

  async function locateCountry() {
    const cookie = String(root.document.cookie || '').match(/(?:^|;\s*)start_resgate_country=([A-Z]{2})(?:;|$)/);
    if (cookie) return cookie[1];
    try {
      const cached = JSON.parse(root.sessionStorage.getItem('start_resgate_country') || 'null');
      if (cached?.expires > Date.now() && /^[A-Z]{2}$/.test(cached.country)) return cached.country;
    } catch {}
    if (typeof root.fetch !== 'function') return null;
    const controller = new AbortController();
    const timeout = root.setTimeout(() => controller.abort(), 1800);
    try {
      const response = await root.fetch('https://get.geojs.io/v1/ip/country.json', {
        signal:controller.signal, credentials:'omit', referrerPolicy:'no-referrer'
      });
      if (!response.ok) return null;
      const result = await response.json();
      const country = String(result.country || '').toUpperCase();
      if (!/^[A-Z]{2}$/.test(country)) return null;
      try { root.sessionStorage.setItem('start_resgate_country', JSON.stringify({country,expires:Date.now()+3600000})); } catch {}
      return country;
    } catch { return null; }
    finally { root.clearTimeout(timeout); }
  }

  api.ready = (async () => {
    if (saved) { navigate(saved); return; }
    const country = await locateCountry();
    let timezone;
    try { timezone = root.Intl.DateTimeFormat().resolvedOptions().timeZone; } catch {}
    const language = countryLanguage(country) || timezoneLanguage(timezone) || detect(root.navigator.languages?.length ? root.navigator.languages : root.navigator.language);
    // Uma escolha feita enquanto a consulta estava em andamento continua prioritária.
    navigate(readCookie(root.document.cookie) || language);
  })();
})(globalThis);
