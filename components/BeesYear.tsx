'use client';
import {useEffect,useState,type CSSProperties} from 'react';
import {BEE_MONTHS,BEE_TASKS} from '../lib/bees-calendar';
export default function BeesYear(){
 const [month,setMonth]=useState<number|null>(null),[selected,setSelected]=useState<string|null>(null);
 useEffect(()=>setMonth(Number(new Intl.DateTimeFormat('en',{month:'numeric',timeZone:'Europe/Berlin'}).format(new Date()))),[]);
 const task=BEE_TASKS.find(t=>t.id===selected);
 return <section className="bees-year" aria-labelledby="bee-year-title"><div className="section-top"><div><span className="eyebrow">Dadant · Augsburg · Dein Saisonplan</span><h3 id="bee-year-title">Das Bienenjahr auf einen Blick.</h3></div><span className="bee-year-badge">12 Monate · ein Überblick</span></div>
 <p className="bee-year-intro">Typische Zeitfenster; Wetter und Volksentwicklung beachten.</p>
 <div className="bee-year-legend"><span className="care">Pflege & Entwicklung</span><span className="honey">Honig & Ernte</span><span className="treatment">Behandlung · persönliche Planung</span></div>
 <p className="bee-mobile-hint">Seitlich verschieben für das ganze Jahr. Tippe einen Balken für Details an.</p>
 <div className="bee-calendar-scroll" role="region" aria-label="Jahreskalender der Bienenarbeiten, seitlich scrollbar" tabIndex={0}><div className="bee-calendar" style={{'--current-month':month||1} as CSSProperties}>
 <div className="bee-calendar-months"><strong>Arbeiten am Volk</strong>{BEE_MONTHS.map((m,i)=><span key={m} className={month===i+1?'current':''} aria-current={month===i+1?'date':undefined}>{m}</span>)}</div>
 <div className="bee-season-row"><span>Saison</span><i style={{gridColumn:'2 / 4'}}>Winterruhe</i><i style={{gridColumn:'4 / 6'}}>Frühling</i><i style={{gridColumn:'6 / 9'}}>Tracht & Ernte</i><i style={{gridColumn:'9 / 12'}}>Winteraufbau</i><i style={{gridColumn:'12 / 14'}}>Ruhe</i></div>
 <div className="bee-calendar-body">{month&&<div aria-hidden="true" className="bee-current-column"/>}{BEE_TASKS.map(t=><div className="bee-calendar-row" key={t.id}><strong>{t.label}</strong><div className="bee-track">{t.windows.map((w,i)=><button type="button" key={i} className={'bee-bar '+t.kind} style={{gridColumn:`${w.start} / ${w.end+1}`}} onClick={()=>setSelected(t.id===selected?null:t.id)} aria-pressed={selected===t.id} aria-label={`${t.label}: ${BEE_MONTHS[w.start-1]}${w.end!==w.start?' bis '+BEE_MONTHS[w.end-1]:''}. Details anzeigen.`}>{w.text}</button>)}</div></div>)}</div>
 </div></div>
 <div className="bee-calendar-detail" aria-live="polite">{task?<><strong>{task.label}</strong><p>{task.detail}</p></>:<p>Tippe eine Tätigkeit für Details an.</p>}</div>
 <p className="kayak-note">Behandlungstermine sind Planungen. Durchführung und Wiederholungen nach Befall, Brutzustand und zugelassener Gebrauchsanleitung.</p>
 </section>;
}
