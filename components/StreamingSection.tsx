'use client';
import {useState} from 'react';
import {ArrowUpRight,MonitorPlay} from 'lucide-react';
import {HiddenFindsPanel} from './HiddenFinds';
import PersonalMediaSelection from './PersonalMediaSelection';
import MediaBookmarkButton from './MediaBookmarkButton';
import type {MediaWatchlist} from './useMediaWatchlist';
import GoodbyeSection from './GoodbyeSection';
export default function StreamingSection({refreshVersion,watchlist}:{refreshVersion:number;watchlist:MediaWatchlist}){
 const [area,setArea]=useState<'movie'|'series'|'goodbye'>('movie');
 return <section className="cinema-section streaming-section"><div className="section-top"><div><span className="eyebrow">Netflix · Disney+ · Prime Video · RTL+</span><h2>Streaming</h2></div><MonitorPlay size={27}/></div>
 <div className="cinema-days streaming-provider-switch" role="group" aria-label="Streaming-Bereich">{([{id:'movie',label:'Filme'},{id:'series',label:'Serien'},{id:'goodbye',label:'Goodbye Deutschland'}] as const).map(x=><button type="button" key={x.id} aria-pressed={area===x.id} className={area===x.id?'active':''} onClick={()=>setArea(x.id)}>{x.label}</button>)}</div>
 <HiddenFindsPanel kinds={['streaming','goodbye']}/>
 {area==='goodbye'?<><div className="section-top media-list-heading"><div><span className="eyebrow">RTL+ · Rückblick und Vorabfolgen</span><h3>Goodbye Deutschland</h3></div><MediaBookmarkButton entry={{key:'streaming:rtl:series:9624',id:'9624',source:'streaming',provider:'rtl',type:'series',title:'Goodbye Deutschland! Die Auswanderer',url:'https://plus.rtl.de/goodbye-deutschland-die-auswanderer-p_9624',year:2006}} watchlist={watchlist}/></div><GoodbyeSection refreshVersion={refreshVersion}/></>:<><PersonalMediaSelection key={area} kind="streaming" mediaType={area} refreshVersion={refreshVersion} watchlist={watchlist}/><a className="textlink" href="https://www.justwatch.com/de" target="_blank" rel="noopener noreferrer">Weitere Titel bei JustWatch <ArrowUpRight size={15}/></a></>}
 </section>;
}
