import test from 'node:test';
import assert from 'node:assert/strict';
import {eventDateLabel} from '../lib/event-date-label.ts';
import {upcomingCategoryEvents,type CategoryEvent} from '../lib/event-categories.ts';
test('dates retain weekday and year in Berlin without rolling invalid dates forward',()=>{assert.match(eventDateLabel('2027-02-21'),/21\.02\.2027/);for(const d of [undefined,'2026-02-30','invalid'])assert.equal(eventDateLabel(d),'Datum noch nicht bestätigt');});
test('ongoing markets show next actual occurrence and retain gaps after cached reads',()=>{const e:CategoryEvent={id:'x',title:'Markt',url:'https://example.org',date:'2026-11-13',location:'Augsburg',source:'x',occurrences:[{date:'2026-11-13'},{date:'2026-11-16'},{date:'2026-11-20'}]};const r=upcomingCategoryEvents([e],new Date('2026-11-14T12:00:00Z'));assert.equal(r[0].date,'2026-11-16');assert.equal(r[0].occurrences?.length,2);assert.equal(e.date,'2026-11-13');assert.equal(upcomingCategoryEvents([e],new Date('2026-11-21T12:00:00Z')).length,0);});
