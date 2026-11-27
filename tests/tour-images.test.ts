import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {tourImage} from '../lib/tour-images.ts';
test('known current tour photos are local JPEGs while future artwork is not replaced by old editions',()=>{const text=fs.readFileSync(new URL('../lib/tour-images.ts',import.meta.url),'utf8');const urls=[...text.matchAll(/"(https:[^"]+)":/g)].map(m=>m[1]);assert.equal(urls.length,4);for(const url of urls){const path=tourImage(url);assert.ok(path.startsWith('/tours/'));const bytes=fs.readFileSync(new URL('../public'+path,import.meta.url));assert.equal(bytes.readUInt16BE(0),0xffd8);}assert.equal(tourImage('https://example.org/new-2028.jpg'),'https://example.org/new-2028.jpg');});

import {eventTourImage} from '../lib/tour-images.ts';
test('Bike 2027 has its exact local edition cover even without an image field; future editions keep their own art',()=>{assert.equal(eventTourImage({title:'Bike Film Tour 2027',url:'https://de.bikefilmtour.eu/de/tickets/bike-film-tour-2027-cinemaxx-2027-04-30-20-00'}),'/tours/bike.jpg');assert.equal(eventTourImage({title:'Bike Film Tour 2028',url:'https://de.bikefilmtour.eu/de/tickets/bike-film-tour-2028-cinemaxx',image:'https://example.org/new.jpg'}),'https://example.org/new.jpg');});

import {leisureTours} from '../lib/leisure-tours.ts';
test('every leisure tour has a real local WebP photo rather than an empty or remote placeholder',()=>{
 for(const tour of leisureTours){
  assert.match(tour.image,/^\/images\/tours\/[a-z0-9-]+\.webp$/,tour.id);
  const data=fs.readFileSync(new URL('../public'+tour.image,import.meta.url));
  assert.equal(data.toString('ascii',0,4),'RIFF',tour.id);assert.equal(data.toString('ascii',8,12),'WEBP',tour.id);
  assert.ok(data.length>3000,`${tour.id}: photo is too small / placeholder`);assert.ok(tour.credit,tour.id);
 }
});
