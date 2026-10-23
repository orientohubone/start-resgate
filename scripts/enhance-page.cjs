module.exports = function enhancePage(html) {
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
