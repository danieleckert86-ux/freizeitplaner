import test from 'node:test';
import assert from 'node:assert/strict';
import {parseParkhaeusl,parseKulperhuette,parseSchwarzeKiste,parseFlosslaende,parseKahnfahrt,parseJaegerhaus} from '../lib/walk-status.ts';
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
 assert.match(walkView(black,new Date('2026-12-27T18:00Z'),65).label,/Heute bereits geschlossen · laut Verzeichnis/);
 assert.throws(()=>parseSchwarzeKiste('<title>Schwarze Kiste</title><p>Haunstetter Straße</p><table>'+table+'</table>'));
});
test('the six destination cards ordered by walking distance',()=>assert.deepEqual(walkDestinations.map(d=>d.id),['kahnfahrt','flosslaende','parkhaeusl','kulperhuette','schwarze-kiste','jaegerhaus']));
const floss=fresh(parseFlosslaende('<details><summary>Aktuelle Öffnungszeiten &amp; Sonderzeiten</summary><dl>'+['Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag','Sonntag'].map(d=>'<dt>'+d+'</dt><dd>11:30–22:00 Uhr · Küche bis 21:00 Uhr</dd>').join('')+'</dl><p>31.12.2026: 11:30–22:00 Uhr · Küche 11:30–21:00 Uhr</p><p>01.01.2027: Geschlossen</p></details>'));
test('Floßlände uses date-specific holiday exceptions and kitchen times',()=>{
 assert.equal(walkView(floss,new Date('2026-12-27T18:00Z'),35).state,'open');
 assert.equal(walkView(floss,new Date('2027-01-01T12:00Z'),35).state,'closed');
 assert.match(walkView(floss,new Date('2026-12-31T12:00Z'),35).hours,/Küche 11:30–21:00/);
 assert.equal(floss.specialDays?.length,2);
});
const jag=fresh(parseJaegerhaus('<dl class="hours-list"><div><dt>Donnerstag – Sonntag</dt><dd>11:00–21:00 Uhr</dd></div><div><dt>Montag – Mittwoch</dt><dd>Geschlossen</dd></div><div><dt>Betriebsurlaub</dt><dd>22.12.2026 bis 03.02.2027</dd></div></dl>'));
test('Jägerhaus parses winter vacation and week wrap including Sundays',()=>{
 assert.equal(jag.intervals?.length,4);
 assert.equal(walkView(jag,new Date('2026-12-27T14:00Z'),90).state,'closed');
 assert.match(walkView(jag,new Date('2027-02-03T14:00Z'),90).hours,/03.02.2027/);
 assert.equal(walkView(jag,new Date('2027-02-04T12:00Z'),90).state,'open');
 assert.equal(walkView(jag,new Date('2027-02-08T12:00Z'),90).hours,'Heute Ruhetag');
});
const kahn=fresh(parseKahnfahrt('<p>Bis zum 4. Oktober 2026 haben wir noch für Sie geöffnet!</p><p>Kiosk/Café Kahnfahrt und Bootsverleih: Samstag12:00 – 22:00Sonntag11:00 – 22:00MontagGeschlossenDi – Fr15:00 – 22:00Da im Außenbereich</p>'));
test('Kahnfahrt season end overrides regular hours but does not assert closure indefinitely',()=>{
 assert.equal(kahn.seasonEnd,'2026-10-04');assert.equal(kahn.intervals?.length,6);
 assert.equal(walkView(kahn,new Date('2026-12-27T14:00Z'),25).state,'closed');
 assert.equal(walkView(kahn,new Date('2027-05-02T14:00Z'),25).state,'unknown');
 assert.equal(walkView(kahn,new Date('2026-10-04T14:00Z'),25).state,'unknown');
});
test('Floßlände simpler official footer still preserves known one-off New Year closure',()=>{
 const footer=fresh(parseFlosslaende('<p>Wir sind für dich da '+['Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag','Sonntag'].map(d=>d+': 11:30 – 22:00 Uhr').join(' ')+'</p>'));
 assert.equal(walkView(footer,new Date('2027-01-01T12:00Z'),35).state,'closed');
 assert.equal(walkView(footer,new Date('2026-12-27T18:00Z'),35).state,'open');
});
