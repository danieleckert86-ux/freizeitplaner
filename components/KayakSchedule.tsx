'use client';
import {useEffect,useState} from 'react';
import {ExternalLink} from 'lucide-react';

const query='?vid=101&align=center&Kategorie=27,29,30,32,31,37,50,35,26';
const base='https://www.vereinslogistik.com/cgi-bin/';

export default function KayakSchedule(){
 const [mobile,setMobile]=useState<boolean|null>(null);
 useEffect(()=>{
  const media=window.matchMedia('(max-width: 760px)');
  const update=()=>setMobile(media.matches);
  update();media.addEventListener('change',update);
  return ()=>media.removeEventListener('change',update);
 },[]);
 return <section className="ksa-schedule" aria-labelledby="ksa-title">
  <div className="ksa-heading"><div><p className="eyebrow">KANU SCHWABEN AUGSBURG</p><h2 id="ksa-title">KSA-Termine</h2></div><a className="ksa-open" href={base+'vereinslogistik.cgi'+query} target="_blank" rel="noopener noreferrer">Terminplan öffnen <ExternalLink size={16} aria-hidden="true"/></a></div>
  <p className="ksa-note">Aktueller Vereinsplan. Für Anmeldungen nutzt du deinen KSA-Zugang.</p>
  {mobile===null?<p role="status" className="loading-panel">Terminplan wird geöffnet …</p>:<iframe className="ksa-frame" title="KSA-Terminplan und Vereinslogistik" src={base+(mobile?'vereinslogistik_mobil.cgi':'vereinslogistik.cgi')+query} referrerPolicy="strict-origin-when-cross-origin"/>}
  <a className="ksa-source" href="https://www.kanu-schwaben-augsburg.de/vereinslogistik.html" target="_blank" rel="noopener noreferrer">Originalseite der KSA ↗</a>
 </section>;
}
