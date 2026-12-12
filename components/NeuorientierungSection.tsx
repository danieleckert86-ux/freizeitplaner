'use client';
import {useEffect, useMemo, useState} from 'react';
import {ExternalLink, Sprout} from 'lucide-react';
import type {ReorientationFeed, Track} from '../lib/neuorientierung-feed';
import {projectReorientationCoverage,reorientationTracks as tracks} from '../lib/radar-sources';
import RadarSources from './RadarSources';
import styles from './NeuorientierungSection.module.css';

export default function NeuorientierungSection({refreshVersion}: {refreshVersion: number}) {
  const [data, setData] = useState<ReorientationFeed | null>(null);
  const [filter, setFilter] = useState<Track | 'all'>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let request:AbortController|undefined;
    const fetchData=()=>{
      if(request&&!request.signal.aborted)return;
      const current=new AbortController();
      request=current;
      fetch('/api/neuorientierung', {cache: 'no-store', signal: current.signal})
        .then(async response => {
          if (!response.ok) throw Error();
          const value = await response.json();
          if (!Array.isArray(value.sources) || !Array.isArray(value.items)) throw Error();
          if (!current.signal.aborted) {setData(value);setError(false);}
        })
        .catch(() => { if (!current.signal.aborted) setError(true); })
        .finally(() => { if (!current.signal.aborted) {setLoading(false);request=undefined;} });
    };
    setLoading(true);setError(false);fetchData();
    const timer=window.setInterval(()=>{if(document.visibilityState==='visible')fetchData();},20000);
    return () => {request?.abort();window.clearInterval(timer);};
  }, [refreshVersion,retry]);

  const items = data?.items.filter(item => filter === 'all' || item.track === filter) ?? [];
  const coverage = useMemo(()=>data?projectReorientationCoverage(data):null,[data]);

  return <section className={styles.section} aria-labelledby="neu-heading">
    <div className={styles.heading}>
      <span className={styles.symbol}><Sprout size={20} aria-hidden="true"/></span>
      <div><h2 id="neu-heading">Neuorientierung</h2><p>Pflanzenzucht und andere praxisnahe Tätigkeiten.</p></div>
    </div>
    <RadarSources kind="neuorientierung" data={coverage} loading={loading} error={error} retry={()=>setRetry(x=>x+1)} track={filter}/>
    <div className={styles.filters} role="group" aria-label="Suchrichtung">
      <button type="button" aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>Alle</button>
      {Object.entries(tracks).map(([key, label]) => <button type="button" key={key} aria-pressed={filter === key}
        onClick={() => setFilter(key as Track)}>{label}</button>)}
    </div>
    {loading ? <p className="loading-panel" role="status">Neuorientierung wird geladen …</p> :
      error ? <p className="error" role="alert">Neuorientierung ist gerade nicht erreichbar. Bitte aktualisieren.</p> :
      <>
        {items.length > 0 ? <div className={styles.cards}>{items.map(item => (
          <article className={styles.card} key={item.id}>
            <div className={styles.meta}>{tracks[item.track]} · {item.status === 'confirmed' ? 'Bestätigt' : 'Prüfkandidat'}</div>
            <h3>{item.title}</h3>
            <p>{item.employer} · {item.location}</p>
            {item.description && <p>{item.description}</p>}
            <a href={item.url} target="_blank" rel="noopener noreferrer">Zum Original <ExternalLink size={14} aria-hidden="true"/></a>
          </article>))}</div> :
          <p className={styles.empty} role="status">{data?.run?.finished_at ? 'Für diese Auswahl sind keine Ergebnisse veröffentlicht.' : 'Noch keine Ergebnisse veröffentlicht.'}</p>}
      </>}
  </section>;
}
