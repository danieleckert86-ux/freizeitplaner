import test from 'node:test';
import assert from 'node:assert/strict';
import {mergeEventWeek,filterWeekTips} from '../lib/event-week.ts';
import type {CategoryEvent,CategoryOverview,EventCategory} from '../lib/event-categories.ts';
import type {FleaOverview,FleaItem} from '../lib/flea-markets.ts';
const now=new Date('2026-11-16T10:00:00Z');
const event=(title:string,date:string,extra:Partial<CategoryEvent>={}):CategoryEvent=>({id:title,title,date,url:'https://example.org/'+title,location:'Augsburg',source:'Veranstalter',...extra});
const overview=(category:EventCategory,events:CategoryEvent[]):CategoryOverview=>({category,events,sources:[]});
const flea=(items:FleaItem[]):FleaOverview=>({start:'2026-11-16',items,undated:[],past:[],sources:[]});
test('Weekly tips combine every requested category, including talks, within seven Berlin calendar days',()=>{
 const data=mergeEventWeek([
  overview('concerts',[event('Konzert','2026-11-16'),event('Vorbei','2026-11-15'),event('Später','2026-11-23')]),
  overview('spoken',[event('Slam','2026-11-17')]),overview('cityfest',[event('Markt','2026-11-22')]),
  overview('outdoor',[event('Filmtour','2026-11-18')]),overview('talks',[event('Vortrag','2026-11-19')])
 ],flea([{...event('Hofflohmarkt','2026-11-20'),date:'2026-11-20',checkedAt:now.toISOString(),sourceId:'hof',sourceName:'Hof',references:[{name:'Hof',url:'https://example.org/hof',checkedAt:now.toISOString()}]}]),now);
 assert.equal(data.start,'2026-11-16');assert.equal(data.end,'2026-11-22');assert.equal(data.items.length,6);
 assert.equal(filterWeekTips(data.items,'all','outdoor').length,2);
 assert.equal(filterWeekTips(data.items,'2026-11-22','cityfest')[0].title,'Markt');
});
test('Sparse market occurrences never fill unpublished intervening days; past primary date is advanced',()=>{
 const data=mergeEventWeek([overview('cityfest',[event('Markt','2026-11-14',{occurrences:[{date:'2026-11-14'},{date:'2026-11-18'},{date:'2026-11-20'},{date:'2026-11-24'}]})])],null,now);
 assert.deepEqual(data.items[0].dates,['2026-11-18','2026-11-20']);assert.equal(data.items[0].date,'2026-11-18');
 assert.equal(filterWeekTips(data.items,'2026-11-19','all').length,0);
});
test('Cross-category duplicates retain categories and sources; shared source URLs do not merge different shows',()=>{
 const data=mergeEventWeek([overview('concerts',[event('Song Slam','2026-11-17')]),overview('spoken',[event('Song Slam','2026-11-17',{source:'Bühne'}),event('Anderer Slam','2026-11-18',{url:'https://example.org/Song Slam'})])],null,now);
 assert.equal(data.items.length,2);assert.deepEqual(data.items[0].categories,['concerts','spoken']);assert.deepEqual(data.items[0].sources,['Veranstalter','Bühne']);assert.notEqual(data.items[0].id,data.items[1].id);
});
test('Ongoing dated flea markets overlap the window; undated events and Munich are excluded',()=>{
 const records=[{...event('Hof','2026-11-15'),date:'2026-11-15',endDate:'2026-11-17',checkedAt:'x',sourceId:'x',sourceName:'x',references:[]},{...event('Ohne Datum',''),date:undefined,checkedAt:'x',sourceId:'x',sourceName:'x',references:[]}];
 const data=mergeEventWeek([overview('outdoor',[event('München','2026-11-17',{location:'München'})])],flea(records),now);
 assert.equal(data.items.length,1);assert.deepEqual(data.items[0].dates,['2026-11-16','2026-11-17']);
});
test('Year rollover follows Berlin local date and keeps source failures visible',()=>{
 const category=overview('concerts',[event('Neujahr','2027-01-01')]);
 category.sources=[{id:'test',name:'Quelle',url:'https://example.org',result:{data:null,status:'error',attemptedAt:'2026-12-31T23:30:00Z',checkedAt:null,error:'Offline'}}];
 const data=mergeEventWeek([category],null,new Date('2026-12-31T23:30:00Z'));
 assert.equal(data.start,'2027-01-01');assert.equal(data.end,'2027-01-07');assert.equal(data.sources[0].status,'error');assert.equal(data.items.length,1);
});

test('All dates retains later events across categories and leaves the weekly window unchanged',()=>{
 const category=overview('concerts',[event('Vergangen','2026-11-15'),event('Heute','2026-11-16'),event('Später','2027-01-20')]);
 const markets=flea([{...event('Hof','2026-12-05'),date:'2026-12-05',endDate:'2026-12-06',checkedAt:'x',sourceId:'x',sourceName:'x',references:[]}]);
 const data=mergeEventWeek([category],markets,now,'all');
 assert.equal(data.end,'2026-11-22');
 assert.deepEqual(data.items.map(item=>item.title),['Heute','Hof','Später']);
 assert.deepEqual(data.items[1].dates,['2026-12-05','2026-12-06']);
});
