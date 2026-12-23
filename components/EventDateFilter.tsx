'use client';

import {eventDays,eventPeriodRange,type EventPeriod} from '../lib/event-date-filter';

type Period='all'|'week';

export function LegacyEventDateFilter({start,end,period,value,onPeriodChange,onChange}:{
 start:string;end:string;period:Period;value:string;
 onPeriodChange:(period:Period)=>void;onChange:(day:string)=>void;
}){
 const days=period==='week'?eventDays(start,end):[];
 return <div className="cinema-days event-date-filter" role="group" aria-label="Veranstaltungszeitraum">
  <button type="button" className={period==='all'?'active':''} aria-pressed={period==='all'} onClick={()=>onPeriodChange('all')}>Alle</button>
  <button type="button" className={period==='week'?'active':''} aria-pressed={period==='week'} onClick={()=>onPeriodChange('week')}>7 Tage</button>
  {days.map(day=><button type="button" key={day.value} className={value===day.value?'active':''} aria-pressed={value===day.value} onClick={()=>onChange(day.value)}>{day.label}</button>)}
 </div>;
}

const periods:{id:EventPeriod;label:string}[]=[
 {id:'today',label:'Heute'}, {id:'weekend',label:'Wochenende'},
 {id:'week',label:'7 Tage'}, {id:'all',label:'Alle kommenden'},
];
const dateLabel=(date:string)=>new Intl.DateTimeFormat('de-DE',{day:'2-digit',month:'2-digit',timeZone:'UTC'}).format(new Date(date+'T12:00:00Z'));
export default function EventDateFilter({today,period,onPeriodChange}:{today:string;period:EventPeriod;onPeriodChange:(period:EventPeriod)=>void}){
 const range=eventPeriodRange(today,period);
 return <div className="event-period-picker">
  <div className="cinema-days period-options" role="group" aria-label="Veranstaltungszeitraum">
   {periods.map(({id,label})=><button type="button" key={id} className={period===id?'active':''} aria-pressed={period===id} onClick={()=>onPeriodChange(id)}>{label}</button>)}
  </div>
  <p className="period-caption">{range.end===range.start?dateLabel(range.start):range.end?dateLabel(range.start)+' – '+dateLabel(range.end):'Ab '+dateLabel(range.start)}</p>
 </div>;
}
