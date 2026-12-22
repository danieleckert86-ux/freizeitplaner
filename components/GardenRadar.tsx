'use client';
import {useEffect,useState} from 'react';
import {gardenKinds,type GardenListing} from '../lib/garden-feed';
import styles from './GardenRadar.module.css';

export default function GardenRadar({refreshVersion,onCountChange}:{refreshVersion:number;onCountChange?:(count:number|null)=>void}){
  const [results,setResults]=useState<GardenListing[]|null>(null);
  const [error,setError]=useState(false);
  const [retry,setRetry]=useState(0);
  useEffect(()=>{onCountChange?.(error||results===null?null:results.length);},[error,results,onCountChange]);
  useEffect(()=>{
    const request=new AbortController();
    fetch('/api/gartenradar',{cache:'no-store',signal:request.signal})
      .then(async r=>{if(!r.ok)throw Error();const data=await r.json();if(!Array.isArray(data.listings))throw Error();return data.listings as GardenListing[];})
      .then(rows=>{if(!request.signal.aborted){setResults(rows);setError(false);}})
      .catch(()=>{if(!request.signal.aborted)setError(true);});
    return ()=>request.abort();
  },[refreshVersion,retry]);
  return <section aria-labelledby="gartenradar-heading">
    <h3 id="gartenradar-heading">Gartenradar</h3>
    <p>Separate Angebote für Gärten und Freizeitgrundstücke. Baugrundstücke findest du weiterhin im Wohnradar.</p>
    {error?<p className="error" role="alert">Gartenradar konnte nicht geladen werden. <button type="button" onClick={()=>{setError(false);setRetry(n=>n+1);}}>Erneut versuchen</button></p>:
    results===null?<p className="loading-panel" role="status">Gartenangebote werden geladen …</p>:
    results.length===0?<p className="loading-panel">Aktuell sind keine bestätigten Gartenangebote hinterlegt. Neue bestätigte Treffer erscheinen hier.</p>:
    <ul className={styles.grid}>{results.map(item=><li className={styles.card} key={item.url}>
      <h4>{item.title}</h4>
      <p>{item.location} · {gardenKinds[item.offerKind]}</p>
      <p>{item.areaM2===null?'Fläche nicht angegeben':new Intl.NumberFormat('de-DE').format(item.areaM2)+' m²'} · {item.priceNote??'Preis nicht angegeben'}</p>
      <small>{item.source} · zuletzt geprüft: {new Date(item.checkedAt).toLocaleDateString('de-DE',{timeZone:'Europe/Berlin'})}</small>
      <a href={item.url} target="_blank" rel="noopener noreferrer" aria-label={'Zum Originalinserat: '+item.title}>Zum Originalinserat ↗</a>
    </li>)}</ul>}
  </section>;
}
