import test from 'node:test';
import assert from 'node:assert/strict';
import {OPENINGS_BASELINE,openingSnapshot,openingChange} from '../lib/openings-change.ts';
const now=new Date('2026-12-24T08:30:00Z');
const checkedAt='2026-12-24T08:20:00Z';
const item=(id:number,slug='cafe')=>({id:'ignored',title:'Cafe',url:'https://www.augsburg-city.de/listings/'+id+'-'+slug+'/123-platz'});
const payload=(ids:number[],stamp=checkedAt,status='ok')=>[{id:'openings',status,checkedAt:stamp,items:ids.map(id=>item(id))}];
function store(){
 let data:string|null=null;
 return {getItem:(key:string)=>{assert.equal(key,OPENINGS_BASELINE);return data},setItem:(key:string,value:string)=>{assert.equal(key,OPENINGS_BASELINE);data=value}};
}
test('first successful opening check creates baseline without labeling old entries as new',()=>{
 const storage=store();
 assert.deepEqual(openingChange(storage,payload([1,2]),now),{kind:'initial',count:0,baselineAt:checkedAt});
 assert.deepEqual(openingChange(storage,payload([1,2]),now),{kind:'compared',count:0,baselineAt:checkedAt});
});
test('new opening notifications persist until actually visiting the source; reappearance and slug updates do not count as new',()=>{
 const storage=store();openingChange(storage,payload([1,2]),now);
 const later='2026-12-24T08:25:00Z',next=payload([1,3],later);
 assert.equal(openingChange(storage,next,now)?.count,1);
 assert.equal(openingChange(storage,next,now)?.count,1); // background refresh did not acknowledge
 assert.equal(openingChange(storage,next,now,true)?.count,1);
 assert.equal(openingChange(storage,payload([1,2,3],later),now)?.count,0);
 const updated=[{...next[0],items:[item(1,'renamed-cafe'),item(3)]}];
 assert.equal(openingChange(storage,updated,now)?.count,0);
});
test('failed/stale/outdated/malformed source never updates baseline or reports zero',()=>{
 const storage=store();openingChange(storage,payload([1]),now);
 const before=storage.getItem(OPENINGS_BASELINE);
 for(const p of [payload([2],checkedAt,'stale'),payload([2],checkedAt,'error'),payload([2],'2026-12-24T07:00:00Z'),payload([2],'2026-12-24T08:15:00Z'),payload([],checkedAt),[{id:'openings',status:'ok',checkedAt,items:[{url:'https://example.com/'}]}]]){
  assert.equal(openingChange(storage,p,now,true),null);
  assert.equal(storage.getItem(OPENINGS_BASELINE),before);
 }
 assert.equal(openingSnapshot(payload([1]),now)?.ids[0],'1/123');
});
test('Unavailable storage yields no fabricated opening count',()=>{
 assert.equal(openingChange({getItem(){throw Error()},setItem(){throw Error()}},payload([1]),now),null);
});
