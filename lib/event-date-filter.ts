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
