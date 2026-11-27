import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chooseTmdbVideo,createTmdbTransport,findTmdbIdentity,researchTmdbTrailer} from '../lib/tmdb-trailer.ts';
import {trailerCacheKey,getStreamingTrailer} from '../lib/streaming-trailer.ts';
const title={imdbId:'tt1234567',type:'movie' as const,year:2025};
const video={key:'abcdefghijk',site:'YouTube',type:'Trailer',iso_639_1:'de',official:true,name:'Offizieller Trailer',published_at:'2025-01-01'};
const now=()=>new Date('2026-11-11T20:00:00Z');
test('No credential or IMDb identity means no source call and no fabricated check timestamp',async()=>{
 let calls=0;const result=await researchTmdbTrailer(title);assert.equal(result.status,'not_configured');assert.equal(result.attemptedAt,null);assert.equal(result.checkedAt,null);
 const missing=await researchTmdbTrailer({...title,imdbId:undefined},{request:async()=>{calls++;return {};}});assert.equal(missing.status,'missing');assert.equal(calls,0);assert.equal(missing.attemptedAt,null);
});
test('IMDb lookup uses expected media type, unique result and production year',()=>{
 assert.equal(findTmdbIdentity({movie_results:[{id:12,release_date:'2025-01-01'}]},title),12);
 assert.equal(findTmdbIdentity({tv_results:[{id:12}]},title),undefined);
 assert.equal(findTmdbIdentity({movie_results:[{id:12},{id:13}]},title),undefined);
 assert.equal(findTmdbIdentity({movie_results:[{id:12,release_date:'1998-01-01'}]},title),undefined);
});
test('Structured language, official status and clip type override misleading video names',()=>{
 const found=chooseTmdbVideo({results:[{...video,key:'12345678901',official:false,published_at:'2026-01-01'},{...video,type:'Teaser'},{...video,key:'aaaaaaaaaaa',iso_639_1:'en',name:'German Trailer'},{...video,key:'unsafe/idxx'},video]},'de','movie');assert.equal(found?.key,video.key);
});
test('A movie resolves by IMDb ID and needs no title search or extra request after a German trailer',async()=>{
 const paths:string[]=[];const result=await researchTmdbTrailer(title,{now,request:async(path,params)=>{paths.push(path);if(path.startsWith('find/')){assert.equal(params.external_source,'imdb_id');return {movie_results:[{id:12,release_date:'2025-01-01'}]};}assert.equal(params.language,'de-DE');return {id:12,results:[video]};}});
 assert.deepEqual(paths,['find/tt1234567','movie/12/videos']);assert.equal(result.status,'ok');assert.equal(result.scope,'movie');assert.equal(result.source,'TMDB');assert.equal(result.checkedAt,now().toISOString());
});
test('Season-specific endpoint wins and a mismatched explicitly numbered season is rejected',async()=>{
 const paths:string[]=[];const result=await researchTmdbTrailer({...title,type:'series',season:2},{now,request:async(path)=>{paths.push(path);if(path.startsWith('find/'))return {tv_results:[{id:12,first_air_date:'2025-01-01'}]};return {id:987,results:[{...video,key:'12345678901',name:'Staffel 6 Trailer'}, {...video,name:'Staffel 2 Trailer'}]};}});
 assert.deepEqual(paths,['find/tt1234567','tv/12/season/2/videos']);assert.equal(result.scope,'season');assert.equal(result.youtubeId,video.key);
});
test('A generic German series trailer is labeled as general, never as the new season',async()=>{
 const result=await researchTmdbTrailer({...title,type:'series',season:2},{now,request:async(path)=>path.startsWith('find/')?{tv_results:[{id:12}]}:path.includes('/season/')?{results:[]}:{id:12,results:[{...video,name:'Staffel 6 Trailer'},video]}});
 assert.equal(result.status,'ok');assert.equal(result.scope,'series');assert.equal(result.language,'de');
});
test('English fallback is explicit; no language is inferred from its name',async()=>{
 const result=await researchTmdbTrailer(title,{request:async(path,params)=>path.startsWith('find/')?{movie_results:[{id:12}]}:{id:12,results:params.language==='de-DE'?[]:[{...video,iso_639_1:'en',name:'Official Trailer'}]}});
 assert.equal(result.language,'en');assert.equal(result.status,'ok');
});
test('No trailer and wrong parent identity do not produce invented links',async()=>{
 const missing=await researchTmdbTrailer(title,{request:async path=>path.startsWith('find/')?{movie_results:[{id:12}]}:{id:12,results:[]}});assert.equal(missing.status,'missing');assert.equal(missing.youtubeId,undefined);assert.ok(missing.checkedAt);
 const wrong=await researchTmdbTrailer(title,{request:async path=>path.startsWith('find/')?{movie_results:[{id:12}]}:{id:13,results:[video]}});assert.equal(wrong.status,'error');assert.equal(wrong.youtubeId,undefined);assert.equal(wrong.checkedAt,null);
});
test('API token is sent only to TMDB in the header, never returned on errors; redirects are rejected',async()=>{
 const token='isolated-mock-token';const request=createTmdbTransport(token,async(url,options)=>{assert.equal(new URL(String(url)).origin,'https://api.themoviedb.org');assert.ok(!String(url).includes(token));assert.equal((options?.headers as Record<string,string>).Authorization,'Bearer '+token);assert.equal(options?.redirect,'error');return new Response(JSON.stringify({status_message:token}),{status:401});});
 const result=await researchTmdbTrailer(title,{request});assert.equal(result.status,'error');assert.ok(!JSON.stringify(result).includes(token));
});
test('429 honors Retry-After and stops the source sequence',async()=>{
 let calls=0;const request=createTmdbTransport('mock',async()=>{calls++;return new Response('',{status:429,headers:{'Retry-After':'7200'}});});const start=Date.now();const result=await researchTmdbTrailer(title,{request});assert.equal(calls,1);assert.equal(result.status,'error');assert.ok(Date.parse(result.retryAt!)>=start+7199000);assert.equal(result.checkedAt,null);
});
test('Cache key includes provider, exact identity and season so old wrong links are not reused',()=>{
 const identity={id:'ts12',imdbId:'tt12',type:'series' as const,season:1};assert.notEqual(trailerCacheKey(identity),trailerCacheKey({...identity,season:2}));assert.notEqual(trailerCacheKey(identity),trailerCacheKey({...identity,imdbId:'tt13'}));assert.match(trailerCacheKey(identity),/tmdb/);
});
test('Wrapper without configured token does not reuse a legacy JustWatch trailer',async()=>{
 const saved=process.env.TMDB_READ_ACCESS_TOKEN;delete process.env.TMDB_READ_ACCESS_TOKEN;try{const result=await getStreamingTrailer({...title,id:'tm12',title:'Test',url:'https://www.justwatch.com/de/Film/test',netflixUrl:'https://www.netflix.com/title/12',addedAt:'2026-11-11'});assert.equal(result.status,'not_configured');assert.equal(result.youtubeId,undefined);assert.equal(result.checkedAt,null);}finally{if(saved===undefined)delete process.env.TMDB_READ_ACCESS_TOKEN;else process.env.TMDB_READ_ACCESS_TOKEN=saved;}
});
