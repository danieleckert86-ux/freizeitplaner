export type LeisureIdea={
 title:string;date:string;latest_start:string;time_window:string;place:string;description:string;
 duration:string;transport:string;cost:string;condition:string;source_url:string|null;
};
export type LeisureEdition={edition_date:string;published_at:string;status:'complete'|'partial';today_ideas:LeisureIdea[];weekend_ideas:LeisureIdea[]};
const validDate=(v:unknown):v is string=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+'T12:00:00Z'))&&new Date(v+'T12:00:00Z').toISOString().slice(0,10)===v;
const bounded=(v:unknown,max:number):v is string=>typeof v==='string'&&v.trim().length>0&&v.length<=max;
export function localDay(now=new Date()){
 return new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
}
function addDays(date:string,n:number){const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
export function weekendFor(date:string){
 const day=new Date(date+'T12:00:00Z').getUTCDay();
 const start=addDays(date,(6-day+7)%7);
 return {start,end:addDays(start,1)};
}
function idea(v:unknown):LeisureIdea|null{
 if(!v||typeof v!=='object')return null;
 const {title,date,latest_start,time_window,place,description,duration,transport,cost,condition,source_url}=v as Record<string,unknown>;
 if(!bounded(title,180)||!validDate(date)||typeof latest_start!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(latest_start)||
 !bounded(time_window,120)||!bounded(place,240)||!bounded(description,700)||!bounded(duration,100)||
 !bounded(transport,160)||!bounded(cost,120)||!bounded(condition,400))return null;
 if(source_url!==null){
  if(!bounded(source_url,2048))return null;
  try{const u=new URL(source_url);if(u.protocol!=='https:'||u.username||u.password)return null;}catch{return null;}
 }
 return {title,date,latest_start,time_window,place,description,duration,transport,cost,condition,source_url};
}
function array(v:unknown):LeisureIdea[]|null{
 try{if(typeof v==='string')v=JSON.parse(v);}catch{return null;}
 if(!Array.isArray(v)||v.length>2)return null;
 const results=v.map(idea);
 if(results.some(x=>x===null))return null;
 return results as LeisureIdea[];
}
export function parseLeisureEdition(v:unknown):LeisureEdition|null{
 if(!v||typeof v!=='object')return null;
 const {edition_date,published_at,status,today_ideas,weekend_ideas}=v as Record<string,unknown>;
 if(!validDate(edition_date)||typeof published_at!=='string'||!Number.isFinite(Date.parse(published_at))||(status!=='complete'&&status!=='partial'))return null;
 const today=array(today_ideas),weekend=array(weekend_ideas),period=weekendFor(edition_date);
 if(!today||!weekend||today.some(i=>i.date!==edition_date)||weekend.some(i=>i.date<period.start||i.date>period.end))return null;
 const titles=[...today,...weekend].map(i=>i.title.trim().toLocaleLowerCase('de'));
 if(new Set(titles).size!==titles.length)return null;
 return {edition_date,published_at,status,today_ideas:today,weekend_ideas:weekend};
}
export function displayLeisure(edition:LeisureEdition|null,now=new Date()){
 const today=localDay(now),tomorrow=addDays(today,1);
 const clock=new Intl.DateTimeFormat('de-DE',{timeZone:'Europe/Berlin',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(now);
 const preview=edition?.edition_date===tomorrow;
 const range=weekendFor(today);
 const available=(i:LeisureIdea)=>i.date>today||(i.date===today&&i.latest_start>=clock);
 return {todayLabel:preview?'Morgen':'Heute',todayDate:preview?tomorrow:today,
  today:edition&&(edition.edition_date===today||preview)?edition.today_ideas.filter(available):[],
  weekendStart:range.start,weekendEnd:range.end,
  weekend:edition?edition.weekend_ideas.filter(i=>i.date>=range.start&&i.date<=range.end&&available(i)):[]};
}
