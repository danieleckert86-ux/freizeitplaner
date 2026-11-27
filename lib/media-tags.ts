import {createTmdbTransport,findTmdbIdentity} from './tmdb-trailer.ts';
import {sourceCache} from './source-cache.ts';
import {passesProductionCountry} from './cinema-display.ts';
import type {StreamingTitle} from './streaming.ts';

type Identity={imdbId?:string;type:'movie'|'series';year?:number};
export type AnimeCheck={status:'ok'|'missing_identity'|'not_configured'|'error';isAnime?:boolean;checkedAt:string|null;attemptedAt:string|null;error?:string};
type Keywords={id?:number;keywords?:Array<{name?:string}>;results?:Array<{name?:string}>};
export function parseAnimeKeywords(data:Keywords,id:number,type:'movie'|'series'):boolean {
 const keywords=type==='movie'?data.keywords:data.results;
 if(data.id!==id||!Array.isArray(keywords))throw Error('Anime-Merkmale konnten nicht eindeutig zugeordnet werden.');
 return keywords.some(k=>typeof k.name==='string'&&['anime','japanese animation'].includes(k.name.trim().toLowerCase()));
}
export async function researchAnime(identity:Identity,options:{request?:(path:string,params:Record<string,string>)=>Promise<unknown>;token?:string;now?:()=>Date}={}):Promise<AnimeCheck>{
 const now=options.now||(()=>new Date());const result:AnimeCheck={status:'missing_identity',checkedAt:null,attemptedAt:null};
 if(!/^tt\d+$/.test(identity.imdbId||''))return result;
 if(!options.token&&!options.request)return {...result,status:'not_configured'};
 const request=options.request||createTmdbTransport(options.token!);result.attemptedAt=now().toISOString();
 const found=await request('find/'+identity.imdbId,{external_source:'imdb_id',language:'de-DE'});
 const id=findTmdbIdentity(found as Parameters<typeof findTmdbIdentity>[0],identity);
 if(!id)return {...result,checkedAt:now().toISOString()};
 const data=await request((identity.type==='movie'?'movie/':'tv/')+id+'/keywords',{}) as Keywords;
 return {...result,status:'ok',isAnime:parseAnimeKeywords(data,id,identity.type),checkedAt:now().toISOString()};
}
const memory=new Map<string,AnimeCheck>(),inflight=new Map<string,Promise<AnimeCheck>>();let pauseUntil=0,active=0;const queue:Array<()=>void>=[];
async function limited<T>(work:()=>Promise<T>):Promise<T>{if(active>=3)await new Promise<void>(r=>queue.push(r));active++;try{return await work();}finally{active--;queue.shift()?.();}}
export async function getAnimeCheck(identity:Identity):Promise<AnimeCheck>{
 const token=process.env.TMDB_READ_ACCESS_TOKEN?.trim();
 if(!token||!/^tt\d+$/.test(identity.imdbId||''))return researchAnime(identity,{token});
 const key=`tmdb-anime:v1:${identity.type}:${identity.imdbId}:${identity.year||'unknown'}`;
 if(inflight.has(key))return inflight.get(key)!;
 const promise=limited(async()=>{
  let old=memory.get(key);if(!old)try{old=await sourceCache()?.get(key) as AnimeCheck|undefined;}catch{}
  if(old?.attemptedAt&&Date.now()-Date.parse(old.attemptedAt)<(old.status==='ok'?604800000:21600000))return old;
  try{pauseUntil=Math.max(pauseUntil,Number(await sourceCache()?.get('tmdb-anime:pause'))||0);}catch{}
  if(pauseUntil>Date.now())return {...old,status:'error' as const,checkedAt:old?.checkedAt||null,attemptedAt:old?.attemptedAt||null,error:'Anime-Merkmale: Abruf nach Quellenbegrenzung pausiert.'};
  const attemptedAt=new Date().toISOString();let result:AnimeCheck;
  try{result=await researchAnime(identity,{token});}
  catch(e){
   if(e&&typeof e==='object'&&'retryAt' in e&&typeof e.retryAt==='string')pauseUntil=Date.parse(e.retryAt);
   else if(e instanceof Error&&e.message.startsWith('TMDB'))pauseUntil=Date.now()+900000;
   if(pauseUntil>Date.now())try{await sourceCache()?.set('tmdb-anime:pause',pauseUntil,{ttl:Math.max(60,Math.ceil((pauseUntil-Date.now())/1000)),name:'anime-filter'});}catch{}
   result={...old,status:'error',attemptedAt,checkedAt:old?.checkedAt||null,error:'Anime-Merkmale aktuell nicht abrufbar.'};
  }
  if(result.attemptedAt){memory.set(key,result);if(memory.size>256)memory.delete(memory.keys().next().value!);try{await sourceCache()?.set(key,result,{ttl:1209600,name:'anime-filter'});}catch{}}
  return result;
 });
 inflight.set(key,promise);try{return await promise;}finally{inflight.delete(key);}
}
export async function annotateStreamingAnime(titles:StreamingTitle[]):Promise<StreamingTitle[]>{
 return Promise.all(titles.map(async title=>{
  if(!passesProductionCountry(title.productionCountries))return title;
  const animeCheck=await getAnimeCheck({imdbId:title.imdbId,type:title.type,year:title.year});
  return {...title,isAnime:animeCheck.isAnime,animeCheck};
 }));
}
