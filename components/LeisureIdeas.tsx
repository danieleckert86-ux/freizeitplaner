'use client';
import {useEffect,useState} from 'react';
import {HideFindButton,useHiddenFinds} from './HiddenFinds';
import {makeFind,leisureFindKey} from '../lib/hidden-finds';
import {displayLeisure,parseLeisureEdition,type LeisureEdition,type LeisureIdea} from '../lib/personal-leisure';
const dateLabel=(date:string)=>new Intl.DateTimeFormat('de-DE',{weekday:'short',day:'2-digit',month:'2-digit',timeZone:'UTC'}).format(new Date(date+'T12:00:00Z'));
function IdeaCard({idea,favorite}:{idea:LeisureIdea;favorite:boolean}){
 return <article className="leisure-idea">
  <small>{favorite?'★ Mein Favorit · ':''}{dateLabel(idea.date)} · {idea.time_window}</small>
  <h4>{idea.title}</h4>
  <p>{idea.description}</p>
  <div className="leisure-place">{idea.place}</div>
  <div className="leisure-facts"><span>⏱ {idea.duration}</span><span>{idea.transport}</span><span>{idea.cost}</span></div>
  <p className="leisure-condition">{idea.condition}</p>
  {idea.source_url&&<a href={idea.source_url} target="_blank" rel="noopener noreferrer">Details &amp; Öffnungszeiten ↗</a>}
 <HideFindButton find={makeFind('idea',leisureFindKey(idea),idea.title+' · '+dateLabel(idea.date))}/>
 </article>;
}
export default function LeisureIdeas({refreshVersion=0}:{refreshVersion?:number}){
 const hidden=useHiddenFinds();
 const [edition,setEdition]=useState<LeisureEdition|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState(false),[now,setNow]=useState(()=>new Date());
 useEffect(()=>{
  let active=true;const controller=new AbortController();
  async function load(){
   try{const r=await fetch('/api/aktiv/ideas',{cache:'no-store',signal:controller.signal});
    if(!r.ok)throw Error();const v=await r.json();const e=v.edition===null?null:parseLeisureEdition(v.edition);
    if(v.edition!==null&&!e)throw Error();
    if(active){setEdition(e);setError(false);}
   }catch{if(active)setError(true);}finally{if(active)setLoading(false);}
  }
  load();const tick=setInterval(()=>{setNow(new Date());load();},60_000);
  const focus=()=>{setNow(new Date());load();};window.addEventListener('focus',focus);
  return()=>{active=false;controller.abort();clearInterval(tick);window.removeEventListener('focus',focus);};
 },[refreshVersion]);
 const all=displayLeisure(edition,now);
 const shown={...all,today:all.today.filter(i=>hidden.visible('idea',leisureFindKey(i))),weekend:all.weekend.filter(i=>hidden.visible('idea',leisureFindKey(i)))};
 return <section className="leisure-ideas" aria-labelledby="leisure-ideas-title">
  <style>{`
   .leisure-ideas{margin:32px 0 42px;line-height:1.55}.leisure-ideas .muted{color:#697d70;display:initial;margin-left:0}.leisure-ideas p.muted{display:block;margin:10px 0}.leisure-ideas h3{font-size:21px;margin:18px 0 8px}.leisure-ideas h4{font-size:18px;line-height:1.3;margin:7px 0}.leisure-ideas .leisure-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.leisure-idea{border:1px solid #dce6df;background:white;border-radius:14px;padding:14px;min-width:0;overflow-wrap:anywhere}.leisure-idea:first-child{border-color:#9cbaa6}.leisure-idea small{color:#285b40;font-weight:650;font-size:12px}.leisure-idea p{font-size:14px;margin:7px 0}.leisure-place{font-size:13px;font-weight:600}.leisure-facts{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}.leisure-facts span{background:#edf3ef;border-radius:6px;padding:3px 7px;font-size:12px}.leisure-idea .leisure-condition{color:#526b60;font-size:13px}.leisure-idea a{font-size:14px;color:#285b40;text-decoration:underline;display:inline-flex;align-items:center;min-height:44px}.leisure-ideas .leisure-stamp{font-size:12px;color:#697d70}@media(max-width:700px){.leisure-ideas .leisure-grid{grid-template-columns:1fr}}
  `}</style>
  <div><h2 id="leisure-ideas-title">Heute &amp; Wochenende</h2><p className="muted">Persönlich ausgewählt · passend zu Wetter und Saison</p></div>
  {error&&<p role="alert" className="muted">Aktualisierung gerade nicht möglich. {edition?'Letzter verfügbarer Stand.':''}</p>}
  {hidden.items===null?null:loading&&!edition?<p role="status">Freizeittipps werden geladen …</p>:<>
   <h3>{shown.todayLabel} <small className="muted">{dateLabel(shown.todayDate)}</small></h3>
   {shown.today.length?<div className="leisure-grid">{shown.today.map((idea,index)=><IdeaCard key={idea.title} idea={idea} favorite={index===0}/>)}</div>:<p className="muted">Keine aktuellen Vorschläge für diesen Tag verfügbar.</p>}
   <h3>Wochenende <small className="muted">{dateLabel(shown.weekendStart)} – {dateLabel(shown.weekendEnd)}</small></h3>
   {shown.weekend.length?<div className="leisure-grid">{shown.weekend.map((idea,index)=><IdeaCard key={idea.title} idea={idea} favorite={index===0}/>)}</div>:<p className="muted">Noch keine aktuellen Wochenendtipps verfügbar.</p>}
   {edition&&<p className="leisure-stamp">Recherchiert: {new Intl.DateTimeFormat('de-DE',{timeZone:'Europe/Berlin',dateStyle:'short',timeStyle:'short'}).format(new Date(edition.published_at))}{edition.status==='partial'?' · teilweise verfügbar':''}</p>}
  </>}
 </section>;
}
