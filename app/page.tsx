'use client';
import {useState,useEffect,useCallback} from 'react';
import {RefreshCw,Film,CalendarDays,Store,Activity,CloudSun,Route,Flower2,Newspaper,Compass,House,Briefcase,Sprout,BookOpen} from 'lucide-react';
import {useMediaWatchlist} from '../components/useMediaWatchlist';
import MediaWatchlistSection from '../components/MediaWatchlistSection';
import CinemaSection from '../components/CinemaSection';
import StreamingSection from '../components/StreamingSection';
import EventsSection from '../components/EventsSection';
import CityOpenings from '../components/CityOpenings';
import SwimmingHub from '../components/SwimmingHub';
import KayakHub from '../components/KayakHub';
import SectionPicker from '../components/SectionPicker';
import WeatherSection from '../components/WeatherSection';
import BeesSection from '../components/BeesSection';
import dynamic from 'next/dynamic';
const HoermaerchenSection=dynamic(()=>import('../components/HoermaerchenSection'),{loading:()=> <p className="loading-panel">Hörmärchen werden geöffnet …</p>});
const AktivSection=dynamic(()=>import('../components/AktivSection'),{loading:()=> <p className="loading-panel">Deine Übersicht wird geöffnet …</p>});
const YogaSection=dynamic(()=>import('../components/YogaSection'),{loading:()=> <p className="loading-panel">Kursplan wird geöffnet …</p>});
const ToursSection=dynamic(()=>import('../components/ToursSection'),{loading:()=> <p className="loading-panel">Touren werden geöffnet …</p>});
const NewsSection=dynamic(()=>import('../components/NewsSection'),{loading:()=> <p className="loading-panel">Nachrichten werden geladen …</p>});
const ImmobilienSection=dynamic(()=>import('../components/ImmobilienRadar'),{loading:()=> <p className="loading-panel">Immobilien werden geöffnet …</p>});
const JobsSection=dynamic(()=>import('../components/JobsSection'),{loading:()=> <p className="loading-panel">Jobradar wird geöffnet …</p>});
const NeuorientierungSection=dynamic(()=>import('../components/NeuorientierungSection'),{loading:()=> <p className="loading-panel">Neuorientierung wird geöffnet …</p>});
import type {Overview} from '../lib/sources';
const tabs = [
 {id:'aktiv',name:'Aktiv',icon:Compass},
 {id:'weather',name:'Wetter',icon:CloudSun},
 {id:'news',name:'News',icon:Newspaper},
 {id:'kayak',name:'Sport',icon:Activity,children:[
  {id:'kayak',name:'Kajak'}, {id:'swimming',name:'Schwimmen'}, {id:'yoga',name:'Yoga'},
 ]},
 {id:'tours',name:'Touren',icon:Route},
 {id:'cinema',name:'Kino & Streaming',icon:Film,children:[
  {id:'cinema',name:'Kino'}, {id:'streaming',name:'Streaming'}, {id:'gemerkt',name:'Gemerkt'},
 ]},
 {id:'city-events',name:'Veranstaltungen',icon:CalendarDays},
 {id:'openings',name:'Neueröffnungen',icon:Store},
 {id:'bees',name:'Bienen',icon:Flower2},
 {id:'immobilien',name:'Immobilien',icon:House},
 {id:'jobs',name:'Jobs',icon:Briefcase},
 {id:'neuorientierung',name:'Neuorientierung',icon:Sprout},
 {id:'hoermaerchen',name:'Hörmärchen',icon:BookOpen},
];

function findTab(id:string){
 return tabs.find(tab=>tab.id===id || tab.children?.some(item=>item.id===id));
}

function MainNavigation({active,selectArea}:{active:string;selectArea:(id:string)=>void}){
 const current=findTab(active);
 return <>
  <div className="grouped-areas">
   <SectionPicker label="Bereich" value={current?.id||'weather'} onChange={selectArea} options={tabs.map(tab=>({id:tab.id,label:tab.name}))}>
    <nav className="main-tabs" aria-label="Bereiche">
     {tabs.map(tab=><button key={tab.id} type="button" aria-pressed={current===tab} className={current===tab?'selected':''} onClick={()=>selectArea(tab.id)}>
      <tab.icon size={16} aria-hidden="true"/>{tab.name}
     </button>)}
    </nav>
   </SectionPicker>
  </div>
  {current?.children&&<nav className="area-subtabs" aria-label={current.name}>
   {current.children.map(item=><button key={item.id} type="button" aria-pressed={active===item.id} onClick={()=>selectArea(item.id)}>{item.name}</button>)}
  </nav>}
 </>;
}
export default function Page(){const watchlist=useMediaWatchlist();const [active,setActive]=useState<string|null>(null),[data,setData]=useState<Overview[]>([]),[yogaVisited,setYogaVisited]=useState(false),[loading,setLoading]=useState(false),[error,setError]=useState(''),[cinemaRefresh,setCinemaRefresh]=useState(0);const refresh=useCallback(async()=>{setLoading(true);setError('');try{const r=await fetch('/api/overview?source=openings');if(!r.ok)throw Error();setData(await r.json());}catch{setError('Die Übersichten konnten gerade nicht aktualisiert werden. Bitte versuche es erneut.');}finally{setLoading(false);}},[]);useEffect(()=>{const area=new URLSearchParams(window.location.search).get('bereich');setActive(area&&findTab(area)?area:'weather');},[]);useEffect(()=>{if(active==='yoga')setYogaVisited(true);},[active]);useEffect(()=>{if(active!=='openings')return;refresh();const t=setInterval(()=>{if(document.visibilityState==='visible')refresh();},15*60*1000);return()=>clearInterval(t);},[active,refresh]);function selectArea(id:string){setActive(id);const url=new URL(window.location.href);url.searchParams.set('bereich',id);if(id!=='immobilien')url.searchParams.delete('radar');if(id!=='kayak')url.searchParams.delete('kajak');if(id!=='swimming')url.searchParams.delete('schwimmen');if(id!=='tours')url.searchParams.delete('touren');if(id!=='city-events')url.searchParams.delete('events');window.history.replaceState(null,'',url);}const selectedSource=data.find(s=>s.id===active);return <><header><a className="brand" href="/" aria-label="Freizeitblick Startseite"><img src="/favicon.svg" alt="" width="48" height="48"/></a><span className="brand-name">freizeitblick<span>AUGSBURG</span></span><div className="header-right"><button className="refresh" onClick={()=>{setCinemaRefresh(n=>n+1);if(active==='openings')refresh();}} disabled={active==='openings'&&loading} aria-label="Übersichten aktualisieren"><RefreshCw size={18} className={loading?'spin':''}/><span>{loading?'Lädt …':'Aktualisieren'}</span></button></div></header><main><h1 className="sr-only">Freizeitblick Augsburg</h1><MainNavigation active={active||'weather'} selectArea={selectArea}/>{error&&active==='openings'&&<p role="alert" className="error">{error}</p>}{findTab(active??'')?.id==='cinema'&&watchlist.error&&<p className="error" role="alert">{watchlist.error}</p>}{active==='cinema'&&<CinemaSection refreshVersion={cinemaRefresh} watchlist={watchlist}/>}{active==='gemerkt'&&<MediaWatchlistSection refreshVersion={cinemaRefresh} watchlist={watchlist} openCinema={()=>selectArea('cinema')}/>}
{active==='aktiv'&&<AktivSection refreshVersion={cinemaRefresh}/>}{yogaVisited&&<div hidden={active!=='yoga'}><YogaSection/></div>}{active==='tours'&&<ToursSection refreshVersion={cinemaRefresh}/>}{active==='news'&&<NewsSection refreshVersion={cinemaRefresh}/>}{active==='immobilien'&&<ImmobilienSection refreshVersion={cinemaRefresh}/>}{active==='jobs'&&<JobsSection refreshVersion={cinemaRefresh}/>}{active==='neuorientierung'&&<NeuorientierungSection refreshVersion={cinemaRefresh}/>}{active==='hoermaerchen'&&<HoermaerchenSection/>}{active==='bees'&&<BeesSection refreshVersion={cinemaRefresh}/>}{active==='weather'&&<WeatherSection refreshVersion={cinemaRefresh}/>}{active==='kayak'&&<KayakHub refreshVersion={cinemaRefresh}/>}{active==='swimming'&&<SwimmingHub refreshVersion={cinemaRefresh}/>}{active==='streaming'&&<StreamingSection refreshVersion={cinemaRefresh} watchlist={watchlist}/>}{active==='city-events'&&<EventsSection refreshVersion={cinemaRefresh}/>}{active==='openings'&&<CityOpenings source={selectedSource} loading={loading}/>}</main><footer><span>freizeitblick<span className="brand-dot">.</span> <small>Augsburg</small></span><a href="#">Nach oben ↑</a></footer></>;}
