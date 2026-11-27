import type {StreamingTitle} from './streaming.ts';

export type TrailerScope='movie'|'season'|'series';
export type StreamingTrailer={
 status:'ok'|'missing'|'error'|'not_configured';
 source:'TMDB';
 youtubeId?:string;
 name?:string;
 language?:'de'|'en';
 scope?:TrailerScope;
 official?:boolean;
 tmdbId?:number;
 tmdbUrl?:string;
 checkedAt:string|null;
 attemptedAt:string|null;
 error?:string;
 retryAt?:string;
};
type TmdbTitle={id?:number;release_date?:string;first_air_date?:string};
type Video={key?:string;site?:string;type?:string;iso_639_1?:string;official?:boolean;name?:string;published_at?:string};
type VideoResponse={id?:number;results?:Video[]};
type FindResponse={movie_results?:TmdbTitle[];tv_results?:TmdbTitle[]};
type TitleIdentity=Pick<StreamingTitle,'imdbId'|'type'|'year'|'season'>;
type Transport=(path:string,params:Record<string,string>)=>Promise<unknown>;

class SourceError extends Error {
 readonly retryAt?:string;
 constructor(message:string,retryAt?:string){super(message);this.retryAt=retryAt;}
}
/** The server-only token is sent in a header; never in source URLs or returned errors. */
export function createTmdbTransport(token:string,fetcher:typeof fetch=fetch):Transport {
 return async(path,params)=>{
  const url=new URL('https://api.themoviedb.org/3/'+path);
  for(const [key,value]of Object.entries(params))url.searchParams.set(key,value);
  let response:Response;
  try{response=await fetcher(url,{headers:{Authorization:'Bearer '+token,Accept:'application/json'},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(8000)});}
  catch{throw new SourceError('TMDB ist aktuell nicht erreichbar.');}
  if(response.status===429){
   const header=response.headers.get('retry-after');
   const seconds=header&&/^\d+$/.test(header)?Number(header):header?Math.ceil((Date.parse(header)-Date.now())/1000):3600;
   const delay=Number.isFinite(seconds)?Math.max(60,seconds):3600;
   throw new SourceError('TMDB begrenzt die Abrufe (HTTP 429).',new Date(Date.now()+delay*1000).toISOString());
  }
  if(response.status===401||response.status===403)throw new SourceError('TMDB-Lesezugang ist nicht gültig oder nicht freigeschaltet.');
  if(response.status===404)return {results:[]};
  if(!response.ok)throw new SourceError(`TMDB-Abruf fehlgeschlagen (HTTP ${response.status}).`);
  try{const body=await response.text();if(body.length>1000000)throw Error();return JSON.parse(body);}
  catch{throw new SourceError('TMDB-Antwort ist nicht auswertbar.');}
 };
}

export function findTmdbIdentity(data:FindResponse,title:TitleIdentity):number|undefined {
 const list=title.type==='movie'?data.movie_results:data.tv_results;
 // An IMDb lookup must identify exactly one object of the expected media type.
 if(!Array.isArray(list)||list.length!==1)return undefined;
 const candidate=list[0];if(!Number.isSafeInteger(candidate.id)||candidate.id!<=0)return undefined;
 const year=(title.type==='movie'?candidate.release_date:candidate.first_air_date)?.slice(0,4);
 if(title.year&&year&&/^\d{4}$/.test(year)&&Number(year)!==title.year)return undefined;
 return candidate.id;
}

/** Language and clip kind come from structured fields, not guesses from the title. */
export function chooseTmdbVideo(data:VideoResponse,language:'de'|'en',scope:TrailerScope,season?:number) {
 if(!Array.isArray(data.results))throw new SourceError('TMDB-Videodaten sind unvollständig.');
 const videos=data.results.filter(v=>{
  if(v.site!=='YouTube'||v.type!=='Trailer'||v.iso_639_1!==language||! /^[A-Za-z0-9_-]{11}$/.test(v.key||''))return false;
  const name=v.name||'';
  if(/teaser|featurette|interview|behind the scenes|fan[ -]?made|concept trailer/i.test(name))return false;
  const numbered=name.match(/(?:staffel|season)\s*(\d+)|(\d+)\.\s*(?:staffel|season)/i);
  // A general series fallback must not silently be a trailer for a different season.
  if(scope==='series'&&numbered)return false;
  return !numbered||scope!=='season'||Number(numbered[1]||numbered[2])===season;
 });
 return videos.sort((a,b)=>Number(b.official===true)-Number(a.official===true)||String(b.published_at||'').localeCompare(String(a.published_at||''))||String(a.key).localeCompare(String(b.key)))[0];
}

export async function researchTmdbTrailer(title:TitleIdentity,options:{token?:string;request?:Transport;now?:()=>Date}={}):Promise<StreamingTrailer>{
 const clock=options.now||(()=>new Date());
 const result:StreamingTrailer={status:'missing',source:'TMDB',checkedAt:null,attemptedAt:null};
 if(!options.token&&!options.request)return {...result,status:'not_configured',error:'TMDB-Lesezugang ist noch nicht eingerichtet.'};
 if(!/^tt\d+$/.test(title.imdbId||''))return {...result,error:'Keine eindeutige IMDb-ID für den Trailerabgleich vorhanden.'};
 const request=options.request||createTmdbTransport(options.token!);
 result.attemptedAt=clock().toISOString();
 try{
  const found=await request('find/'+title.imdbId,{external_source:'imdb_id',language:'de-DE'}) as FindResponse;
  const id=findTmdbIdentity(found,title);
  if(!id)return {...result,checkedAt:clock().toISOString(),error:'IMDb-ID, Medienart oder Produktionsjahr lässt sich nicht eindeutig zuordnen.'};
  result.tmdbId=id;result.tmdbUrl='https://www.themoviedb.org/'+(title.type==='movie'?'movie/':'tv/')+id;
  const specificSeason=title.type==='series'&&Number.isInteger(title.season)&&title.season!>=0;
  const sources:Array<{path:string;scope:TrailerScope;language:'de'|'en'}>=[];
  for(const language of ['de','en'] as const){
   if(title.type==='movie')sources.push({path:`movie/${id}/videos`,scope:'movie',language});
   else{
    if(specificSeason)sources.push({path:`tv/${id}/season/${title.season}/videos`,scope:'season',language});
    sources.push({path:`tv/${id}/videos`,scope:'series',language});
   }
  }
  for(const {path,scope,language}of sources){
   const data=await request(path,{language:language==='de'?'de-DE':'en-US'}) as VideoResponse;
   // Film and general-series video responses include their parent ID. Season IDs differ.
   if(scope!=='season'&&data.id!==undefined&&data.id!==id)throw new SourceError('TMDB-Videos gehören zu einem anderen Titel.');
   const video=chooseTmdbVideo(data,language,scope,title.season);
   if(video)return {...result,status:'ok',youtubeId:video.key,name:video.name,language,scope,official:video.official===true,checkedAt:clock().toISOString()};
  }
  return {...result,checkedAt:clock().toISOString(),error:'Kein passender deutscher oder englischer Trailer in TMDB vorhanden.'};
 }catch(e){return {...result,status:'error',error:e instanceof SourceError?e.message:'TMDB-Abruf ist fehlgeschlagen.',...(e instanceof SourceError&&e.retryAt?{retryAt:e.retryAt}:{})};}
}
