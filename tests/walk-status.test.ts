import test from 'node:test';
import assert from 'node:assert/strict';
import {parseParkhaeusl,parseKulperhuette,parseSchwarzeKiste} from '../lib/walk-status.ts';
import {walkDestinations,walkView,berlinClock,type WalkReport} from '../lib/walk-destinations.ts';
const fresh=(r:Omit<WalkReport,'checkedAt'|'fresh'>):WalkReport=>({...r,checkedAt:'2026-12-27T11:00:00Z',fresh:true});
const park=fresh(parseParkhaeusl('<p>Wir sind vom 22.12. - 04.02. in Winterurlaub und freuen uns schon auf ein Wiedersehen mit euch ab dem 5. Februar 2027!</p><!-- <img src="images/open_closed/open.gif"> --><img src="images/open_closed/closed.gif">'));
test('park operator image excludes HTML comments and winter closure wins',()=>{
 assert.equal(park.indicator,'closed');assert.equal(park.closure?.start,'2026-12-22');assert.equal(park.closure?.end,'2027-02-04');
 assert.equal(walkView({...park,indicator:'open'},new Date('2027-02-04T11:00Z'),40).state,'closed');
 assert.equal(walkView({...park,indicator:'open'},new Date('2027-02-05T11:00Z'),40).state,'open');
 assert.throws(()=>parseParkhaeusl('<p>Bei Regen geschlossen.</p>'));
});
const kulper=fresh(parseKulperhuette('<p>im Winter täglich von 11-18 Uhr</p><p>365 Tage im Jahr</p>'));
test('Berlin local time and arrival status, including winter close while walking',()=>{
 assert.equal(berlinClock(new Date('2026-12-27T10:00Z')).minutes,660);
 const a=walkView(kulper,new Date('2026-12-27T15:15Z'),60);
 assert.equal(a.state,'open');assert.match(a.arrival,/Schließzeit|voraussichtlich/);
 assert.equal(walkView(kulper,new Date('2026-12-27T16:30Z'),60).arrival,'Bei Ankunft regulär geschlossen.');
 assert.equal(walkView(kulper,new Date('2026-12-27T17:00Z'),60).state,'closed');
 assert.equal(walkView({...kulper,fresh:false},new Date('2026-12-27T11:00Z'),60).state,'unknown');
});
test('summer extensions are never claimed open after minimum hours',()=>{
 assert.equal(walkView(kulper,new Date('2027-07-14T16:30Z'),60).state,'unknown');
 assert.equal(walkView(kulper,new Date('2027-07-14T15:30Z'),60).arrival,'Bei Ankunft wetterabhängig.');
});
const table=['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'].map(d=>'<tr><td>'+d+'</td><td>11:00 – 18:00 Uhr</td></tr>').join('');
const black=fresh(parseSchwarzeKiste('<title>Schwarze Kiste</title><p>Oberländer Straße 106 b</p><table>'+table+'</table>'));
test('directory hours remain uncertain even inside interval',()=>{
 assert.equal(walkView(black,new Date('2026-12-27T12:00Z'),65).state,'unknown');
 assert.match(walkView(black,new Date('2026-12-27T12:00Z'),65).label,/Laut Verzeichnis geöffnet/);
 assert.match(walkView(black,new Date('2026-12-27T18:00Z'),65).label,/Laut Verzeichnis geschlossen/);
 assert.throws(()=>parseSchwarzeKiste('<title>Schwarze Kiste</title><p>Haunstetter Straße</p><table>'+table+'</table>'));
});
test('the three destination cards ordered by walking distance',()=>assert.deepEqual(walkDestinations.map(d=>d.id),['parkhaeusl','kulperhuette','schwarze-kiste']));
