import assert from 'node:assert/strict';
import test from 'node:test';
import {publicPersonalEvent,filterPersonalEvents} from '../lib/personal-events.ts';

const row={id:'1',title:'Paddelfest',category:'kayak',event_date:'2027-06-26',end_date:null,start_time:'13:00',location:'Landsberg',description:'Bootstests und gemeinsames Paddeln.',price:null,url:'https://example.org/event',availability:'announced',last_verified_at:'2026-12-23T21:45:00Z'};
test('public event exposes only approved fields',()=>{
 const event=publicPersonalEvent({...row,private_note:'not public'});
 assert.deepEqual(event,row);
});
test('rejects invalid date, category, URL, time, status and end date',()=>{
 for(const bad of [{event_date:'2027-02-30'},{category:'private'},{url:'javascript:alert(1)'},{url:'https://user:pass@example.org'},{start_time:'24:00'},{end_date:'2027-06-25'},{availability:'unknown'}])assert.equal(publicPersonalEvent({...row,...bad}),null);
});
test('filters by category, active range and day; keeps future events in all view',()=>{
 const a=publicPersonalEvent(row)!;
 const b=publicPersonalEvent({...row,id:'2',category:'concerts',event_date:'2027-01-03',end_date:'2027-01-05'})!;
 assert.deepEqual(filterPersonalEvents([a,b],'all','2027-01-04').map(e=>e.id),['2','1']);
 assert.deepEqual(filterPersonalEvents([a,b],'kayak','2027-01-04').map(e=>e.id),['1']);
 assert.deepEqual(filterPersonalEvents([a,b],'all','2027-01-04','2027-01-10','2027-01-04').map(e=>e.id),['2']);
 assert.deepEqual(filterPersonalEvents([a,b],'all','2027-06-27'),[]);
});

test('adds a verified HTTPS image and credit, omits unsafe or missing images',()=>{
 assert.equal(publicPersonalEvent({...row,image_url:'https://example.org/cover.jpg',image_credit:'Foto: Veranstalter'})?.image_url,'https://example.org/cover.jpg');
 assert.equal(publicPersonalEvent({...row,image_url:'https://example.org/cover.jpg',image_credit:'Foto: Veranstalter'})?.image_credit,'Foto: Veranstalter');
 assert.deepEqual(publicPersonalEvent({...row,image_url:'javascript:alert(1)',image_credit:'X'}),row);
});
