import test from 'node:test';import assert from 'node:assert/strict';
import {collectNetflixWeek,parseNetflixDay,netflixQuery,netflixDates,streamingProvider,type Connection,type StreamingDay} from '../lib/streaming.ts';
import {trailerCacheKey} from '../lib/streaming-trailer.ts';
const now=new Date('2026-11-12T12:00:00Z');
function entry(provider:'netflix'|'disney',date='2026-11-12') {return {cursor:'a',newOffer:{standardWebURL:provider==='disney'?'https://www.disneyplus.com/browse/entity-123':'https://www.netflix.com/title/123',dateCreated:date,country:'DE',package:{shortName:provider==='disney'?'dnp':'nfx'}},node:{__typename:'Movie',id:'tm123',content:{title:'Movie',fullPath:'/de/Film/movie',originalReleaseYear:2025,externalIds:{imdbId:'tt123'},scoring:{imdbScore:8,imdbVotes:200}}}};}
const connection=(edges:unknown[])=>({totalCount:edges.length,edges,pageInfo:{hasNextPage:false}} as Connection);
test('Only supported providers accepted; Netflix remains the default',()=>{assert.equal(streamingProvider(null),'netflix');assert.equal(streamingProvider('disney'),'disney');assert.equal(streamingProvider('other'),undefined);assert.match(netflixQuery(['2026-11-12']),/packages:\["nfx"\]/);assert.match(netflixQuery(['2026-11-12'],undefined,'disney'),/packages:\["dnp"\]/);});
test('Disney identity, rating and watch URL are retained; other providers cannot enter the catalog',()=>{
 const [title]=parseNetflixDay(connection([entry('disney'),entry('netflix')]),'2026-11-12',now.toISOString(),'disney');assert.equal(title.provider,'disney');assert.equal(title.rating,8);assert.match(title.watchUrl!,/^https:\/\/www.disneyplus.com\//);assert.equal(title.netflixUrl,undefined);
 assert.equal(parseNetflixDay(connection([entry('disney')]),'2026-11-12',now.toISOString(),'netflix').length,0);
 const bad=entry('disney');bad.newOffer.standardWebURL='https://www.disneyplus.com.evil.test/browse/entity-123';assert.equal(parseNetflixDay(connection([bad]),'2026-11-12',now.toISOString(),'disney').length,0);
});
test('Provider caches remain separate even for the same title and date',async()=>{
 const values=new Map<string,StreamingDay>(),cache={read:async(k:string)=>values.get(k),write:async(k:string,v:StreamingDay)=>{values.set(k,v);}};
 for(const provider of ['netflix','disney'] as const){let calls=0;const result=await collectNetflixWeek({provider,now,...cache,request:async q=>{calls++;assert.match(q,new RegExp('packages:\\["'+(provider==='disney'?'dnp':'nfx')+'"\\]'));const dates=[...q.matchAll(/date:"(\d{4}-\d{2}-\d{2})"/g)].map(m=>m[1]);return {data:Object.fromEntries(dates.map((d,i)=>['d'+i,connection(d===netflixDates(now)[0]?[entry(provider,d)]:[])]))};}});assert.equal(calls,5);assert.equal(result.status,'ok');assert.equal(result.titles[0].provider,provider);}
 assert.equal(values.size,28);
});
test('Trailer keys isolate Disney while retaining established Netflix keys',()=>{const title={id:'tm1',type:'movie' as const,imdbId:'tt1'};assert.equal(trailerCacheKey(title),trailerCacheKey({...title,provider:'netflix'}));assert.notEqual(trailerCacheKey(title),trailerCacheKey({...title,provider:'disney'}));});
test('Prime Video accepts the German subscription package and official title link only',()=>{
 assert.equal(streamingProvider('prime'),'prime');
 assert.match(netflixQuery(['2026-11-12'],undefined,'prime'),/packages:\["amp"\]/);
 const e=entry('netflix');
 e.newOffer.package.shortName='amp';
 e.newOffer.standardWebURL='https://watch.amazon.de/detail?gti=amzn1.dv.gti.703af90d-c136-4eb5-9a94-d7acab4afa63';
 const [prime]=parseNetflixDay(connection([e]),'2026-11-12',now.toISOString(),'prime');
 assert.equal(prime.provider,'prime');assert.equal(prime.rating,8);assert.equal(prime.netflixUrl,undefined);
 assert.ok(prime.watchUrl?.startsWith('https://watch.amazon.de/detail?gti='));
 assert.equal(parseNetflixDay(connection([e]),'2026-11-12',now.toISOString(),'netflix').length,0);
 assert.equal(parseNetflixDay(connection([{...e,newOffer:{...e.newOffer,package:{shortName:'amz'}}}]),'2026-11-12',now.toISOString(),'prime').length,0);
 assert.equal(parseNetflixDay(connection([{...e,newOffer:{...e.newOffer,standardWebURL:'https://watch.amazon.de.evil.test/detail?gti=amzn1.dv.gti.test'}}]),'2026-11-12',now.toISOString(),'prime').length,0);
 assert.notEqual(trailerCacheKey(prime),trailerCacheKey({...prime,provider:'disney'}));
});
test('Prime feed maintains isolated cache keys for the full two-week interval',async()=>{
 const values=new Map<string,StreamingDay>();
 const result=await collectNetflixWeek({provider:'prime',now,read:async k=>values.get(k),write:async(k,v)=>{values.set(k,v)},request:async q=>({data:Object.fromEntries([...q.matchAll(/date:"(\d{4}-\d{2}-\d{2})"/g)].map((_,i)=>['d'+i,connection([])]))})});
 assert.equal(result.status,'ok');assert.equal(values.size,14);assert.ok([...values.keys()].every(k=>k.startsWith('day:prime-country-v1:')));
});
