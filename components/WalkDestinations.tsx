'use client';
import {useEffect,useState} from 'react';
import {ArrowUpRight,Bike,Clock,Footprints,MapPin,RefreshCw} from 'lucide-react';
import {walkDestinations,walkView,type WalkOverview} from '../lib/walk-destinations';
import {bikeDestinations,bikeView,type BikeOverview,type BikeReport} from '../lib/bike-destinations';
const distance=(n:number)=>n.toLocaleString('de-DE',{maximumFractionDigits:1})+' km';
const minutes=(n:number)=>n<60?`${n} Min.`:`${Math.floor(n/60)} Std.${n%60?' '+n%60+' Min.':''}`;
const updated=(time:string)=>new Intl.DateTimeFormat('de-DE',{timeZone:'Europe/Berlin',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}).format(new Date(time));
export default function WalkDestinations({refreshVersion=0,mode='walk'}:{refreshVersion?:number;mode?:'walk'|'bike'}){
 const biking=mode==='bike',destinations=biking?bikeDestinations:walkDestinations,TravelIcon=biking?Bike:Footprints;
 const [report,setReport]=useState<WalkOverview<string>|BikeOverview|null>(null),[at,setAt]=useState<Date|null>(null),[loading,setLoading]=useState(true),[reload,setReload]=useState(0);
 useEffect(()=>{const tick=()=>setAt(new Date());tick();const t=setInterval(tick,30000);return()=>clearInterval(t);},[]);
 useEffect(()=>{
  let stopped=false;let controller:AbortController|null=null;let last=0;
  async function refresh(){if(controller)return;controller=new AbortController();last=Date.now();setLoading(true);
   try{const res=await fetch('/api/tours/'+mode+'-status',{signal:controller.signal,cache:'no-store'});if(!res.ok)throw Error();const data=await res.json() as WalkOverview<string>|BikeOverview;if(!stopped)setReport(data);}catch{if(!stopped)setReport(old=>old?{...old,items:old.items.map(i=>({...i,fresh:false}))}:null);}finally{controller=null;if(!stopped)setLoading(false);}
  }
  function resume(){if(document.visibilityState==='visible'&&Date.now()-last>=5*60000)void refresh();}
  void refresh();const t=setInterval(resume,5*60000);document.addEventListener('visibilitychange',resume);
  return()=>{stopped=true;controller?.abort();clearInterval(t);document.removeEventListener('visibilitychange',resume);};
 },[refreshVersion,reload,mode]);
 return <div className="walk-destinations"><div className="walk-intro"><div><span className="eyebrow">{biking?'Radausflüge mit Einkehr':'Spaziergänge mit Einkehr'}</span><h3>Wohin lohnt sich der Weg?</h3><p>{biking?'Ab Ulrichsviertel · maximal 90 Minuten einfach · Ziele nach Radstrecke sortiert.':'Ungefähre Fußwege ab dem Ulrichsviertel, ohne Pause. Öffnung vor und bei Ankunft im Blick behalten.'}</p></div><button className="walk-refresh" type="button" onClick={()=>setReload(v=>v+1)} disabled={loading}><RefreshCw size={17}/>{loading?'Wird geprüft …':'Aktualisieren'}</button></div>
 <div className="event-grid walk-grid">{destinations.map(d=>{
  const item=report?.items.find(i=>i.id===d.id);
  const view=at?(biking?bikeView(item as BikeReport|undefined,at,d.minutes):walkView(item,at,d.minutes)):walkView(undefined,new Date(0),d.minutes);
  return <article className="event-card walk-card" key={d.id}><div className="event-copy"><span className="eyebrow">{d.area}</span><h3>{d.name}</h3>{'tip' in d&&<p>{d.tip}</p>}
   <div className={'walk-status '+view.state} role="status"><strong>{loading&&!item?'Öffnungszeiten werden geprüft …':view.label}</strong><span>{view.hours}</span><small>{view.arrival}</small></div>
   <div className="walk-measure"><div><span><TravelIcon size={15}/>Einfach</span><strong>{distance(d.km)}</strong><small>ca. {minutes(d.minutes)}</small></div><div><span><Clock size={15}/>Hin &amp; zurück</span><strong>{distance(d.km*2)}</strong><small>ca. {minutes(d.minutes*2)}</small></div></div>
   <a className="tour-open" href={'https://www.google.com/maps/dir/?api=1&travelmode='+(biking?'bicycling':'walking')+'&destination='+encodeURIComponent(d.name+' '+d.address)} target="_blank" rel="noopener noreferrer">{biking?'Radroute öffnen':'Fußweg öffnen'} <ArrowUpRight size={17}/></a>
   <details className="walk-source"><summary>Details &amp; Quelle{item?.checkedAt&&<small> · {updated(item.checkedAt)}{item.fresh?'':' · nicht aktuell'}</small>}</summary><p className="tour-start"><MapPin size={16}/>{d.address}</p>{item?.note&&<p className="walk-note">{item.note}</p>}<a href={d.sourceUrl} target="_blank" rel="noopener noreferrer">{d.sourceName} ↗</a>{d.id==='schwarze-kiste'&&<a href={d.site} target="_blank" rel="noopener noreferrer">Betreiberseite ↗</a>}</details>
  </div></article>;
 })}</div><p className="tour-footnote">Die Zeiten werden beim Öffnen und während der Ansicht alle fünf Minuten geprüft. {biking?'Radstrecken laut öffentlicher OSM-Routenberechnung (27.12.2026), Fahrzeiten bei ca. 15 km/h ohne Pause; tatsächlicher Weg und Tempo können abweichen.':'Gehzeiten bei gemütlichem Tempo (ca. 4 km/h).'} Wetter, Feiertage und spontane Schließungen können abweichen.</p></div>;
}
