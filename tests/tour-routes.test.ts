import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {leisureTours,matchesHikeProfile} from '../lib/leisure-tours.ts';
test('all hikes and mapped sled routes have finite, nonzero, ordered source tracks',()=>{
 for(const t of leisureTours.filter(t=>t.kind==='hike'||t.kind==='sled')){
  assert.ok(t.drive.max<=120,`${t.id}: drive exceeds limit`);
  if(t.kind==='hike')assert.ok(matchesHikeProfile(t));
  if(t.id==='eschach')continue;
  const p=new URL(`../public/routes/${t.id}.json`,import.meta.url);assert.ok(existsSync(p),t.id);
  const d=JSON.parse(readFileSync(p,'utf8'));assert.ok(d.points.length>2,t.id);assert.ok(d.source.startsWith('https://'));
  assert.equal(d.hasElevation,true,t.id);
  const es=d.points.map((p:number[])=>p[2]);assert.ok(Math.max(...es)-Math.min(...es)>20,`${t.id}: zero or flat elevation placeholders`);
  let distance=-1;
  for(const point of d.points){assert.ok(point.every((n:unknown)=>typeof n==='number'&&Number.isFinite(n)),t.id);assert.ok(point[0]>47&&point[0]<49,t.id);assert.ok(point[1]>9&&point[1]<12.5,t.id);assert.ok(point[3]>=distance,t.id);distance=point[3];}
 }
});
test('blue Hornbahn geometry is the descent, not the short access footpath',()=>{
 const d=JSON.parse(readFileSync(new URL('../public/routes/hornbahn.json',import.meta.url),'utf8'));
 assert.ok(d.points.at(-1)[3]>3);assert.ok(d.points[0][2]>d.points.at(-1)[2]+400);
});
test('rental and ascent information remain explicit on every sled card',()=>{
 const sled=leisureTours.filter(t=>t.kind==='sled');assert.ok(sled.length>=10);
 for(const t of sled){assert.ok(t.rental?.place,t.id);assert.ok(t.rental?.url.startsWith('https://'),t.id);assert.ok(t.lift,t.id);}
 assert.ok(sled.find(t=>t.id==='firstalm'));
 assert.ok(sled.find(t=>t.id==='eschach')?.distance===undefined);
});
