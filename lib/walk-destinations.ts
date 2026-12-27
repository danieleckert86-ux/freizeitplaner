export const walkDestinations=[
 {id:'parkhaeusl',name:'Parkhäusl',area:'Siebentischwald',address:'Prof.-Steinbacher-Straße 10a, Augsburg',km:2.6,minutes:40,site:'https://parkhaeusl.de/',sourceName:'Parkhäusl · Betreiber',sourceUrl:'https://parkhaeusl.de/'},
 {id:'kulperhuette',name:'Kulperhütte',area:'An der Wertach',address:'Pfarrer-Bogner-Straße 0, Augsburg',km:3.8,minutes:60,site:'https://www.kulperhuette.de/',sourceName:'Kulperhütte · Betreiber',sourceUrl:'https://www.kulperhuette.de/'},
 {id:'schwarze-kiste',name:'Schwarze Kiste',area:'Am Hochablass',address:'Oberländer Straße 106b, Augsburg',km:4.2,minutes:65,site:'https://www.schwarzekiste.de/hochablass',sourceName:'Augsburg City · Standortverzeichnis',sourceUrl:'https://www.augsburg-city.de/listings/1237-schwarze-kiste/'}
] as const;
export type WalkId=typeof walkDestinations[number]['id'];
export type WalkState='open'|'closed'|'unknown';
export type HoursInterval={day:number;from:number;to:number}; // JS day Sunday=0, minutes after Berlin midnight
export type WalkReport={id:WalkId;checkedAt:string|null;fresh:boolean;kind:'operator-status'|'operator-hours'|'directory';intervals?:HoursInterval[];indicator?:'open'|'closed';closure?:{start:string;end:string;label:string};hoursText:string;note?:string;};
export type WalkOverview={checkedAt:string;items:WalkReport[]};
export function berlinClock(at:Date){
 const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit',weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(at);
 const get=(type:string)=>parts.find(p=>p.type===type)?.value||'';
 return {date:get('year')+'-'+get('month')+'-'+get('day'),month:Number(get('month')),day:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(get('weekday')),minutes:Number(get('hour'))*60+Number(get('minute'))};
}
export function hhmm(n:number){return `${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`;}
export function walkView(report:WalkReport|undefined,at:Date,walkMinutes:number){
 const current=berlinClock(at),arrival=berlinClock(new Date(at.getTime()+walkMinutes*60000));
 const unknown={state:'unknown' as WalkState,label:'Öffnung unklar',hours:'Heute nicht verifiziert',arrival:'Vor dem Losgehen Quelle prüfen.'};
 if(!report)return unknown;
 const intervals=report.intervals?.filter(i=>i.day===current.day)||[];
 const times=intervals.map(i=>hhmm(i.from)+'–'+hhmm(i.to)).join(', ');
 const hours=times?'Heute '+times+' Uhr':report.hoursText;
 // Closed dates are inclusive. Never let a regular schedule override an explicit holiday.
 if(report.closure&&current.date>=report.closure.start&&current.date<=report.closure.end)
  return {state:'closed' as WalkState,label:'Geschlossen · Winterurlaub',hours:report.closure.label,arrival:'Heute keine Einkehr.'};
 if(!report.fresh)return {...unknown,hours:hours+' · zuletzt gemeldet'};
 if(report.kind==='operator-status'){
  if(report.indicator==='closed')return {state:'closed' as WalkState,label:'Geschlossen laut Betreiber',hours,arrival:'Öffnung später erneut prüfen.'};
  if(report.indicator==='open')return {state:'open' as WalkState,label:'Geöffnet laut Betreiber',hours,arrival:'Schließzeit nicht bestätigt; vor dem Losgehen prüfen.'};
  return {...unknown,hours};
 }
 if(!report.intervals?.length)return {...unknown,hours};
 const nowInterval=intervals.find(i=>current.minutes>=i.from&&current.minutes<i.to);
 const arrivalInterval=(report.intervals||[]).find(i=>i.day===arrival.day&&arrival.minutes>=i.from&&arrival.minutes<i.to);
 const summer=report.id==='kulperhuette'&&current.month>=4&&current.month<=10;
 if(report.kind==='directory'){
  return {state:'unknown' as WalkState,label:nowInterval?'Laut Verzeichnis geöffnet':'Laut Verzeichnis geschlossen',hours,arrival:arrivalInterval?'Bei Ankunft laut Verzeichnis offen; wetterabhängig.':'Bei Ankunft außerhalb der gelisteten Zeiten.'};
 }
 if(nowInterval)return {state:'open' as WalkState,label:'Laut Öffnungszeiten geöffnet',hours:hours+(summer?' · mindestens':''),
  arrival:arrivalInterval?(arrivalInterval.to-arrival.minutes<30?'Reguläre Schließzeit kurz nach Ankunft.':'Bei Ankunft voraussichtlich geöffnet.'):summer&&arrival.date===current.date&&arrival.minutes>=1080?'Bei Ankunft wetterabhängig.':'Bei Ankunft regulär geschlossen.'};
 if(summer&&current.minutes>=18*60&&current.minutes<24*60)return {...unknown,hours:hours+' · bei gutem Wetter länger',arrival:'Ab 18 Uhr wetterabhängig.'};
 return {state:'closed' as WalkState,label:'Laut Öffnungszeiten geschlossen',hours,arrival:arrivalInterval?'Bei Ankunft voraussichtlich geöffnet.':'Bei Ankunft regulär geschlossen.'};
}
