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
const parsers={parkhaeusl:parseParkhaeusl,kulperhuette:parseKulperhuette,'schwarze-kiste':parseSchwarzeKiste};
export async function loadWalkStatus():Promise<WalkOverview>{
 const items=await Promise.all(walkDestinations.map(async d=>{
  const r=await cachedPublic('walk-hours:v1:'+d.id,5*60000,async()=>parsers[d.id](await fetchPublicText(d.sourceUrl,8000)));
  return r.data?{...r.data,checkedAt:r.checkedAt,fresh:r.status==='ok'}:{id:d.id,kind:d.id==='parkhaeusl'?'operator-status':d.id==='kulperhuette'?'operator-hours':'directory',hoursText:'Keine aktuellen Daten verfügbar',fresh:false,checkedAt:null} as WalkReport;
 }));
 return {checkedAt:new Date().toISOString(),items};
}
