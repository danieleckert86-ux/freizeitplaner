export function eventOnDay(item:{date?:string;endDate?:string},selected:string){return selected==='all'||!!item.date&&item.date<=selected&&(item.endDate||item.date)>=selected;}
export function eventDays(start:string,end:string){
 const out:Array<{value:string;label:string}>=[];const first=Date.parse(start+'T12:00:00Z');
 if(!Number.isFinite(first))return out;
 for(let i=0;i<31;i++){const d=new Date(first+i*86400000),value=d.toISOString().slice(0,10);if(value>end)break;out.push({value,label:i===0?'Heute':i===1?'Morgen':d.toLocaleDateString('de-DE',{weekday:'short',day:'2-digit',month:'2-digit',timeZone:'Europe/Berlin'})});}
 return out;
}

export function eventPreviewWindow(now=new Date()){
 const start=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin'}).format(now);
 return {start,end:new Date(Date.parse(start+'T12:00:00Z')+6*86400000).toISOString().slice(0,10)};
}

export type EventPeriod='today'|'weekend'|'week'|'all';
export function eventPeriodRange(today:string,period:EventPeriod):{start:string;end?:string}{
 const date=new Date(today+'T12:00:00Z');
 const add=(days:number)=>new Date(date.getTime()+days*86400000).toISOString().slice(0,10);
 if(period==='today')return {start:today,end:today};
 if(period==='week')return {start:today,end:add(6)};
 if(period==='weekend'){
  // On Sundays use the upcoming weekend, as in the personal leisure digest.
  const saturday=(6-date.getUTCDay()+7)%7;
  return {start:add(saturday),end:add(saturday+1)};
 }
 return {start:today};
}
