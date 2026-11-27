// Bewertungs- und Kleidungslogik aus der bestehenden Fahrradwetter-App.
export type RideDecision = 'JA'|'EHER NEIN'|'NEIN';
export class ForecastError extends Error {
  code:'weather_http_error'|'weather_unavailable'|'weather_invalid_data'|'weather_incomplete_window';
  sourceId?:string;
  constructor(code:ForecastError['code'],sourceId?:string){super(code);this.code=code;this.sourceId=sourceId;}
}
export type WindowForecast = {
  label:string; temp:number; feels:number; wind:number; rainMm:number; rainProb:number; weatherCode:number;
  decision?:RideDecision; reason?:string
};
export type RideDay = {
  date:string; weekday:string; decision:'JA'|'EHER NEIN'|'NEIN'; reason:string;
  morning:WindowForecast; evening:WindowForecast;
};
export type WeatherDay = {
  date:string; weekday:string; weatherCode:number; summary:string;
  tempMin:number; tempMax:number; rainMm:number; rainProb:number; wind:number;
  commute?:{decision:RideDecision;reason:string;morning:WindowForecast;evening:WindowForecast};
};
export type ForecastPayload = {
  generatedAt:string;
  today:{
    date:string;
    commuteDay?:boolean;
    morningClothing:string[];
    eveningClothing:string[];
    morning:WindowForecast;
    evening:WindowForecast;
    decision:'JA'|'EHER NEIN'|'NEIN';
    reason:string;
    note:string
  };
  workdays:RideDay[];
  weatherDays?:WeatherDay[];
};

const locations = [
  { name:'Augsburg Innenstadt', lat:48.3668, lon:10.8985 },
  { name:'Augsburg-Göggingen', lat:48.3420, lon:10.8690 }
];

function avg(xs:number[]) { return xs.reduce((a,b)=>a+b,0)/Math.max(xs.length,1); }
function max(xs:number[]) { return Math.max(...xs); }
function min(xs:number[]) { return Math.min(...xs); }
function sum(xs:number[]) { return xs.reduce((a,b)=>a+b,0); }

function localDate(d:Date) {
  return new Intl.DateTimeFormat('sv-SE',{
    timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit'
  }).format(d);
}

function weekdayName(date:string) {
  return new Intl.DateTimeFormat('de-DE',{weekday:'short',timeZone:'Europe/Berlin'})
    .format(new Date(date+'T12:00:00+02:00')).replace('.','');
}

async function fetchLocationForecast(lat:number, lon:number, sourceId:string) {
  const params = new URLSearchParams({
    latitude:String(lat),
    longitude:String(lon),
    timezone:'Europe/Berlin',
    forecast_days:'10',
    daily:'weather_code,temperature_2m_min,temperature_2m_max,precipitation_sum,precipitation_probability_max,wind_speed_10m_max',
    minutely_15:'temperature_2m,apparent_temperature,precipitation_probability,precipitation,weather_code,wind_speed_10m'
  });
  try {
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`, { cache:'no-store',signal:AbortSignal.timeout(20000) });
    if (!r.ok) throw new ForecastError('weather_http_error',sourceId);
    return await r.json();
  } catch(error) {
    if(error instanceof ForecastError)throw error;
    throw new ForecastError('weather_unavailable',sourceId);
  }
}

const forecastCache=new Map<string,{at:number;job:Promise<any>}>();
export function locationForecast(lat:number,lon:number,sourceId:string){const key=lat+','+lon,old=forecastCache.get(key);if(old&&Date.now()-old.at<15*60000)return old.job;const job=fetchLocationForecast(lat,lon,sourceId).catch(error=>{forecastCache.delete(key);throw error;});forecastCache.set(key,{at:Date.now(),job});return job;}
export async function cityRainForecast(){const raw=await locationForecast(48.3668,10.8985,'open-meteo/home');const x=raw.minutely_15;if(!Array.isArray(x?.time))throw Error('Viertelstundenprognose fehlt.');const points=x.time.map((time:string,i:number)=>({time,mm:x.precipitation?.[i],probability:x.precipitation_probability?.[i]})).filter((p:any)=>typeof p.time==='string'&&Number.isFinite(p.mm)&&p.mm>=0&&Number.isFinite(p.probability));if(!points.length)throw Error('Regendaten unvollständig.');const now=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date()).replace(' ','T');return {points:points.filter((p:any)=>p.time>=now).slice(0,28)};}

function summarize(minutely:any, date:string, start:string, end:string, label:string):WindowForecast {
  const fields=['temperature_2m','apparent_temperature','wind_speed_10m','precipitation','precipitation_probability','weather_code'];
  if(!Array.isArray(minutely?.time)||fields.some(k=>!Array.isArray(minutely[k])||minutely[k].length!==minutely.time.length))throw new ForecastError('weather_invalid_data');
  if(minutely.time.some((t:unknown)=>typeof t!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(t as string)))throw new ForecastError('weather_invalid_data');
  const rows = minutely.time.map((t:string,i:number)=>({
    timestamp:t,
    date:t.slice(0,10),
    time:t.slice(11,16),
    temp:minutely.temperature_2m[i],
    feels:minutely.apparent_temperature[i],
    wind:minutely.wind_speed_10m[i],
    rainMm:minutely.precipitation[i],
    rainProb:minutely.precipitation_probability[i],
    weatherCode:minutely.weather_code[i]
  })).filter((x:any)=>x.date===date && x.time>=start && x.time<=end);

  const minutes=(t:string)=>Number(t.slice(0,2))*60+Number(t.slice(3));
  const expected=Array.from({length:(minutes(end)-minutes(start))/15+1},(_,i)=>{
    const m=minutes(start)+15*i;return date+'T'+String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
  });
  if(rows.length!==expected.length||expected.some(t=>rows.filter((x:any)=>x.timestamp===t).length!==1))throw new ForecastError('weather_incomplete_window');
  const validCodes=new Set([0,1,2,3,45,48,51,53,55,56,57,61,63,65,66,67,71,73,75,77,80,81,82,85,86,95,96,99]);
  if(rows.some((x:any)=>[x.temp,x.feels,x.wind,x.rainMm,x.rainProb,x.weatherCode].some(v=>typeof v!=='number'||!Number.isFinite(v))||x.wind<0||x.rainMm<0||x.rainProb<0||x.rainProb>100||!validCodes.has(x.weatherCode)))throw new ForecastError('weather_invalid_data');

  return {
    label,
    temp:avg(rows.map((x:any)=>x.temp)),
    feels:min(rows.map((x:any)=>x.feels)),
    wind:max(rows.map((x:any)=>x.wind)),
    rainMm:sum(rows.map((x:any)=>x.rainMm)),
    rainProb:max(rows.map((x:any)=>x.rainProb)),
    weatherCode:max(rows.map((x:any)=>x.weatherCode))
  };
}

function worst(a:WindowForecast,b:WindowForecast,label:string):WindowForecast {
  return {
    label,
    temp:min([a.temp,b.temp]),
    feels:min([a.feels,b.feels]),
    wind:max([a.wind,b.wind]),
    rainMm:max([a.rainMm,b.rainMm]),
    rainProb:max([a.rainProb,b.rainProb]),
    weatherCode:max([a.weatherCode,b.weatherCode])
  };
}

function checkedSummary(minutely:any,sourceId:string,date:string,start:string,end:string,label:string){
  try{return summarize(minutely,date,start,end,label);}catch(error){
    if(error instanceof ForecastError)error.sourceId=sourceId;
    throw error;
  }
}

function windowsFor(home:any,work:any,date:string) {
  const morning = worst(
    checkedSummary(home?.minutely_15,'open-meteo/home',date,'07:00','08:00','07:00–08:00'),
    checkedSummary(work?.minutely_15,'open-meteo/work',date,'07:00','08:00','07:00–08:00'),
    '07:00–08:00'
  );
  const evening = worst(
    checkedSummary(home?.minutely_15,'open-meteo/home',date,'16:00','17:30','16:00–17:30'),
    checkedSummary(work?.minutely_15,'open-meteo/work',date,'16:00','17:30','16:00–17:30'),
    '16:00–17:30'
  );
  return {morning,evening};
}

function clothingForWindow(x:WindowForecast, _direction:'outbound'|'return') {
  const temp=x.temp;

  if (temp > 30) {
    return ['T-Shirt','Kurze Hose'];
  }
  if (temp >= 26) {
    return ['T-Shirt','Kurze Hose'];
  }
  if (temp >= 22) {
    return ['T-Shirt','Kurze Hose'];
  }
  if (temp >= 18) {
    return ['T-Shirt','Lange Hose'];
  }
  if (temp >= 14) {
    return ['T-Shirt','Leichte Jacke offen','Lange Hose'];
  }
  if (temp >= 10) {
    return ['T-Shirt','Pullover','Leichte Jacke geschlossen','Lange Hose'];
  }
  if (temp >= 7) {
    return ['T-Shirt','Pullover','Leichte Jacke geschlossen','Lange Hose','Dünne Handschuhe optional'];
  }
  if (temp >= 4) {
    return ['T-Shirt','Pullover','Leichte Jacke geschlossen','Lange Hose','Dünne Handschuhe'];
  }
  if (temp >= 1) {
    return ['T-Shirt','Pullover','Membran-Regenjacke','Lange Hose','Dünne Handschuhe'];
  }
  if (temp >= -2) {
    return [
      'T-Shirt',
      'Pullover',
      'Membran-Regenjacke',
      'Lange Hose',
      'Dünne Handschuhe',
      'Bei Bedarf gefütterte Handschuhe',
      'Mütze optional'
    ];
  }
  if (temp >= -5) {
    return [
      'T-Shirt',
      'Pullover',
      'Membran-Regenjacke',
      'Lange Hose',
      'Gefütterte Handschuhe',
      'Mütze'
    ];
  }
  return [
    'T-Shirt',
    'Wärmerer Pullover',
    'Membran-Regenjacke',
    'Lange Hose',
    'Gefütterte Handschuhe',
    'Mütze'
  ];
}

function decisionFor(morning:WindowForecast,evening:WindowForecast) {
  const worstProb=max([morning.rainProb,evening.rainProb]);
  const worstMm=max([morning.rainMm,evening.rainMm]);

  if (worstMm >= 0.4 || worstProb >= 65) {
    return {decision:'NEIN' as const,reason:'Für mindestens eine Fahrt ist Regen recht wahrscheinlich bzw. relevant.'};
  }
  if (worstMm >= 0.1 || worstProb >= 40) {
    return {decision:'EHER NEIN' as const,reason:'Es gibt ein merkliches Schauerrisiko in mindestens einem Pendelfenster.'};
  }
  return {decision:'JA' as const,reason:'Beide Fahrten sehen trocken aus.'};
}

function isCommuteDate(date:string){const dow=new Date(date+'T12:00:00Z').getUTCDay();return dow>=1&&dow<=4;}
function sameWeek(a:string,b:string){
  const monday=(day:string)=>{const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+1-(d.getUTCDay()||7));return d.toISOString().slice(0,10);};
  return monday(a)===monday(b);
}

function nextMonToThuDates(start:Date,count=4) {
  const out:string[]=[];
  const d=new Date(start);
  d.setUTCDate(d.getUTCDate()+1);
  for(let i=0;i<12 && out.length<count;i++){
    const date=localDate(d);
    const localDow=new Date(date+'T12:00:00Z').getUTCDay();
    if(localDow>=1 && localDow<=4) out.push(date);
    d.setUTCDate(d.getUTCDate()+1);
  }
  return out;
}

function addCalendarDays(day:string,n:number){
  const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);
}
function weatherSummary(code:number){
  if(code===0)return 'Sonnig';if(code<=2)return 'Heiter bis wolkig';if(code===3)return 'Bedeckt';
  if(code===45||code===48)return 'Nebel';if(code>=95)return 'Gewitter';
  if((code>=71&&code<=77)||(code>=85&&code<=86))return 'Schnee';
  if(code===56||code===57||code===66||code===67)return 'Gefrierender Niederschlag';
  if(code>=80)return 'Regenschauer';if(code>=61)return 'Regen';return 'Nieselregen';
}
function dailyWeather(home:any,day:string):WeatherDay{
  const d=home?.daily,fields=['weather_code','temperature_2m_min','temperature_2m_max','precipitation_sum','precipitation_probability_max','wind_speed_10m_max'];
  const invalid=()=>new ForecastError('weather_invalid_data','open-meteo/home');
  if(!Array.isArray(d?.time)||fields.some(k=>!Array.isArray(d[k])||d[k].length!==d.time.length))throw invalid();
  const matches=d.time.map((t:unknown,i:number)=>t===day?i:-1).filter((i:number)=>i>=0);
  if(matches.length!==1)throw invalid();
  const i=matches[0],values=fields.map(k=>d[k][i]);
  if(values.some(x=>typeof x!=='number'||!Number.isFinite(x)))throw invalid();
  const [weatherCode,tempMin,tempMax,rainMm,rainProb,wind]=values;
  if(![0,1,2,3,45,48,51,53,55,56,57,61,63,65,66,67,71,73,75,77,80,81,82,85,86,95,96,99].includes(weatherCode)||tempMax<tempMin||rainMm<0||rainProb<0||rainProb>100||wind<0)throw invalid();
  return {date:day,weekday:weekdayName(day),weatherCode,summary:weatherSummary(weatherCode),tempMin,tempMax,rainMm,rainProb,wind};
}

export async function buildDecision(options:{now?:Date;remainingWeek?:boolean}={}):Promise<ForecastPayload> {
  const [home,work] = await Promise.all(locations.map((x,i)=>locationForecast(x.lat,x.lon,i===0?'open-meteo/home':'open-meteo/work')));
  const now=options.now||new Date();
  const todayDate=localDate(now);
  const todayWindows=windowsFor(home,work,todayDate);
  const todayDecision=decisionFor(todayWindows.morning,todayWindows.evening);

  const annotate=(x:WindowForecast):WindowForecast=>{
    const {decision}=decisionFor(x,x);
    return {...x,decision,reason:decision==='JA'?'Sieht trocken aus.':decision==='EHER NEIN'?'Merkliches Schauerrisiko.':'Regen wahrscheinlich oder relevant.'};
  };
  const dates=nextMonToThuDates(now,4).filter(date=>!options.remainingWeek||sameWeek(date,todayDate));
  const workdays=dates.map(date=>{
    const {morning,evening}=windowsFor(home,work,date);
    const d=decisionFor(morning,evening);
    return {date,weekday:weekdayName(date),...d,morning:annotate(morning),evening:annotate(evening)};
  });

  // Calendar-day weather uses the home location and is independent of commute weekdays.
  const weatherDays=[0,1,2].map(offset=>{
    const date=addCalendarDays(todayDate,offset),weather=dailyWeather(home,date);
    if(isCommuteDate(date)){
      const windows=date===todayDate?todayWindows:windowsFor(home,work,date);
      weather.commute={...decisionFor(windows.morning,windows.evening),morning:annotate(windows.morning),evening:annotate(windows.evening)};
    }
    return weather;
  });

  return {
    generatedAt:new Date().toISOString(),
    today:{
      date:todayDate,
      commuteDay:isCommuteDate(todayDate),
      morningClothing:clothingForWindow(todayWindows.morning,'outbound'),
      eveningClothing:clothingForWindow(todayWindows.evening,'return'),
      morning:annotate(todayWindows.morning),
      evening:annotate(todayWindows.evening),
      decision:todayDecision.decision,
      reason:todayDecision.reason,
      note:'Kleidung gilt nur für heute.'
    },
    workdays,
    weatherDays
  };
}

