import test from 'node:test';
import assert from 'node:assert/strict';
import {todayHousingCount,todayJobCount,todayNews,todayIdeas,currentWeather} from '../lib/today-summary.ts';
import {type LeisureEdition} from '../lib/personal-leisure.ts';
import {type PersonalNewsEdition} from '../lib/personal-news.ts';

const now=new Date('2026-12-24T08:00:00Z');
const job=(id:string,first_published_at:string)=>({id,title:'Techniker',employer:'Beispiel',location:'Augsburg',url:'https://example.com/job',first_published_at});
test('Housing counts only visible feed entries first seen today, in Berlin time',()=>{
 const rows=[{id:'a',first_seen:'2026-12-23 23:30:00+00'},{id:'b',first_seen:'2026-12-23T12:00:00Z'},{id:'c',first_seen:'2026-12-24T07:00:00Z'},{id:'c',first_seen:'2026-12-24T07:00:00Z'}];
 assert.equal(todayHousingCount(rows,now),2);
 assert.equal(todayHousingCount([],now),0);
 assert.equal(todayHousingCount([{id:'x',first_seen:'unknown'}],now),null);
 assert.equal(todayHousingCount([{id:'x',first_seen:'2026-12-24T07:00:00'}],now),null);
 assert.equal(todayHousingCount(undefined,now),null);
});
test('Job counter ignores jobs hidden in this browser and never substitutes an unknown count',()=>{
 const rows=[job('1','2026-12-24T07:00:00Z'),job('2','2026-12-23T23:01:00Z'),job('3','2026-12-23T10:00:00Z')];
 assert.equal(todayJobCount(rows,new Set(['2']),now),1);
 assert.equal(todayJobCount(rows,new Set(['1','2']),now),0);
 assert.equal(todayJobCount(rows,null,now),null);
 assert.equal(todayJobCount([...rows,{id:'4'}],new Set(),now),null);
});
test('News only uses a current edition and respects partial status',()=>{
 const e:PersonalNewsEdition={edition_date:'2026-12-24',published_at:'2026-12-24T07:00:00Z',status:'partial',important:[],local:[],interests:[]};
 assert.deepEqual(todayNews(e,now),{count:0,partial:true});
 assert.equal(todayNews({...e,edition_date:'2026-12-23'},now),null);
});
test('Today ideas omit future previews, expired ideas, and weekend entries',()=>{
 const a={title:'Spaziergang',date:'2026-12-24',latest_start:'10:00',time_window:'9 bis 11 Uhr',place:'Augsburg',description:'Draußen',duration:'1 Std',transport:'Fuß',cost:'gratis',condition:'Wetter',source_url:null};
 const e:LeisureEdition={edition_date:'2026-12-24',published_at:'2026-12-24T07:00:00Z',status:'complete',today_ideas:[a],weekend_ideas:[{...a,date:'2026-12-26'}]};
 assert.equal(todayIdeas(e,now).length,1);
 assert.equal(todayIdeas(e,new Date('2026-12-24T10:01:00Z')).length,0);
 assert.equal(todayIdeas(e,new Date('2026-12-23T21:00:00Z')).length,0);
});
test('Weather is never advertised as current when stale, missing or invalid',()=>{
 const value={status:'ok',checkedAt:'2026-12-24T07:50:00Z',data:{current:{temperature_2m:3,weather_code:3,time:Date.parse('2026-12-24T07:45:00Z')/1000}}};
 assert.equal(currentWeather(value,now)?.fresh,true);
 assert.equal(currentWeather({...value,status:'stale'},now)?.fresh,false);
 assert.equal(currentWeather(value,new Date('2026-12-24T10:00:00Z'))?.fresh,false);
 assert.equal(currentWeather({status:'ok'},now),null);
});
test('Today is default without replacing existing deep links, mobile navigation uses one labelled grid',async()=>{
 const {readFile}=await import('node:fs/promises');
 const [page,css,layout]=await Promise.all(['../app/page.tsx','../app/globals.css','../app/layout.tsx'].map(p=>readFile(new URL(p,import.meta.url),'utf8')));
 assert.match(page,/setActive\(area&&findTab\(area\)\?area:'today'\)/);
 assert.match(page,/id:'today',name:'Heute'/);
 assert.match(page,/aria-controls="main-area-navigation"/);
 assert.match(page,/id="main-area-navigation".*data-expanded=\{expanded\}/);
 assert.match(css,/\.nav-group-items\{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
 assert.match(page,/const expanded=mobileOpen;/);
 assert.match(page,/label:'Alltag'/);assert.match(page,/label:'Freizeit'/);assert.match(page,/label:'Meine Themen'/);
 assert.match(page,/active==='city-events'&&<EventsSection/);
 assert.match(page,/active==='aktiv'&&<AktivSection/);
 assert.match(layout,/Alltagsblick · Augsburg/);
 assert.match(layout,/apple-touch-icon-v4\.png/);
});

test('Event new count uses actual first publication in Alltagsblick, not last verification or the event date',async()=>{
 const {todayEventCount}=await import('../lib/today-summary.ts');
 const event=(id:string,first:string)=>({id,title:'Konzert',category:'concerts',event_date:'2027-01-02',end_date:null,start_time:null,location:'Augsburg',description:'Veranstaltung',price:null,url:'https://example.com/'+id,availability:'announced',last_verified_at:'2026-12-24T07:00:00Z',first_published_at:first});
 assert.equal(todayEventCount([event('1','2026-12-23T23:30:00Z'),event('2','2026-12-23T12:00:00Z')],now),1);
 assert.equal(todayEventCount([{...event('1','2026-12-24T07:00:00Z'),event_date:'2026-12-23'}],now),0);
 assert.equal(todayEventCount([{...event('1',''),first_published_at:undefined}],now),null);
 assert.equal(todayEventCount([],now),0);
});
test('Calendar alert opens the calendar; category parameters and filters are retained',async()=>{
 const {readFile}=await import('node:fs/promises');
 const [page,events,today]=await Promise.all(['../app/page.tsx','../components/EventsSection.tsx','../components/TodaySection.tsx'].map(p=>readFile(new URL(p,import.meta.url),'utf8')));
 assert.match(today,/selectArea\('city-events','calendar'\)/);
 assert.match(page,/url.searchParams.set\('eventview','calendar'\)/);
 assert.match(events,/setView\(selected==='ideas'\?'ideas':selected==='calendar'\|\|current\?'calendar':'ideas'\)/);
 assert.match(events,/Heute &amp; Wochenende/);
 assert.match(events,/Veranstaltungskalender/);
 assert.match(events,/<EventDateFilter /);
 assert.match(events,/filterPersonalEvents\(/);
});
