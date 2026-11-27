import test from 'node:test';
import assert from 'node:assert/strict';
import {parseSmallConcerts} from '../lib/event-categories.ts';
const now=new Date('2026-11-15T12:00:00Z');
function html(rows:unknown[]){return '<div data-events="'+JSON.stringify(rows).replace(/&/g,'&amp;').replace(/"/g,'&quot;')+'"></div>';}
const base={id:1,name:'Konzert',category:'konzert',startDate:'2026-11-20',timeFormatted:'20:00',location:'Soho Stage, Augsburg',permalink:'https://www.augsburg-city.de/events/1/',thumbnail:'<img data-lz-original-src="https://media2.augsburg-city.de/show.jpg">'};
test('small concerts include music on small stages but exclude club nights, theatre and large halls',()=>{
 const data=parseSmallConcerts(html([base,{...base,id:2,category:'clubland',name:'Party'},{...base,id:3,category:'buehne',name:'Impro-Theater',location:'Kresslesmühle'},{...base,id:4,location:'Schwabenhalle'},{...base,id:5,name:'Soho Song Slam',category:'buehne'}]),now);
 assert.equal(data.events.length,2);assert.equal(data.events[0].time,'20:00');assert.equal(data.events[0].image,'https://media2.augsburg-city.de/show.jpg');
});
test('expired, cancelled, invalid and offsite concert records do not appear',()=>{
 const rows=[{...base,startDate:'2026-11-14'},{...base,canceled:true},{...base,startDate:'2026-02-30'},{...base,permalink:'https://unrelated.example/events/1'}];assert.equal(parseSmallConcerts(html(rows),now).events.length,0);
});
test('duplicate schedules collapse but separate concert times remain',()=>{
 const data=parseSmallConcerts(html([base,base,{...base,timeFormatted:'22:00'}]),now);assert.equal(data.events.length,2);
});
test('missing source structure is an error rather than a false empty programme',()=>{
 assert.throws(()=>parseSmallConcerts('<html>Blocked</html>',now),/fehlt/);
});
