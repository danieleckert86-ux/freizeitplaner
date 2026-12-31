import {primeVideoUrl} from './prime-video-url.ts';
import type {Program,Showtime} from './cinema.ts';
import type {StreamingOverview,StreamingProvider} from './streaming.ts';
import type {CatalogResult} from './watchlist-catalog.ts';
import type {WatchlistEntry} from './media-watchlist.ts';
import {cinemaWeek} from './media-watchlist.ts';
import {passesProductionCountry} from './cinema-display.ts';
import {localDay} from './personal-leisure.ts';

export type MediaPickKind='cinema'|'streaming';
export type MediaPick={
 kind:MediaPickKind;position:number;media_id:string;provider:StreamingProvider|null;media_type:'movie'|'series';title:string;year:number;
 play_date:string|null;imdb_rating:number;imdb_url:string;reason:string;caveat:string|null;description_url:string;review_url:string;review_label:string;checked_at:string;valid_until:string;
};
export type VerifiedMediaPick={pick:MediaPick;poster?:string;href:string;shows?:Showtime[];rating:number;verifiedAt:string};
const bounded=(v:unknown,n:number):v is string=>typeof v==='string'&&v.trim().length>0&&v.length<=n;
const integer=(v:unknown,min:number,max:number):v is number|string=>((typeof v==='number'&&Number.isInteger(v))||(typeof v==='string'&&/^\d+$/.test(v)))&&Number(v)>=min&&Number(v)<=max;
const date=(v:unknown):v is string=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+'T12:00:00Z'))&&new Date(v+'T12:00:00Z').toISOString().slice(0,10)===v;
const timestamp=(v:unknown):v is string=>typeof v==='string'&&/(?:Z|[+-]\d{2}(?::?\d{2})?)$/i.test(v)&&Number.isFinite(Date.parse(v));
function https(v:unknown):string|undefined{
 if(!bounded(v,2048))return;
 try{const u=new URL(v);if(u.protocol==='https:'&&!u.username&&!u.password)return u.href;}catch{}
}
function imdb(v:unknown):string|undefined{
 const url=https(v);return url&&/^https:\/\/www\.imdb\.com\/title\/tt\d+\/?$/.test(url)?url.endsWith('/')?url:url+'/':undefined;
}
function parseMediaPick(value:unknown,maxPosition:number,minRating:number):MediaPick|null{
 if(!value||typeof value!=='object')return null;
 const v=value as Record<string,unknown>,{kind,position,media_id,provider,media_type,title,year,play_date,reason,caveat,review_label,checked_at,valid_until}=v;
 const score=(typeof v.imdb_rating==='number'||typeof v.imdb_rating==='string'&&/^\d{1,2}(?:\.\d)?$/.test(v.imdb_rating))?Number(v.imdb_rating):NaN;
 const imdb_url=imdb(v.imdb_url),description_url=https(v.description_url),review_url=https(v.review_url);
 if((kind!=='cinema'&&kind!=='streaming')||!integer(position,1,maxPosition)||!bounded(media_id,20)||!bounded(title,240)||
 !integer(year,2006,2100)||!Number.isFinite(score)||score<minRating||score>10||!imdb_url||!description_url||!review_url||description_url===review_url||
 !bounded(reason,500)||(caveat!==null&&!bounded(caveat,300))||!bounded(review_label,100)||!timestamp(checked_at)||!date(valid_until))return null;
 if(kind==='cinema'){
  if(!/^\d{1,14}$/.test(media_id)||provider!==null||media_type!=='movie'||!date(play_date))return null;
 }else if(!/^t[ms]\d{1,12}$/.test(media_id)||(provider!=='netflix'&&provider!=='disney'&&provider!=='prime')||(media_type!=='movie'&&media_type!=='series')||
 (media_type==='movie'&&!media_id.startsWith('tm'))||(media_type==='series'&&!media_id.startsWith('ts'))||play_date!==null)return null;
 return {kind,position:Number(position),media_id,provider:provider as StreamingProvider|null,media_type:media_type as 'movie'|'series',title,year:Number(year),
  play_date:play_date as string|null,imdb_rating:score,imdb_url,reason,caveat:caveat as string|null,description_url,review_url,review_label,checked_at,valid_until};
}
export function publicMediaPick(value:unknown):MediaPick|null{return parseMediaPick(value,3,7.8);}
export function publicMediaPicks(value:unknown,kind:MediaPickKind):MediaPick[]|null{
 if(!Array.isArray(value)||value.length>3)return null;
 const result:MediaPick[]=[],seen=new Set<number>(),ids=new Set<string>();
 for(const row of value){const p=publicMediaPick(row);if(!p||p.kind!==kind||seen.has(p.position)||ids.has(p.media_id))return null;seen.add(p.position);ids.add(p.media_id);result.push(p);}
 return result.sort((a,b)=>a.position-b.position);
}
const normalize=(v:string)=>v.normalize('NFKD').replace(/\s*\((?:OmU|OV|O\.V\.)\)$/i,'').replace(/[^\p{L}\p{N}]+/gu,'').toLocaleLowerCase('de');
function sameTitle(a:unknown,b:string){return typeof a==='string'&&normalize(a)===normalize(b);}
function activePick(pick:MediaPick,now:Date){
 const day=localDay(now),checked=Date.parse(pick.checked_at);
 return pick.valid_until>=day&&Number.isFinite(checked)&&checked<=now.getTime()+5*60000&&pick.imdb_rating>=7.8&&pick.imdb_rating<=10;
}
export function upcomingShows(shows:Showtime[],play_date:string,now:Date):Showtime[]{
 const day=localDay(now),clock=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Berlin',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(now);
 if(!cinemaWeek(now).includes(play_date))return [];
 return shows.filter(s=>s&&['Liliom','CinemaxX','CineStar','Thalia'].includes(s.cinema)&&/^([01]\d|2[0-3]):[0-5]\d$/.test(s.time)&&(play_date>day||s.time>=clock))
  .sort((a,b)=>a.time.localeCompare(b.time)||a.cinema.localeCompare(b.cinema));
}
export function verifyCinemaPick(pick:MediaPick,program:Program|null,now:Date):VerifiedMediaPick|null{
 if(pick.kind!=='cinema'||!pick.play_date||!activePick(pick,now)||!program||program.status!=='ok'||program.date!==pick.play_date||!timestamp(program.checkedAt)||!Array.isArray(program.films))return null;
 const age=now.getTime()-Date.parse(program.checkedAt);if(age<-5*60000||age>2*3600000)return null;
 const film=program.films.find(f=>f.id===pick.media_id&&sameTitle(f.title,pick.title));
 if(!film||!Array.isArray(film.shows))return null;
 const shows=upcomingShows(film.shows,pick.play_date,now),href=https(film.detailUrl),poster=https(film.poster);
 if(!shows.length||!href)return null;
 return {pick,href,shows,rating:pick.imdb_rating,verifiedAt:program.checkedAt,...(poster?{poster}:{})};
}
function providerUrl(value:unknown,provider:StreamingProvider){
 if(provider==='prime')return primeVideoUrl(value);
 const url=https(value);if(!url)return;
 const host=new URL(url).hostname;
 return host===(provider==='netflix'?'www.netflix.com':'www.disneyplus.com')?url:undefined;
}
export function verifyStreamingPick(pick:MediaPick,feed:StreamingOverview|null,catalog:CatalogResult|null,now:Date):VerifiedMediaPick|null{
 if(pick.kind!=='streaming'||!pick.provider||!activePick(pick,now)||!feed||feed.status==='error'||feed.to!==localDay(now)||!Array.isArray(feed.titles)||!Array.isArray(feed.days)||
 !catalog||catalog.status!=='ok'||!timestamp(catalog.checkedAt)||catalog.id!==pick.media_id||catalog.type!==pick.media_type||!sameTitle(catalog.title,pick.title)||
 (catalog.year!==undefined&&catalog.year!==pick.year)||!Array.isArray(catalog.services))return null;
 const age=now.getTime()-Date.parse(catalog.checkedAt);if(age<-5*60000||age>4*3600000+15*60000)return null;
 const title=feed.titles.find(t=>t.id===pick.media_id&&sameTitle(t.title,pick.title)&&t.type===pick.media_type&&(t.provider||'netflix')===pick.provider&&(t.year===undefined||t.year===pick.year)&&passesProductionCountry(t.productionCountries)&&t.isAnime!==true);
 if(!title||!feed.days.some(d=>d.date===title.addedAt&&(d.status==='ok'||d.status==='partial')&&timestamp(d.checkedAt)&&Array.isArray(d.titles)&&d.titles.some(t=>t.id===title.id)))return null;
 // Curated IMDb proof is mandatory; if a newer verified IMDb score in a live
 // source conflicts, never show a pick which now lies below the threshold.
 const scores=[{rating:pick.imdb_rating,checkedAt:pick.checked_at}];
 if(title.ratingSource==='IMDb'&&typeof title.rating==='number'&&Number.isFinite(title.rating)&&title.rating>0&&title.rating<=10&&timestamp(title.ratingCheckedAt))scores.push({rating:title.rating,checkedAt:title.ratingCheckedAt});
 if(catalog.rating?.source==='IMDb'&&typeof catalog.rating.value==='number'&&Number.isFinite(catalog.rating.value)&&catalog.rating.value>0&&catalog.rating.value<=10)scores.push({rating:catalog.rating.value,checkedAt:catalog.checkedAt});
 const latest=scores.sort((a,b)=>Date.parse(b.checkedAt)-Date.parse(a.checkedAt))[0];
 if(latest.rating<7.8)return null;
 const offer=catalog.services.find(s=>s.service===pick.provider&&s.status==='subscription');
 if(!offer)return null;
 const href=providerUrl(offer.url,pick.provider)||providerUrl(title.watchUrl||title.netflixUrl,pick.provider);
 if(!href)return null;
 const poster=https(title.poster)||https(catalog.poster);
 return {pick,href,rating:latest.rating,verifiedAt:catalog.checkedAt,...(poster?{poster}:{})};
}
export function savedPick(pick:MediaPick,entries:WatchlistEntry[]){
 return entries.some(e=>e.type===pick.media_type&&(e.year===undefined||e.year===pick.year)&&(e.id===pick.media_id&&e.source===pick.kind||sameTitle(e.title,pick.title)));
}
export function watchedPick(pick:MediaPick,entries:WatchlistEntry[]){
 // The current Merkliste has no watched field; don't infer "seen" from absence.
 // Honor an explicit marker if a future synced entry includes one.
 return entries.some(e=>{const marked=e as WatchlistEntry&{watched?:boolean;seen?:boolean;completed?:boolean};return (marked.watched===true||marked.seen===true||marked.completed===true)&&savedPick(pick,[e]);});
}

export const mediaMoods=['warmherzig','humorvoll','spannend','nachdenklich','inspirierend'] as const;
export type MediaMood=typeof mediaMoods[number];
export type SelectionPick=MediaPick&{mood:MediaMood;new_since:string|null};
export type VerifiedSelectionPick=VerifiedMediaPick&{pick:SelectionPick};
export function publicSelectionPicks(value:unknown,kind:MediaPickKind):SelectionPick[]|null{
 if(!Array.isArray(value)||value.length>40)return null;
 const result:SelectionPick[]=[],seen=new Set<string>();
 for(const row of value){
  const p=parseMediaPick(row,40,kind==='cinema'?7.8:7.3);
  const mood=row?.mood,new_since=row?.new_since;
  if(!p||p.kind!==kind||seen.has(p.media_id)||!mediaMoods.includes(mood)||(new_since!==null&&!date(new_since))||(kind==='cinema'&&new_since!==null))return null;
  seen.add(p.media_id);result.push({...p,mood,new_since});
 }
 return result.sort((a,b)=>a.position-b.position||a.media_id.localeCompare(b.media_id));
}
export function pickImdbId(pick:MediaPick){return pick.imdb_url.match(/tt[0-9]+/)?.[0]??''}
export function verifyCatalogPick(pick:SelectionPick,catalog:CatalogResult|null,now:Date):VerifiedSelectionPick|null{
 if(pick.kind!=='streaming'||!pick.provider||pick.valid_until<localDay(now)||Date.parse(pick.checked_at)>now.getTime()+5*60000||!catalog||catalog.status!=='ok'||!timestamp(catalog.checkedAt)||catalog.id!==pick.media_id||catalog.type!==pick.media_type||!sameTitle(catalog.title,pick.title)||catalog.year!==pick.year||catalog.imdbId!==pickImdbId(pick)||!Array.isArray(catalog.services))return null;
 const age=now.getTime()-Date.parse(catalog.checkedAt);
 if(age<-5*60000||age>4*3600000+15*60000)return null;
 const score=catalog.rating?.source==='IMDb'?catalog.rating.value:undefined;
 if(typeof score!=='number'||!Number.isFinite(score)||score<7.3||score>10)return null;
 const offers=catalog.services.filter(s=>['netflix','disney','prime'].includes(s.service)&&s.status==='subscription');
 const offer=offers.find(s=>s.service===pick.provider)||offers[0];
 if(!offer)return null;
 const provider=offer.service as StreamingProvider,href=providerUrl(offer.url,provider);
 if(!href)return null;
 const poster=https(catalog.poster);
 return {pick:{...pick,provider,new_since:provider===pick.provider?pick.new_since:null},href,rating:score,verifiedAt:catalog.checkedAt,...(poster?{poster}:{})};
}
export function newInSubscription(pick:SelectionPick,now:Date){
 if(!pick.new_since)return false;
 const today=localDay(now),diff=(Date.parse(today)-Date.parse(pick.new_since))/86400000;
 return diff>=0&&diff<14;
}
