'use client';
import {useEffect,useState} from 'react';
import {ChevronDown,Info} from 'lucide-react';
import {housingStatus,summarizeHousing,type HousingStatus,type RadarKind,type JobInfo,type RadarInfo} from '../lib/radar-sources';
import styles from './RadarSources.module.css';

const date=new Intl.DateTimeFormat('de-DE',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Berlin'});

export default function RadarSources({kind,refreshVersion}:{kind:RadarKind;refreshVersion:number}){
  const [open,setOpen]=useState(false);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState(false);
  const [data,setData]=useState<JobInfo|RadarInfo|null>(null);
  const [retry,setRetry]=useState(0);

  useEffect(()=>{
    if(!open)return;
    const request=new AbortController();
    setLoading(true);setError(false);
    fetch('/api/radar-sources?area='+kind,{cache:'no-store',signal:request.signal})
      .then(async r=>{if(!r.ok)throw Error();return r.json();})
      .then(info=>{if(!request.signal.aborted)setData(info);})
      .catch(()=>{if(!request.signal.aborted)setError(true);})
      .finally(()=>{if(!request.signal.aborted)setLoading(false);});
    return()=>request.abort();
  },[kind,open,refreshVersion,retry]);

  return <details className={styles.root} onToggle={event=>setOpen(event.currentTarget.open)}>
    <summary className={styles.summary}>
      <Info size={16} aria-hidden="true"/>
      <span>{kind==='jobs'?'Info: Durchsuchte Seiten':'Info: Quellen und Suchstand'}</span>
      <ChevronDown className={styles.chevron} size={16} aria-hidden="true"/>
    </summary>
    <div className={styles.panel}>
      {loading?<p role="status">Quellen werden geladen …</p>:
        error?<p role="alert">Quellenübersicht ist gerade nicht erreichbar. <button type="button" className={styles.retry} onClick={()=>setRetry(x=>x+1)}>Erneut versuchen</button></p>:
        data&&('names' in data ? <>
          <h3>Regelmäßig durchsuchte Karriereseiten ({data.names.length})</h3>
          {data.names.length?<ul className={styles.list}>{data.names.map(name=><li key={name}>{name}</li>)}</ul>:<p>Noch keine Quellen eingetragen.</p>}
        </>:<HousingCoverage data={data}/>)}
    </div>
  </details>;
}

function HousingCoverage({data}:{data:RadarInfo}){
  const {checked,scheduled}=summarizeHousing(data.sources);
  return <>
    <h3>Quellen im letzten Suchlauf</h3>
    {data.startedAt?<p>
      {data.finishedAt?'Stand: ':'Suche läuft seit '}
      <time dateTime={data.finishedAt??data.startedAt}>{date.format(new Date(data.finishedAt??data.startedAt))} Uhr</time>
      {' · '}{checked} von {scheduled} eingeplanten Quellen vollständig geprüft.
    </p>:<p>Noch kein protokollierter Suchlauf.</p>}
    {(Object.keys(housingStatus) as HousingStatus[]).map(status=>{
      const sources=data.sources.filter(x=>x.status===status);
      if(!sources.length)return null;
      return <div key={status} className={styles.group}>
        <h4>{housingStatus[status]} ({sources.length})</h4>
        <ul className={styles.list}>{sources.map(({name},i)=><li key={name+':'+i}>{name}</li>)}</ul>
      </div>;
    })}
    {!data.sources.length&&<p>Noch keine Quellen eingetragen.</p>}
  </>;
}
