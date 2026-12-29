// Only title destinations from the Prime Video service, not arbitrary redirects or Channels.
export function primeVideoUrl(value:unknown):string|undefined{
 if(typeof value!=='string')return;
 try{
  const u=new URL(value);
  if(u.protocol!=='https:'||u.username||u.password||u.port)return;
  if(u.hostname==='watch.amazon.de'&&u.pathname==='/detail'&&/^amzn1\.dv\.gti\.[a-z0-9-]+$/i.test(u.searchParams.get('gti')||''))return u.href;
  if(u.hostname==='www.primevideo.com'&&/^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?(?:detail|gp\/video\/detail)\//i.test(u.pathname))return u.href;
  if(u.hostname==='www.amazon.de'&&/^\/(?:gp\/video\/detail|dp)\/[A-Z0-9]+\/?$/i.test(u.pathname))return u.href;
 }catch{}
}
