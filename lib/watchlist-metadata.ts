import {cinemaTrailer,mediaRating,youtubeTrailer,type WatchlistEntry,type WatchlistMetadata,type MediaTrailer} from './media-watchlist';
import type {FilmDetails} from './cinema';
import type {StreamingRating} from './streaming';
import type {StreamingTrailer} from './streaming-trailer';

const trailerRequests=new Map<string,Promise<StreamingTrailer>>();

async function read<T>(url:string):Promise<T>{
 const response=await fetch(url);
 if(!response.ok)throw Error('Titeldetails nicht verfügbar');
 return response.json() as Promise<T>;
}

export function loadStreamingTrailer(id:string,provider:string){
 const key=new URLSearchParams({id,provider}).toString();
 const active=trailerRequests.get(key);
 if(active)return active;
 const request=read<StreamingTrailer>('/api/streaming/trailer?'+key).then(result=>{
  if(!result.youtubeId)trailerRequests.delete(key);
  return result;
 },error=>{trailerRequests.delete(key);throw error;});
 trailerRequests.set(key,request);
 if(trailerRequests.size>128)trailerRequests.delete(trailerRequests.keys().next().value!);
 return request;
}

export function savedStreamingTrailer(data:StreamingTrailer,season?:number):MediaTrailer|undefined{
 const scope=data.scope==='series'?'Allgemeiner Serientrailer':data.scope==='season'&&season?'Trailer · Staffel '+season:'Trailer';
 const language=data.language==='de'?' · DE':data.language==='en'?' · EN':'';
 return youtubeTrailer(data.youtubeId,scope+language);
}

export function savedCinemaDetails(details:FilmDetails):WatchlistMetadata{
 return {year:details.year,rating:mediaRating(details.rating,details.ratingSource,details.ratingUrl,details.votes),trailer:cinemaTrailer(details.trailer)};
}

export async function loadSavedDetails(entry:WatchlistEntry,date?:string):Promise<WatchlistMetadata>{
 if(entry.source==='cinema'){
  if(!date)return {};
  const data=await read<FilmDetails>('/api/cinema/film?'+new URLSearchParams({id:entry.id,date}));
  return savedCinemaDetails(data);
 }
 if(entry.provider==='other'||entry.provider==='magenta'||entry.url.startsWith('https://www.justwatch.com/de/')){
  const path=new URL(entry.url).pathname;
  const data=await read<WatchlistMetadata>('/api/watchlist/details?'+new URLSearchParams({path,trailer:'1'}));
  return data;
 }
 if(entry.provider==='rtl')return {};
 const query=new URLSearchParams({id:entry.id,provider:entry.provider});
 const [score,video]=await Promise.allSettled([
  entry.rating?.votes!==undefined?null:read<StreamingRating>('/api/streaming/rating?'+query),
  entry.trailer?null:loadStreamingTrailer(entry.id,entry.provider),
 ]);
 const rating=score.status==='fulfilled'?score.value:null;
 const trailer=video.status==='fulfilled'?video.value:null;
 return {rating:rating?mediaRating(rating.rating,rating.ratingSource,rating.ratingUrl,rating.votes):undefined,
  trailer:trailer?savedStreamingTrailer(trailer):undefined};
}
