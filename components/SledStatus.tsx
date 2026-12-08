'use client';
import {sledReportLinks,type SledStatus as Status} from '../lib/sled-status-types';
const stamp=(s:string)=>new Date(s.length===10?s+'T12:00:00Z':s).toLocaleString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric',...(s.length>10?{hour:'2-digit' as const,minute:'2-digit' as const}:{}),timeZone:'Europe/Berlin'});
export default function SledStatus({id,status,detail=false}:{id:string;status?:Status;detail?:boolean}){
 const fallback=sledReportLinks[id];
 const state=status?.state;
 const hasStatus=state==='open'||state==='closed';
 if(!fallback)return null;
 return <div className={'sled-status'+(detail?' sled-status-detail':'')}>
  {hasStatus&&<div className={'sled-status-line sled-'+state}><i aria-hidden="true"/><strong>{state==='open'?'Geöffnet':'Geschlossen'}</strong></div>}
  <p>Schnee / Bahn: <strong>{status?.snow||'Nicht gemeldet'}</strong></p>
  {detail&&<>
   {(status?.reports||[]).map((r,index)=><div className="sled-report" key={r.url+index}><a href={r.url} target="_blank" rel="noopener noreferrer">{r.source} ↗</a><small>{r.reportedAt?'Meldung: '+stamp(r.reportedAt):'Quelle ohne Meldedatum'} · Abruf: {stamp(r.checkedAt)}{r.failed?' · Abruf fehlgeschlagen; älterer Stand':''}</small>{r.note&&<p>{r.note}</p>}</div>)}
   {!(status?.reports||[]).some(r=>r.url===fallback.url)&&<a href={fallback.url} target="_blank" rel="noopener noreferrer">{fallback.source} ↗</a>}
  </>}
 </div>;
}
