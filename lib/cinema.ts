import {getAnimeCheck,type AnimeCheck} from './media-tags.ts';
import {passesCinemaRating,passesProductionCountry} from './cinema-display.ts';
import {readImdbRating} from './imdb-rating.ts';
import {load} from 'cheerio';
import {sourceCache} from './source-cache.ts';
export const CINEMAS=['Liliom','CinemaxX','CineStar','Thalia'] as const;
export type CinemaName=typeof CINEMAS[number];
export type Showtime={cinema:CinemaName;time:string;version?:string};
export type CinemaFilm={id:string;title:string;detailUrl:string;poster?:string;genre?:string;minutes?:number;shows:Showtime[]};
export type Program={date:string;sourceUrl:string;films:CinemaFilm[];status:'ok'|'stale'|'error';checkedAt:string|null;attemptedAt:string;error?:string};
export type FilmDetails={id:string;title:string;year?:number;isAnime?:boolean;animeCheck?:AnimeCheck;productionCountries?:string[];trailer?:string;trailerSource?:string;trailerCheckedAt?:string;rating?:number;votes?:number;ratingSource?:'IMDb'|'Moviepilot';imdbId?:string;imdbStatus?:'ok'|'missing'|'error'|'not_configured';ratingUrl?:string;ratingCheckedAt?:string;ratingStatus:'ok'|'missing'|'error';trailerStatus:'ok'|'missing'|'error';checkedAt:string|null;attemptedAt:string;errors:string[]};
const KZ='https://www.kino-zeit.de';
const MP='https://www.moviepilot.de';
const memory=new Map<string,{value:unknown;until:number}>();
const inFlight=new Map<string,Promise<unknown>>();
export function berlinDate(){return new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin'}).format(new Date());}
export function validDate(date:string){const d=new Date(date+'T12:00:00Z');return /^\d{4}-\d{2}-\d{2}$/.test(date)&&!isNaN(+d)&&d.toISOString().slice(0,10)===date;}
export function allowedDate(date:string){if(!validDate(date))return false;const delta=(Date.parse(date+'T12:00:00Z')-Date.parse(berlinDate()+'T12:00:00Z'))/86400000;return delta>=0&&delta<=6;}
export function normalize(s:string){return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/ß/g,'ss').replace(/[^a-z0-9]/g,'');}
function urlOn(value:string|undefined,origin:string){if(!value)return undefined;try{const u=new URL(value,origin);return u.origin===origin?u.href:undefined;}catch{return undefined;}}
export async function html(url:string):Promise<{html:string;url:string}>{
 let current=new URL(url);
 for(let i=0;i<4;i++){
  if(![KZ,MP].includes(current.origin))throw Error('Unerwarteter Quellenhost.');
  const r=await fetch(current,{cache:'no-store',redirect:'manual',signal:AbortSignal.timeout(10000),headers:{Accept:'text/html'}});
  if([301,302,303,307,308].includes(r.status)){const target=r.headers.get('location');if(!target)throw Error('Weiterleitung ohne Ziel.');current=new URL(target,current);continue;}
  if(!r.ok)throw Error(`Quellenabruf fehlgeschlagen (HTTP ${r.status}).`);
  const body=await r.text();if(body.length>3000000)throw Error('Quellseite zu groß.');
  const $=load(body);const refresh=$('meta[http-equiv="refresh"]').attr('content');const target=refresh?.match(/url\s*=\s*['"]?([^'"]+)/i)?.[1];
  if(target){current=new URL(target,current);continue;}
  return {html:body,url:current.href};
 }throw Error('Zu viele Weiterleitungen.');
}
export function parseProgram(body:string,date:string):CinemaFilm[]{
 const $=load(body);const parts=date.split('-');const expected=`${parts[2]}.${parts[1]}.${parts[0]}`;
 if(!$('h1').text().includes(expected))throw Error('Das Datum der Quelle passt nicht zum gewählten Tag.');
 const byId=new Map<string,CinemaFilm>();
 $('td.synopsis').each((_,cell)=>{
  const td=$(cell),a=td.find('h2 a').first(),detailUrl=urlOn(a.attr('href'),KZ),title=a.text().trim();
  const id=detailUrl?.match(/\/node\/(\d+)$/)?.[1];if(!id||!title||!detailUrl)return;
  const outer=td.closest('tr');const info=outer.children('td.info').text();
  const posterCandidate=outer.find('img[data-src]').first().attr('data-src')||outer.find('img').first().attr('src');
  const poster=urlOn(posterCandidate,KZ);
  const entry=byId.get(id)||{id,title,detailUrl,poster,genre:info.match(/Genre:\s*([^\n]+)/)?.[1]?.split('Länge:')[0].trim(),minutes:Number(info.match(/Länge:\s*(\d+)/)?.[1])||undefined,shows:[]};
  td.find('tr.kino-mit-startzeiten').each((_,r)=>{
   const row=$(r),name=row.find('a.cinema').text();const cinema=CINEMAS.find(c=>normalize(name).includes(normalize(c)));if(!cinema)return;
   row.find('span.startzeit').each((_,t)=>{const time=$(t).text().trim();if(!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time))return;
    const version=$(t).attr('title')||undefined;if(!entry.shows.some(s=>s.cinema===cinema&&s.time===time&&s.version===version))entry.shows.push({cinema,time,version});
   });
  });
  if(entry.shows.length)byId.set(id,entry);
 });
 const films=[...byId.values()].sort((a,b)=>a.title.localeCompare(b.title,'de'));
 if(!films.length&&!/keine (?:Vorstellungen|Filme)|keine.*gefunden/i.test($('main').text()))throw Error('Keine auswertbaren Spielzeiten im Quellformat.');
 return films;
}
async function cacheRead<T>(key:string):Promise<T|undefined>{const local=memory.get(key);if(local&&local.until>Date.now())return local.value as T;try{return await sourceCache()?.get('cinema:v1:'+key) as T|undefined;}catch{return undefined;}}
async function cacheWrite(key:string,value:unknown,seconds:number){memory.set(key,{value,until:Date.now()+seconds*1000});try{await sourceCache()?.set('cinema:v1:'+key,value,{ttl:seconds,name:'cinema-data'});}catch{}}
async function once<T>(key:string,work:()=>Promise<T>):Promise<T>{const running=inFlight.get(key);if(running)return running as Promise<T>;const p=work();inFlight.set(key,p);try{return await p;}finally{inFlight.delete(key);}}
export async function getProgram(date:string):Promise<Program>{return once('program:'+date,async()=>{
 const key='program:'+date,previous=await cacheRead<Program>(key);if(previous&&Date.now()-Date.parse(previous.attemptedAt)<900000)return previous;
 const sourceUrl=`${KZ}/kinoprogramm/ort/Augsburg/tag/${date.split('-').reverse().join('-')}`;const attemptedAt=new Date().toISOString();let result:Program;
 try{const page=await html(sourceUrl);result={date,sourceUrl,films:parseProgram(page.html,date),status:'ok',attemptedAt,checkedAt:new Date().toISOString()};}
 catch(e){result={date,sourceUrl,films:previous?.films||[],status:previous?.checkedAt?'stale':'error',attemptedAt,checkedAt:previous?.checkedAt||null,error:e instanceof Error?e.message:'Abruf fehlgeschlagen.'};}
 await cacheWrite(key,result,604800);return result;
});}
export function parseKinoDetails(body:string){
 const $=load(body);const title=$('h1').first().text().trim();const canonical=$('link[rel=canonical]').attr('href');
 const year=Number((canonical||'').match(/-(\d{4})\/?$/)?.[1]||title.match(/\((\d{4})\)/)?.[1])||undefined;
 const videos=$('video source[src], video[src], a[href$=".mp4"]').map((_,e)=>$(e).attr('src')||$(e).attr('href')||'').get().filter(u=>{try{const x=new URL(u);return x.protocol==='https:'&&['s3.kino-zeit.de','www.kino-zeit.de'].includes(x.hostname)&&x.pathname.endsWith('.mp4');}catch{return false;}});
 const trailer=videos.find(v=>/trailer.*(?:deutsch|german)|(?:deutsch|german).*trailer/i.test(v)&&!/teaser/i.test(v))||videos.find(v=>/trailer/i.test(v)&&!/teaser/i.test(v))||videos.find(v=>/trailer/i.test(v));
 const imdbId=body.match(/imdb\.com\/title\/(tt\d+)/)?.[1];
 const productionCountries=$('.field--name-field-produktionsland .field--item').map((_,e)=>$(e).text().trim()).get().filter(Boolean);
 return {title,year,productionCountries,trailer,canonical:urlOn(canonical,KZ),imdbId};
}
export function parseMoviepilot(body:string){
 const $=load(body);let movie:Record<string,unknown>|undefined;
 try{const data=JSON.parse($('#__NEXT_DATA__').text());const walk=(obj:unknown,depth:number):void=>{if(!obj||typeof obj!=='object'||depth>12||movie)return;const rec=obj as Record<string,unknown>;if(typeof rec.title==='string'&&'imdbId' in rec&&('year' in rec||'productionYear' in rec)){movie=rec;return;}for(const value of Object.values(rec))walk(value,depth+1);};walk(data,0);}catch{}
 const title=$('h1[itemprop="name"]').first().text().trim()||$('h1').first().text().trim();const aggregate=$('[itemprop="aggregateRating"]').first();const rating=Number(aggregate.find('[itemprop="ratingValue"]').attr('content'));const votes=Number(aggregate.find('[itemprop="ratingCount"]').attr('content'));
 const year=Number(movie?.year||movie?.productionYear)||undefined;
 return {title,year,imdbId:movie?.imdbId as string|undefined,rating:Number.isFinite(rating)&&rating>0&&rating<=10?rating:undefined,votes:Number.isFinite(votes)&&votes>0?votes:undefined};
}
export function sameMovie(expected:{title:string;year?:number;imdbId?:string},actual:{title:string;year?:number;imdbId?:string}){
 if(expected.imdbId&&actual.imdbId)return expected.imdbId===actual.imdbId;
 return normalize(expected.title)===normalize(actual.title)&&!!expected.year&&expected.year===actual.year;
}
export async function getFilmDetails(film:CinemaFilm):Promise<FilmDetails>{return once('film:'+film.id,async()=>{
 const key='film:v5:anime:'+(process.env.OMDB_API_KEY?.trim()?'imdb:':'moviepilot:')+film.id,previous=await cacheRead<FilmDetails>(key);const ttl=previous?.ratingStatus==='ok'?86400000:21600000;if(previous&&Date.now()-Date.parse(previous.attemptedAt)<ttl)return previous;
 const result:FilmDetails={id:film.id,title:film.title,checkedAt:previous?.checkedAt||null,attemptedAt:new Date().toISOString(),ratingStatus:'missing',trailerStatus:'missing',errors:[]};
 try{
  const page=await html(film.detailUrl),detail=parseKinoDetails(page.html);result.checkedAt=new Date().toISOString();result.year=detail.year;result.productionCountries=detail.productionCountries;result.imdbId=detail.imdbId;result.trailer=detail.trailer;result.trailerSource=page.url;result.trailerStatus=detail.trailer?'ok':'missing';if(detail.trailer)result.trailerCheckedAt=result.checkedAt;
  const imdb=await readImdbRating(detail.imdbId);result.imdbStatus=imdb.status;
  if(imdb.status==='ok'){result.rating=imdb.rating;result.votes=imdb.votes;result.ratingUrl=imdb.url;result.ratingCheckedAt=imdb.checkedAt;result.ratingSource='IMDb';result.ratingStatus='ok';}
  if(imdb.status==='error')result.errors.push('IMDb-Bewertung über OMDb aktuell nicht abrufbar.');
  if(imdb.status!=='ok'){
  const slug=new URL(page.url).pathname.split('/').filter(Boolean).at(-1)?.replace(/-\d{4}$/,'');
  try{
   let mpUrl:string|undefined;
   try{const search=await html(MP+'/api/search_module?q='+encodeURIComponent(film.title)+'&search_type=movie&page=1');const data=JSON.parse(search.html) as {items?:Array<{item_class?:string;title?:string;path?:string;meta?:string}>};
    const candidates=(data.items||[]).filter(v=>v.item_class==='Movie'&&normalize(v.title||'')===normalize(film.title)&&detail.year&&new RegExp('\\b'+detail.year+'\\b').test(v.meta||'')&&/^\/movies\/[^/?#]+$/.test(v.path||''));
    if(candidates.length===1)mpUrl=urlOn(candidates[0].path,MP);
    else if(candidates.length>1)result.errors.push('Mehrere gleichnamige Moviepilot-Filme im selben Jahr.');
   }catch{result.errors.push('Moviepilot-Suche aktuell nicht abrufbar.');}
   if(!mpUrl&&slug&&!result.errors.some(e=>e.startsWith('Mehrere')))mpUrl=MP+'/movies/'+slug;
   if(mpUrl){const mp=await html(mpUrl),rating=parseMoviepilot(mp.html);const matches=sameMovie({title:film.title,year:detail.year,imdbId:detail.imdbId},rating);
    if(matches){result.rating=rating.rating;result.votes=rating.votes;result.ratingSource='Moviepilot';result.ratingUrl=mp.url;result.ratingCheckedAt=new Date().toISOString();result.ratingStatus=rating.rating?'ok':'missing';}
    else result.errors.push('Moviepilot-Film konnte nicht eindeutig zugeordnet werden.');
   }
  }catch{result.ratingStatus='error';result.errors.push('Moviepilot-Bewertung aktuell nicht abrufbar.');}
  }
 }catch{result.trailerStatus='error';result.errors.push('Filmdetails von kino-zeit.de aktuell nicht abrufbar.');}
 // An unsuccessful refresh may keep previous facts, but never changes their timestamps.
 if(!result.rating&&previous?.rating){result.rating=previous.rating;result.votes=previous.votes;result.ratingUrl=previous.ratingUrl;result.ratingSource=previous.ratingSource;result.ratingCheckedAt=previous.ratingCheckedAt;}
 if(!result.trailer&&previous?.trailer){result.trailer=previous.trailer;result.trailerSource=previous.trailerSource;result.trailerCheckedAt=previous.trailerCheckedAt;result.errors.push('Trailer aus dem vorherigen Abruf.');}
 if(passesCinemaRating(result.rating,result.ratingSource)&&passesProductionCountry(result.productionCountries)){
  result.animeCheck=await getAnimeCheck({imdbId:result.imdbId,type:'movie',year:result.year});result.isAnime=result.animeCheck.isAnime;
 }
 await cacheWrite(key,result,604800);return result;
});}
