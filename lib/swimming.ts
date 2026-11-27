import * as cheerio from 'cheerio';
import {sourceCache} from './source-cache.ts';

export type PoolId='goeggingen'|'spickel'|'stadtbad'|'familienbad';
export type Hours={day:string;value:string};
export type DatedHours={date:string;value:string};
export type PoolData={weekly:Hours[];daily:DatedHours[];saunaWeekly:Hours[];saunaDaily:DatedHours[];season?:string;earlySwimming?:string;notices:string[];image?:string;occupancy?:string;occupancyUrl?:string;holidayUrl?:string;publishedAt?:string};
export type PoolSource={id:PoolId;name:string;url:string;kind:'Hallenbad'|'Freibad';address:string;photoMatch:string};
export type PoolResult=PoolSource&{data:PoolData|null;status:'ok'|'stale'|'error';attemptedAt:string;checkedAt:string|null;error?:string};
export const poolSources:PoolSource[]=[
 {id:'goeggingen',name:'Hallenbad Göggingen',url:'https://www.augsburg.de/freizeit/baden/hallenbaeder/hallenbad-goeggingen',kind:'Hallenbad',address:'Anton-Bezler-Straße 2',photoMatch:'Göggingen'},
 {id:'spickel',name:'Spickelbad',url:'https://www.augsburg.de/freizeit/baden/hallenbaeder/spickelbad',kind:'Hallenbad',address:'Siebentischstraße 4',photoMatch:'Spickel'},
 {id:'stadtbad',name:'Altes Stadtbad',url:'https://www.augsburg.de/freizeit/baden/hallenbaeder/altes-stadtbad',kind:'Hallenbad',address:'Leonhardsberg 15',photoMatch:'Stadtbad'},
 {id:'familienbad',name:'Familienbad am Plärrer',url:'https://www.augsburg.de/freizeit/baden/freibaeder/familienbad/',kind:'Freibad',address:'Schwimmschulstraße 5',photoMatch:'Familienbad'},
];
const days=['Mo','Di','Mi','Do','Fr','Sa','So'];
const clean=(s:string)=>s.replace(/\s+/g,' ').trim();
export function berlinDate(now=new Date()){return new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);}
function isoDate(value:string){const m=value.match(/\b(\d{1,2})\.(\d{1,2})\.(20\d{2})\b/);if(!m)return null;const iso=`${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`;return new Date(iso+'T12:00:00Z').toISOString().slice(0,10)===iso?iso:null;}
function safeCityUrl(value:string){try{const u=new URL(value,'https://www.augsburg.de');return u.protocol==='https:'&&u.hostname==='www.augsburg.de'?u.href:undefined;}catch{return undefined;}}
export function parsePool(source:PoolSource,html:string):PoolData{
 const $=cheerio.load(html);if(!$('h1').text().toLowerCase().includes(source.photoMatch.toLowerCase()))throw Error('Badseite im Quellformat nicht erkannt.');
 const weeklyTables:Hours[][]=[];
 $('table').each((_,table)=>{const rows:Hours[]=[];$(table).find('tr').each((_,tr)=>{const cells=$(tr).find('td,th');const day=clean(cells.eq(0).text()).replace(/:$/,'');if(days.includes(day)&&cells.length>=2){const value=clean(cells.slice(1).text());if(value)rows.push({day,value});}});if(rows.length===7&&new Set(rows.map(r=>r.day)).size===7)weeklyTables.push(rows);});
 if(source.id!=='familienbad'&&weeklyTables.length<(source.id==='stadtbad'?2:1))throw Error('Wochenöffnungszeiten nicht vollständig erkannt.');
 const dailyGroups:DatedHours[][]=[];
 $('h2').each((_,heading)=>{if(!clean($(heading).text()).startsWith('Aktuelle Öffnungszeiten'))return;const container=$(heading).closest('.frame').next();const entries:DatedHours[]=[];container.find('.hour-web').each((_,el)=>{const date=isoDate($(el).find('.hour-web__date').text());const value=clean($(el).find('.hour-time').text());if(date&&value&&(/\d{1,2}:\d{2}/.test(value)||/geschlossen/i.test(value)))entries.push({date,value});});dailyGroups.push(entries);});
 if(!dailyGroups[0]?.length)throw Error('Datierte Tagesöffnungszeiten fehlen.');
 if(source.id==='stadtbad'&&!dailyGroups[1]?.length)throw Error('Datierte Saunaöffnungszeiten fehlen.');
 let occupancyUrl:string|undefined,holidayUrl:string|undefined;
 $('a[href]').each((_,a)=>{const label=clean($(a).text());const url=safeCityUrl($(a).attr('href')||'');if(!url)return;if(/Öffnungszeiten Feiertage|Öffnungszeiten der Hallenbäder an gesetzlichen Feiertagen/.test(label))holidayUrl=url;if(/Belegungsplan/i.test(label)&&label.toLowerCase().includes(source.photoMatch.toLowerCase())&&/\.pdf(?:$|\?)/i.test(url))occupancyUrl=url;});
 const notices:string[]=[];let season:string|undefined,earlySwimming:string|undefined;
 const relevant=$('h2').filter((_,h)=>clean($(h).text())==='Öffnungszeiten').first().closest('.frame');
 const seasonText=clean(relevant.find('p').text());if(source.kind==='Freibad'&&/Geöffnet von/.test(seasonText))season=clean(relevant.find('strong').first().text())||seasonText.slice(0,180);
 if(source.id==='goeggingen'){
  const early=$('h3,h4,p,strong').filter((_,e)=>/^Frühschwimmen$/.test(clean($(e).text()))).first();
  const text=clean(early.closest('.frame').text());if(/montags ab 6:30/i.test(text))earlySwimming='Die Quelle nennt zusätzlich montags Frühschwimmen ab 06:30 Uhr, die reguläre Tabelle dagegen „geschlossen“. Die datierte Tagesangabe ist maßgeblich; die Endzeit vor dem Besuch prüfen.';
 }
 const important=$('h2,h3').filter((_,e)=>clean($(e).text())==='Aktuell wichtig').first().closest('.frame');
 important.find('li').each((_,el)=>{const value=clean($(el).text());if(/geschlossen|Schließ|gesperrt|Sanier|Schwimmhalle|Wartung|Revision|entfällt/i.test(value))notices.push(value);});
 let image:string|undefined;$('img').each((_,el)=>{if(image)return;const alt=$(el).attr('alt')||'';const src=$(el).attr('src')||'';if(alt.toLowerCase().includes(source.photoMatch.toLowerCase())&&src.includes('/fileadmin/'))image=safeCityUrl(src);});
 let occupancy:string|undefined;if(source.id==='familienbad'){
  const b=$('h2,h3').filter((_,h)=>clean($(h).text())==='Belegung').first().parent();
  const text=clean(b.find('.content').text());if(/Vereinstraining/.test(text)&&/zwei Bahnen/.test(text))occupancy=text;
 }
 const pageText=clean($('body').text());const publishedAt=isoDate(pageText.match(/Zuletzt aktualisiert am:\s*\d{1,2}\.\d{1,2}\.20\d{2}/)?.[0]||'')||undefined;
 return {weekly:weeklyTables[0]||[],daily:dailyGroups[0],saunaWeekly:source.id==='stadtbad'?weeklyTables[1]:[],saunaDaily:source.id==='stadtbad'?dailyGroups[1]:[],season,earlySwimming,notices,image,occupancy,occupancyUrl,holidayUrl,publishedAt};
}
// No next-week opening or free-lane claims are derived from regular timetables.
export function hoursForDate(data:PoolData,date:string,sauna=false){return (sauna?data.saunaDaily:data.daily).find(d=>d.date===date)?.value??null;}
export function canReusePool(result:PoolResult,now:Date){const age=now.getTime()-Date.parse(result.attemptedAt);if(age<0)return false;if(result.status!=='ok')return age<15*60*1000;return age<6*60*60*1000&&berlinDate(new Date(result.attemptedAt))===berlinDate(now);}
export async function fetchPool(source:PoolSource,previous?:PoolResult,fetcher:typeof fetch=fetch,now=new Date()):Promise<PoolResult>{
 const attemptedAt=now.toISOString();try{
  const response=await fetcher(source.url,{cache:'no-store',signal:AbortSignal.timeout(15000),headers:{Accept:'text/html'}});
  if(!response.ok)throw Error(`Originalquelle antwortet mit HTTP ${response.status}.`);
  if(response.url&&new URL(response.url).hostname!=='www.augsburg.de')throw Error('Unerwartete Weiterleitung der Originalquelle.');
  const html=await response.text();if(html.length>3000000)throw Error('Badseite im Quellformat zu groß.');
  const data=parsePool(source,html);return {...source,data,status:'ok',attemptedAt,checkedAt:new Date().toISOString()};
 }catch(e){return {...source,data:previous?.data||null,status:previous?.data?'stale':'error',attemptedAt,checkedAt:previous?.checkedAt||null,error:e instanceof Error&&/HTTP|Quellformat|Weiterleitung|öffnungszeiten|Badseite/.test(e.message)?e.message:'Die offizielle Badseite ist gerade nicht erreichbar.'};}
}
const memory=new Map<PoolId,PoolResult>(),inflight=new Map<PoolId,Promise<PoolResult>>();
async function loadPool(source:PoolSource):Promise<PoolResult>{
 if(inflight.has(source.id))return inflight.get(source.id)!;
 const job=(async()=>{const cache=sourceCache();const key='swimming:v1:'+source.id;let previous=memory.get(source.id);
  try{const saved=await cache?.get(key);if(saved&&typeof saved==='object'&&'attemptedAt' in saved&&'data' in saved)previous=saved as PoolResult;}catch{}
  if(previous&&canReusePool(previous,new Date())){memory.set(source.id,previous);return previous;}
  const result=await fetchPool(source,previous);memory.set(source.id,result);try{await cache?.set(key,result,{ttl:604800,name:'swimming-source'});}catch{}return result;
 })();inflight.set(source.id,job);try{return await job;}finally{inflight.delete(source.id);}
}
export async function loadSwimming(){const pools=await Promise.all(poolSources.map(loadPool));return {date:berlinDate(),pools};}
