'use client';
import {useState} from 'react';
import ImmobilienSection from './ImmobilienSection';
import GardenRadar from './GardenRadar';

export default function ImmobilienRadar({refreshVersion}:{refreshVersion:number}){
  const [garden,setGarden]=useState(()=>typeof window!=='undefined'&&new URLSearchParams(location.search).get('radar')==='garten');
  const [housingCount,setHousingCount]=useState<number|null>(null);
  const [gardenCount,setGardenCount]=useState<number|null>(null);
  function open(nextGarden:boolean){
    setGarden(nextGarden);
    const url=new URL(location.href);
    if(nextGarden)url.searchParams.set('radar','garten');
    else url.searchParams.delete('radar');
    history.replaceState(null,'',url);
  }
  return <section aria-labelledby="immobilien-heading">
    <h2 id="immobilien-heading">Wohn- &amp; Gartenradar</h2>
    <nav className="area-subtabs" aria-label="Immobilienradar">
      <button type="button" aria-pressed={!garden} onClick={()=>open(false)}>Wohnradar ({housingCount??'…'})</button>
      <button type="button" aria-pressed={garden} onClick={()=>open(true)}>Gartenradar ({gardenCount??'…'})</button>
    </nav>
    <div hidden={garden}><ImmobilienSection refreshVersion={refreshVersion} onCountChange={setHousingCount}/></div>
    <div hidden={!garden}><GardenRadar refreshVersion={refreshVersion} onCountChange={setGardenCount}/></div>
  </section>;
}
