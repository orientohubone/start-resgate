const fs=require('fs'),vm=require('vm'),path=require('path');
const enhancePage=require('./scripts/enhance-page.cjs');
const root=path.join(__dirname,'dist');
const source=path.join(__dirname,'src');
const publicDir=path.join(__dirname,'public');

fs.rmSync(root,{recursive:true,force:true});
fs.mkdirSync(root,{recursive:true});
// Only the finished film belongs in the public build, never the raw footage.
const rushes = path.join(publicDir, 'fotos', 'filme-start-resgate');
fs.cpSync(publicDir,root,{recursive:true,filter: file => file !== rushes});
fs.cpSync(path.join(source,'css'),root,{recursive:true});
for(const file of ['app.js','content.js','i18n.js','icons.js','region-app.js','navigation.js','language-preference.js','video-visibility.js','film.js','gallery-fullscreen.js','scroll-effects.js']){
 fs.copyFileSync(path.join(source,'js',file),path.join(root,file));
}

const ctx={window:{},URL,Date};vm.createContext(ctx);for(const file of ['locales.js','i18n.js','content.js','icons.js','render.js'])vm.runInContext(fs.readFileSync(path.join(source,'js',file),'utf8'),ctx);
// Reaproveita a geometria do mapa existente sem exigir Python para o build.
const baseMap=fs.readFileSync(path.join(publicDir,'assets','map-en.svg'),'utf8');
for(const {code} of ctx.window.SITE_LANGUAGES){
 const t=ctx.window.TRANSLATIONS[code];
 const map=baseMap.replace(/(<title[^>]*>)[^<]*(<\/title>)/,`$1${t.mapTitle}$2`)
  .replace(/>Brazil</g,`>${t.brazil}<`).replace(/>Africa</g,`>${t.africa}<`).replace(/>Asia</g,`>${t.asia}<`);
 fs.writeFileSync(path.join(root,'assets',`map-${code}.svg`),map);
}
for(const lang of ctx.window.SITE_LANGUAGES.map(item=>item.code)){
 const t=ctx.window.TRANSLATIONS[lang],keys=Object.keys(ctx.window.TRANSLATIONS.pt);if(keys.some(k=>!t[k])||Object.keys(t).length!==keys.length)throw Error('Tradução incompleta: '+lang);
 const pathname=lang==='pt'?'/':'/'+lang+'/';const origin=require('./scripts/site-origin.cjs')();
 const html=`<!doctype html><html lang="${lang==='pt'?'pt-BR':lang}"><head><meta charset="utf-8"><script src="/language-preference.js"></script><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="${t.description}"><meta name="theme-color" content="#111111"><title>${t.title}</title><link rel="canonical" href="${origin+pathname}">${ctx.window.SITE_LANGUAGES.map(item=>`<link rel="alternate" hreflang="${item.locale}" href="${origin}${item.code==='pt'?'/':'/'+item.code+'/'}">`).join('')}<link rel="alternate" hreflang="x-default" href="${origin}/"><link rel="icon" type="image/png" href="/assets/isotipo-colorido.png"><link rel="preload" as="image" href="/fotos/Tandaboso-kiriate-im1.jpg"><link rel="stylesheet" href="/fonts.css"><link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/responsive.css"><link rel="stylesheet" href="/film.css"></head><body>${ctx.window.buildPage(lang)}<script src="/content.js"></script><script src="/i18n.js"></script><script src="/app.js"></script><script src="/navigation.js"></script><script src="/video-visibility.js"></script><script src="/film.js"></script><script src="/gallery-fullscreen.js"></script><script src="/scroll-effects.js"></script></body></html>`;
 const dir=lang==='pt'?root:path.join(root,lang);fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'index.html'),enhancePage(html,lang));
 console.log(lang+': '+keys.length+' textos traduzidos, página gerada.');
}

require('./create-regions.cjs');
