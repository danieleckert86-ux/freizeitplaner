'use client';

import {useEffect,useState} from 'react';
import SectionPicker from './SectionPicker';
import EventHighlights from './EventHighlights';
import {tipCategories,type TipCategory} from '../lib/event-week';

type Category=TipCategory|'all';
const categories:{id:Category;label:string}[]=[{id:'all',label:'Alle Kategorien'},...tipCategories];

export default function EventsSection({refreshVersion=0}:{refreshVersion?:number}){
 const [category,setCategory]=useState<Category|'loading'>('loading');

 useEffect(()=>{
  const current=new URLSearchParams(window.location.search).get('events');
  setCategory(categories.find(item=>item.id===current)?.id ?? 'all');
 },[]);

 function choose(id:string){
  const next=categories.find(item=>item.id===id);
  if(!next)return;
  setCategory(next.id);
  const url=new URL(window.location.href);
  url.searchParams.set('events',next.id==='all'?'editorial':next.id);
  window.history.replaceState(null,'',url);
 }

 if(category==='loading')return <p className="loading-panel">Veranstaltungen werden geöffnet …</p>;

 return <>
  <div className="section-top">
   <h2 id="events-title">Aktuelle Tipps.</h2>
  </div>
  <SectionPicker label="Kategorie" value={category} onChange={choose} options={categories}>
   <div className="event-source-filter event-category-tabs" role="group" aria-label="Veranstaltungskategorie">
    {categories.map(({id,label})=><button type="button" key={id} aria-pressed={category===id} onClick={()=>choose(id)}>{label}</button>)}
   </div>
  </SectionPicker>
  <EventHighlights category={category} refreshVersion={refreshVersion}/>
 </>;
}
