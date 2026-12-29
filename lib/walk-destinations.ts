export const walkDestinations=[
 {id:'kahnfahrt',name:'Augsburger Kahnfahrt',area:'Am Stadtgraben',address:'Riedlerstraße 11, Augsburg',km:1.7,minutes:25,site:'https://www.kahnfahrt-augsburg.de/',sourceName:'Kahnfahrt · Betreiber',sourceUrl:'https://www.kahnfahrt-augsburg.de/'},
 {id:'flosslaende',name:'Floßlände',area:'Am Lech · Flößerpark',address:'Radetzkystraße 16, Augsburg',km:2.2,minutes:35,site:'https://flosslaen.de/',sourceName:'Floßlände · Betreiber',sourceUrl:'https://flosslaen.de/'},
 {id:'parkhaeusl',name:'Parkhäusl',area:'Siebentischwald',address:'Prof.-Steinbacher-Straße 10a, Augsburg',km:2.6,minutes:40,site:'https://parkhaeusl.de/',sourceName:'Parkhäusl · Betreiber',sourceUrl:'https://parkhaeusl.de/'},
 {id:'kulperhuette',name:'Kulperhütte',area:'An der Wertach',address:'Pfarrer-Bogner-Straße 0, Augsburg',km:3.8,minutes:60,site:'https://www.kulperhuette.de/',sourceName:'Kulperhütte · Betreiber',sourceUrl:'https://www.kulperhuette.de/'},
 {id:'schwarze-kiste',name:'Schwarze Kiste',area:'Am Hochablass',address:'Oberländer Straße 106b, Augsburg',km:4.2,minutes:65,site:'https://www.schwarzekiste.de/hochablass',sourceName:'Augsburg City · Standortverzeichnis',sourceUrl:'https://www.augsburg-city.de/listings/1237-schwarze-kiste/'},
 {id:'jaegerhaus',name:'Jägerhaus Siebenbrunn',area:'Siebentischwald · Siebenbrunn',address:'Siebenbrunner Straße 16, Augsburg',km:6,minutes:90,site:'https://jaegerhaus-siebenbrunn.de/',sourceName:'Jägerhaus · Betreiber',sourceUrl:'https://jaegerhaus-siebenbrunn.de/'}
] as const;
export type WalkId=typeof walkDestinations[number]['id'];
export type WalkState='open'|'closed'|'later'|'unknown';
export type HoursInterval={day:number;from:number;to:number}; // JS day Sunday=0, minutes after Berlin midnight
export type WalkReport<Id extends string=WalkId>={id:Id;checkedAt:string|null;fresh:boolean;kind:'operator-status'|'operator-hours'|'directory';intervals?:HoursInterval[];indicator?:'open'|'closed';closure?:{start:string;end:string;label:string};specialDays?:{date:string;intervals:{from:number;to:number}[];label?:string}[];seasonEnd?:string;seasonStart?:string;weatherDependent?:boolean;hoursText:string;note?:string;};
export type WalkOverview<Id extends string=WalkId>={checkedAt:string;items:WalkReport<Id>[]};
export function berlinClock(at:Date){
 const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit',weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(at);
 const get=(type:string)=>parts.find(p=>p.type===type)?.value||'';
 return {date:get('year')+'-'+get('month')+'-'+get('day'),month:Number(get('month')),day:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(get('weekday')),minutes:Number(get('hour'))*60+Number(get('minute'))};
}
export function hhmm(n:number){return `${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`;}
export function walkView(report:WalkReport<string>|undefined,at:Date,walkMinutes:number){
 const current=berlinClock(at),arrival=berlinClock(new Date(at.getTime()+walkMinutes*60000));
 const unknown={state:'unknown' as WalkState,label:'Öffnung unklar',hours:'Heute nicht verifiziert',arrival:'Vor dem Losgehen Quelle prüfen.'};
 if(!report)return unknown;
 const special=report.specialDays?.find(d=>d.date===current.date);
 const daily=(d:ReturnType<typeof berlinClock>)=>report.specialDays?.find(s=>s.date===d.date)?.intervals||report.intervals?.filter(i=>i.day===d.day)||[];
 const intervals=daily(current);
 const times=intervals.map(i=>hhmm(i.from)+'–'+hhmm(i.to)).join(', ');
 const hours=special?.label||(times?'Heute '+times+' Uhr':report.intervals?.length?'Heute Ruhetag':report.hoursText);
 const holiday=(date:string)=>report.closure&&date>=report.closure.start&&date<=report.closure.end;
 const seasonClosed=(date:string)=>!!((report.seasonEnd&&date>report.seasonEnd)||(report.seasonStart&&date<report.seasonStart));
 if(report.seasonEnd&&current.date>report.seasonEnd){
  // A prior season-end notice is reliable in the immediate off-season, but not proof that a future season never starts.
  const nextSpring=(Number(report.seasonEnd.slice(0,4))+1)+'-04-01';
  return current.date<nextSpring?{state:'closed' as WalkState,label:'Geschlossen · Saisonpause',hours:'Saisonende '+report.seasonEnd.split('-').reverse().join('.') ,arrival:'Neuer Saisonstart noch nicht veröffentlicht.'}:{...unknown,hours:'Neuer Saisonstart nicht verifiziert'};
 }
 if(report.seasonStart&&current.date<report.seasonStart)return {state:'closed' as WalkState,label:'Geschlossen · Saisonpause',hours:'Saisonstart '+report.seasonStart.split('-').reverse().join('.'),arrival:'Heute keine Einkehr.'};
 // Closed dates are inclusive. Never let a regular schedule override an explicit holiday.
 if(holiday(current.date))
  return {state:'closed' as WalkState,label:report.id==='jaegerhaus'?'Geschlossen · Betriebsurlaub':'Geschlossen · Winterurlaub',hours:report.closure!.label,arrival:'Heute keine Einkehr.'};
 if(!report.fresh)return {...unknown,hours:hours+' · zuletzt gemeldet'};
 if(report.kind==='operator-status'){
  if(report.indicator==='closed')return {state:'unknown' as WalkState,label:'Aktuell geschlossen · Tagesöffnung unklar',hours,arrival:'Öffnung später erneut prüfen.'};
  if(report.indicator==='open')return {state:'open' as WalkState,label:'Geöffnet laut Betreiber',hours,arrival:'Schließzeit nicht bestätigt; vor dem Losgehen prüfen.'};
  return {...unknown,hours};
 }
 if(!report.intervals?.length&&!special)return {...unknown,hours};
 const nowInterval=intervals.find(i=>current.minutes>=i.from&&current.minutes<i.to);
 const arrivalInterval=!holiday(arrival.date)&&!seasonClosed(arrival.date)?daily(arrival).find(i=>arrival.minutes>=i.from&&arrival.minutes<i.to):undefined;
 const summer=report.id==='kulperhuette'&&current.month>=4&&current.month<=10;
 const nextOpening=intervals.filter(i=>i.from>current.minutes).sort((a,b)=>a.from-b.from)[0];
 const arrivalText=arrivalInterval?'Bei Ankunft voraussichtlich geöffnet.':daily(arrival).some(i=>i.from>arrival.minutes)&&!holiday(arrival.date)&&!seasonClosed(arrival.date)?'Bei Ankunft noch geschlossen.':'Bei Ankunft regulär geschlossen.';
 // A later opening is not a closed day, even during a split shift.
 if(!nowInterval&&nextOpening){
  const qualifier=report.kind==='directory'?' · laut Verzeichnis':report.weatherDependent?' · wetterabhängig':'';
  return {state:'later' as WalkState,label:`Öffnet heute um ${hhmm(nextOpening.from)} Uhr${qualifier}`,hours,arrival:report.kind==='directory'||report.weatherDependent?arrivalInterval?'Bei Ankunft laut Plan offen; Wetter beachten.':arrivalText:arrivalText};
 }
 if(report.weatherDependent&&nowInterval)return {state:'unknown' as WalkState,label:'Öffnung wetterabhängig',hours,arrival:arrivalInterval?'Bei Ankunft laut Plan offen; Wetter beachten.':'Bei Ankunft regulär geschlossen.'};
 if(report.kind==='directory'&&nowInterval)return {state:'unknown' as WalkState,label:'Laut Verzeichnis geöffnet · nicht bestätigt',hours,arrival:arrivalInterval?'Bei Ankunft laut Verzeichnis offen; wetterabhängig.':'Bei Ankunft außerhalb der gelisteten Zeiten.'};
 if(nowInterval)return {state:'open' as WalkState,label:'Jetzt geöffnet · laut Öffnungszeiten',hours:hours+(summer?' · mindestens':''),
  arrival:arrivalInterval?(arrivalInterval.to-arrival.minutes<30?'Reguläre Schließzeit kurz nach Ankunft.':'Bei Ankunft voraussichtlich geöffnet.'):summer&&arrival.date===current.date&&arrival.minutes>=1080?'Bei Ankunft wetterabhängig.':'Bei Ankunft regulär geschlossen.'};
 if(summer&&current.minutes>=18*60&&current.minutes<24*60)return {...unknown,hours:hours+' · bei gutem Wetter länger',arrival:'Ab 18 Uhr wetterabhängig.'};
 if(report.kind==='directory')return {state:'closed' as WalkState,label:intervals.length?'Heute bereits geschlossen · laut Verzeichnis':'Heute geschlossen · laut Verzeichnis',hours,arrival:arrivalInterval?'Bei Ankunft laut Verzeichnis offen; wetterabhängig.':'Bei Ankunft außerhalb der gelisteten Zeiten.'};
 return {state:'closed' as WalkState,label:intervals.length?'Heute bereits geschlossen':'Heute geschlossen',hours,arrival:arrivalText};
}
