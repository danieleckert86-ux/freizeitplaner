import {sourceCache} from './source-cache.ts';
import {mediaRating,type WatchlistMetadata} from './media-watchlist.ts';
import {summarizeOffers,secureOfferUrl,validCatalogTarget,type CatalogOffer,type ServiceAvailability} from './watchlist-availability.ts';

type Content={title?:string;fullPath?:string;originalReleaseYear?:number;posterUrl?:string;scoring?:{imdbScore?:number;imdbVotes?:number};externalIds?:{imdbId?:string}};
type CatalogNode={id?:string;content?:Content;offers?:CatalogOffer[]};
export type CatalogResult=WatchlistMetadata&{
 status:'ok'|'stale'|'error';checkedAt:string|null;attemptedAt:string;services?:ServiceAvailability[];
 id?:string;title?:string;url?:string;poster?:string;imdbId?:string;type?:'movie'|'series';error?:string;
};
const memory=new Map<string,CatalogResult>(),running=new Map<string,Promise<CatalogResult>>();
const ttl=4*60*60*1000;
export async function getWatchlistCatalog(target:string):Promise<CatalogResult>{
 if(!validCatalogTarget(target))throw Error('Ungültiger Titel.');
 if(running.has(target))return running.get(target)!;
 const task=(async()=>{
  const key='watchlist-catalog:v2:'+target;
  let old=memory.get(target);
  if(!old)try{old=await sourceCache()?.get(key) as CatalogResult|undefined;}catch{}
  if(old&&Date.now()-Date.parse(old.attemptedAt)<(old.status==='ok'?ttl:300000))return old;
  const attemptedAt=new Date().toISOString();
  let result:CatalogResult;
  try{
   const fields='id content(country:DE,language:de){title fullPath originalReleaseYear posterUrl scoring{imdbScore imdbVotes} externalIds{imdbId}} offers(country:DE,platform:WEB){monetizationType standardWebURL package{shortName clearName}}';
   const node=`... on Show {${fields}} ... on Movie {${fields}}`;
   const byId=target.startsWith('t');
   const query=byId?`query { node(id:${JSON.stringify(target)}){${node}} }`:`query { urlV2(fullPath:${JSON.stringify(target)}){node{${node}}} }`;
   const response=await fetch('https://apis.justwatch.com/graphql',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({query}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(18000)});
   if(!response.ok)throw Error('Streamingquelle nicht erreichbar.');
   const body=await response.json() as {data?:{node?:CatalogNode;urlV2?:{node?:CatalogNode}};errors?:unknown[]};
   const found=byId?body.data?.node:body.data?.urlV2?.node;
   const content=found?.content;
   if(body.errors?.length||!found?.id||!content?.title||!Array.isArray(found.offers))throw Error('Verfügbarkeit aktuell nicht auswertbar.');
   const imdbId=/^tt\d+$/.test(content.externalIds?.imdbId||'')?content.externalIds!.imdbId:undefined;
   const posterPath=content.posterUrl?.replace('{profile}','s332').replace('{format}','jpg');
   result={status:'ok',attemptedAt,checkedAt:new Date().toISOString(),id:found.id,title:content.title,type:found.id.startsWith('ts')?'series':'movie',year:content.originalReleaseYear,
    url:content.fullPath?'https://www.justwatch.com'+content.fullPath:undefined,
    poster:posterPath?secureOfferUrl('https://images.justwatch.com'+posterPath):undefined,imdbId,
    rating:mediaRating(content.scoring?.imdbScore,'IMDb',imdbId?'https://www.imdb.com/title/'+imdbId+'/':undefined,content.scoring?.imdbVotes),services:summarizeOffers(found.offers)};
  }catch{
   result=old?.checkedAt?{...old,status:'stale',attemptedAt,error:'Aktualisierung fehlgeschlagen. Letzter geprüfter Stand.'}:{status:'error',checkedAt:null,attemptedAt,error:'Verfügbarkeit gerade nicht prüfbar.'};
  }
  memory.set(target,result);
  if(memory.size>256)memory.delete(memory.keys().next().value!);
  try{await sourceCache()?.set(key,result,{ttl:604800,name:'watchlist-catalog'});}catch{}
  return result;
 })();running.set(target,task);try{return await task;}finally{running.delete(target);}
}
