import test from 'node:test';
import assert from 'node:assert/strict';
import {matchesHikeProfile,leisureTours} from '../lib/leisure-tours.ts';
test('hiking limits include boundaries and reject missing, invalid and out-of-range figures',()=>{
 for(const [distance,uphill,expected] of [[8,500,true],[15,900,true],[7.99,650,false],[15.01,650,false],[10,499,false],[10,901,false],[10,NaN,false],[undefined,650,false],[10,undefined,false]] as const)assert.equal(matchesHikeProfile({kind:'hike',distance,uphill}),expected);
});
test('walks and cycle rides do not inherit mountain ascent requirements',()=>{
 assert.equal(matchesHikeProfile({kind:'walk',distance:4}),true);assert.equal(matchesHikeProfile({kind:'bike',distance:38,uphill:100}),true);
});
test('published hikes fit the profile and historical imports retain route-specific notices',()=>{
 const hikes=leisureTours.filter(t=>t.kind==='hike');assert.ok(hikes.length>=4);assert.ok(hikes.every(matchesHikeProfile));
 assert.ok(hikes.find(t=>t.id==='reuterwanne')?.notice?.includes('15.11.'));assert.ok(hikes.find(t=>t.id==='alpspitz')?.notice?.includes('Höhenangst'));
 assert.ok(!hikes.some(t=>['mittelneufnach','ganghofer','zipfelsfall'].includes(t.id)));
});
