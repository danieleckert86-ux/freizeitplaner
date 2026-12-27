import test from 'node:test';
import assert from 'node:assert/strict';
import {bikeDestinations,bikeView,type BikeReport} from '../lib/bike-destinations.ts';
import {parseMariandl,parseWeitmannsee,parseKloster,parseSommerkeller,parseWellenburg,parseLauterbacher,parseScherneck} from '../lib/bike-status.ts';
const fresh=(r:Omit<BikeReport,'checkedAt'|'fresh'>):BikeReport=>({...r,checkedAt:'2026-12-27T18:00Z',fresh:true});
test('all seven destinations use routed distances and fit 90 minute limit',()=>{
 assert.equal(bikeDestinations.length,7);
 assert.ok(bikeDestinations.every(d=>d.minutes<=90&&d.minutes>=d.km*4-1));
 assert.ok(bikeDestinations.every((d,i)=>!i||d.km>=bikeDestinations[i-1].km));
});
test('dated Weitmannsee hours override stale footer',()=>{
 const r=fresh(parseWeitmannsee('<p>Do – So 11:30 - 20:00 an Feiertagen geöffnet</p><p>Aktuelle Öffnungszeiten gültig seit 17.11.2026</p><footer>Di – So 11:30 – 21 Uhr</footer>'));
 assert.equal(r.intervals?.length,4);
 assert.equal(bikeView(r,new Date('2026-12-29T12:00Z'),55).state,'closed');
 assert.equal(bikeView(r,new Date('2026-12-27T18:30Z'),55).arrival,'Bei Ankunft regulär geschlossen.');
 assert.equal(bikeView(r,new Date('2027-01-06T12:00Z'),55).state,'unknown');
 assert.throws(()=>parseWeitmannsee('<footer>Di – So 11:30 – 21 Uhr</footer>'));
});
test('Mariandl winter vacation wins over opening hours',()=>{
 const r=fresh(parseMariandl('<p>Wir haben dieses Jahr von 25.05 bis 07.06 und von 21.12 bis 03.01.2027 geschlossen.</p><p>Adresse Unterzell 2 Öffnungszeiten 09:00 - 18:00 Uhr Donnerstag 09:00 - 18:00 Uhr Freitag 09:00 - 18:00 Uhr Samstag 09:00 - 18:00 Uhr Sonntag 09:00 - 18:00 Uhr Feiertage Montag - Mittwoch: Ruhetag</p>'));
 assert.deepEqual(r.closure,{start:'2026-12-21',end:'2027-01-03',label:'Betriebsurlaub bis 03.01.2027'});
 assert.equal(bikeView(r,new Date('2027-01-03T11:00Z'),45).state,'closed');
 assert.equal(bikeView(r,new Date('2027-01-07T11:00Z'),45).state,'open');
 assert.equal(bikeView({...r,fresh:false},new Date('2027-01-07T11:00Z'),45).state,'unknown');
});
test('Klosterstüble explicit special closing dates override schedule',()=>{
 const r=fresh(parseKloster('<p>Dienstag–Sonntag11:00–21:00 Uhr Montag Ruhetag · Geschlossen: Heiligabend, 29. und 30. Dezember 2026 sowie Silvester.</p>'));
 assert.equal(r.specialDays?.length,4);
 assert.equal(bikeView(r,new Date('2026-12-29T11:00Z'),85).state,'closed');
 assert.equal(bikeView(r,new Date('2026-12-27T11:00Z'),85).state,'open');
});
test('Sommerkeller operator ampels and seasonal break; conflicting markers fail closed-to-unknown',()=>{
 const r=fresh(parseSommerkeller('<p>Der Sommerkeller macht Winterpause.</p><img class="blink-ampel" src="/ampel_red.png">'));
 assert.equal(bikeView(r,new Date('2026-12-27T11:00Z'),70).label,'Geschlossen · Saisonpause');
 assert.equal(parseSommerkeller('<img class="blink-ampel" src="/ampel_green.png">').indicator,'open');
 assert.throws(()=>parseSommerkeller('<img class="blink-ampel" src="/ampel_red.png"><img class="blink-ampel" src="/ampel_green.png">'));
});
test('Wellenburg separate restaurant windows, outdoor weather and closure',()=>{
 const r=fresh(parseWellenburg('<p>Unsere Öffnungszeiten Montag geschlossen Dienstag geschlossen Mittwoch 17:30–22:00 Donnerstag 17:30–22:00 Freitag 17:30–22:00 Samstag 11:30–14:00 17:30–22:00 Sonntag 11:30–14:00 17:30–22:00 Online bestellen</p>','<p>24.12.2026: geschlossen 31.12.2026: Silvestermenü ausgebucht 01.01.2027: Neujahr geschlossen Nutzen Sie</p>','<p>in den Sommermonaten bei geeigneter Witterung täglich ab 11:00 Uhr geöffnet</p>'));
 assert.equal(bikeView(r,new Date('2026-12-27T13:30Z'),55).state,'closed');
 assert.equal(bikeView(r,new Date('2027-06-15T11:00Z'),55).state,'unknown');
 assert.equal(bikeView(r,new Date('2026-12-31T16:30Z'),55).state,'closed');
});
test('weather-dependent lakeside and hilltop sources do not claim live green status',()=>{
 const r=fresh(parseLauterbacher('<p>Ganzjährig geöffnet Mittwoch - Sonntag 11.30-22 Uhr 31.12. geschlossen</p>'));
 assert.equal(bikeView(r,new Date('2026-12-27T11:00Z'),40).state,'unknown');
 assert.equal(bikeView(r,new Date('2026-12-31T11:00Z'),40).state,'closed');
 const s=fresh(parseScherneck('<p>Am 1. und 2. Weihnachtsfeiertag haben wir von 11:30 – 15:00 Uhr geöffnet! Kleine Karte – Weihnachten 2026 Donnerstag – Sonntag & an Feiertagen 12:00 – 21:00 Uhr geöffnet. Öffnungszeiten können witterungsbedingt variieren.</p>'));
 assert.equal(bikeView(s,new Date('2026-12-26T14:30Z'),70).state,'closed');
 assert.equal(bikeView(s,new Date('2026-12-27T14:30Z'),70).state,'unknown');
});
