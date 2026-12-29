import {primeVideoUrl} from './prime-video-url.ts';
import type {AnimeCheck} from './media-tags.ts';
import {sourceCache} from './source-cache.ts';
import {html,parseMoviepilot,sameMovie} from './cinema.ts';
import {readImdbRating} from './imdb-rating.ts';
import {newestStreamingFirst} from './streaming-display.ts';
export const NETFLIX_SOURCE='https://www.justwatch.com/de/Anbieter/netflix/Neu';
export type StreamingProvider='netflix'|'disney'|'prime';
export const STREAMING_PROVIDERS={netflix:{label:'Netflix',code:'nfx',source:NETFLIX_SOURCE},disney:{label:'Disney+',code:'dnp',source:'https://www.justwatch.com/de/Anbieter/disney-plus/Neu'},prime:{label:'Prime Video',code:'amp',source:'https://www.justwatch.com/de/Anbieter/amazon-prime-video/Neu'}} as const;
export function streamingProvider(value:string|null):StreamingProvider|undefined{return value===null||value==='netflix'?'netflix':value==='disney'||value==='prime'?value:undefined;}
export type StreamingTitle={id:string;title:string;type:'movie'|'series';isAnime?:boolean;animeCheck?:AnimeCheck;year?:number;productionCountries?:string[];poster?:string;url:string;netflixUrl?:string;watchUrl?:string;provider?:StreamingProvider;addedAt:string;season?:number;newEpisodes?:number;imdbId?:string;rating?:number;votes?:number;ratingSource?:'IMDb'|'Moviepilot';ratingUrl?:string;ratingCheckedAt?:string};
export type StreamingDay={date:string;titles:StreamingTitle[];total:number|null;received:number;status:'ok'|'partial'|'stale'|'error';checkedAt:string|null;attemptedAt:string;error?:string;retryAt?:string;fetchVersion?:number};
export type StreamingOverview={provider?:StreamingProvider;from:string;to:string;sourceUrl:string;titles:StreamingTitle[];days:StreamingDay[];status:'ok'|'partial'|'error';checkedAt:string|null;attemptedAt:string;total:number;received:number};
type Content={title?:string;fullPath?:string;originalReleaseYear?:number;productionCountries?:string[];posterUrl?:string;externalIds?:{imdbId?:string};scoring?:{imdbScore?:number;imdbVotes?:number};seasonNumber?:number};
type Node={__typename?:string;id?:string;content?:Content;show?:{id?:string;content?:Content}};
type Edge={cursor?:string;newOffer?:{standardWebURL?:string;dateCreated?:string;country?:string;package?:{shortName?:string};newElementCount?:number};node?:Node};
export type Connection={totalCount?:number;edges?:Edge[];pageInfo?:{hasNextPage?:boolean;endCursor?:string}};
type GraphResponse={data?:Record<string,Connection|null>;errors?:Array<{message?:string;path?:Array<string|number>}>};
const info='title fullPath originalReleaseYear productionCountries posterUrl scoring{imdbScore imdbVotes} externalIds{imdbId}';
export function netflixQuery(dates:string[],after?:string,provider:StreamingProvider='netflix'){return `query NetflixNew { ${dates.map((date,i)=>`d${i}:newTitles(country:DE,date:${JSON.stringify(date)},filter:{packages:["${STREAMING_PROVIDERS[provider].code}"]},first:100,${after?`after:${JSON.stringify(after)},`:''}pageType:NEW){totalCount pageInfo{hasNextPage endCursor} edges{cursor newOffer(platform:WEB){standardWebURL dateCreated newElementCount country package{shortName}} node{__typename ...on Movie{id content(country:DE,language:de){${info}}} ...on Season{id content(country:DE,language:de){title fullPath seasonNumber} show{id content(country:DE,language:de){${info}}}}}}}`).join('\n')} }`;}
async function requestGraph(query:string):Promise<GraphResponse>{const r=await fetch('https://apis.justwatch.com/graphql',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({query}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error(`JustWatch-Abruf fehlgeschlagen (HTTP ${r.status}).`);const body=await r.text();if(body.length>4000000)throw Error('JustWatch-Antwort ist zu groß.');return JSON.parse(body);}
function graphError(response:GraphResponse,alias:string){
 const error=response.errors?.find(e=>!e.path?.length||e.path[0]===alias);
 return error?.message?'JustWatch: '+error.message.slice(0,300):undefined;
}
function safeUrl(raw:string|undefined,origin:string,path:RegExp){if(!raw)return undefined;try{const u=new URL(raw,origin);return u.origin===origin&&path.test(u.pathname)?u.href:undefined;}catch{return undefined;}}
export function netflixDates(now=new Date()){const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin'}).format(now);return Array.from({length:14},(_,i)=>new Date(Date.parse(today+'T12:00:00Z')-i*86400000).toISOString().slice(0,10));}
export function parseNetflixDay(connection:Connection,date:string,checkedAt:string,provider:StreamingProvider='netflix'):StreamingTitle[]{
 if(!Array.isArray(connection.edges)||!Number.isInteger(connection.totalCount)||connection.totalCount! < 0||typeof connection.pageInfo?.hasNextPage!=='boolean')throw Error('JustWatch-Datenformat nicht auswertbar.');
 return connection.edges.map((edge):StreamingTitle|undefined=>{const n=edge.node,o=edge.newOffer,series=n?.__typename==='Season';const c=series?n?.show?.content:n?.content;
 const id=series?n?.show?.id:n?.id,url=safeUrl(c?.fullPath,'https://www.justwatch.com',/^\/de\/(Film|Serie)\//),watchUrl=provider==='prime'?primeVideoUrl(o?.standardWebURL):provider==='netflix'?safeUrl(o?.standardWebURL,'https://www.netflix.com',/^\/(?:[a-z]{2}(?:-[A-Z]{2})?\/)?(?:title|watch)\/\d+\/?$/):safeUrl(o?.standardWebURL,'https://www.disneyplus.com',/^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?(?:browse|video|movies|series)\//);
 if(!['Movie','Season'].includes(n?.__typename||'')||!id||!/^t[ms]\d+$/.test(id)||!c?.title||!url||!watchUrl||o?.country!=='DE'||o.package?.shortName!==STREAMING_PROVIDERS[provider].code||o.dateCreated!==date)return undefined;
 const imdbId=/^tt\d+$/.test(c.externalIds?.imdbId||'')?c.externalIds!.imdbId:undefined,score=c.scoring?.imdbScore,votes=c.scoring?.imdbVotes;
 const rating=typeof score==='number'&&score>0&&score<=10&&typeof votes==='number'&&votes>0?score:undefined;
 const posterPath=c.posterUrl?.replace('{profile}','s332').replace('{format}','jpg');
 return {id,title:c.title,type:series?'series' as const:'movie' as const,year:c.originalReleaseYear,productionCountries:Array.isArray(c.productionCountries)?c.productionCountries.filter(v=>typeof v==='string'&&/^[A-Z]{2}$/.test(v)):[],poster:safeUrl(posterPath,'https://images.justwatch.com',/^\/poster\//),url,watchUrl,provider,...(provider==='netflix'?{netflixUrl:watchUrl}:{}),addedAt:date,season:series?n?.content?.seasonNumber:undefined,newEpisodes:series?o.newElementCount:undefined,imdbId,rating,votes:rating===undefined?undefined:votes,ratingSource:rating===undefined?undefined:'IMDb' as const,ratingUrl:rating===undefined?undefined:imdbId?`https://www.imdb.com/title/${imdbId}/`:url,ratingCheckedAt:rating===undefined?undefined:checkedAt};}).filter((t):t is StreamingTitle=>t!==undefined);
}
const memory=new Map<string,unknown>(),running=new Map<string,Promise<unknown>>();
async function read<T>(key:string){if(memory.has(key))return memory.get(key) as T;try{return await sourceCache()?.get('streaming:v1:'+key) as T|undefined;}catch{return undefined;}}
async function write(key:string,value:unknown){memory.set(key,value);if(memory.size>256)memory.delete(memory.keys().next().value!);try{await sourceCache()?.set('streaming:v1:'+key,value,{ttl:604800,name:'netflix-data'});}catch{}}
async function once<T>(key:string,work:()=>Promise<T>):Promise<T>{if(running.has(key))return running.get(key) as Promise<T>;const p=work();running.set(key,p);try{return await p;}finally{running.delete(key);}}
type Dependencies={provider?:StreamingProvider;now?:Date;request?:(query:string)=>Promise<GraphResponse>;read?:(key:string)=>Promise<StreamingDay|undefined>;write?:(key:string,value:StreamingDay)=>Promise<void>};
export async function collectNetflixWeek(deps:Dependencies={}):Promise<StreamingOverview>{
 const provider=deps.provider||'netflix',dayKey=(date:string)=>provider==='netflix'?'day:country-v2:'+date:'day:'+provider+'-country-v1:'+date;
 const now=deps.now||new Date(),dates=netflixDates(now),stamp=now.toISOString(),get=deps.read||((key:string)=>read<StreamingDay>(key)),put=deps.write||write,request=deps.request||requestGraph;
 const previous=await Promise.all(dates.map(d=>get(dayKey(d))));const days:Array<StreamingDay|undefined>=[...previous];
 const pending=dates.map((date,i)=>({date,i})).filter(({i})=>{
  const old=previous[i];
  // Retry a rejected legacy bulk request once with the fixed protocol. Retain the
  // old records and timestamps until an actual successful source request replaces them.
  const legacyBatchFailure=old?.fetchVersion!==2&&old?.error==='JustWatch hat für diesen Tag keine auswertbaren Daten geliefert.';
  return !old||legacyBatchFailure||(+now>=Date.parse(old.retryAt||old.attemptedAt)&&+now-Date.parse(old.attemptedAt)>=(old.status==='ok'?3600000:900000));
 });
 const responses=new Map<string,{page?:Connection;error?:string}>();
 // JustWatch's complexity budget applies to the whole GraphQL operation. Each date
 // with the current fields costs roughly 44k; three dates leave a generous margin.
 for(let offset=0;offset<pending.length;offset+=3){
  const batch=pending.slice(offset,offset+3);
  try{
   const response=await request(netflixQuery(batch.map(d=>d.date),undefined,provider));
   for(const [alias,day] of batch.entries())responses.set(day.date,{page:response.data?.['d'+alias]||undefined,error:graphError(response,'d'+alias)});
  }catch(e){
   const error=e instanceof Error?e.message:'JustWatch aktuell nicht abrufbar.';
   for(const day of batch)responses.set(day.date,{error});
   // Respect a rate limit immediately; do not continue hammering other date batches.
   if(/HTTP 429/.test(error)){for(const day of pending.slice(offset+batch.length))responses.set(day.date,{error});break;}
  }
 }
 // Every date has its own result. A failed day never turns the week into a successful empty result.
 for(const {date,i} of pending){
  const old=previous[i];let result:StreamingDay;
  try{const fetched=responses.get(date);let page=fetched?.page;if(!page)throw Error(fetched?.error||'JustWatch hat für diesen Tag keine auswertbaren Daten geliefert.');
   let titles=parseNetflixDay(page,date,stamp,provider),received=page.edges!.length,total=page.totalCount!;const cursors=new Set<string>();let pages=1;
   while(page.pageInfo!.hasNextPage&&pages<3){const cursor=page.pageInfo!.endCursor;if(!cursor||cursors.has(cursor))throw Error('JustWatch-Nachladen liefert keinen neuen Cursor.');cursors.add(cursor);const next=await request(netflixQuery([date],cursor,provider));const more=next.data?.d0;if(!more)throw Error(graphError(next,'d0')||'JustWatch-Nachladen ist unvollständig.');if(more.totalCount!==total)throw Error('JustWatch-Gesamtzahl hat sich beim Nachladen geändert.');titles.push(...parseNetflixDay(more,date,stamp,provider));received+=more.edges!.length;page=more;pages++;}
   const complete=!page.pageInfo!.hasNextPage&&received===total&&titles.length===received;
   const checkedAt=deps.now?stamp:new Date().toISOString();for(const title of titles)if(title.rating!==undefined)title.ratingCheckedAt=checkedAt;
   result={date,fetchVersion:2,titles,total,received,status:complete?'ok':'partial',checkedAt,attemptedAt:stamp,...(!complete?{error:`${received} von ${total} Einträgen abgerufen, ${titles.length} mit vollständigen ${STREAMING_PROVIDERS[provider].label}-Angaben.`}:{})};
  }catch(e){result={date,fetchVersion:2,titles:old?.titles||[],total:old?.total??null,received:old?.received||0,status:old?.checkedAt?'stale':'error',checkedAt:old?.checkedAt||null,attemptedAt:stamp,error:e instanceof Error?e.message:'Abruf fehlgeschlagen.',...(/HTTP 429/.test(String(e))?{retryAt:new Date(+now+3600000).toISOString()}:{})};}
  days[i]=result;await put(dayKey(date),result);
 }
 const checked=days as StreamingDay[],byId=new Map<string,StreamingTitle>();
 // Latest addition wins; a series with several new episodes appears once, with its latest season/date.
 for(const day of checked)for(const title of day.titles){
  if(dates.includes(title.addedAt)&&(!byId.has(title.id)||title.addedAt>byId.get(title.id)!.addedAt))byId.set(title.id,title);
 }
 const successful=checked.filter(d=>d.checkedAt),allOk=checked.every(d=>d.status==='ok');
 return {from:dates[dates.length-1],to:dates[0],provider,sourceUrl:STREAMING_PROVIDERS[provider].source,titles:newestStreamingFirst([...byId.values()]),days:checked,status:allOk?'ok':successful.length?'partial':'error',checkedAt:successful.length?successful.map(d=>d.checkedAt!).sort()[0]:null,attemptedAt:checked.map(d=>d.attemptedAt).sort().at(-1)||stamp,total:checked.reduce((n,d)=>n+(d.total||0),0),received:checked.reduce((n,d)=>n+d.received,0)};
}
export function getStreamingWeek(provider:StreamingProvider='netflix'){return once('week:'+provider+':'+netflixDates()[0],()=>collectNetflixWeek({provider}));}
export function getNetflixWeek(){return getStreamingWeek('netflix');}
export type StreamingRating={rating?:number;votes?:number;ratingSource?:'IMDb'|'Moviepilot';ratingUrl?:string;checkedAt:string|null;attemptedAt:string;status:'ok'|'missing'|'error';error?:string};
export async function getStreamingRating(title:StreamingTitle):Promise<StreamingRating>{return once('rating:'+title.id,async()=>{
 const key='rating:'+title.id,previous=await read<StreamingRating>(key);if(previous&&Date.now()-Date.parse(previous.attemptedAt)<(previous.status==='ok'?86400000:21600000))return previous;
 const result:StreamingRating={checkedAt:null,attemptedAt:new Date().toISOString(),status:'missing'};
 const imdb=await readImdbRating(title.imdbId);
 if(imdb.status==='ok'){Object.assign(result,{rating:imdb.rating,votes:imdb.votes,ratingSource:'IMDb',ratingUrl:imdb.url,checkedAt:imdb.checkedAt,status:'ok'});}
 else try{
  if(!title.year)throw Error('Produktionsjahr für eindeutigen Bewertungsabgleich fehlt.');
  const response=await html('https://www.moviepilot.de/api/search_module?q='+encodeURIComponent(title.title)+'&search_type='+(title.type==='series'?'series':'movie')+'&page=1');
  const data=JSON.parse(response.html) as {items?:Array<{title?:string;path?:string;meta?:string}>};
  const candidates=(data.items||[]).filter(c=>c.title?.localeCompare(title.title,'de',{sensitivity:'base'})===0&&new RegExp('\\b'+title.year+'\\b').test(c.meta||'')&&/^\/(movies|serie)\/[^/?#]+$/.test(c.path||''));
  if(candidates.length===1){const url='https://www.moviepilot.de'+candidates[0].path,page=await html(url),rating=parseMoviepilot(page.html);result.checkedAt=new Date().toISOString();if(sameMovie({title:title.title,year:title.year,imdbId:title.imdbId},rating)&&rating.rating!==undefined)Object.assign(result,{rating:rating.rating,votes:rating.votes,ratingSource:'Moviepilot',ratingUrl:url,status:'ok'});}
 }catch{result.status='error';result.error='Ersatzbewertung aktuell nicht abrufbar.';}
 if(result.status!=='ok'&&previous?.rating!==undefined){Object.assign(result,{rating:previous.rating,votes:previous.votes,ratingSource:previous.ratingSource,ratingUrl:previous.ratingUrl,checkedAt:previous.checkedAt});result.status='error';}
 await write(key,result);return result;
});}
