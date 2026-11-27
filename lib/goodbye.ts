import {load} from 'cheerio';
import {sourceCache} from './source-cache.ts';
export const GOODBYE_SOURCE='https://plus.rtl.de/goodbye-deutschland-die-auswanderer-p_9624';
const PATH='/goodbye-deutschland-die-auswanderer-p_9624/video/';
export type Episode={id:string;title:string;number:number;url:string;listedAt:string;detailDate?:string;label:'Neu'|'Wiederholung'|'Datum ungeklärt';detailCheckedAt:string|null;detailAttemptedAt:string;error?:string};
export type GoodbyeOverview={listingVersion?:2;from:string;to:string;episodes:Episode[];status:'ok'|'partial'|'stale'|'error';checkedAt:string|null;attemptedAt:string;error?:string};
type Candidate=Pick<Episode,'id'|'title'|'number'|'url'|'listedAt'>;
export function dateValue(value:string){
 const m=value.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);const iso=m?`${m[3]}-${m[2]}-${m[1]}`:value;
 return /^\d{4}-\d{2}-\d{2}$/.test(iso)&&Number.isFinite(Date.parse(iso+'T12:00:00Z'))&&new Date(iso+'T12:00:00Z').toISOString().slice(0,10)===iso?iso:undefined;
}
export function goodbyeWindow(now=new Date()){
 const to=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin'}).format(now);
 return {to,from:new Date(Date.parse(to+'T12:00:00Z')-13*86400000).toISOString().slice(0,10)};
}
export function episodeLabel(listed:string,detail?:string):Episode['label']{
 if(!detail||detail>listed)return 'Datum ungeklärt';
 return Date.parse(listed)-Date.parse(detail)>=14*86400000?'Wiederholung':'Neu';
}
export function parseGoodbyeList(html:string):Candidate[]{
 const $=load(html),byId=new Map<string,Candidate>();
 $('a[href]').each((_,e)=>{
  let u:URL;try{u=new URL($(e).attr('href')!,GOODBYE_SOURCE);}catch{return;}
  if(u.origin!=='https://plus.rtl.de'||!u.pathname.startsWith(PATH))return;
  const id=u.pathname.match(/-c_(\d+)$/)?.[1],text=$(e).text().replace(/\s+/g,' ').trim();
  const m=text.match(/(\d{2}\.\d{2}\.\d{4})\s*•.*?\bFolge\s+(\d+)\s*•\s*(.+)$/);
  if(!id||!m)return;const listedAt=dateValue(m[1]);if(!listedAt)return;
  const candidate={id:'rtl:'+id,title:m[3].trim(),number:Number(m[2]),url:u.origin+u.pathname,listedAt};
  byId.set(candidate.id+'/'+candidate.listedAt,candidate);
 });
 if(!byId.size)throw Error('RTL+-Folgenübersicht enthält keine auswertbaren Folgen.');
 return [...byId.values()];
}
export function parseGoodbyeDetail(html:string,episode:Candidate):string|undefined{
 const $=load(html),canonical=$('link[rel="canonical"]').attr('href');
 if(canonical&&canonical!==episode.url)throw Error('RTL+-Detailseite gehört zu einer anderen Folge.');
 const match=$('title').text().match(/Folge\s+(\d+)\s+vom\s+(\d{2}\.\d{2}\.\d{4})/);
 if(!match||Number(match[1])!==episode.number)return undefined;
 return dateValue(match[2]);
}
async function requestPage(url:string){
 let next=url;
 for(let i=0;i<4;i++){
  const u=new URL(next);if(u.origin!=='https://plus.rtl.de')throw Error('RTL+-Weiterleitung verlässt die Originalquelle.');
  const r=await fetch(u,{redirect:'manual',cache:'no-store',signal:AbortSignal.timeout(15000),headers:{Accept:'text/html'}});
  if([301,302,303,307,308].includes(r.status)){const location=r.headers.get('location');if(!location)throw Error('RTL+-Weiterleitung ohne Ziel.');next=new URL(location,u).href;continue;}
  if(!r.ok)throw Error(`RTL+-Abruf fehlgeschlagen (HTTP ${r.status}).`);
  const body=await r.text();if(body.length>5000000)throw Error('RTL+-Seite zu groß.');return body;
 }
 throw Error('Zu viele RTL+-Weiterleitungen.');
}
export type GoodbyeDeps={now?:Date;request?:(url:string)=>Promise<string>;previous?:GoodbyeOverview};
export async function collectGoodbye(deps:GoodbyeDeps={}):Promise<GoodbyeOverview>{
 const now=deps.now||new Date(),window=goodbyeWindow(now),attemptedAt=now.toISOString(),request=deps.request||requestPage;
 try{
  const all=parseGoodbyeList(await request(GOODBYE_SOURCE));
  const seen=new Set<string>();
  const candidates=all.filter(e=>e.listedAt>=window.from).sort((a,b)=>b.listedAt.localeCompare(a.listedAt)).filter(e=>{if(seen.has(e.id))return false;seen.add(e.id);return true;});
  const episodes:Episode[]=[];
  // Small fixed concurrency and only detail pages for the fourteen-day lookback plus already listed future episodes.
  for(let i=0;i<candidates.length;i+=3)episodes.push(...await Promise.all(candidates.slice(i,i+3).map(async c=>{
   const old=deps.previous?.episodes.find(e=>e.id===c.id&&e.listedAt===c.listedAt);
   if(old?.detailDate&&old.detailCheckedAt&&+now-Date.parse(old.detailCheckedAt)<86400000)return {...c,detailDate:old.detailDate,label:episodeLabel(c.listedAt,old.detailDate),detailCheckedAt:old.detailCheckedAt,detailAttemptedAt:old.detailAttemptedAt};
   try{const detailDate=parseGoodbyeDetail(await request(c.url),c);return {...c,detailDate,label:episodeLabel(c.listedAt,detailDate),detailCheckedAt:attemptedAt,detailAttemptedAt:attemptedAt,...(!detailDate?{error:'Kein nachvollziehbares Datum auf der RTL+-Detailseite.'}:{})};}
   catch(e){return {...c,detailDate:old?.detailDate,label:episodeLabel(c.listedAt,old?.detailDate),detailCheckedAt:old?.detailCheckedAt||null,detailAttemptedAt:attemptedAt,error:e instanceof Error?e.message:'RTL+-Detailabruf fehlgeschlagen.'};}
  })));
  // The public HTML can show only the selected month; never claim full coverage across a missing month.
  const missingMonth=window.from.slice(0,7)!==window.to.slice(0,7)&&!all.some(e=>e.listedAt.slice(0,7)===window.from.slice(0,7));
  const partial=missingMonth||episodes.some(e=>e.error);
  return {...window,listingVersion:2,episodes,status:partial?'partial':'ok',checkedAt:attemptedAt,attemptedAt,...(missingMonth?{error:'RTL+ liefert in der öffentlichen Übersicht derzeit nur den ausgewählten Monat. Der Vormonat im 14-Tage-Fenster ist nicht vollständig belegt.'}:{})};
 }catch(e){return {...window,listingVersion:2,episodes:(deps.previous?.episodes||[]).filter(e=>e.listedAt>=window.from),status:deps.previous?.checkedAt?'stale':'error',checkedAt:deps.previous?.checkedAt||null,attemptedAt,error:e instanceof Error?e.message:'RTL+-Abruf fehlgeschlagen.'};}
}
let memory:GoodbyeOverview|undefined,running:Promise<GoodbyeOverview>|undefined;
export async function getGoodbye(){
 if(running)return running;
 running=(async()=>{
  const cache=sourceCache();let previous=memory;
  if(!previous)try{previous=await cache?.get('goodbye:v1') as GoodbyeOverview|undefined;}catch{}
  if(previous?.listingVersion===2&&Date.now()-Date.parse(previous.attemptedAt)<(previous.status==='ok'?3600000:900000)&&previous.to===goodbyeWindow().to)return previous;
  const result=await collectGoodbye({previous});memory=result;
  try{await cache?.set('goodbye:v1',result,{ttl:604800,name:'goodbye-episodes'});}catch{}
  return result;
 })();try{return await running;}finally{running=undefined;}
}
