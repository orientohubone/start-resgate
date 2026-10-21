const fs=require('fs'),vm=require('vm'),path=require('path');
const root=path.join(__dirname,'dist');
const source=path.join(__dirname,'src');
const publicDir=path.join(__dirname,'public');

fs.rmSync(root,{recursive:true,force:true});
fs.mkdirSync(root,{recursive:true});
fs.cpSync(publicDir,root,{recursive:true});
fs.cpSync(path.join(source,'css'),root,{recursive:true});
for(const file of ['app.js','content.js','i18n.js','icons.js','region-app.js']){
 fs.copyFileSync(path.join(source,'js',file),path.join(root,file));
}

const ctx={window:{},URL,Date};vm.createContext(ctx);for(const file of ['i18n.js','content.js','icons.js','render.js'])vm.runInContext(fs.readFileSync(path.join(source,'js',file),'utf8'),ctx);
for(const lang of ['pt','en','es']){
 const t=ctx.window.TRANSLATIONS[lang],keys=Object.keys(ctx.window.TRANSLATIONS.pt);if(keys.some(k=>!t[k])||Object.keys(t).length!==keys.length)throw Error('Tradução incompleta: '+lang);
 const pathname=lang==='pt'?'/':'/'+lang+'/';const origin='https://start-resgate.fersouluramal.chatgpt.site';
 const html=`<!doctype html><html lang="${lang==='pt'?'pt-BR':lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="${t.description}"><meta name="theme-color" content="#111111"><title>${t.title}</title><link rel="canonical" href="${origin+pathname}"><link rel="alternate" hreflang="pt-BR" href="${origin}/"><link rel="alternate" hreflang="en" href="${origin}/en/"><link rel="alternate" hreflang="es" href="${origin}/es/"><link rel="alternate" hreflang="x-default" href="${origin}/"><link rel="icon" href="/assets/logo-official.png"><link rel="preload" as="image" href="/assets/hero-community.jpg"><link rel="stylesheet" href="/fonts.css"><link rel="stylesheet" href="/style.css"></head><body>${ctx.window.buildPage(lang)}<script src="/content.js"></script><script src="/i18n.js"></script><script src="/app.js"></script></body></html>`;
 const dir=lang==='pt'?root:path.join(root,lang);fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'index.html'),html);
 console.log(lang+': '+keys.length+' textos traduzidos, página gerada.');
}

require('./create-regions.cjs');
