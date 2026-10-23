// Browser layout regression check. Uses an installed Chromium browser, no npm dependencies.
const {spawn}=require('node:child_process');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const http=require('node:http');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../dist');
const browserPath=process.env.MOBILE_AUDIT_BROWSER || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(file=>fs.existsSync(file));
if(!browserPath) throw Error('Set MOBILE_AUDIT_BROWSER to an installed Chromium executable.');
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'start-resgate-mobile-'));
const server=http.createServer((req,res)=>{
  let file=path.resolve(root,'.'+decodeURIComponent(req.url.split('?')[0]));
  if(!file.startsWith(root+path.sep)&&file!==root){res.writeHead(403).end();return;}
  if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');
  const types={'.html':'text/html','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2','.mp4':'video/mp4'};
  if(!fs.existsSync(file)){res.writeHead(404).end();return;}
  res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');
  fs.createReadStream(file).pipe(res);
});
let browser,socket;
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin=`http://127.0.0.1:${server.address().port}`;
  browser=spawn(browserPath,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--remote-debugging-port=0',`--user-data-dir=${profile}`,'about:blank'],{windowsHide:true,stdio:'ignore'});
  const active=path.join(profile,'DevToolsActivePort');
  for(let i=0;i<100&&!fs.existsSync(active);i++)await delay(100);
  assert(fs.existsSync(active),'Chromium did not start');
  const port=fs.readFileSync(active,'utf8').split('\n')[0];
  const tabs=await (await fetch(`http://127.0.0.1:${port}/json`)).json();
  socket=new WebSocket(tabs.find(tab=>tab.type==='page').webSocketDebuggerUrl);
  await new Promise(resolve=>socket.addEventListener('open',resolve,{once:true}));
  let id=0;const pending=new Map();
  socket.addEventListener('message',event=>{const data=JSON.parse(event.data);if(pending.has(data.id)){const {resolve,reject,timer}=pending.get(data.id);clearTimeout(timer);pending.delete(data.id);data.error?reject(Error(data.error.message)):resolve(data.result);}});
  const send=(method,params={})=>new Promise((resolve,reject)=>{const key=++id;const timer=setTimeout(()=>{pending.delete(key);reject(Error('CDP timeout: '+method));},15000);pending.set(key,{resolve,reject,timer});socket.send(JSON.stringify({id:key,method,params}));});
  const evaluate=async expression=>{const result=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(result.exceptionDetails)throw Error(JSON.stringify(result.exceptionDetails));return result.result.value;};
  await send('Page.enable');
  await send('Page.addScriptToEvaluateOnNewDocument',{source:"const auditLang=/^\\/(en|es|fr|sw)(?:\\/|$)/.exec(location.pathname)?.[1] || 'pt'; localStorage.setItem('start_resgate_language',auditLang); document.cookie='start_resgate_language='+auditLang+'; path=/';"});
  const failures=[];let checks=0;
  for(const width of [320,375,390,430,768])for(const lang of ['pt','en','es','fr','sw'])for(const region of ['', 'brasil/','africa/','asia/']){
    const route=(lang==='pt'?'/':`/${lang}/`)+region;
    await send('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:true});
    await send('Page.navigate',{url:origin+route});
    await delay(100);
    await evaluate('document.fonts.ready');
    const inspect=`(()=>{const width=document.documentElement.clientWidth;return [...document.querySelectorAll('body *')].filter(el=>{const r=el.getBoundingClientRect(),s=getComputedStyle(el);return r.width&&r.height&&s.visibility!=='hidden'&&s.display!=='none'&&(r.right>width+1||r.left< -1)&&!el.closest('.hero,.region-hero,.map-holder,.lightbox-thumbs')}).map(el=>({tag:el.tagName,class:el.className,left:Math.round(el.getBoundingClientRect().left),right:Math.round(el.getBoundingClientRect().right)})).slice(0,10)})()`;
    const overflow=await evaluate(inspect);
    const pageWidth=await evaluate('document.documentElement.scrollWidth');
    if(overflow.length||pageWidth>width+1)failures.push({route,width,pageWidth,overflow});
    if(!region){
      await evaluate("document.querySelector('.menu-toggle').click()");
      await evaluate("document.querySelector('.nav-world').open=true");
      const menu=await evaluate(inspect);if(menu.length)failures.push({route,width,menu});
      await evaluate("document.querySelector('.nav-world').open=false; document.querySelector('.language-picker').open=true");
      const languages=await evaluate(inspect);if(languages.length)failures.push({route,width,languages});
      await evaluate("document.querySelector('.language-picker').open=false");
      await evaluate("document.querySelector('.menu-toggle').click(); document.querySelector('[data-photo]').click()");
      const modal=await evaluate("(()=>{const d=document.querySelector('#lightbox'),r=d.getBoundingClientRect();return {open:d.open,client:d.clientWidth,scroll:d.scrollWidth,left:r.left,right:r.right}})()");
      if(!modal.open||modal.scroll>modal.client+1||modal.left<0||modal.right>width)failures.push({route,width,modal});
      await evaluate("document.querySelector('#lightbox').classList.add('is-expanded')");
      const fullscreen=await evaluate("(()=>{const d=document.querySelector('#lightbox');return {client:d.clientWidth,scroll:d.scrollWidth}})()");
      if(fullscreen.scroll>fullscreen.client+1)failures.push({route,width,fullscreen});
    }
    checks++;
  }
  console.log(JSON.stringify({checks,failures},null,2));
  if(failures.length)process.exitCode=1;
  await send('Browser.close').catch(()=>{});
})().catch(error=>{console.error(error);process.exitCode=1;}).finally(async()=>{
  socket?.close();browser?.kill();server.closeAllConnections();server.close();
  // Only remove this run's uniquely-created browser profile.
  await delay(300);
  fs.rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200});
});
