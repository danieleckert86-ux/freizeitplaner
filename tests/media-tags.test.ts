import {test} from 'node:test';import assert from 'node:assert/strict';
import {parseAnimeKeywords,researchAnime,getAnimeCheck} from '../lib/media-tags.ts';
test('Explicit anime keywords exclude anime; animation and manga alone do not',()=>{
 assert.equal(parseAnimeKeywords({id:1,keywords:[{name:'anime'}]},1,'movie'),true);
 assert.equal(parseAnimeKeywords({id:1,results:[{name:'japanese animation'}]},1,'series'),true);
 assert.equal(parseAnimeKeywords({id:1,keywords:[{name:'animation'},{name:'based on manga'}]},1,'movie'),false);
 assert.throws(()=>parseAnimeKeywords({id:2,keywords:[{name:'anime'}]},1,'movie'));
 assert.throws(()=>parseAnimeKeywords({id:1},1,'movie'));
});
test('Anime lookup uses exact IMDb identity and movie/TV keyword endpoint',async()=>{
 const paths:string[]=[];const result=await researchAnime({imdbId:'tt123',type:'series',year:2024},{request:async(path)=>{paths.push(path);return path.startsWith('find/')?{tv_results:[{id:1,first_air_date:'2024-01-01'}]}:{id:1,results:[{name:'anime'}]};}});
 assert.deepEqual(paths,['find/tt123','tv/1/keywords']);assert.equal(result.isAnime,true);assert.equal(result.status,'ok');assert.ok(result.checkedAt);
});
test('Unconfigured and ambiguous checks do not invent a negative anime classification',async()=>{
 const none=await researchAnime({imdbId:'tt123',type:'movie'});assert.equal(none.status,'not_configured');assert.equal(none.isAnime,undefined);assert.equal(none.checkedAt,null);
 const ambiguous=await researchAnime({imdbId:'tt123',type:'movie'},{request:async()=>({movie_results:[{id:1},{id:2}]})});assert.equal(ambiguous.status,'missing_identity');assert.equal(ambiguous.isAnime,undefined);
});

test('A transport outage pauses following checks instead of timing out the entire catalogue',async()=>{
 const original=globalThis.fetch,saved=process.env.TMDB_READ_ACCESS_TOKEN;let calls=0;process.env.TMDB_READ_ACCESS_TOKEN='isolated-mock';globalThis.fetch=async()=>{calls++;return new Response('',{status:503});};
 try{const first=await getAnimeCheck({imdbId:'tt9000001',type:'movie'}),second=await getAnimeCheck({imdbId:'tt9000002',type:'movie'});assert.equal(calls,1);assert.equal(first.status,'error');assert.equal(second.status,'error');assert.equal(second.checkedAt,null);assert.equal(second.attemptedAt,null);assert.equal(second.isAnime,undefined);}
 finally{globalThis.fetch=original;if(saved===undefined)delete process.env.TMDB_READ_ACCESS_TOKEN;else process.env.TMDB_READ_ACCESS_TOKEN=saved;}
});
