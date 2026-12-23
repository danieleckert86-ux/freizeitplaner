import test from 'node:test';import assert from 'node:assert/strict';
import {eventDays,eventOnDay} from '../lib/event-date-filter.ts';
test('Single-day filter includes exact dates and ongoing ranges; excludes unverified dates',()=>{assert.equal(eventOnDay({date:'2026-11-14'},'2026-11-14'),true);assert.equal(eventOnDay({date:'2026-11-14'},'2026-11-15'),false);assert.equal(eventOnDay({date:'2026-10-01',endDate:'2026-11-15'},'2026-11-14'),true);assert.equal(eventOnDay({date:'2026-10-01',endDate:'2026-11-15'},'2026-11-16'),false);assert.equal(eventOnDay({},'2026-11-14'),false);assert.equal(eventOnDay({},'all'),true);});
test('Date choices include every day once across year and daylight-saving boundaries',()=>{const days=eventDays('2026-12-28','2027-01-10');assert.equal(days.length,14);assert.equal(days[0].label,'Heute');assert.equal(days[1].label,'Morgen');assert.equal(days.at(-1)?.value,'2027-01-10');assert.equal(eventDays('2026-10-24','2026-10-27').length,4);});
import {eventPeriodRange} from '../lib/event-date-filter.ts';
test('Four mutually exclusive calendar periods use inclusive Berlin calendar dates',()=>{
 assert.deepEqual(eventPeriodRange('2026-12-24','today'),{start:'2026-12-24',end:'2026-12-24'});
 assert.deepEqual(eventPeriodRange('2026-12-24','weekend'),{start:'2026-12-26',end:'2026-12-27'});
 assert.deepEqual(eventPeriodRange('2026-12-26','weekend'),{start:'2026-12-26',end:'2026-12-27'});
 assert.deepEqual(eventPeriodRange('2026-12-27','weekend'),{start:'2027-01-02',end:'2027-01-03'});
 assert.deepEqual(eventPeriodRange('2026-12-28','week'),{start:'2026-12-28',end:'2027-01-03'});
 assert.deepEqual(eventPeriodRange('2026-10-24','weekend'),{start:'2026-10-24',end:'2026-10-25'});
 assert.deepEqual(eventPeriodRange('2026-12-24','all'),{start:'2026-12-24'});
});
