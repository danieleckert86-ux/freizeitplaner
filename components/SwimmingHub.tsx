'use client';
import {useEffect,useState} from 'react';
import dynamic from 'next/dynamic';
import SwimmingSection from './SwimmingSection';
const SwimmingLearning=dynamic(()=>import('./SwimmingLearning'),{loading:()=> <p className="loading-panel">Lernpfad wird geöffnet …</p>});
export default function SwimmingHub({refreshVersion=0}:{refreshVersion?:number}){
 const [area,setArea]=useState<'pools'|'learn'|null>(null);
 useEffect(()=>{setArea(new URLSearchParams(window.location.search).get('schwimmen')==='lernen'?'learn':'pools');},[]);
 function choose(next:'pools'|'learn'){setArea(next);const u=new URL(window.location.href);u.searchParams.set('bereich','swimming');if(next==='learn')u.searchParams.set('schwimmen','lernen');else u.searchParams.delete('schwimmen');window.history.replaceState(null,'',u);}
 return <><div className="kayak-area-switch" role="group" aria-label="Schwimmbereich"><button aria-pressed={area==='pools'} onClick={()=>choose('pools')}>Bäder & Sauna</button><button aria-pressed={area==='learn'} onClick={()=>choose('learn')}>Lernen</button></div>{area==='learn'?<SwimmingLearning/>:area==='pools'?<SwimmingSection refreshVersion={refreshVersion}/>:<p className="loading-panel">Schwimmbereich wird geöffnet …</p>}</>;
}
