import type {CategoryOverview} from './event-categories.ts';
import type {FleaOverview} from './flea-markets.ts';
import {eventDays,eventPreviewWindow} from './event-date-filter.ts';
export const tipCategories=[{id:'concerts',label:'Kleine Konzerte'},{id:'spoken',label:'Poetry Slam & Kabarett'},{id:'cityfest',label:'Stadtfeste & Märkte'},{id:'flea',label:'Hofflohmärkte'},{id:'outdoor',label:'Outdoor & Abenteuer'}] as const;
export type TipCategory=typeof tipCategories[number]['id'];
export type WeekTip={id:string;title:string;url:string;date:string;time?:string;location:string;image?:string;imageNote?:string;categories:TipCategory[];dates:string[];sources:string[]};
export type WeekSource={id:string;name:string;url:string;status:'ok'|'partial'|'stale'|'error';checkedAt:string|null;error?:string};
export type EventWeek={start:string;end:string;items:WeekTip[];sources:WeekSource[]};
const normalized=(s:string)=>s.toLocaleLowerCase('de').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
function canonical(url:string){try{const u=new URL(url);u.hash='';u.search='';return u.href.replace(/\/$/,'');}catch{return url;}}
function upcomingDates(start:string,end:string){
 const first=Date.parse(start+'T12:00:00Z'),last=Date.parse(end+'T12:00:00Z');
 const dates:string[]=[];
 for(let current=first;current<=last;current+=86400000)dates.push(new Date(current).toISOString().slice(0,10));
 return dates;
}
export function mergeEventWeek(overviews:CategoryOverview[],flea:FleaOverview|null,now=new Date(),period:'week'|'all'='week'):EventWeek{
 const {start,end}=eventPreviewWindow(now),days=eventDays(start,end).map(d=>d.value),items:WeekTip[]=[],sources:WeekSource[]=[];
 function add(event:{title:string;url:string;date?:string;time?:string;location:string;image?:string;imageNote?:string},category:TipCategory,dates:string[],sourceNames:string[]){
  dates=[...new Set(dates)].filter(d=>d>=start&&(period==='all'||d<=end)).sort();
  if(!dates.length||/münchen|muenchen|munich/i.test(event.location))return;
  const existing=items.find(i=>normalized(i.title)===normalized(event.title)&&(canonical(i.url)===canonical(event.url)||normalized(i.location)===normalized(event.location))&&i.time===event.time);
  if(existing){existing.dates=[...new Set([...existing.dates,...dates])].sort();existing.date=existing.dates[0];existing.categories=[...new Set([...existing.categories,category])];existing.sources=[...new Set([...existing.sources,...sourceNames])];if(!existing.image&&event.image){existing.image=event.image;existing.imageNote=event.imageNote;}return;}
  items.push({title:event.title,url:event.url,time:event.time,location:event.location,image:event.image,imageNote:event.imageNote,id:canonical(event.url)+'|'+normalized(event.title)+'|'+(event.time||''),date:dates[0],categories:[category],dates,sources:sourceNames});
 }
 for(const overview of overviews){
  const category:TipCategory=overview.category==='talks'?'outdoor':overview.category;
  for(const event of overview.events)add(event,category,event.occurrences?.length?event.occurrences.map(o=>o.date):[event.date],[event.source]);
  for(const s of overview.sources)sources.push({id:'category:'+s.id,name:s.name,url:s.url,status:s.result.status==='ok'&&s.result.data?.errors.length?'partial':s.result.status,checkedAt:s.result.checkedAt,error:s.result.error||s.result.data?.errors.join(' · ')});
 }
 if(flea){
  for(const event of flea.items){
   if(!event.date)continue;
   const until=event.endDate||event.date;
   const first=event.date>start?event.date:start;
   const last=period==='week'&&end<until?end:until;
   const dates=period==='week'?days.filter(day=>day>=first&&day<=last):upcomingDates(first,last);
   add(event,'flea',dates,event.references.map(r=>r.name));
  }
  for(const s of flea.sources)sources.push({id:'flea:'+s.id,name:s.name,url:s.url,status:s.status,checkedAt:s.checkedAt,error:s.error});
 }
 return {start,end,items:items.sort((a,b)=>(a.date+(a.time||'99:99')).localeCompare(b.date+(b.time||'99:99'))||a.title.localeCompare(b.title,'de')),sources};
}
export function filterWeekTips(items:WeekTip[],day:string,category:string){return items.filter(i=>(category==='all'||i.categories.includes(category as TipCategory))&&(day==='all'||i.dates.includes(day)));}
