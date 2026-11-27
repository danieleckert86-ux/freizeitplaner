const allowedOrigin='https://morgenassistent-daniel.vercel.app';
export function aktivLink(value:string|undefined):string|null{
 if(!value)return null;
 try{
  const url=new URL(value);
  if(url.origin!==allowedOrigin||url.pathname!=='/anti-autopilot/uebersicht'||url.username||url.password||url.search)return null;
  const tokens=new URLSearchParams(url.hash.slice(1));
  if(!['e','f','r'].every(key=>{const token=tokens.get(key);return token&&token.length<1600&&/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token);}))return null;
  if([...tokens.keys()].some(key=>!['e','f','r'].includes(key)))return null;
  return url.href;
 }catch{return null;}
}
