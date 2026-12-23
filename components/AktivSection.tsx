'use client';
import {useEffect,useState} from 'react';
import LeisureIdeas from './LeisureIdeas';
import {
 overviewCategories,overviewTone,overviewSummary,overviewWeekLabel,
 type AktivPlan,type AktivSnapshot,
} from '../lib/aktiv-overview';

const names={essen:'Essen',freizeit:'Freizeit',freiraum:'Freiraum'};
const icons={essen:'🍽️',freizeit:'🍃',freiraum:'🛋️'};
const colors={green:'#23845f',red:'#bd453d',orange:'#aa741f',neutral:'#84928a'};
const labels={done:'Wochenziel erreicht',overdue:'Überfällig',today:'Heute fällig',tomorrow:'Steht an',later:'Im Plan'};
const appointmentLabel=(plan:AktivPlan)=>
 new Intl.DateTimeFormat('de-DE',{timeZone:'Europe/Berlin',weekday:'short',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}).format(new Date(plan.start))+'–'+
 new Intl.DateTimeFormat('de-DE',{timeZone:'Europe/Berlin',hour:'2-digit',minute:'2-digit'}).format(new Date(plan.end));

function AppointmentRow({plan,link,freiraum}:{plan:AktivPlan;link:string;freiraum:boolean}){
 const cancelling=plan.status==='cancelling';
 const status=plan.status==='counted'?'Bereits gezählt':cancelling?'Löschung noch offen':
  freiraum?'Geplant · noch nicht bestätigt':'Speicherung noch offen';
 return <a className="appointment" rel="noreferrer"
  href={link+'&target='+plan.target+'&requestId='+encodeURIComponent(plan.requestId)}>
  <span>
   <strong>{plan.title}</strong>
   <span>{appointmentLabel(plan)}</span>
   <small className="muted">{status}</small>
  </span>
  <span aria-hidden="true">›</span>
  <span className="sr-only">{cancelling?'Löschen fortsetzen':'Termin verwalten'}</span>
 </a>;
}

export default function AktivSection({refreshVersion=0}:{refreshVersion?:number}){
 const [snapshot,setSnapshot]=useState<AktivSnapshot|null>(null);
 const [busy,setBusy]=useState(true);
 const [error,setError]=useState('');
 const [refresh,setRefresh]=useState(0);

 useEffect(()=>{
  const controller=new AbortController();
  setBusy(true);
  fetch('/api/aktiv',{method:'POST',cache:'no-store',signal:controller.signal})
   .then(async response=>{if(!response.ok)throw Error();return response.json() as Promise<AktivSnapshot>;})
   .then(value=>{
    if(controller.signal.aborted)return;
    setSnapshot(value);
    setError(value.overview?'':'Der Wochenstand ist momentan nicht verfügbar.');
   })
   .catch(()=>{if(!controller.signal.aborted)setError('Der Wochenstand konnte nicht geladen werden.');})
   .finally(()=>{if(!controller.signal.aborted)setBusy(false);});
  return ()=>controller.abort();
 },[refresh,refreshVersion]);

 useEffect(()=>{
  const update=()=>setRefresh(value=>value+1);
  window.addEventListener('focus',update);
  return ()=>window.removeEventListener('focus',update);
 },[]);

 const data=snapshot?.overview;
 const appointments:Partial<AktivSnapshot["plans"]>=snapshot?.plans??{};
 const upstream=snapshot?new URL(snapshot.url):null;
 const tokens=new URLSearchParams(upstream?.hash.slice(1));
 const planUrl=(key:string)=>new URL('/api/morning/initiative-plan?'+new URLSearchParams({token:tokens.get(key)??'',returnTo:'aktiv'}),upstream!).href;
 const links=upstream?{essen:planUrl('e'),freizeit:planUrl('f'),freiraum:planUrl('r')}:null;
 const settingsUrl=upstream?new URL('/anti-autopilot/einstellungen'+upstream.hash,upstream).href:'';
 const entryUrl=upstream?new URL('/anti-autopilot/auswahl?returnTo=aktiv'+upstream.hash,upstream).href:'';
 const summary=data?overviewSummary(data):null;
 const correction=upstream?new URL('/api/morning/initiative-link?'+new URLSearchParams({token:tokens.get('e')??'',edit:'1'}),upstream).href:'';
 return <section className="anti-overview" aria-labelledby="aktiv-title"><style>{`
 .anti-overview{border-radius:16px;background:#edf3ef;color:#223e34;padding:24px 20px 30px;font:16px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;box-sizing:border-box}
 .anti-overview *{box-sizing:border-box}.anti-overview .wrap{max-width:1050px;margin:auto}.anti-overview #aktiv-title{font-size:38px;line-height:1.15;margin:10px 0}.anti-overview h2{font-size:21px;margin:0}.anti-overview p{margin:10px 0}.anti-overview .muted{color:#697d70}.anti-overview .top{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap}.anti-overview .cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-items:stretch;grid-auto-rows:1fr;gap:16px;margin:18px 0}.anti-overview .card{background:white;border:1px solid #dce6df;border-radius:16px;padding:16px;min-width:0}.anti-overview .count{font-size:30px;font-weight:750;line-height:1.1;white-space:nowrap}.anti-overview .rail{display:flex;gap:5px;margin:8px 0}.anti-overview .segment{flex:1;height:8px;border-radius:4px;min-width:0}.anti-overview a,.anti-overview button{font:inherit;cursor:pointer}.anti-overview .button{display:inline-block;min-height:44px;padding:11px 17px;background:#285b40;color:white;border:0;border-radius:11px;text-decoration:none;font-weight:650;text-align:center}.anti-overview .secondary{background:transparent;color:#285b40;border:1px solid #b6cbbd} .anti-overview .card-head{display:flex;justify-content:space-between;gap:8px;align-items:baseline}
 .anti-overview .cards>.card{display:flex;flex-direction:column}
 .anti-overview .card-planning-note{font-size:13px;min-height:39px}
 .anti-overview .card-head h3{font-size:19px;margin:0}
 .anti-overview .card-status{font-size:14px;margin:5px 0}
 .anti-overview .appointments{border-top:1px solid #dce6df;margin-top:10px;padding-top:8px;font-size:13px}
 .anti-overview .appointments h4{font-size:14px;margin:0 0 3px}
 .anti-overview .appointment{display:flex;justify-content:space-between;align-items:center;gap:8px;min-height:44px;padding:6px 0;color:#285b40;text-decoration:none;overflow-wrap:anywhere}
 .anti-overview .appointment:hover strong{text-decoration:underline}
 .anti-overview .appointment>span:first-child>span,.anti-overview .appointment small{display:block}
 .anti-overview .appointment+.appointment{border-top:1px solid #edf3ef}
 .anti-overview .appointments details{border-top:1px solid #edf3ef}
 .anti-overview .appointments summary{cursor:pointer;padding:9px 0;color:#285b40}
 .anti-overview .entry{display:block;margin-top:10px}
 .anti-overview .tools{display:flex;gap:12px;flex-wrap:wrap;margin-top:22px}.anti-overview .history{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:8px;text-align:center;margin-top:20px}.anti-overview .dot{display:inline-block;width:12px;height:12px;border-radius:50%}.anti-overview .week{font-size:12px;color:#697d70;margin-top:5px}.anti-overview .notice{background:#fff;border-radius:15px;padding:18px;margin-top:20px}.anti-overview button:disabled{opacity:.6;cursor:wait}
 @media(max-width:700px){.anti-overview{padding:18px 12px 24px}.anti-overview #aktiv-title{font-size:30px}.anti-overview .cards{grid-template-columns:1fr;gap:14px}.anti-overview .card{padding:14px}.anti-overview .history{gap:2px}.anti-overview .week{font-size:10px}}
 `}</style><div className="wrap">
  <div className="top"><div><h2 id="aktiv-title">Aktiv</h2><p className="muted">Deine Wochenübersicht{data?' · '+overviewWeekLabel(data.week):''}</p></div><button className="button secondary" disabled={busy} onClick={()=>setRefresh(n=>n+1)}>{busy?'Lade Wochenstand …':'Stand aktualisieren'}</button></div>
  <LeisureIdeas refreshVersion={refreshVersion+refresh}/>
  {summary&&<p role="status" style={{color:colors[summary.tone as keyof typeof colors],fontSize:20,fontWeight:700}}>{summary.tone==='red'?'🔴':summary.tone==='orange'?'🟠':'🟢'} {summary.label}</p>}
  {error&&<p className="notice" role="alert">{error}</p>}
  {data&&<><div className="cards">{overviewCategories.map(key=>{
   const count=data.counts[key],goal=data.goals[key],tone=overviewTone(data.status[key]),planned=key==='freiraum'?data.planned.freiraum:null;
   const plans=appointments[key],link=links?.[key];
   return <section className="card" key={key} aria-label={names[key]}>
    <div className="card-head">
     <h3>{icons[key]} {names[key]}</h3>
     <div className="count">{count}<span className="muted" style={{fontSize:17,fontWeight:500}}> / {goal}</span></div>
    </div>
    <p className="card-status" style={{color:colors[tone],fontWeight:650}}>{labels[data.status[key]]}</p>
    <div className="rail" aria-label={`${count} von ${goal}${planned!==null?', '+planned+' geplant':''}`}>
     {Array.from({length:goal},(_,i)=><span key={i} className="segment" style={{background:i<count?colors.green:planned!==null&&i<count+planned?'#6b94c4':'#dce5df'}}/>)}
    </div>
    <p className="muted card-planning-note" aria-hidden={key!=='freiraum'?true:undefined}>
     {key==='freiraum'?(planned===null?'Geplante Zeitfenster momentan nicht verfügbar.':planned+' geplant · zählt nach Bestätigung'):'\u00a0'}
    </p>
    {link&&<a className="button entry" rel="noreferrer" href={link}>
     {key==='freiraum'?'Planen / bestätigen':'Vorschlag erfassen'}
    </a>}
    {link&&<div className="appointments">
     <h4>Termine{plans?.length?' · '+plans.length:''}</h4>
     {plans===undefined?<p className="muted">Lade Termine …</p>:
      plans===null?<p role="status">Termine momentan nicht verfügbar.</p>:
      plans.length===0?<p className="muted">Keine Termine geplant.</p>:
      <>
       {plans.slice(0,2).map(plan=><AppointmentRow key={plan.requestId} plan={plan} link={link} freiraum={key==='freiraum'}/>)}
       {plans.length>2&&<details>
        <summary>{plans.length-2} {plans.length===3?'weiterer Termin':'weitere Termine'}</summary>
        {plans.slice(2).map(plan=><AppointmentRow key={plan.requestId} plan={plan} link={link} freiraum={key==='freiraum'}/>)}
       </details>}
      </>}
    </div>}
   </section>;
  })}</div><section className="card"><h2>Letzte 8 Wochen</h2><div className="history">{data.history.map(w=><div key={w.week} title={overviewWeekLabel(w.week)+' · '+(w.color==='green'?'Wochenziel erreicht':w.color==='red'?'Wochenziel nicht erreicht':'Keine Daten')}><span className="dot" style={{background:w.color?colors[w.color]:'#c8d4cc'}}/><div className="week">{overviewWeekLabel(w.week)}</div></div>)}</div><p className="muted" style={{fontSize:12,marginTop:18}}>Grün: erreicht · Rot: nicht erreicht · Grau: keine Daten</p></section><p className="muted" style={{fontSize:12}}>Stand: {new Intl.DateTimeFormat('de-DE',{timeZone:'Europe/Berlin',dateStyle:'short',timeStyle:'short'}).format(new Date(data.checkedAt))}</p></>}
  {links?<nav className="tools" aria-label="Verwalten"><a className="button secondary" target="_blank" rel="noopener noreferrer" href={correction}>Zähler korrigieren</a><a className="button secondary" target="_blank" rel="noopener noreferrer" href={settingsUrl}>Einstellungen</a><a className="button secondary" rel="noreferrer" href={entryUrl}>Neuen Eintrag erstellen</a><a className="button secondary" target="_blank" rel="noopener noreferrer" href={snapshot?.url}>Übersicht im eigenen Tab</a></nav>:null}
 </div></section>;
}
