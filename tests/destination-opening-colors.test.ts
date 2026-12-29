import test from 'node:test';
import assert from 'node:assert/strict';
import {walkView,type WalkReport} from '../lib/walk-destinations.ts';
import {bikeView,type BikeReport} from '../lib/bike-destinations.ts';
const winter:WalkReport={id:'kulperhuette',fresh:true,checkedAt:'2026-12-29T07:17Z',kind:'operator-hours',intervals:Array.from({length:7},(_,day)=>({day,from:660,to:1080})),hoursText:'11–18 Uhr'};
test('Kulperhütte screenshot: grey at 08:17, green from 11, red after close',()=>{
 const early=walkView(winter,new Date('2026-12-29T07:17Z'),60);
 assert.equal(early.state,'later');assert.equal(early.label,'Öffnet heute um 11:00 Uhr');assert.equal(early.hours,'Heute 11:00–18:00 Uhr');assert.equal(early.arrival,'Bei Ankunft noch geschlossen.');
 assert.equal(walkView(winter,new Date('2026-12-29T10:00Z'),60).state,'open');
 const late=walkView(winter,new Date('2026-12-29T17:00Z'),60);
 assert.equal(late.state,'closed');assert.equal(late.label,'Heute bereits geschlossen');
});
test('rest day and announced all-day closure are red; split opening is grey',()=>{
 const r={...winter,intervals:[{day:2,from:660,to:840},{day:2,from:1020,to:1320}]};
 assert.equal(walkView(r,new Date('2026-12-28T12:00Z'),40).label,'Heute geschlossen');
 assert.equal(walkView(r,new Date('2026-12-29T13:00Z'),40).label,'Öffnet heute um 17:00 Uhr');
 assert.equal(walkView({...r,specialDays:[{date:'2026-12-29',intervals:[],label:'Sonderruhetag'}]},new Date('2026-12-29T07:17Z'),40).state,'closed');
 assert.equal(walkView({...r,closure:{start:'2026-12-29',end:'2026-12-29',label:'Betriebsurlaub'}},new Date('2026-12-29T07:17Z'),40).state,'closed');
});
test('uncertain or missing times stay neutral, known later directory hours are grey',()=>{
 const r={...winter,kind:'directory' as const};
 assert.equal(walkView(r,new Date('2026-12-29T07:17Z'),60).state,'later');
 assert.equal(walkView(r,new Date('2026-12-29T11:00Z'),60).state,'unknown');
 assert.equal(walkView({...winter,fresh:false},new Date('2026-12-29T11:00Z'),60).state,'unknown');
 assert.equal(walkView({...winter,kind:'operator-status',indicator:'closed',intervals:undefined},new Date('2026-12-29T07:17Z'),60).state,'unknown');
});
test('bike cards use the same three states',()=>{
 const r:BikeReport={...winter,id:'weitmannsee'};
 assert.equal(bikeView(r,new Date('2026-12-29T07:17Z'),55).state,'later');
 assert.equal(bikeView(r,new Date('2026-12-29T10:00Z'),55).state,'open');
 assert.equal(bikeView(r,new Date('2026-12-29T17:00Z'),55).state,'closed');
});
