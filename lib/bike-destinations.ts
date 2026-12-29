import {berlinClock,hhmm,walkView,type WalkReport,type WalkOverview} from './walk-destinations.ts';
// Routed distances: public OSM bicycle routing, 27 Dec 2026, from central Ulrichsviertel.
// Use a moderate 15 km/h (rounded up to five minutes), not the router's optimistic speed.
// No exact residential address or coordinates are stored. Outbound route only; return is an estimate.
export const bikeDestinations=[
 {id:'lauterbacher',name:'Lauterbacher am See',area:'Autobahnsee · Biergarten',address:'Mühlhauser Straße 54d, Augsburg',km:9.3,minutes:40,site:'https://www.lauterbacheramsee.de/',sourceName:'Lauterbacher · Betreiber',sourceUrl:'https://www.lauterbacheramsee.de/',tip:'Seeterrasse und Stüberl am Autobahnsee.'},
 {id:'mariandl',name:'Mariandls Hofcafé',area:'Unterzell · Hofcafé',address:'Unterzell 2, Dasing',km:10.8,minutes:45,site:'https://www.mariandls-hofcafe.de/',sourceName:'Mariandls · Betreiber',sourceUrl:'https://www.mariandls-hofcafe.de/',tip:'Konditorei mit selbstgemachten Torten, ländlichem Hof und Terrasse.'},
 {id:'wellenburg',name:'Schlossgaststätte Wellenburg',area:'Wellenburg · Biergarten',address:'Wellenburg 4, Augsburg',km:12.9,minutes:55,site:'https://www.schlossgaststaette-wellenburg.de/',sourceName:'Schlossgaststätte · Betreiber',sourceUrl:'https://www.schlossgaststaette-wellenburg.de/',tip:'Kastanienbiergarten am Rand der Westlichen Wälder, im Sommer auch Kaffee und Kuchen.'},
 {id:'weitmannsee',name:'Erlebnisgaststätte Weitmannsee',area:'Kissing · Seeterrasse',address:'Lechauenstraße 27, Kissing',km:12.9,minutes:55,site:'https://erlebnis-gaststaette.de/',sourceName:'Erlebnisgaststätte · Betreiber',sourceUrl:'https://erlebnis-gaststaette.de/',tip:'Direkt am Lechradweg; Pause mit Blick über den Badesee.'},
 {id:'sommerkeller',name:'Sommerkeller Affing',area:'Affing · Waldbiergarten',address:'Sommerkeller 1, Affing',km:16.9,minutes:70,site:'https://sommerkeller-affing.de/',sourceName:'Sommerkeller · Betreiberampel',sourceUrl:'https://sommerkeller-affing.de/',tip:'Großer, schattiger Biergarten mitten im Wald.'},
 {id:'scherneck',name:'Schlossbräustüberl Scherneck',area:'Rehling · Schloss & Biergarten',address:'Scherneck 1, Rehling',km:17.1,minutes:70,site:'https://schlossbraeustueberlscherneck.de/',sourceName:'Schlossbräustüberl · Betreiber',sourceUrl:'https://schlossbraeustueberlscherneck.de/',tip:'Historisches Schlossgelände mit Aussicht, Kastanienbiergarten und Kuchen.'},
 {id:'oberschoenenfeld',name:'Klosterstüble Oberschönenfeld',area:'Gessertshausen · Kloster & Naturpark',address:'Oberschönenfeld 1, Gessertshausen',km:21.2,minutes:85,site:'https://www.kloster-ob.de/',sourceName:'Klosterstüble · Betreiber',sourceUrl:'https://www.kloster-ob.de/',tip:'Klosteranlage, Museum, Brotladen und Biergarten unter alten Bäumen.'}
] as const;
export type BikeId=typeof bikeDestinations[number]['id'];
export type BikeReport=WalkReport<BikeId>&{seasonPause?:boolean;outdoorFrom?:number;};
export type BikeOverview=WalkOverview<BikeId>&{items:BikeReport[]};

function bavarianHoliday(date:string){
 const [y,m,d]=date.split('-').map(Number);
 if(['01-01','01-06','05-01','08-08','08-15','10-03','11-01','12-25','12-26','12-24','12-31'].includes(date.slice(5)))return true;
 // Gregorian Easter; Friday, Monday, Ascension, Whit Monday, Corpus Christi.
 const a=y%19,b=Math.floor(y/100),c=y%100,p=Math.floor(b/4),q=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-p-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*q+2*i-h-k)%7,n=Math.floor((a+11*h+22*l)/451),month=Math.floor((h+l-7*n+114)/31),day=(h+l-7*n+114)%31+1;
 const delta=(Date.UTC(y,m-1,d)-Date.UTC(y,month-1,day))/86400000;
 return [-2,1,39,50,60].includes(delta);
}
export function bikeView(report:BikeReport|undefined,at:Date,minutes:number){
 const result=walkView(report,at,minutes);
 if(!report?.fresh)return result;
 if(report.seasonPause)return {state:'closed' as const,label:'Geschlossen · Saisonpause',hours:report.hoursText,arrival:'Heute keine Einkehr.'};
 const now=berlinClock(at),arrival=berlinClock(new Date(at.getTime()+minutes*60000));
 const holiday=(t:ReturnType<typeof berlinClock>)=>bavarianHoliday(t.date)&&!report.specialDays?.some(s=>s.date===t.date);
 const closure=(t:ReturnType<typeof berlinClock>)=>!!report.closure&&t.date>=report.closure.start&&t.date<=report.closure.end;
 if(closure(now))return result;
 if(report.kind!=='operator-status'&&holiday(now))return {state:'unknown' as const,label:'Feiertags-/Sonderzeiten unklar',hours:report.hoursText,arrival:'Vor der Abfahrt Betreiberseite prüfen.'};
 if(report.outdoorFrom!==undefined&&now.month>=4&&now.month<=10&&!report.specialDays?.some(s=>s.date===now.date)){
  const openPossible=now.minutes>=report.outdoorFrom&&result.state!=='open';
  const arrivalPossible=arrival.month>=4&&arrival.month<=10&&arrival.minutes>=report.outdoorFrom;
  if(openPossible)return {state:'unknown' as const,label:'Biergarten wetterabhängig',hours:'Im Sommer ab '+hhmm(report.outdoorFrom)+' Uhr · Restaurant separat',arrival:'Biergarten vor der Abfahrt prüfen.'};
  if(now.minutes<report.outdoorFrom&&result.state==='closed')return {state:'later' as const,label:'Öffnet heute ggf. um '+hhmm(report.outdoorFrom)+' Uhr · wetterabhängig',hours:'Biergarten ab '+hhmm(report.outdoorFrom)+' Uhr · Restaurant separat',arrival:arrivalPossible?'Biergarten bei Ankunft eventuell geöffnet; Wetter prüfen.':'Bei Ankunft noch geschlossen.'};
  if(arrivalPossible&&result.arrival.includes('geschlossen'))return {...result,arrival:'Biergarten bei Ankunft eventuell geöffnet; Wetter prüfen.'};
 }
 if(holiday(arrival)&&!closure(arrival)&&report.kind!=='operator-status')return {...result,arrival:'Sonderzeiten bei Ankunft nicht bestätigt.'};
 return result;
}
