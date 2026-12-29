import type {CinemaFilm,Program} from './cinema.ts';
import type {StreamingTitle} from './streaming.ts';

export const WATCHLIST_KEY='freizeitblick:media-watchlist:v1';
export type MediaRating={value:number;source:'IMDb'|'Moviepilot';url?:string;votes?:number};
export type MediaTrailer={kind:'youtube';id:string;label?:string}|{kind:'mp4';url:string};
export type WatchlistMetadata={rating?:MediaRating;trailer?:MediaTrailer;year?:number};
export const providerNames={netflix:'Netflix',disney:'Disney+',prime:'Prime Video',magenta:'MagentaTV',other:'Weitere Dienste',rtl:'RTL+'} as const;
type SavedTitle=WatchlistMetadata&{
 key:string;
 id:string;
 title:string;
 type:'movie'|'series';
 url:string;
 poster?:string;
 description?:string;
};
export type WatchlistEntry=SavedTitle&(
 |{source:'cinema';type:'movie'}
 |{source:'streaming';provider:keyof typeof providerNames}
);

export function cinemaBookmark(film:CinemaFilm):WatchlistEntry{
 return {key:'cinema:'+film.id,id:film.id,title:film.title,type:'movie',source:'cinema',url:film.detailUrl,poster:film.poster};
}

export function streamingBookmark(title:StreamingTitle):WatchlistEntry{
 const provider=title.provider??'netflix';
 return {
  key:'streaming:'+provider+':'+title.type+':'+title.id,
  id:title.id,title:title.title,type:title.type,source:'streaming',provider,
  url:title.watchUrl||title.netflixUrl||title.url,poster:title.poster,
 };
}

function https(value:unknown):value is string{
 if(typeof value!=='string')return false;
 try{return new URL(value).protocol==='https:';}catch{return false;}
}

export function mediaRating(value:unknown,source:unknown,url?:unknown,votes?:unknown):MediaRating|undefined{
 if(typeof value!=='number'||!Number.isFinite(value)||value<=0||value>10||(source!=='IMDb'&&source!=='Moviepilot'))return;
 return {value,source,...(https(url)?{url}:{}),...(Number.isSafeInteger(votes)&&Number(votes)>0?{votes:Number(votes)}:{})};
}

export function cinemaTrailer(url:unknown):MediaTrailer|undefined{
 if(!https(url))return;
 const video=new URL(url);
 if(['s3.kino-zeit.de','www.kino-zeit.de'].includes(video.hostname)&&video.pathname.endsWith('.mp4'))return {kind:'mp4',url};
}

export function youtubeTrailer(id:unknown,label?:unknown):MediaTrailer|undefined{
 if(typeof id==='string'&&/^[A-Za-z0-9_-]{11}$/.test(id))return {kind:'youtube',id,...(typeof label==='string'?{label}:{})};
}

export function readWatchlist(raw:string|null):WatchlistEntry[]{
 if(!raw)return [];
 const entries:unknown=JSON.parse(raw);
 if(!Array.isArray(entries))return [];
 return entries.filter((item):item is WatchlistEntry=>{
  if(!item||typeof item.key!=='string'||typeof item.id!=='string'||typeof item.title!=='string'||!https(item.url))return false;
  if(item.poster!==undefined&&!https(item.poster))return false;
  return item.source==='cinema'
   ?item.type==='movie'&&item.key==='cinema:'+item.id
   :item.source==='streaming'&&Object.hasOwn(providerNames,item.provider)&&(item.type==='movie'||item.type==='series')
    &&item.key==='streaming:'+item.provider+':'+item.type+':'+item.id;
 }).map(entry=>{
  const {rating,trailer,year,...base}=entry;
  const verifiedRating=mediaRating(rating?.value,rating?.source,rating?.url,rating?.votes);
  const verifiedTrailer=trailer?.kind==='mp4'?cinemaTrailer(trailer.url):youtubeTrailer(trailer?.id,trailer?.label);
  return {...base,...(verifiedRating?{rating:verifiedRating}:{}),...(verifiedTrailer?{trailer:verifiedTrailer}:{}),
   ...(Number.isInteger(year)?{year}:{})};
 });
}

export function cinemaWeek(now=new Date()){
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin'}).format(now);
 return Array.from({length:7},(_,offset)=>{
  const date=new Date(today+'T12:00:00Z');
  date.setUTCDate(date.getUTCDate()+offset);
  return date.toISOString().slice(0,10);
 });
}

export function currentCinemaBookings(programs:Program[],now=new Date()){
 const dates=cinemaWeek(now), firstDay=dates[0];
 const currentTime=new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:'Europe/Berlin'}).format(now);
 const active=new Set<string>();
 const validPrograms=programs.filter(program=>program.status==='ok'&&dates.includes(program.date));
 for(const program of validPrograms){
  for(const film of program.films){
   if(program.date>firstDay||film.shows.some(show=>show.time>=currentTime))active.add('cinema:'+film.id);
  }
 }
 return {active,complete:dates.every(date=>validPrograms.some(program=>program.date===date))};
}

// Enrich old bookmarks without replacing unrelated ratings or identity fields.
export function missingWatchlistMetadata(entry:WatchlistMetadata,details:WatchlistMetadata):WatchlistMetadata{
 const missing:WatchlistMetadata=Object.fromEntries(Object.entries(details).filter(([field,value])=>value!==undefined&&entry[field as keyof WatchlistMetadata]===undefined));
 if(entry.rating&&entry.rating.votes===undefined&&details.rating?.votes!==undefined&&entry.rating.source===details.rating.source
  &&(!entry.rating.url||!details.rating.url||entry.rating.url===details.rating.url))missing.rating=details.rating;
 return missing;
}
