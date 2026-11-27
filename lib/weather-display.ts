import type {WeatherData} from './kayak';
export function weatherCondition(code:number){if(code===0)return {icon:'☀',label:'Sonnig'};if(code===1)return {icon:'🌤',label:'Überwiegend sonnig'};if(code===2)return {icon:'⛅',label:'Teilweise bewölkt'};if(code===3)return {icon:'☁',label:'Bedeckt'};if([45,48].includes(code))return {icon:'🌫',label:'Nebel'};if([51,53,55].includes(code))return {icon:'🌦',label:'Nieselregen'};if([56,57,66,67].includes(code))return {icon:'🌧',label:'Gefrierender Regen'};if([61,63,65].includes(code))return {icon:'🌧',label:'Regen'};if([71,73,75,77].includes(code))return {icon:'🌨',label:'Schnee'};if([80,81,82].includes(code))return {icon:'🌦',label:'Regenschauer'};if([85,86].includes(code))return {icon:'🌨',label:'Schneeschauer'};if([95,96,99].includes(code))return {icon:'⛈',label:'Gewitter'};return {icon:'☁',label:'Wechselhaft'};}
export type RainKind='dry'|'drizzle'|'showers'|'rain'|'snow'|'freezing'|'storm';
export type PeriodWeather={code:number;label:string;kind:RainKind;rain:number;probability:number|null;wind:number;wetHours:number;longestWetHours:number;timing:string;wetWindows:{start:number;end:number}[]};
type Hour={time:number;hour:number;code:number;rain:number;probability:number|null;wind:number};
const localHour=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'});
function localParts(time:number){const p=Object.fromEntries(localHour.formatToParts(new Date(time*1000)).map(x=>[x.type,x.value]));return {date:p.year+'-'+p.month+'-'+p.day,hour:Number(p.hour)};}
function rainKind(code:number):RainKind{if([95,96,99].includes(code))return 'storm';if([56,57,66,67].includes(code))return 'freezing';if([71,73,75,77,85,86].includes(code))return 'snow';if([51,53,55].includes(code))return 'drizzle';if([80,81,82].includes(code))return 'showers';return 'rain';}
function modalCode(hours:Hour[]){const counts=new Map<number,number>();for(const h of hours)counts.set(h.code,(counts.get(h.code)||0)+1);return [...counts].sort((a,b)=>b[1]-a[1]||b[0]-a[0])[0]?.[0]??3;}
function periodWeather(hours:Hour[],expected:number[]):PeriodWeather|undefined{
 // Never present incomplete hourly coverage as a dry period. DST duplicate hours are valid.
 if(expected.some(h=>!hours.some(x=>x.hour===h)))return;
 const wet=hours.filter(h=>h.rain>0),wetWindows:{start:number;end:number}[]=[];
 for(const h of wet){const last=wetWindows.at(-1);if(last&&last.end===h.time)last.end=h.time+3600;else wetWindows.push({start:h.time,end:h.time+3600});}
 const longestWetHours=Math.max(0,...wetWindows.map(w=>(w.end-w.start)/3600));
 const probabilities=hours.map(h=>h.probability).filter((p):p is number=>p!==null),probability=probabilities.length===hours.length?Math.max(...probabilities):null;
 const rain=hours.reduce((s,h)=>s+h.rain,0),wind=Math.max(...hours.map(h=>h.wind));
 if(!wet.length&&hours.some(h=>[95,96,99].includes(h.code)))return {code:95,label:'Gewitter möglich',kind:'storm',rain,probability,wind,wetHours:0,longestWetHours:0,timing:'Gewittersignal ohne berechnete Regenmenge',wetWindows};
 if(!wet.length){const dry=hours.filter(h=>[0,1,2,3,45,48].includes(h.code));const code=modalCode(dry);return {code,label:dry.length?weatherCondition(code).label:'Voraussichtlich trocken',kind:'dry',rain,probability,wind,wetHours:0,longestWetHours:0,timing:probability!==null&&probability>=40?'Regenrisiko trotz 0 mm im Modell':'Voraussichtlich trocken',wetWindows};}
 const groups=new Map<RainKind,number>();for(const h of wet){const kind=rainKind(h.code);groups.set(kind,(groups.get(kind)||0)+h.rain);}
 const kind:RainKind=hours.some(h=>[95,96,99].includes(h.code))?'storm':groups.has('freezing')?'freezing':groups.has('snow')?'snow':[...groups].sort((a,b)=>b[1]-a[1])[0][0];
 const codes:Record<RainKind,number>={dry:3,drizzle:53,showers:80,rain:63,snow:73,freezing:66,storm:95};
 const label=kind==='rain'?(longestWetHours>=4?'Längerer Regen':wet.length<=2?'Kurzzeitig Regen':'Zeitweise Regen'):kind==='showers'?(wet.length<=3?'Einzelne Schauer':'Regenschauer'):weatherCondition(codes[kind]).label;
 const clock=(time:number,end=false)=>{const p=localParts(time);return end&&p.hour===0?'24':String(p.hour).padStart(2,'0');};
 const ranges=wetWindows.map(w=>clock(w.start)+'–'+clock(w.end,true)+' Uhr');
 const timing=ranges.length<=3?ranges.join(' · '):'Mehrere Phasen · insgesamt '+wet.length+' h';
 return {code:codes[kind],label,kind,rain,probability,wind,wetHours:wet.length,longestWetHours,timing,wetWindows};
}
export function dailyPeriods(data:WeatherData,date:string){
 const h=data.hourly;if(!h)return {daytime:undefined,night:undefined};
 const hours:Hour[]=h.time.flatMap((time,i)=>{if(!Number.isFinite(time))return [];// Open-Meteo precipitation/probability are totals for the preceding hour.
 const start=time-3600,p=localParts(start),code=h.weather_code[i],rain=h.precipitation[i],wind=h.wind_speed_10m[i],prob=h.precipitation_probability?.[i];if(p.date!==date||![code,rain,wind].every(Number.isFinite)||rain<0||wind<0)return [];return [{time:start,hour:p.hour,code,rain,wind,probability:typeof prob==='number'&&Number.isFinite(prob)&&prob>=0&&prob<=100?prob:null}];}).sort((a,b)=>a.time-b.time);
 const daytime=periodWeather(hours.filter(h=>h.hour>=8&&h.hour<20),Array.from({length:12},(_,i)=>i+8));
 const night=periodWeather(hours.filter(h=>h.hour<8||h.hour>=20),[0,1,2,3,4,5,6,7,20,21,22,23]);
 return {daytime,night};
}
export function forecastDays(data:WeatherData,today:string){return data.daily.time.flatMap((date,i)=>{if(date<today)return [];const periods=dailyPeriods(data,date),code=periods.daytime?.code??data.daily.weather_code[i];return [{date,...weatherCondition(code),code,label:periods.daytime?.label??weatherCondition(code).label,max:data.daily.temperature_2m_max[i],min:data.daily.temperature_2m_min[i],rain:data.daily.precipitation_sum[i],probability:data.daily.precipitation_probability_max?.[i]??null,wind:data.daily.wind_speed_10m_max[i],...periods}];}).slice(0,7);}
export function nextHourly(data:WeatherData,now=Date.now()){return data.hourly?.time.flatMap((time,i)=>(time-3600)*1000<now?[]:[{time:time-3600,endTime:time,code:data.hourly!.weather_code[i],label:weatherCondition(data.hourly!.weather_code[i]).label,isDay:data.hourly!.is_day[i]!==0,temp:data.hourly!.temperature_2m[i],rain:data.hourly!.precipitation[i],probability:data.hourly!.precipitation_probability[i],wind:data.hourly!.wind_speed_10m[i]}]).slice(0,24)||[];}
