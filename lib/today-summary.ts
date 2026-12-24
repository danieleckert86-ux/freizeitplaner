import {localDay} from './personal-leisure.ts';
import {publicJob,visibleJobs} from './job-feed.ts';
import type {PersonalNewsEdition} from './personal-news.ts';
import {displayLeisure,type LeisureEdition} from './personal-leisure.ts';
import {publicPersonalEvent} from './personal-events.ts';

function localTimestampDay(value:unknown):string|null {
 if(typeof value!=='string') return null;
 // Database timestamps may be serialized with a space and +00 offset.
 // Do not assume the browser's timezone when a timestamp has no timezone.
 if(/^\d{4}-\d{2}-\d{2}$/.test(value)){
  const timestamp=Date.parse(value+'T12:00:00Z');
  return Number.isFinite(timestamp)&&new Date(timestamp).toISOString().slice(0,10)===value?value:null;
 }
 if(!/(?:Z|[+-]\d{2}(?::?\d{2})?)$/i.test(value))return null;
 const timestamp=Date.parse(value);
 return Number.isFinite(timestamp)?localDay(new Date(timestamp)):null;
}
export function todayHousingCount(value:unknown,now:Date):number|null{
 if(!Array.isArray(value))return null;
 const day=localDay(now),ids=new Set<string>();
 for(const item of value){
  if(!item||typeof item!=='object'||typeof item.id!=='string'||!item.id)return null;
  const seen=localTimestampDay(item.first_seen);
  if(seen===null||seen>day)return null;
  if(seen===day)ids.add(item.id);
 }
 return ids.size;
}
export function todayJobCount(value:unknown,hidden:Set<string>|null,now:Date):number|null{
 if(!Array.isArray(value)||!hidden)return null;
 const jobs=value.map(publicJob);
 if(jobs.some(j=>j===null))return null;
 const day=localDay(now),fresh=new Set<string>();
 for(const job of visibleJobs(jobs.filter(j=>j!==null),hidden)){
  const seen=localTimestampDay(job.first_published_at);
  if(seen===null||seen>day)return null;
  if(seen===day)fresh.add(job.id);
 }
 return fresh.size;
}
export function todayNews(edition:PersonalNewsEdition|null,now:Date){
 if(!edition||edition.edition_date!==localDay(now))return null;
 return {count:edition.important.length+edition.local.length+edition.interests.length,partial:edition.status==='partial'};
}
export function todayIdeas(edition:LeisureEdition|null,now:Date){
 // Tomorrow's preview stays in Freizeit & Events, never under "Heute".
 if(edition?.edition_date!==localDay(now))return [];
 return displayLeisure(edition,now).today.slice(0,2);
}
export function currentWeather(value:unknown,now:Date){
 if(!value||typeof value!=='object')return null;
 const r=value as {status?:unknown;checkedAt?:unknown;data?:{current?:{temperature_2m?:unknown;weather_code?:unknown;is_day?:unknown;apparent_temperature?:unknown;time?:unknown}}};
 const current=r.data?.current;
 const checked=typeof r.checkedAt==='string'?Date.parse(r.checkedAt):NaN;
 const age=now.getTime()-checked;
 if(!current||!Number.isFinite(checked)||typeof current.temperature_2m!=='number'||!Number.isFinite(current.temperature_2m)||typeof current.weather_code!=='number'||!Number.isFinite(current.weather_code))return null;
 const observation=current.time;
 const measurementAge=typeof observation==='number'?now.getTime()-observation*1000:age;
 const fresh=r.status==='ok'&&age>=-5*60000&&age<2*3600000&&measurementAge>=-30*60000&&measurementAge<2*3600000;
 return {temp:current.temperature_2m,code:current.weather_code,isDay:current.is_day!==0,feels:typeof current.apparent_temperature==='number'&&Number.isFinite(current.apparent_temperature)?current.apparent_temperature:null,checkedAt:checked,fresh};
}

// Count only public feed entries newly added to Alltagsblick, not refreshed.
export function todayEventCount(value:unknown,now:Date,hidden:Set<string>|null=new Set()):number|null{
 if(!Array.isArray(value)||!hidden)return null;
 const day=localDay(now),ids=new Set<string>();
 for(const row of value){
  const event=publicPersonalEvent(row);
  if(!event)return null;
  if(hidden.has(event.id)||(event.end_date||event.event_date)<day)continue;
  const first=localTimestampDay(event.first_published_at);
  if(first===null||first>day)return null;
  if(first===day)ids.add(event.id);
 }
 return ids.size;
}
