'use client';
import {useEffect, useState} from 'react';
import {ExternalLink, Sprout} from 'lucide-react';
import type {ReorientationFeed, SourceStatus, Track} from '../lib/neuorientierung-feed';
import styles from './NeuorientierungSection.module.css';

const tracks: Record<Track, string> = {plants: 'Pflanzenzucht', applied: 'Angewandte Fachrollen'};
const statuses: Record<SourceStatus, string> = {
  checked: 'Stellenliste geprüft', monitor_checked: 'Betriebsseite gesichtet',
  partial: 'Teilweise geprüft', blocked: 'Nicht zugänglich', not_checked: 'Noch nicht geprüft',
};
const date = new Intl.DateTimeFormat('de-DE', {dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Berlin'});

export default function NeuorientierungSection({refreshVersion}: {refreshVersion: number}) {
  const [data, setData] = useState<ReorientationFeed | null>(null);
  const [filter, setFilter] = useState<Track | 'all'>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(false);
    fetch('/api/neuorientierung', {cache: 'no-store', signal: controller.signal})
      .then(async response => {
        if (!response.ok) throw Error();
        const value = await response.json();
        if (!Array.isArray(value.sources) || !Array.isArray(value.items)) throw Error();
        if (!controller.signal.aborted) setData(value);
      })
      .catch(() => { if (!controller.signal.aborted) setError(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [refreshVersion]);

  const items = data?.items.filter(item => filter === 'all' || item.track === filter) ?? [];
  const sources = data?.sources.filter(source => filter === 'all' || source.track === filter) ?? [];
  const run = data?.run;
  const openCount = run ? run.source_count - run.checked_count - run.monitor_count - run.partial_count - run.blocked_count : 0;

  return <section className={styles.section} aria-labelledby="neu-heading">
    <div className={styles.heading}>
      <span className={styles.symbol}><Sprout size={20} aria-hidden="true"/></span>
      <div><h2 id="neu-heading">Neuorientierung</h2><p>Pflanzenzucht und andere praxisnahe Tätigkeiten.</p></div>
    </div>
    <div className={styles.filters} role="group" aria-label="Suchrichtung">
      <button type="button" aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>Alle</button>
      {Object.entries(tracks).map(([key, label]) => <button type="button" key={key} aria-pressed={filter === key}
        onClick={() => setFilter(key as Track)}>{label}</button>)}
    </div>
    {loading ? <p className="loading-panel" role="status">Neuorientierung wird geladen …</p> :
      error ? <p className="error" role="alert">Neuorientierung ist gerade nicht erreichbar. Bitte aktualisieren.</p> :
      <>
        {run ? <aside className={styles.coverage} aria-label="Letzter Suchlauf">
          <strong>{run.finished_at ? 'Letzter Suchlauf' : 'Suchlauf gestartet'}: </strong>
          <time dateTime={run.finished_at ?? run.started_at}>{date.format(new Date(run.finished_at ?? run.started_at))} Uhr</time>
          <p>{run.source_count} Quellen · {run.checked_count} Stellenlisten geprüft · {run.monitor_count} Betriebsseiten gesichtet · {run.partial_count} teilweise · {run.blocked_count} nicht zugänglich{openCount > 0 ? ` · ${openCount} offen` : ''}</p>
          <p>Eine gesichtete Betriebsseite ohne öffentliche Stellenliste ist kein bestätigter Nulltreffer.</p>
        </aside> : <p className={styles.empty}>Noch kein Suchlauf protokolliert.</p>}
        {items.length > 0 ? <div className={styles.cards}>{items.map(item => (
          <article className={styles.card} key={item.id}>
            <div className={styles.meta}>{tracks[item.track]} · {item.status === 'confirmed' ? 'Bestätigt' : 'Prüfkandidat'}</div>
            <h3>{item.title}</h3>
            <p>{item.employer} · {item.location}</p>
            {item.description && <p>{item.description}</p>}
            <a href={item.url} target="_blank" rel="noopener noreferrer">Zum Original <ExternalLink size={14} aria-hidden="true"/></a>
          </article>))}</div> :
          <p className={styles.empty} role="status">{run?.finished_at ? 'Für diese Auswahl sind keine Ergebnisse veröffentlicht.' : 'Noch keine Ergebnisse veröffentlicht.'}</p>}
        <details className={styles.sources}>
          <summary>Quellen ({sources.length})</summary>
          {sources.length > 0 ? <ul>{sources.map(source => <li key={source.source_key}>
            <div><a href={source.url} target="_blank" rel="noopener noreferrer">{source.name} <ExternalLink size={13} aria-hidden="true"/></a></div>
            <div className={styles.meta}>{tracks[source.track]} · {statuses[source.status]}{source.last_checked && <> · <time dateTime={source.last_checked}>{date.format(new Date(source.last_checked))} Uhr</time></>}</div>
            {source.evidence && <p>{source.evidence}</p>}
          </li>)}</ul> : <p>Keine Quellen in dieser Auswahl.</p>}
        </details>
      </>}
  </section>;
}
