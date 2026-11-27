export type ImdbRating={status:'ok'|'missing'|'error'|'not_configured';rating?:number;votes?:number;url?:string;checkedAt?:string};
export function parseOmdbRating(data:Record<string,unknown>,expectedId:string):ImdbRating {
 if(data.Response!=='True'||data.imdbID!==expectedId)return {status:'missing'};
 const rating=Number(data.imdbRating),votes=Number(String(data.imdbVotes||'').replaceAll(',',''));
 if(!Number.isFinite(rating)||rating<0||rating>10||!Number.isFinite(votes)||votes<1)return {status:'missing'};
 return {status:'ok',rating,votes,url:`https://www.imdb.com/title/${expectedId}/`};
}
export async function readImdbRating(id:string|undefined):Promise<ImdbRating>{
 const key=process.env.OMDB_API_KEY?.trim();if(!key)return {status:'not_configured'};
 if(!id||!/^tt\d+$/.test(id))return {status:'missing'};
 try{
  const url=new URL('https://www.omdbapi.com/');url.searchParams.set('apikey',key);url.searchParams.set('i',id);url.searchParams.set('r','json');
  const response=await fetch(url,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(8000)});
  if(!response.ok)return {status:'error'};
  const data=await response.json() as Record<string,unknown>;
  if(data.Response==='False'&&/key|limit|request|unauthorized/i.test(String(data.Error||'')))return {status:'error'};
  const result=parseOmdbRating(data,id);return {...result,checkedAt:new Date().toISOString()};
 }catch{return {status:'error'};}
}
