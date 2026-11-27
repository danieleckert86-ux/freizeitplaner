import {test} from 'node:test';
import assert from 'node:assert/strict';
import {collectNetflixWeek,netflixDates,netflixQuery,parseNetflixDay,type Connection,type StreamingDay} from '../lib/streaming.ts';
const now=new Date('2026-11-11T15:00:00Z'),date='2026-11-11';
function entry(id='tm1',score:number|null=8){return {cursor:id,newOffer:{standardWebURL:'https://www.netflix.com/title/70109893',dateCreated:date,newElementCount:0,country:'DE',package:{shortName:'nfx'}},node:{__typename:'Movie',id,content:{title:'Beispiel',fullPath:'/de/Film/beispiel',originalReleaseYear:2025,posterUrl:'/poster/12/{profile}/bild.{format}',externalIds:{imdbId:'tt1234567'},scoring:{imdbScore:score,imdbVotes:200}}}};}
function connection(edges:unknown[]=[],more=false,total=edges.length){return {totalCount:total,edges,pageInfo:{hasNextPage:more,endCursor:'cursor'}} as Connection;}
function response(first:Connection=connection()){return {data:Object.fromEntries(Array.from({length:14},(_,i)=>['d'+i,i===0?first:connection()]))};}
function forQuery(data:ReturnType<typeof response>,query:string){
 const dates=[...query.matchAll(/date:"(\d{4}-\d{2}-\d{2})"/g)].map(m=>m[1]);const all=netflixDates(now);
 return {data:Object.fromEntries(dates.map((d,i)=>['d'+i,data.data['d'+all.indexOf(d)]]))};
}
function cache(){const values=new Map<string,StreamingDay>();return {values,read:async(k:string)=>values.get(k),write:async(k:string,v:StreamingDay)=>{values.set(k,v);}};}
test('Fourteen Berlin calendar days include today and exclude day fifteen across UTC midnight',()=>{assert.deepEqual(netflixDates(new Date('2026-11-10T23:30:00Z')),['2026-11-11','2026-11-10','2026-11-09','2026-11-08','2026-11-07','2026-11-06','2026-11-05','2026-11-04','2026-11-03','2026-11-02','2026-11-01','2026-10-31','2026-10-30','2026-10-29']);assert.match(netflixQuery([date]),/first:100/);});
test('Netflix facts, IMDb identity, score and source date are retained; no fake release date',()=>{const [t]=parseNetflixDay(connection([entry()]),date,now.toISOString());assert.equal(t.rating,8);assert.equal(t.ratingSource,'IMDb');assert.equal(t.imdbId,'tt1234567');assert.equal(t.addedAt,date);assert.equal(t.year,2025);assert.equal(t.poster,'https://images.justwatch.com/poster/12/s332/bild.jpg');assert.equal(t.ratingCheckedAt,now.toISOString());assert.equal(parseNetflixDay(connection([entry('tm1',null)]),date,now.toISOString())[0].rating,undefined);});
test('Foreign providers, unsafe links and mismatched dates are excluded, valid peers survive as partial',async()=>{const invalid=entry('tm2');invalid.newOffer.standardWebURL='https://evil.example/title/1';const result=await collectNetflixWeek({now,...cache(),request:async q=>forQuery(response(connection([entry(),invalid])),q)});assert.equal(result.status,'partial');assert.equal(result.titles.length,1);assert.equal(result.days[0].received,2);assert.equal(result.days[0].status,'partial');const wrong=entry();wrong.newOffer.dateCreated='2026-11-10';assert.equal(parseNetflixDay(connection([wrong]),date,now.toISOString()).length,0);assert.throws(()=>parseNetflixDay({edges:[]},date,now.toISOString()));});
test('Seasons and episodes aggregate once per show using the latest addition',async()=>{const c=entry();const show={id:'ts12',content:{...c.node.content,fullPath:'/de/Serie/test'}};const season={...c,newOffer:{...c.newOffer,newElementCount:1},node:{__typename:'Season',id:'tss1',content:{title:'Staffel 2',fullPath:'/de/Serie/test/Staffel-2',seasonNumber:2},show}};const result=await collectNetflixWeek({now,...cache(),request:async q=>forQuery(response(connection([season,season])),q)});assert.equal(result.titles.length,1);assert.equal(result.titles[0].id,'ts12');assert.equal(result.titles[0].type,'series');assert.equal(result.titles[0].season,2);assert.equal(result.titles[0].newEpisodes,1);});
test('Paginated days are fetched completely; unchanged cached week causes no extra source call',async()=>{const store=cache();let calls=0;const result=await collectNetflixWeek({now,...store,request:async q=>{calls++;if(q.includes('after:'))return {data:{d0:connection([entry('tm2')],false,2)}};return forQuery(response(connection([entry()],true,2)),q);}});assert.equal(calls,6);assert.equal(result.status,'ok');assert.equal(result.received,2);assert.equal(result.titles.length,2);await collectNetflixWeek({now:new Date(+now+60000),...store,request:async()=>{throw Error('Must not request cached data');}});assert.equal(calls,6);});
test('429 and timeouts keep actual successful timestamps and valid cached titles, then back off',async()=>{const store=cache();const first=await collectNetflixWeek({now,...store,request:async q=>forQuery(response(connection([entry()])),q)});let calls=0;const later=new Date(+now+3600001);const stale=await collectNetflixWeek({now:later,...store,request:async()=>{calls++;throw Error('JustWatch-Abruf fehlgeschlagen (HTTP 429).');}});assert.equal(stale.status,'partial');assert.equal(stale.days[0].status,'stale');assert.equal(stale.days[0].checkedAt,first.days[0].checkedAt);assert.equal(stale.titles.length,1);assert.match(stale.days[0].error!,/429/);await collectNetflixWeek({now:new Date(+later+60000),...store,request:async()=>{calls++;throw Error('timeout');}});assert.equal(calls,1);});
test('A failed day cannot erase independently valid days or masquerade as successful zero',async()=>{const r=response(connection([entry()]));r.data.d1=null as unknown as Connection;const partial=await collectNetflixWeek({now,...cache(),request:async q=>forQuery(r,q)});assert.equal(partial.status,'partial');assert.equal(partial.days[1].checkedAt,null);assert.equal(partial.days[1].status,'error');assert.equal(partial.titles.length,1);const failed=await collectNetflixWeek({now,...cache(),request:async()=>{throw Error('timeout');}});assert.equal(failed.status,'error');assert.equal(failed.checkedAt,null);});

test('Netflix query requests production countries and retains codes without inferring language',()=>{
 assert.match(netflixQuery([date]),/productionCountries/);const e=entry();Object.assign(e.node.content,{productionCountries:['IN','US'],originalLanguage:'de'});
 assert.deepEqual(parseNetflixDay(connection([e]),date,now.toISOString())[0].productionCountries,['IN','US']);
 assert.deepEqual(parseNetflixDay(connection([entry()]),date,now.toISOString())[0].productionCountries,[]);
});

test('Netflix window retains a title added thirteen days ago and reports the full 14-day boundary',async()=>{
 const data=response(connection([entry()]));const older=entry('tm14');older.newOffer.dateCreated='2026-10-29';data.data.d13=connection([older]);
 const result=await collectNetflixWeek({now,...cache(),request:async q=>forQuery(data,q)});assert.equal(result.status,'ok');assert.equal(result.days.length,14);assert.equal(result.from,'2026-10-29');assert.equal(result.to,'2026-11-11');assert.deepEqual(result.titles.map(t=>t.id),['tm1','tm14']);
});

test('Fourteen days use bounded three-day batches below the live JustWatch complexity limit',async()=>{
 const batches:number[]=[];
 const result=await collectNetflixWeek({now,...cache(),request:async q=>{
  const size=[...q.matchAll(/date:/g)].length;batches.push(size);
  if(size>3)return {errors:[{message:'operation has complexity 397800, which exceeds the limit of 350000'}]};
  return forQuery(response(connection([entry()])),q);
 }});
 assert.deepEqual(batches,[3,3,3,3,2]);assert.equal(result.status,'ok');assert.equal(result.days.length,14);assert.equal(result.titles.length,1);
});
test('GraphQL provider errors retain their actual reason; valid peers and later batches survive',async()=>{
 let calls=0;
 const result=await collectNetflixWeek({now,...cache(),request:async q=>{
  const data=forQuery(response(connection([entry()])),q);calls++;
  if(calls===1){data.data.d1=null as unknown as Connection;return {...data,errors:[{message:'Provider field unavailable',path:['d1']}]};}
  return data;
 }});
 assert.equal(calls,5);assert.equal(result.days[1].status,'error');assert.match(result.days[1].error!,/Provider field unavailable/);assert.equal(result.days[1].checkedAt,null);
 assert.equal(result.days.filter(d=>d.status==='ok').length,13);assert.equal(result.titles.length,1);
});
test('A non-contiguous subset of expired days maps local aliases to the correct dates',async()=>{
 const store=cache();await collectNetflixWeek({now,...store,request:async q=>forQuery(response(),q)});
 const expired=netflixDates(now).filter((_,i)=>[2,5,9,13].includes(i));
 for(const day of expired){const old=store.values.get('day:country-v2:'+day)!;store.values.set('day:country-v2:'+day,{...old,attemptedAt:new Date(+now-3600001).toISOString()});}
 const queried:string[]=[];
 const result=await collectNetflixWeek({now,...store,request:async q=>{
  const dates=[...q.matchAll(/date:"(\d{4}-\d{2}-\d{2})"/g)].map(m=>m[1]);queried.push(...dates);
  return {data:Object.fromEntries(dates.map((d,i)=>{const e=entry('tm'+(100+netflixDates(now).indexOf(d)));e.newOffer.dateCreated=d;return ['d'+i,connection([e])];}))};
 }});
 assert.deepEqual(queried,expired);assert.equal(result.status,'ok');assert.deepEqual(result.titles.map(t=>t.addedAt),expired);
});

test('Legacy bulk failures retry once immediately; valid cached dates and timestamps remain unchanged',async()=>{
 const store=cache();const first=await collectNetflixWeek({now,...store,request:async q=>forQuery(response(),q)});
 const key='day:country-v2:'+date,old=store.values.get(key)!;
 store.values.set(key,{...old,fetchVersion:undefined,status:'stale',error:'JustWatch hat für diesen Tag keine auswertbaren Daten geliefert.'});
 let calls=0;const result=await collectNetflixWeek({now:new Date(+now+60000),...store,request:async q=>{calls++;return forQuery(response(connection([entry()])),q);}});
 assert.equal(calls,1);assert.equal(result.status,'ok');assert.equal(result.days[0].fetchVersion,2);
 assert.equal(result.days[1].checkedAt,first.days[1].checkedAt);
 const fixed=store.values.get(key)!;store.values.set(key,{...fixed,status:'stale',error:'JustWatch hat für diesen Tag keine auswertbaren Daten geliefert.'});
 let unexpected=0;await collectNetflixWeek({now:new Date(+now+61000),...store,request:async()=>{unexpected++;throw Error('No immediate repeat of a new-protocol failure');}});
 assert.equal(unexpected,0);
});
