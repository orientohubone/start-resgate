// Prefer the public domain; previews must not replace the production canonical URL.
module.exports=function siteOrigin(env=process.env){
  const value=env.SITE_URL || (env.VERCEL_PROJECT_PRODUCTION_URL && `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`) || (env.VERCEL_URL && `https://${env.VERCEL_URL}`) || 'https://start-resgate.fersouluramal.chatgpt.site';
  const url=new URL(value);
  if(!['https:','http:'].includes(url.protocol)||url.username||url.password||url.pathname!=='/'||url.search||url.hash)throw Error('SITE_URL deve conter somente a origem, por exemplo https://startresgate.org.br');
  return url.origin;
};
