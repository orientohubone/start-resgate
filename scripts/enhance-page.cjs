module.exports = function enhancePage(html) {
  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
  const description = html.match(/<meta name="description" content="([^"]*)"/)?.[1];
  if (canonical && title && description) {
    const image = new URL('/assets/og-start-resgate-square.png', canonical).href;
    const wideImage = new URL('/assets/og-start-resgate.png', canonical).href;
    const safeTitle = title.replace(/"/g, '&quot;');
    const locale = {pt:'pt_BR',en:'en_US',es:'es_ES',fr:'fr_FR',sw:'sw_TZ'}[html.match(/<html lang="([a-z]+)/)?.[1]] || 'pt_BR';
    html = html.replace('</head>', `<meta property="og:type" content="website"><meta property="og:site_name" content="Start Resgate"><meta property="og:locale" content="${locale}"><meta property="og:title" content="${safeTitle}"><meta property="og:description" content="${description}"><meta property="og:url" content="${canonical}"><meta property="og:image" content="${image}"><meta property="og:image:type" content="image/png"><meta property="og:image:width" content="1254"><meta property="og:image:height" content="1254"><meta property="og:image:alt" content="Start Resgate · Brasil · África · Ásia"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${safeTitle}"><meta name="twitter:description" content="${description}"><meta name="twitter:image" content="${wideImage}"><meta name="twitter:image:alt" content="Start Resgate · Brasil · África · Ásia"></head>`);
  }
  html = html.replace('<footer>', '<footer id="site-footer">');
  return html.replace(/(<main\b[^>]*>)([\s\S]*?)(<\/main>)/, (_, opening, content, closing) => {
    const sections = [...content.matchAll(/<section\b([^>]*)>([\s\S]*?)<\/section>/g)];
    const ids = sections.map((section, index) => section[1].match(/\bid="([^"]+)"/)?.[1] || `secao-${index + 1}`);
    let index = 0;
    const enhanced = content.replace(/<section\b([^>]*)>([\s\S]*?)<\/section>/g, (_, attributes, body) => {
      const id = ids[index];
      if (!/\bid="/.test(attributes)) attributes += ` id="${id}"`;
      index += 1;
      return `<section${attributes} data-scroll-section tabindex="-1">${body}</section>`;
    });
    return opening + enhanced + closing;
  });
};
