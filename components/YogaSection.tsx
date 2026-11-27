'use client';
import {useState} from 'react';
import Script from 'next/script';
import {ExternalLink} from 'lucide-react';

export default function YogaSection(){
 const [failed,setFailed]=useState(false);
 return <section className="yoga-section" aria-labelledby="yoga-title">
  <div className="yoga-heading"><div><p className="eyebrow">WOLKE34 · BÄCKERGASSE 34</p><h2 id="yoga-title">Yoga</h2></div><a className="yoga-booking-link" href="https://www.eversports.de/s/yoga-studio-wolke34" target="_blank" rel="noopener noreferrer">Bei Eversports öffnen <ExternalLink size={16} aria-hidden="true"/></a></div>
  <p className="yoga-note">Kurs auswählen und mit deinem Eversports-Konto buchen.</p>
  {failed?<p role="status" className="yoga-unavailable">Der Kursplan konnte nicht geladen werden. Öffne ihn über den Eversports-Button.</p>:<div className="yoga-calendar" data-eversports-widget-id="3fd39e0b-c746-43a1-8791-7017444e63b5"/>}
  <Script id="wolke34-eversports" type="module" src="https://widget-static.eversports.io/loader.js" strategy="afterInteractive" onError={()=>setFailed(true)}/>
 </section>;
}
