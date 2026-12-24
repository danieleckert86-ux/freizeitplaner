import test from 'node:test';
import assert from 'node:assert/strict';
import {applyFindAction,leisureFindKey,makeFind,parseFindAction,sameFind} from '../lib/hidden-finds.ts';
test('Kino hide stays stable across showtimes and Top 3 refresh, but not across other categories',()=>{
 const find=makeFind('cinema','64355','Film'),data=applyFindAction([],{action:'hide',find});
 assert.equal(data.some(x=>sameFind(x,makeFind('cinema','64355','Renamed'))),true);
 assert.equal(data.some(x=>sameFind(x,makeFind('event','64355','Event'))),false);
 assert.deepEqual(applyFindAction(data,{action:'hide',find}),data);
 assert.deepEqual(applyFindAction(data,{action:'restore',find}),[]);
});
test('Streaming provider and season are not part of title identity, individual Goodbye episodes are',()=>{
 assert.ok(parseFindAction({action:'hide',find:makeFind('streaming','ts488409','Series')}));
 assert.ok(parseFindAction({action:'hide',find:makeFind('goodbye','rtl:2240502','Episode')}));
 assert.equal(sameFind(makeFind('goodbye','rtl:2240502','Episode'),makeFind('goodbye','rtl:2229748','Episode')),false);
});
test('Today and Weekend refresh keep same occurrence hidden, but a different date is not hidden',()=>{
 const idea={date:'2026-12-26',title:' Botanischer   Garten ',place:'AUGSBURG'};
 const normalized={...idea,title:'botanischer garten',place:'Augsburg'};
 const key=leisureFindKey(idea);
 assert.equal(key,leisureFindKey(normalized));
 assert.notEqual(key,leisureFindKey({...idea,date:'2026-12-27'}));
 assert.ok(parseFindAction({action:'hide',find:makeFind('idea',key,'Botanischer Garten')}));
});
test('reject invalid kind, ID, action and oversized title',()=>{
 for(const bad of [{action:'hide',find:{kind:'jobs',item_key:'1',title:'x'}},{action:'hide',find:makeFind('cinema','garbage','x')},{action:'delete',find:makeFind('event','1','x')},{action:'hide',find:makeFind('event','1','x'.repeat(301))}])assert.equal(parseFindAction(bad),null);
});
