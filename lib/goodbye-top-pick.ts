import type {Episode,GoodbyeOverview} from './goodbye';
const berlinDay=(now:Date)=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin'}).format(now);
const day=(v:unknown):v is string=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+'T12:00:00Z'))&&new Date(v+'T12:00:00Z').toISOString().slice(0,10)===v;
const fresh=(value:unknown,now:Date,maxAge:number)=>typeof value==='string'&&Number.isFinite(Date.parse(value))&&+now-Date.parse(value)>=-30000&&+now-Date.parse(value)<=maxAge;
export function goodbyeFeedConfirmed(feed:GoodbyeOverview|null,now:Date):boolean{
 return !!feed&&feed.listingVersion===2&&(feed.status==='ok'||feed.status==='partial')&&feed.to===berlinDay(now)&&fresh(feed.checkedAt,now,2*3600000)&&Array.isArray(feed.episodes);
}
// Top 3 uses a stricter rule than the broad 14-day list's heuristic:
// No unconfirmed future episodes, older detail dates, failed/stale verification or repeats.
// An independently matched official RTL streaming date may precede the TV date.
export function newestGoodbyeEpisode(feed:GoodbyeOverview|null,now:Date):Episode|null{
 if(!feed||!goodbyeFeedConfirmed(feed,now))return null;
 const today=berlinDay(now),from=new Date(Date.parse(today+'T12:00:00Z')-13*86400000).toISOString().slice(0,10);
 const eligible=feed.episodes.filter(e=>{
  if(!e||typeof e!=='object'||e.label!=='Neu'||e.error||!day(e.listedAt)||e.detailDate!==e.listedAt||
   !fresh(e.detailCheckedAt,now,24*3600000)||typeof e.id!=='string'||!/^rtl:\d+$/.test(e.id)||typeof e.title!=='string'||!e.title.trim()||e.title.length>240||!Number.isInteger(e.number)||e.number<1||typeof e.url!=='string')return false;
  const released=e.streamDate??e.listedAt;
  if(!day(released)||released<from||released>today||released>e.listedAt)return false;
  if(e.streamDate){
   if(!fresh(e.streamDateCheckedAt,now,24*3600000)||typeof e.streamUrl!=='string')return false;
   try{const u=new URL(e.streamUrl);if(u.origin!=='https://plus.rtl.de'||u.username||u.password||u.search||u.hash||!u.pathname.startsWith('/video-tv/shows/goodbye-deutschland-die-auswanderer-771084/')||!u.pathname.includes('/episode-'+e.number+'-'))return false;}catch{return false;}
  }
  try{const u=new URL(e.url);return u.origin==='https://plus.rtl.de'&&!u.username&&!u.password&&!u.search&&!u.hash&&u.pathname.startsWith('/goodbye-deutschland-die-auswanderer-p_9624/video/')&&u.pathname.endsWith('-c_'+e.id.slice(4));}catch{return false;}
 });
 return eligible.sort((a,b)=>(b.streamDate??b.listedAt).localeCompare(a.streamDate??a.listedAt)||b.number-a.number||a.id.localeCompare(b.id))[0]??null;
}
