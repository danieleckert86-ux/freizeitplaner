'use client';

import {eventDays} from '../lib/event-date-filter';

type Period='all'|'week';

export default function EventDateFilter({start,end,period,value,onPeriodChange,onChange}:{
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
