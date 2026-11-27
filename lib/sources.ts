import {sourceCache} from './source-cache.ts';
export type Item = { id:string; title:string; url:string; date?:string; time?:string; location?:string; category?:string; image?:string; month?:string };
export const sources = [
 {id:'city-events',name:'Augsburg City',label:'Veranstaltungen',url:'https://www.augsburg-city.de/events-kultur/veranstaltungskalender/'},
 {id:'muehle',name:'Kresslesmühle',label:'Auf der Bühne',url:'https://www.kresslesmuehle.de/programm/'},
 {id:'openings',name:'Augsburg City',label:'Neu in der City',url:'https://www.augsburg-city.de/shoppen-geniessen/neu-in-der-city/'}
];
export type Overview = typeof sources[number] & {imageSchema?:number;items:Item[];attemptedAt:string;checkedAt:string|null;status:'ok'|'stale'|'error';error?:string};
export function decode(s:string):string {return s.replace(/&#(x[\da-f]+|\d+);/gi,(_,n)=>String.fromCodePoint(n[0].toLowerCase()==='x'?parseInt(n.slice(1),16):Number(n))).replace(/&(amp|quot|apos|lt|gt|nbsp);/g,(_,n)=>(({amp:'&',quot:'"',apos:"'",lt:'<',gt:'>',nbsp:' '} as Record<string,string>)[n]!));}
function text(s:string){return decode(s.replace(/<[^>]*>/g,' ')).replace(/\s+/g,' ').trim();}
function attr(s:string,n:string){return decode(s.match(new RegExp('(?:^|\\s)'+n+'=["\\\']([^"\\\']*)["\\\']','i'))?.[1]||'');}
function safeUrl(value:string,base:string){try{const u=new URL(value,base);return u.protocol==='https:'&&u.hostname===new URL(base).hostname?u.href:'';}catch{return '';}}
export function parseSource(id:string,html:string):Item[]{
 if(id==='city-events'){
  const raw=html.match(/data-events="([^"]+)"/i)?.[1];if(!raw)throw Error('Veranstaltungsdaten fehlen im Quellformat.');
  const data=JSON.parse(decode(raw));if(!Array.isArray(data))throw Error('Unbekanntes Veranstaltungsformat.');
  const seen=new Set<string>();return data.flatMap(e=>{
   const url=safeUrl(e.permalink,'https://www.augsburg-city.de');const date=String(e.startDate||'');
   const key=String(e.id)+'/'+String(e.startDateTime||date);if(!url||!e.name||!/^\d{4}-\d{2}-\d{2}$/.test(date)||seen.has(key))return [];seen.add(key);
   return [{id:key,title:text(e.name),url,date,time:typeof e.timeFormatted==='string'?text(e.timeFormatted):undefined,location:typeof e.location==='string'?text(e.location):undefined,category:typeof e.categoryName==='string'?text(e.categoryName):undefined}];
  }).sort((a,b)=>(a.date!+a.time).localeCompare(b.date!+b.time));
 }
 if(id==='openings'){
  const out:Item[]=[];let month='';const seen=new Set<string>();
  const blocks=html.matchAll(/<h[2-3][^>]*>([\s\S]*?)<\/h[2-3]>|<li\b[^>]*class="[^"]*places-place[^\"]*"[^>]*>([\s\S]*?)<\/li>/gi);
  for(const b of blocks){if(b[1]){const h=text(b[1]);if(/Neueröffnungen? im /.test(h))month=h.replace(/^Neueröffnungen? im /,'');continue;}
   const block=b[2];const links=[...block.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)];const titleLink=links.find(x=>{const t=text(x[2]);return t&&t!=='Mehr Details';});
   if(!titleLink)continue;const url=safeUrl(attr(titleLink[1],'href'),'https://www.augsburg-city.de');if(!url||seen.has(url))continue;seen.add(url);
   const imageTag=block.match(/<img\b([^>]*)>/i)?.[1]||'';const image=attr(imageTag,'data-lz-original-src');
   out.push({id:url,title:text(titleLink[2]),url,month,category:'Neueröffnung',image:image.startsWith('https://media2.augsburg-city.de/')?image:undefined});
  }return out;
 }
 if(id==='muehle'){
  const out:Item[]=[];let year='';
  for(const b of html.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>|<article\b([^>]*)>([\s\S]*?)<\/article>/gi)){
   if(b[1]){year=text(b[1]).match(/\b(20\d{2})\b/)?.[1]||year;continue;}const block=b[3];const title=block.match(/<h3\b[^>]*>([\s\S]*?)<\/h3>/i)?.[1];const a=block.match(/<a\b([^>]*)>/i)?.[1]||'';const date=block.match(/class="card-date[^\"]*"[^>]*>\s*(\d{1,2})\.(\d{1,2})\./i);const url=safeUrl(attr(a,'href'),'https://www.kresslesmuehle.de');if(!title||!date||!year||!url)continue;
   const img=block.match(/<img\b([^>]*)>/i)?.[1]||'';const rawImage=attr(img,'src');let image:string|undefined;try{const u=new URL(rawImage,'https://www.kresslesmuehle.de');if(rawImage&&u.protocol==='https:'&&['www.kresslesmuehle.de','cdn.reservix.com'].includes(u.hostname))image=u.href;}catch{}
   out.push({image,id:attr(b[2],'id')||url,title:text(title),url,date:`${year}-${date[2].padStart(2,'0')}-${date[1].padStart(2,'0')}`,category:attr(b[2],'data-genre-slug').replaceAll('-',' '),location:'Kresslesmühle'});
  }return out;
 }
 throw Error('Unbekannte Quelle.');
}
const memory=new Map<string,Overview>();const inflight=new Map<string,Promise<Overview>>();
const FRESH=15*60*1000;
export async function loadSource(source:typeof sources[number]):Promise<Overview>{
 const previous=memory.get(source.id);if(previous&&!(source.id==='muehle'&&previous.imageSchema!==1)&&Date.now()-Date.parse(previous.attemptedAt)<FRESH)return previous;
 if(inflight.has(source.id))return inflight.get(source.id)!;
 const job=refresh(source);inflight.set(source.id,job);try{return await job;}finally{inflight.delete(source.id);}
}
async function refresh(source:typeof sources[number]):Promise<Overview>{
 const cache=sourceCache();
 const key=source.id;let previous=memory.get(source.id);
 try {const saved=await cache?.get(key);if(saved&&typeof saved==='object'&&'attemptedAt' in saved)previous=saved as Overview;}catch{}
 if(previous&&!(source.id==='muehle'&&previous.imageSchema!==1)&&Date.now()-Date.parse(previous.attemptedAt)<FRESH){memory.set(source.id,previous);return previous;}
 const attemptedAt=new Date().toISOString();let result:Overview;
 try{
  const response=await fetch(source.url,{cache:'no-store',signal:AbortSignal.timeout(14000),headers:{Accept:'text/html'}});
  if(!response.ok)throw Error(`Abruf nicht möglich (HTTP ${response.status}).`);
  if(new URL(response.url).hostname!==new URL(source.url).hostname)throw Error('Unerwartete Weiterleitung.');
  const html=await response.text();if(html.length>5000000)throw Error('Quellseite zu groß.');
  const items=parseSource(source.id,html);if(!items.length)throw Error('Keine Einträge erkannt. Das Seitenformat kann sich geändert haben.');
  result={...source,...(source.id==='muehle'?{imageSchema:1}:{}),items,status:'ok',attemptedAt,checkedAt:new Date().toISOString()};
 }catch(e){result={...source,...(source.id==='muehle'?{imageSchema:1}:{}),items:previous?.items||[],status:previous?.checkedAt?'stale':'error',checkedAt:previous?.checkedAt||null,attemptedAt,error:e instanceof Error&&/HTTP |Quell|Format|format|Einträge|Weiterleitung|Veranstaltungs/.test(e.message)?e.message:'Die Verbindung zur Originalquelle ist aktuell fehlgeschlagen.'};}
 memory.set(source.id,result);try{await cache?.set(key,result,{ttl:604800,name:'source-overview'});}catch{}
 return result;
}
