'use client';
import {useEffect,useState} from 'react';
import dynamic from 'next/dynamic';
import KayakSection from './KayakSection';
const KayakLearning=dynamic(()=>import('./KayakLearning'),{loading:()=> <p className="loading-panel">Lernbereich wird geöffnet …</p>});
const KayakSchedule=dynamic(()=>import('./KayakSchedule'),{loading:()=> <p className="loading-panel">Terminplan wird geöffnet …</p>});
export default function KayakHub({refreshVersion=0}:{refreshVersion?:number}){
 const [area,setArea]=useState<'live'|'learn'|'schedule'|null>(null);
 useEffect(()=>{const value=new URLSearchParams(window.location.search).get('kajak');setArea(value==='lernen'?'learn':value==='termine'?'schedule':'live');},[]);
 function choose(next:'live'|'learn'|'schedule'){setArea(next);const url=new URL(window.location.href);url.searchParams.set('bereich','kayak');if(next==='learn')url.searchParams.set('kajak','lernen');else if(next==='schedule')url.searchParams.set('kajak','termine');else url.searchParams.delete('kajak');window.history.replaceState(null,'',url);}
 return <div className="kayak-hub"><div className="kayak-area-switch" role="group" aria-label="Kajakbereich"><button type="button" aria-pressed={area==='live'} onClick={()=>choose('live')}>Eiskanal & Bedingungen</button><button type="button" aria-pressed={area==='learn'} onClick={()=>choose('learn')}>Lernen</button><button type="button" aria-pressed={area==='schedule'} onClick={()=>choose('schedule')}>KSA-Termine</button></div>{area==='learn'?<KayakLearning/>:area==='schedule'?<KayakSchedule/>:area==='live'?<KayakSection refreshVersion={refreshVersion}/>:<p className="loading-panel">Kajakbereich wird geöffnet …</p>}</div>;
}
