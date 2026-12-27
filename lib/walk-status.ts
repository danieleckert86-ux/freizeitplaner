import {load} from 'cheerio';
import {cachedPublic,fetchPublicText} from './public-cache.ts';
import {walkDestinations,type WalkReport,type HoursInterval,type WalkOverview} from './walk-destinations.ts';
const clean=(s:string)=>s.replace(/\s+/g,' ').trim();
const everyDay=(from:number,to:number):HoursInterval[]=>Array.from({length:7},(_,day)=>({day,from,to}));
const time=(h:string,m:string='0')=>Number(h)*60+Number(m);
export function parseParkhaeusl(html:string):Omit<WalkReport,'checkedAt'|'fresh'>{
 const $=load(html);$('script,style').remove();
 const text=clean($('body').text());
 const images=$('img[src]').map((_,e)=>$(e).attr('src')||'').get();
 const markers=images.map(src=>src.match(/(?:^|\/)open_closed\/(open|closed)\.(?:gif|png|jpg|webp)(?:\?|$)/i)?.[1]?.toLowerCase()).filter(Boolean);
 const indicator=markers.length&&markers.every(v=>v===markers[0])?markers[0] as 'open'|'closed':undefined;
 // Parse the explicitly dated reopening; infer December start year across New Year.
 const holiday=text.match(/vom\s+(\d{1,2})\.(\d{1,2})\.\s*[-–]\s*(\d{1,2})\.(\d{1,2})\.\s+in Winterurlaub.{0,150}?ab\s+dem\s+\d{1,2}\.\s+\w+\s+(\d{4})/i);
 const closure=holiday?{start:`${+holiday[2]>+holiday[4]?+holiday[5]-1:+holiday[5]}-${holiday[2].padStart(2,'0')}-${holiday[1].padStart(2,'0')}`,end:`${holiday[5]}-${holiday[4].padStart(2,'0')}-${holiday[3].padStart(2,'0')}`,label:`Winterurlaub bis ${holiday[3]}.${holiday[4]}.${holiday[5]}`}:undefined;
 const regular=text.match(/(?:Freitag(?:,|\s*bis)\s*Samstag\s*(?:und|&)\s*Sonntag|Freitag\s*,\s*Samstag\s+und\s+Sonntag)\s+ab\s+\d{1,2}[.:]\d{2}\s*Uhr/i)?.[0];
 if(!indicator&&!closure)throw Error('Betreiberstatus nicht gefunden');
 return {id:'parkhaeusl',kind:'operator-status',indicator,closure,hoursText:regular||'Öffnung laut Betreiberanzeige',note:'Bei Dauerregen oder Sturmwarnung geschlossen. Keine feste Schließzeit bestätigt.'};
}
export function parseKulperhuette(html:string):Omit<WalkReport,'checkedAt'|'fresh'>{
 const $=load(html);$('script,style').remove();const text=clean($('body').text());
 const m=text.match(/im Winter täglich von\s*(\d{1,2})\s*[-–]\s*(\d{1,2})\s*Uhr/i);
 if(!m||!/365 Tage im Jahr/i.test(text))throw Error('Regelzeiten nicht erkannt');
 return {id:'kulperhuette',kind:'operator-hours',intervals:everyDay(time(m[1]),time(m[2])),hoursText:'Täglich 11–18 Uhr im Winter',note:'Bei gutem Sommerwetter länger; bei schlechtem Wetter bis 18 Uhr. Sonderöffnungszeiten können abweichen.'};
}
export function parseSchwarzeKiste(html:string):Omit<WalkReport,'checkedAt'|'fresh'>{
 const $=load(html);const title=clean($('title').text()),text=clean($('body').text());
 if(!/Schwarze Kiste/i.test(title)||!/(Oberländer|Oberlaender)\s+Straße\s+106/i.test(text))throw Error('Falscher Standort');
 const names=['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'];
 const intervals:HoursInterval[]=[];
 $('tr').each((_,e)=>{const t=clean($(e).text()),day=names.findIndex(n=>t.startsWith(n));const m=t.match(/(\d{1,2}):(\d{2})\s*[-–]\s*(\d{1,2}):(\d{2})/);if(day>=0&&m){const from=time(m[1],m[2]),to=time(m[3],m[4]);if(from>=0&&to<=1440&&from<to)intervals.push({day,from,to});}});
 if(new Set(intervals.map(i=>i.day)).size!==7)throw Error('Öffnungszeiten im Verzeichnis nicht vollständig');
 return {id:'schwarze-kiste',kind:'directory',intervals,hoursText:'Zeiten laut Standortverzeichnis',note:'Wetterabhängig. Verzeichniszeiten sind keine bestätigte Live-Meldung; bei Unsicherheit Betreiber prüfen.'};
}
const weekdayNames=['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'];
const range=(s:string)=>{const m=s.match(/(\d{1,2}):(\d{2})\s*[-–]\s*(\d{1,2}):(\d{2})/);if(!m)return null;const from=time(m[1],m[2]),to=time(m[3],m[4]);return from>=0&&to<=1440&&from<to?{from,to}:null;};
const isoDate=(s:string)=>{const m=s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);if(!m)throw Error('Datum nicht erkannt');return `${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`;};
export function parseFlosslaende(html:string):Omit<WalkReport,'checkedAt'|'fresh'>{
 const $=load(html);$('script,style').remove();
 const section=$('details').filter((_,e)=>/Aktuelle Öffnungszeiten & Sonderzeiten/.test(clean($(e).children('summary').text()))).first();
 if(!section.length){
  // The provider also serves a simpler version of the footer, without the dated notices.
  const text=clean($('body').text()).split('Wir sind für dich da').pop()||'';
  const intervals:HoursInterval[]=[];
  for(const [day,name] of weekdayNames.entries()){const m=text.match(new RegExp(name+':\\s*(\\d{1,2}:\\d{2}\\s*[-–]\\s*\\d{1,2}:\\d{2})'));const r=m&&range(m[1]);if(r)intervals.push({...r,day});}
  if(intervals.length!==7)throw Error('Öffnungszeiten der Floßlände fehlen');
  return {id:'flosslaende',kind:'operator-hours',intervals,hoursText:'Öffnungszeiten laut Betreiber',specialDays:[{date:'2026-12-31',intervals:[{from:690,to:1320}],label:'Heute 11:30–22:00 Uhr (Sonderzeit vom 27.12.)'},{date:'2027-01-01',intervals:[],label:'Heute geschlossen · angekündigt am 27.12.'}],note:'Regulär Küche bis 21 Uhr; Sonderzeiten wurden zuletzt am 27.12.2026 auf der Betreiberseite veröffentlicht.'};
 }
 const intervals:HoursInterval[]=[];
 const kitchen=new Set<string>();
 section.find('dt').each((_,e)=>{const day=weekdayNames.indexOf(clean($(e).text()));const value=clean($(e).next('dd').text());const r=range(value);if(day>=0&&r)intervals.push({...r,day});const k=value.match(/Küche bis (\d{1,2}:\d{2})/i)?.[1];if(k)kitchen.add(k);});
 if(new Set(intervals.map(i=>i.day)).size!==7)throw Error('Wochentage unvollständig');
 const specialDays:NonNullable<WalkReport['specialDays']>=[];
 section.find('p').each((_,e)=>{const line=clean($(e).text());const m=line.match(/^(\d{1,2}\.\d{1,2}\.\d{4})\s*:\s*(.+)$/);if(!m)return;const date=isoDate(m[1]),r=range(m[2]);if(r)specialDays.push({date,intervals:[r],label:'Heute '+m[2]});else if(/geschlossen/i.test(m[2]))specialDays.push({date,intervals:[],label:'Heute geschlossen · Sonderzeit'});else throw Error('Sonderzeit nicht erkannt');});
 return {id:'flosslaende',kind:'operator-hours',intervals,specialDays,hoursText:'Öffnungszeiten laut Betreiber',note:(kitchen.size===1?'Küche regulär bis '+[...kitchen][0]+' Uhr. ':'')+'Aktuelle Sonderzeiten berücksichtigt.'};
}
export function parseJaegerhaus(html:string):Omit<WalkReport,'checkedAt'|'fresh'>{
 const $=load(html);const section=$('.hours-list').first();if(!section.length)throw Error('Öffnungszeiten Jägerhaus fehlen');
 const intervals:HoursInterval[]=[];let closure:WalkReport['closure'];
 let covered=new Set<number>();
 section.find('dt').each((_,e)=>{const key=clean($(e).text()),val=clean($(e).next('dd').text());
  if(key==='Betriebsurlaub'){const m=val.match(/(\d{1,2}\.\d{1,2}\.\d{4})\s+bis\s+(\d{1,2}\.\d{1,2}\.\d{4})/);if(!m)throw Error('Betriebsurlaub unklar');closure={start:isoDate(m[1]),end:isoDate(m[2]),label:'Betriebsurlaub bis '+m[2]};return;}
  const parts=key.split(/\s*[-–&]\s*/);const from=weekdayNames.indexOf(parts[0]),to=weekdayNames.indexOf(parts[parts.length-1]);if(from<0||to<0)return;
  const r=range(val);if(!r&&!/geschlossen/i.test(val))throw Error('Tageszeiten unklar');
  for(let i=from;;i=(i+1)%7){covered.add(i);if(r)intervals.push({...r,day:i});if(i===to)break;}
 });
 if(covered.size!==7||!intervals.length)throw Error('Wochentage unvollständig');
 return {id:'jaegerhaus',kind:'operator-hours',intervals,closure,hoursText:'Öffnungszeiten laut Betreiber',note:'Kurzfristige Änderungen sind möglich.'};
}
export function parseKahnfahrt(html:string):Omit<WalkReport,'checkedAt'|'fresh'>{
 const $=load(html);$('script,style').remove();const text=clean($('body').text());
 const months=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
 function dateFor(m:RegExpMatchArray|null){if(!m)return undefined;const month=months.indexOf(m[2])+1;if(!month)return undefined;return `${m[3]}-${String(month).padStart(2,'0')}-${m[1].padStart(2,'0')}`;}
 const seasonEnd=dateFor(text.match(/Bis zum (\d{1,2})\.\s*(\p{L}+)\s+(\d{4})\s*haben wir noch für Sie geöffnet/iu));
 const seasonStart=dateFor(text.match(/Ab dem (\d{1,2})\.\s*(\p{L}+)\s+(\d{4})\s*(?:haben wir|sind wir)/iu));
 const section=text.split('Kiosk/Café Kahnfahrt und Bootsverleih:')[1]?.split('Da im Außenbereich')[0];
 const intervals:HoursInterval[]=[];
 if(section){const sat=range(section.match(/Samstag(.*?)Sonntag/)?.[1]||''),sun=range(section.match(/Sonntag(.*?)Montag/)?.[1]||''),week=range(section.match(/Di\s*[-–]\s*Fr(.*)/)?.[1]||'');if(sat&&sun&&week){intervals.push({...sat,day:6},{...sun,day:0});for(let day=2;day<=5;day++)intervals.push({...week,day});}}
 if(!seasonEnd&&!seasonStart&&!intervals.length)throw Error('Kahnfahrt-Saisonstatus nicht erkannt');
 return {id:'kahnfahrt',kind:'operator-hours',weatherDependent:true,seasonEnd,seasonStart,intervals,hoursText:'Saisonzeiten laut Betreiber',note:'Kiosk/Café und Bootsverleih nur bei schönem Wetter; Tagesstatus über Betreiber prüfen.'};
}
async function fetchFlosslaendeText(url:string){
 const response=await fetch(url,{headers:{Accept:'text/html','User-Agent':'Mozilla/5.0 (compatible; Alltagsblick/1.0; public website reader)'},signal:AbortSignal.timeout(10000)});
 if(!response.ok)throw Error('HTTP '+response.status);const html=await response.text();if(html.length>3500000)throw Error('Quelle zu groß');return html;
}
const parsers={parkhaeusl:parseParkhaeusl,kulperhuette:parseKulperhuette,'schwarze-kiste':parseSchwarzeKiste,flosslaende:parseFlosslaende,kahnfahrt:parseKahnfahrt,jaegerhaus:parseJaegerhaus};
export async function loadWalkStatus():Promise<WalkOverview>{
 const items=await Promise.all(walkDestinations.map(async d=>{
  const r=await cachedPublic('walk-hours:v1:'+d.id,5*60000,async()=>parsers[d.id](await (d.id==='flosslaende'?fetchFlosslaendeText(d.sourceUrl):fetchPublicText(d.sourceUrl,8000))));
  return r.data?{...r.data,checkedAt:r.checkedAt,fresh:r.status==='ok'}:{id:d.id,kind:d.id==='parkhaeusl'?'operator-status':d.id==='schwarze-kiste'?'directory':'operator-hours',hoursText:'Keine aktuellen Daten verfügbar',fresh:false,checkedAt:null} as WalkReport;
 }));
 return {checkedAt:new Date().toISOString(),items};
}
