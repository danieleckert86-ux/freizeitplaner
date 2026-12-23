'use client';
import {useEffect,useState} from 'react';
import {Briefcase,ExternalLink,EyeOff} from 'lucide-react';
import {HIDDEN_JOBS,parseHiddenJobs,storeHiddenJobs,visibleJobs,type Job} from '../lib/job-feed';
import styles from './JobsSection.module.css';
import RadarSources from './RadarSources';

const date=new Intl.DateTimeFormat('de-DE',{dateStyle:'medium',timeZone:'Europe/Berlin'});

export default function JobsSection({refreshVersion}:{refreshVersion:number}){
  const [items,setItems]=useState<Job[]>([]);
  const [hidden,setHidden]=useState<Set<string>>(new Set());
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const [hideError,setHideError]=useState('');

  useEffect(()=>{
    try{setHidden(parseHiddenJobs(window.localStorage.getItem(HIDDEN_JOBS)));}catch{}
    const sync=(event:StorageEvent)=>{
      if(event.key===HIDDEN_JOBS || event.key===null) setHidden(parseHiddenJobs(event.newValue));
    };
    window.addEventListener('storage',sync);
    return()=>window.removeEventListener('storage',sync);
  },[]);

  useEffect(()=>{
    const controller=new AbortController();
    setLoading(true);setError('');
    fetch('/api/jobs',{cache:'no-store',signal:controller.signal})
      .then(async response=>{
        if(!response.ok)throw Error();
        const data=await response.json();
        if(!Array.isArray(data.items))throw Error();
        if(!controller.signal.aborted)setItems(data.items);
      })
      .catch(()=>{if(!controller.signal.aborted)setError('Der Jobradar ist gerade nicht erreichbar. Bitte aktualisieren.');})
      .finally(()=>{if(!controller.signal.aborted)setLoading(false);});
    return()=>controller.abort();
  },[refreshVersion]);

  function hide(id:string){
    setHideError('');
    try{setHidden(storeHiddenJobs(window.localStorage,id));}
    catch{setHideError('Ausblenden konnte in diesem Browser nicht gespeichert werden.');}
  }

  const visible=visibleJobs(items,hidden);
  return <section className={styles.section} aria-labelledby="jobradar-heading">
    <div className={styles.heading}>
      <span className={styles.symbol}><Briefcase aria-hidden="true" size={18}/></span>
      <div><h2 id="jobradar-heading">Jobradar</h2><p>Neue, geprüfte Stellen aus dem Jobradar.</p></div>
    </div>
    <RadarSources kind="jobs" refreshVersion={refreshVersion}/>
    {hideError&&<p role="alert" className="error">{hideError}</p>}
    {loading?<p className="loading-panel" role="status">Jobs werden geladen …</p>:
      error?<p className="error" role="alert">{error}</p>:
      visible.length===0?<p className={styles.empty} role="status">
        {items.length>0?'Alle aktuellen Angebote sind in diesem Browser ausgeblendet.':'Aktuell keine neuen Angebote. Passende Stellen erscheinen hier automatisch.'}
      </p>:
      <div className={styles.cards}>{visible.map(job=>
        <article className={styles.card} key={job.id}>
          <div className={styles.meta}>{job.employer} · {job.location}</div>
          <h3>{job.title}</h3>
          <time dateTime={job.first_published_at}>Im Radar seit {date.format(new Date(job.first_published_at))}</time>
          <div className={styles.actions}>
            <a href={job.url} target="_blank" rel="noopener noreferrer">Zum Angebot <ExternalLink size={14} aria-hidden="true"/></a>
            <button type="button" aria-label={`Ausblenden: ${job.title}`} title="In diesem Browser ausblenden" onClick={()=>hide(job.id)}>
              <EyeOff size={16} aria-hidden="true"/> Ausblenden
            </button>
          </div>
        </article>)}</div>}
  </section>;
}
