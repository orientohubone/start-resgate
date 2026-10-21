const fs = require('node:fs');
const path = require('node:path');
const {spawnSync} = require('node:child_process');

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
