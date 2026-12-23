import {eventDays} from '../lib/event-date-filter';
export default function DayPicker({start,end,value,onChange,label}:{start:string;end:string;value:string;onChange:(date:string)=>void;label:string}){
 return <div className="cinema-days day-picker" role="group" aria-label={label}>
  {eventDays(start,end).map(d=><button type="button" key={d.value} className={value===d.value?'active':''} aria-pressed={value===d.value} onClick={()=>onChange(d.value)}>{d.label}</button>)}
 </div>;
}
