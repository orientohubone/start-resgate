const fs = require('node:fs');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
const vm = require('node:vm');

const projectRoot = path.resolve(__dirname, '..');
const build = spawnSync(process.execPath, ['build-static.cjs'], {cwd: projectRoot, stdio: 'inherit'});
if (build.status !== 0) process.exit(build.status || 1);

const dist = path.join(projectRoot, 'dist');
const htmlFiles = [];
const visit = directory => {
  for (const entry of fs.readdirSync(directory, {withFileTypes: true})) {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) visit(target);
    else if (entry.name.endsWith('.html')) htmlFiles.push(target);
  }
};
visit(dist);

// A troca de idioma deve manter a página regional em qualquer versão.
const context = {window: {}};
for (const file of ['locales.js', 'i18n.js', 'content.js']) {
  vm.runInNewContext(fs.readFileSync(path.join(projectRoot, 'src', 'js', file), 'utf8'), context);
}
const languages = context.window.SITE_LANGUAGES;
for (const language of languages) {
  const prefix = language.code === 'pt' ? '' : `${language.code}/`;
  for (const region of ['', 'brasil/', 'africa/', 'asia/']) {
    const file = path.join(dist, prefix, region, 'index.html');
    const html = fs.readFileSync(file, 'utf8');
    if (html.includes('undefined') || !html.includes(`<html lang="${language.locale}">`)) {
      throw new Error(`Idioma ou conteúdo inválido: ${prefix}${region}`);
    }
    for (const target of languages) {
      const href = `/${target.code === 'pt' ? '' : `${target.code}/`}${region}`;
      const link = html.match(new RegExp(`<a class="language-option" data-language="${target.code}"[^>]*>`));
      if (!link || !link[0].includes(`href="${href}"`)) {
        throw new Error(`Troca de idioma inválida: ${prefix}${region} -> ${href}`);
      }
    }
    if (!html.includes(`hreflang="${language.locale}"`)) throw new Error(`hreflang ausente: ${prefix}${region}`);
  }
  for (const album of context.window.START_RESGATE.albums) {
    for (const field of ['title', 'story']) {
      if (!album[field][language.code]) throw new Error(`Álbum sem ${field} em ${language.code}`);
    }
    for (const photo of album.photos) {
      for (const field of ['caption', 'title', 'reflection', 'alt']) {
        if (!photo[field][language.code]) throw new Error(`Foto sem ${field} em ${language.code}: ${photo.photo}`);
      }
    }
  }
}

for (const {code} of languages) {
  const home = fs.readFileSync(path.join(dist, code === 'pt' ? '' : code, 'index.html'), 'utf8');
  for (const video of context.window.START_RESGATE.videos) {
    for (const field of ['title', 'label', 'reflection', 'caption', 'watch', 'fallback']) {
      if (!video[field]?.[code]) throw new Error(`Vídeo sem ${field} em ${code}`);
    }
    if (!home.includes(`<source src="${video.src}" type="video/mp4">`) || home.includes('youtube.com') || home.includes('youtube-nocookie.com')) {
      throw new Error(`Vídeo local ausente ou vídeos de exemplo ainda presentes em ${code}`);
    }
  }
}

const missing = [];
for (const htmlFile of htmlFiles) {
  const html = fs.readFileSync(htmlFile, 'utf8');
  for (const match of html.matchAll(/(?:src|href)="(\/[^"]+)"/g)) {
    const urlPath = match[1].split(/[?#]/, 1)[0];
    const target = urlPath === '/'
      ? path.join(dist, 'index.html')
      : path.join(dist, ...urlPath.split('/').filter(Boolean), ...(urlPath.endsWith('/') ? ['index.html'] : []));
    if (!fs.existsSync(target)) missing.push(`${path.relative(dist, htmlFile)} -> ${urlPath}`);
  }
}
if (missing.length) {
  console.error(`Referências locais ausentes:\n${missing.join('\n')}`);
  process.exit(1);
}
console.log(`Verificação concluída: ${htmlFiles.length} páginas HTML e referências locais válidas.`);
