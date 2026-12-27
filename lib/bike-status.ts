import {load} from 'cheerio';
import {cachedPublic} from './public-cache.ts';
import {bikeDestinations,type BikeReport,type BikeOverview} from './bike-destinations.ts';
import type {HoursInterval} from './walk-destinations.ts';
type Parsed=Omit<BikeReport,'fresh'|'checkedAt'>;
const clean=(s:string)=>s.replace(/\s+/g,' ').trim();
const body=(html:string)=>{const $=load(html);$('script,style').remove();return clean($('body').text());};
const ms=(h:string,m:string='0')=>Number(h)*60+Number(m);
const range=(s:string)=>{const m=s.match(/(\d{1,2})[.:](\d{2})\s*[-–]\s*(\d{1,2})(?:[.:](\d{2}))?/);if(!m)throw Error('Zeitfenster fehlt');const from=ms(m[1],m[2]),to=ms(m[3],m[4]);if(from>=to||to>1440)throw Error('Zeitfenster ungültig');return {from,to};};
const days=(r:{from:number;to:number},ds:number[]):HoursInterval[]=>ds.map(day=>({...r,day}));
const closed=(date:string,label='Heute geschlossen · Sonderzeit')=>({date,intervals:[],label});
const dayNames=['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'];
export function parseMariandl(html:string):Parsed{
 const s=body(html),section=s.split('Öffnungszeiten').pop()||'';
 const m=section.match(/(\d{1,2}:\d{2}\s*[-–]\s*\d{1,2}:\d{2})\s*Uhr\s*Donnerstag\s*(\d{1,2}:\d{2}\s*[-–]\s*\d{1,2}:\d{2})\s*Uhr\s*Freitag\s*(\d{1,2}:\d{2}\s*[-–]\s*\d{1,2}:\d{2})\s*Uhr\s*Samstag\s*(\d{1,2}:\d{2}\s*[-–]\s*\d{1,2}:\d{2})\s*Uhr\s*Sonntag/);
 // On the actual page there are multiple footer mentions of Öffnungszeiten.
 const text=s.slice(s.lastIndexOf('Adresse Unterzell'));
 const reg=m||text.match(/(\d{1,2}:\d{2}\s*[-–]\s*\d{1,2}:\d{2})\s*Uhr\s*Donnerstag\s*(\d{1,2}:\d{2}\s*[-–]\s*\d{1,2}:\d{2})\s*Uhr\s*Freitag\s*(\d{1,2}:\d{2}\s*[-–]\s*\d{1,2}:\d{2})\s*Uhr\s*Samstag\s*(\d{1,2}:\d{2}\s*[-–]\s*\d{1,2}:\d{2})\s*Uhr\s*Sonntag/);
 if(!reg||!/Montag\s*[-–]\s*Mittwoch:\s*Ruhetag/i.test(text))throw Error('Hofcafé-Zeiten nicht sicher erkannt');
 const intervals=[4,5,6,0].map((day,i)=>({...range(reg[i+1]),day}));
 const holiday=s.match(/von\s+(\d{1,2})\.(\d{1,2})\.?\s+bis\s+(\d{1,2})\.(\d{1,2})\.(\d{4})\s+geschlossen/i);
 const closure=holiday?{start:`${+holiday[2]>+holiday[4]?+holiday[5]-1:+holiday[5]}-${holiday[2].padStart(2,'0')}-${holiday[1].padStart(2,'0')}`,end:`${holiday[5]}-${holiday[4].padStart(2,'0')}-${holiday[3].padStart(2,'0')}`,label:`Betriebsurlaub bis ${holiday[3]}.${holiday[4]}.${holiday[5]}`}:undefined;
 return {id:'mariandl',kind:'operator-hours',intervals,closure,hoursText:'Do–So · Zeiten laut Betreiber',note:'Frühstück bis 13 Uhr. Feiertagszeiten können abweichen.'};
}
export function parseWeitmannsee(html:string):Parsed{
 const s=body(html);const m=s.match(/Do\s*[-–]\s*So\s*(\d{1,2}:\d{2}\s*[-–]\s*\d{1,2}:\d{2})\s*an Feier.?tagen geöffnet/i);
 if(!m||!/Aktuelle Öffnungszeiten gültig seit/i.test(s))throw Error('Aktuelle Zeiten nicht erkannt (ältere Fußzeile ignoriert)');
 return {id:'weitmannsee',kind:'operator-hours',intervals:days(range(m[1]),[4,5,6,0]),hoursText:'Do–So · ganzjährig, an Feiertagen geöffnet',note:'Datierten Öffnungszeiten auf der Startseite Vorrang vor älteren Angaben geben. Terrasse bei trockenem Wetter.'};
}
export function parseKloster(html:string):Parsed{
 const s=body(html);const m=s.match(/Dienstag\s*[-–]\s*Sonntag\s*(\d{1,2}:\d{2}\s*[-–]\s*\d{1,2}:\d{2})\s*Uhr/);
 if(!m||!/Montag Ruhetag/i.test(s))throw Error('Klosterstüble-Zeiten fehlen');
 const specialDays:BikeReport['specialDays']=[];
 const holiday=s.match(/Geschlossen:\s*Heiligabend,\s*(\d{1,2})\.\s*und\s*(\d{1,2})\.\s*Dezember\s*(\d{4})\s*sowie Silvester/i);
 if(holiday){for(const d of [24,+holiday[1],+holiday[2],31])specialDays.push(closed(holiday[3]+'-12-'+String(d).padStart(2,'0')));}
 return {id:'oberschoenenfeld',kind:'operator-hours',intervals:days(range(m[1]),[2,3,4,5,6,0]),specialDays,hoursText:'Di–So · Betreiberzeiten',note:'Kaffee, Kuchen, Restaurant und saisonaler Biergarten; eventuelle Sonderzeiten direkt prüfen.'};
}
export function parseLauterbacher(html:string):Parsed{
 const s=body(html);const m=s.match(/Ganzjährig geöffnet\s*Mittwoch\s*[-–]\s*Sonntag\s*(\d{1,2}[.:]\d{2}\s*[-–]\s*\d{1,2}(?:[.:]\d{2})?)\s*Uhr/i);
 if(!m)throw Error('Lauterbacher-Zeiten fehlen');
 const specialDays:BikeReport['specialDays']=[];
 for(const d of [24,31])if(new RegExp(d+'\\.12\\.\\s*geschlossen','i').test(s))specialDays.push(closed('2026-12-'+d));
 for(const d of [25,26])if(new RegExp(d+'\\.12\\.\\s*ab\\s*11[.:]30','i').test(s))specialDays.push({date:'2026-12-'+d,intervals:[range(m[1])],label:'Heute ab 11:30 Uhr · Schließzeit wetterabhängig'});
 return {id:'lauterbacher',kind:'operator-hours',intervals:days(range(m[1]),[3,4,5,6,0]),specialDays,weatherDependent:true,hoursText:'Mi–So · wetterabhängig',note:'Bei schlechtem Wetter ggf. vorzeitige Schließung; daher keine sichere Live-Öffnung.'};
}
export function parseScherneck(html:string):Parsed{
 const s=body(html),m=s.match(/(?:Donnerstag\s*[-–]\s*Sonntag)\s*(?:& an Feiertagen\s*)?(\d{1,2}:\d{2}\s*[-–]\s*\d{1,2}:\d{2})\s*Uhr/i);
 if(!m)throw Error('Scherneck-Zeiten fehlen');
 const specialDays:BikeReport['specialDays']=[];
 const x=s.match(/Am 1\. und 2\. Weihnachtsfeiertag haben wir von\s*(\d{1,2}:\d{2}\s*[-–]\s*\d{1,2}:\d{2})\s*Uhr/i);
 if(x&&/Weihnachten 2026/i.test(s))for(const d of [25,26])specialDays.push({date:'2026-12-'+d,intervals:[range(x[1])],label:'Heute '+x[1]+' Uhr · Sonderzeit'});
 return {id:'scherneck',kind:'operator-hours',intervals:days(range(m[1]),[4,5,6,0]),specialDays,weatherDependent:/witterungsbedingt variieren/i.test(s),hoursText:'Do–So · an Feiertagen geöffnet',note:'Biergarten bei schönem Wetter; Winterzeiten und Küche laut Betreiber.'};
}
export function parseSommerkeller(html:string):Parsed{
 const $=load(html);const markers=$('img.blink-ampel').map((_,e)=>$(e).attr('src')?.match(/ampel_(red|green|gruen)\.png/i)?.[1]).get().filter(Boolean);
 const indicator=markers.length&&markers.every(v=>v===markers[0])?(markers[0]==='red'?'closed':'open'):undefined;
 const winter=/Sommerkeller macht Winterpause/i.test(body(html));
 if(!indicator&&!winter)throw Error('Betreiberampel nicht erkannt');
 return {id:'sommerkeller',kind:'operator-status',indicator:winter?'closed':indicator,seasonPause:winter,hoursText:winter?'Winterpause · Saisonstart noch offen':'Tagesstatus laut Betreiberampel',note:'Witterungsabhängige Öffnung; Gasthof zur Post ist ein anderer Standort.'};
}
export function parseWellenburg(main:string,contact:string,garden:string):Parsed{
 const s=body(main),section=s.split('Unsere Öffnungszeiten')[1]?.split('Online bestellen')[0];
 if(!section)throw Error('Restaurantzeiten fehlen');
 const intervals:HoursInterval[]=[];
 const names=['Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag','Sonntag'];
 for(let i=0;i<names.length;i++){const m=section.split(names[i])[1]?.split(names[i+1]||'__')[0];if(!m)throw Error('Wochentag fehlt');const windows=[...m.matchAll(/\d{1,2}:\d{2}\s*[-–]\s*\d{1,2}:\d{2}/g)];if(!windows.length&&!/geschlossen/i.test(m))throw Error('Wochentag unklar');for(const r of windows)intervals.push({...range(r[0]),day:dayNames.indexOf(names[i])});}
 const specialDays:BikeReport['specialDays']=[];
 const ct=body(contact);
 for(const m of ct.matchAll(/(\d{1,2})\.(\d{1,2})\.(\d{4}):\s*([^\d]+?)(?=\d{1,2}\.\d{1,2}\.\d{4}:|Nutzen Sie|$)/gi)){if(/geschlossen|ausgebucht/i.test(m[4]))specialDays.push(closed(m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0'),/ausgebucht/i.test(m[4])?'Heute ausgebucht · keine spontane Einkehr':'Heute geschlossen · Sonderzeit'));}
 const gd=body(garden),g=gd.match(/in den Sommermonaten bei geeigneter Witterung täglich ab\s*(\d{1,2}):(\d{2})\s*Uhr/i);
 if(!g)throw Error('Biergartenzeiten fehlen');
 return {id:'wellenburg',kind:'operator-hours',intervals,specialDays,outdoorFrom:ms(g[1],g[2]),hoursText:'Restaurantzeiten · Biergarten im Sommer ab '+g[1]+':'+g[2]+' Uhr',note:'Status bezieht sich auf die Gaststätte. Biergarten im Sommer bei geeignetem Wetter ab '+g[1]+':'+g[2]+' Uhr, keine feste Schließzeit.'};
}
const parsers={lauterbacher:parseLauterbacher,mariandl:parseMariandl,weitmannsee:parseWeitmannsee,sommerkeller:parseSommerkeller,scherneck:parseScherneck,oberschoenenfeld:parseKloster};
async function fetchText(url:string){const r=await fetch(url,{headers:{Accept:'text/html','User-Agent':'Mozilla/5.0 (compatible; Alltagsblick/1.0; public website reader)'},signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error('HTTP '+r.status);const html=await r.text();if(html.length>3500000)throw Error('Quelle zu groß');return html;}
export async function loadBikeStatus():Promise<BikeOverview>{
 const items=await Promise.all(bikeDestinations.map(async d=>{
  const r=await cachedPublic('bike-hours:v1:'+d.id,5*60000,async()=>{
   if(d.id==='wellenburg'){const [main,ct,gd]=await Promise.all([fetchText(d.sourceUrl),fetchText(d.sourceUrl+'Kontakt-Reservierung/'),fetchText(d.sourceUrl+'Biergarten/')]);return parseWellenburg(main,ct,gd);}
   return parsers[d.id](await fetchText(d.sourceUrl));
  });
  return r.data?{...r.data,checkedAt:r.checkedAt,fresh:r.status==='ok'}:{id:d.id,kind:'operator-hours' as const,hoursText:'Keine aktuellen Daten verfügbar',fresh:false,checkedAt:null};
 }));
 return {checkedAt:new Date().toISOString(),items};
}
