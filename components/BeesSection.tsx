'use client';
import {useEffect,useState,type CSSProperties} from 'react';
import dynamic from 'next/dynamic';
import type {BeeData} from '../lib/bees';
import type {PublicResult} from '../lib/public-cache';
import BeesYear from './BeesYear';
const BeesChart=dynamic(()=>import('./BeesChart'),{ssr:false,loading:()=> <p className="kayak-note">Diagramm wird geladen …</p>});
const number=(n:number|null)=>n==null?'—':n.toLocaleString('de-DE',{minimumFractionDigits:2,maximumFractionDigits:2});
const delta=(n:number|null)=>n==null?'—':(n>0?'+':n<0?'−':'')+number(Math.abs(n))+' kg';
const stamp=(t:number)=>new Date(t).toLocaleString('de-DE',{timeZone:'Europe/Berlin',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
export default function BeesSection({refreshVersion=0}:{refreshVersion?:number}){const [days,setDays]=useState(7),[result,setResult]=useState<PublicResult<BeeData>|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState(''),[relative,setRelative]=useState(false),[hidden,setHidden]=useState<string[]>([]),[now,setNow]=useState(0);
 useEffect(()=>{setNow(Date.now());const timer=setInterval(()=>setNow(Date.now()),60000);return()=>clearInterval(timer);},[]);
 useEffect(()=>{
  const controller=new AbortController();
  const interval=15*60_000;
  let lastAttempt=0;
  let pending=false;
  async function refresh(){
   if(document.hidden||pending||Date.now()-lastAttempt<interval)return;
   lastAttempt=Date.now();
   pending=true;
   setLoading(true);
   try{
    const response=await fetch('/api/bees?days='+days,{signal:controller.signal});
    if(!response.ok)throw Error();
    const next=await response.json();
    if(!controller.signal.aborted){setResult(next);setError('');}
   }catch{
    if(!controller.signal.aborted)setError('Bienenarchiv nicht erreichbar. Der vorherige Stand bleibt sichtbar.');
   }finally{
    pending=false;
    if(!controller.signal.aborted)setLoading(false);
   }
  }
  void refresh();
  const timer=setInterval(refresh,interval);
  document.addEventListener('visibilitychange',refresh);
  return()=>{
   controller.abort();
   clearInterval(timer);
   document.removeEventListener('visibilitychange',refresh);
  };
 },[days,refreshVersion]);
 const data=result?.data,old=(t:number|null|undefined)=>t==null||now-t>3600000;return <section className="bees-section" aria-labelledby="bees-title"><div className="section-top"><div><span className="eyebrow">Deine vier Völker im Blick</span><h2 id="bees-title">Am Bienenstand.</h2></div><a className="kayak-link" href="https://bienenwaage.vercel.app/" target="_blank" rel="noopener noreferrer">Originaldashboard & Einstellungen ↗</a></div>{loading&&!result&&<p className="loading-panel" role="status">Archivdaten werden geladen …</p>}{error&&<p className="error" role="alert">{error}</p>}{result?.error&&<p className="kayak-warning">{result.error}</p>}
 <div className="bees-cards">{data?.hives.map((h,i)=><article className="bees-hive" key={h.key} style={{'--hive':h.color} as CSSProperties}><div className="bees-hive-head"><h3><i/>{h.name}</h3><span>{old(h.latest?.t)?'Veraltet':'Aktuell'}</span></div><div className="bees-hive-body"><img src={'/bees/hive-'+i+'.webp'} alt="" width={120} height={120}/><div><p className="bees-weight">{number(h.latest?.v??null)} <small>kg</small></p><dl><div><dt>24 Stunden</dt><dd>{delta(h.delta24)}</dd></div><div><dt>7 Tage</dt><dd>{delta(h.delta7)}</dd></div></dl></div></div><p className="bees-hive-time">{h.latest?'Messung '+stamp(h.latest.t):'Keine Messung vorhanden'}</p></article>)}</div>
 {data&&<><section className="bees-chart-panel"><div className="section-top"><div><h3>Gewichtsverlauf</h3><p className="kayak-note">Entwicklung der vier Völker im Vergleich</p></div><div className="event-source-filter" role="group" aria-label="Bienen-Diagramm Zeitraum">{[[1,'24 h'],[7,'7 Tage'],[30,'30 Tage'],[365,'1 Jahr']].map(([v,label])=><button type="button" key={v} aria-pressed={days===v} onClick={()=>setDays(Number(v))}>{label}</button>)}</div></div><div className="bees-chart-options"><div className="bees-legend" role="group" aria-label="Völker im Diagramm">{data.hives.map(h=><button type="button" key={h.key} aria-pressed={!hidden.includes(h.key)} onClick={()=>setHidden(prev=>prev.includes(h.key)?prev.filter(k=>k!==h.key):[...prev,h.key])}><i style={{background:h.color}}/>{h.name}</button>)}</div><label><input type="checkbox" checked={relative} onChange={e=>setRelative(e.target.checked)}/> Änderung seit Beginn</label></div>{loading&&<p className="kayak-note">Zeitraum wird aktualisiert …</p>}<BeesChart data={data} hidden={hidden} relative={relative}/>{!data.hives.some(h=>!hidden.includes(h.key)&&h.points.length)&&<p className="empty">Keine ausgewählten Messpunkte vorhanden.</p>}<p className="kayak-note">{data.days===1?'5-Minuten':data.days===7?'30-Minuten':data.days===30?'2-Stunden':'Tages'}-Fenster · Anfang, Tief, Hoch & Ende. Datenlücken bleiben sichtbar.</p><details className="bees-details"><summary>Messwerte als Tabelle</summary><div className="bees-table-scroll"><table><thead><tr><th>Zeit</th><th>Volk</th><th>kg</th></tr></thead><tbody>{data.hives.filter(h=>!hidden.includes(h.key)).flatMap(h=>h.points.map(p=>({h,p}))).sort((a,b)=>b.p.t-a.p.t).slice(0,80).map(({h,p})=><tr key={h.key+'-'+p.t}><td>{stamp(p.t)}</td><td>{h.name}</td><td>{number(p.v)}</td></tr>)}</tbody></table></div></details></section>
 <section className="bees-insights"><h3>Am Stand im Blick</h3>{data.hives.filter(h=>old(h.latest?.t)||h.jump).map(h=><p key={h.key}>{h.name}: {old(h.latest?.t)?'Messung älter als eine Stunde. ':''}{h.jump?'Gewichtssprung '+delta(h.jump.delta)+' am '+stamp(h.jump.t)+'.':''}</p>)}{data.hives.every(h=>!old(h.latest?.t)&&!h.jump)&&<p>Keine großen Gewichtssprünge in den letzten 24 Stunden erkannt.</p>}<p className="kayak-note">Fütterung, Ernte, Wetter oder ein Schwarm können Gewichtssprünge verursachen. Die Waage gibt Hinweise, keine Diagnose.</p></section>

 <details className="bees-details"><summary>Archiv & Datenstand</summary><p>Das bestehende Archiv bleibt unverändert. Diese Ansicht löst keine zusätzlichen Importe oder Alarmänderungen aus.</p>{data.sync.map(s=><p key={s.channel}>Kanal {s.channel}: erfolgreicher Import {s.succeeded_at?stamp(Date.parse(s.succeeded_at)):'noch keiner'}{s.last_error?' · '+s.last_error:''}</p>)}<p>Dashboard abgerufen {result?.checkedAt?stamp(Date.parse(result.checkedAt)):'—'} · Europe/Berlin</p></details></>}
 <BeesYear/></section>;}
