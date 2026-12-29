import {sourceCache} from './source-cache.ts';
import {researchTmdbTrailer,type StreamingTrailer} from './tmdb-trailer.ts';
import type {StreamingTitle} from './streaming.ts';
export type {StreamingTrailer} from './tmdb-trailer.ts';

// Provider, IMDb identity and season are part of the key. Old JustWatch matches are never reused.
export function trailerCacheKey(title:Pick<StreamingTitle,'id'|'imdbId'|'type'|'season'|'provider'>){
 return `streaming:trailer:tmdb:v1:${title.provider&&title.provider!=='netflix'?title.provider+':':''}${title.id}:${title.imdbId||'none'}:${title.type}:s${title.season??'none'}`;
}
const memory=new Map<string,StreamingTrailer>(),inflight=new Map<string,Promise<StreamingTrailer>>();let pauseUntil=0;
export async function getStreamingTrailer(title:StreamingTitle):Promise<StreamingTrailer>{
 const token=process.env.TMDB_READ_ACCESS_TOKEN?.trim();
 if(!token)return researchTmdbTrailer(title);
 const key=trailerCacheKey(title);if(inflight.has(key))return inflight.get(key)!;
 const work=(async():Promise<StreamingTrailer>=>{
  let old=memory.get(key);if(!old)try{old=await sourceCache()?.get(key) as StreamingTrailer|undefined;}catch{}
  const attempt=old?.attemptedAt?Date.parse(old.attemptedAt):0;
  if(old&&Date.now()-attempt<(old.status==='ok'?604800000:21600000))return old;
  try{pauseUntil=Math.max(pauseUntil,Number(await sourceCache()?.get('tmdb-trailer:pause'))||0);}catch{}
  if(pauseUntil>Date.now())return {status:'error',source:'TMDB',attemptedAt:old?.attemptedAt||null,checkedAt:old?.checkedAt||null,error:'TMDB-Abrufe sind nach einer Begrenzung vorübergehend pausiert.',retryAt:new Date(pauseUntil).toISOString()};
  const result=await researchTmdbTrailer(title,{token});
  if(result.retryAt){pauseUntil=Date.parse(result.retryAt);try{await sourceCache()?.set('tmdb-trailer:pause',pauseUntil,{ttl:Math.max(60,Math.ceil((pauseUntil-Date.now())/1000)),name:'tmdb-trailers'});}catch{}}
  // Failed refreshes do not erase a previously checked TMDB trailer or renew its successful timestamp.
  if(result.status==='error'&&old?.youtubeId)Object.assign(result,{youtubeId:old.youtubeId,name:old.name,language:old.language,scope:old.scope,official:old.official,tmdbId:old.tmdbId,tmdbUrl:old.tmdbUrl,checkedAt:old.checkedAt});
  if(result.attemptedAt){memory.set(key,result);if(memory.size>256)memory.delete(memory.keys().next().value!);try{await sourceCache()?.set(key,result,{ttl:1209600,name:'tmdb-trailers'});}catch{}}
  return result;
 })();inflight.set(key,work);try{return await work;}finally{inflight.delete(key);}
}
