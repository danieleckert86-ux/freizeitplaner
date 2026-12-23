'use client';
import {useEffect,useState} from 'react';
import {parsePersonalNews,type PersonalNewsEdition,type PersonalNewsStory} from '../lib/personal-news';

const dayLabel=(day:string)=>new Intl.DateTimeFormat('de-DE',{day:'numeric',month:'long',year:'numeric',timeZone:'Europe/Berlin'}).format(new Date(day+'T12:00:00Z'));
function NewsCard({story,index,featured=false}:{story:PersonalNewsStory;index:number;featured?:boolean}){
 return <article className={'top-news-card'+(featured?' featured':'')}>
  <div className="top-news-number">{String(index+1).padStart(2,'0')} · {story.topic}<span>{dayLabel(story.publication_date)}</span></div>
  <h3>{story.title}</h3>
  <p className="top-news-summary">{story.summary}</p>
  {story.context&&<div className="top-news-context"><h4>Einordnung</h4><p>{story.context}</p></div>}
  <div className="top-news-sources"><span>Quellen</span>{story.sources.map(source=><a key={source.url} href={source.url} target="_blank" rel="noopener noreferrer">{source.name} ↗</a>)}</div>
 </article>;
}
export default function NewsSection({refreshVersion=0}:{refreshVersion?:number}){
 const [edition,setEdition]=useState<PersonalNewsEdition|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState(''),[loaded,setLoaded]=useState(false);
 const [today,setToday]=useState(()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin'}).format(new Date()));
 useEffect(()=>{
  const timer=setInterval(()=>setToday(new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin'}).format(new Date())),60000);
  return()=>clearInterval(timer);
 },[]);
 useEffect(()=>{
  const controller=new AbortController();
  async function refresh(){
   setLoading(true);setError('');
   try{
    const response=await fetch('/api/news/personal',{cache:'no-store',signal:controller.signal});
    if(!response.ok)throw Error();
    const data=await response.json(),next=data.edition===null?null:parsePersonalNews(data.edition);
    if(data.edition!==null&&!next)throw Error();
    if(!controller.signal.aborted){setEdition(next);setLoaded(true);}
   }catch{if(!controller.signal.aborted)setError('Die Nachrichten konnten gerade nicht aktualisiert werden.');}
   finally{if(!controller.signal.aborted)setLoading(false);}
  }
  refresh();
  const timer=setInterval(()=>{if(document.visibilityState==='visible')refresh();},15*60000);
  return()=>{controller.abort();clearInterval(timer);};
 },[refreshVersion,today]);
 const old=!!edition&&edition.edition_date!==today;
 return <section className="top-news-section" aria-labelledby="top-news-title">
  <div className="section-top"><div><span className="eyebrow">Tägliche Ausgabe</span><h2 id="top-news-title">Nachrichten.</h2></div></div>
  {loading&&!loaded&&<p className="loading-panel" role="status">Die Tagesausgabe wird geladen …</p>}
  {error&&<p className="error" role="alert">{error}{edition?' Die zuletzt geladene Ausgabe bleibt sichtbar.':''}</p>}
  {loaded&&!edition&&!error&&<p className="empty" role="status">Noch keine Tagesausgabe vorhanden. Sie erscheint automatisch nach der nächsten Recherche.</p>}
  {edition&&<>
   <div className="top-news-edition"><strong>Ausgabe vom {dayLabel(edition.edition_date)}</strong><span>{edition.important.length+edition.local.length+edition.interests.length} Beiträge</span></div>
   {old&&<p className="event-warning">Die heutige Ausgabe ist noch nicht verfügbar. Angezeigt wird der Stand vom {dayLabel(edition.edition_date)}.</p>}
   {edition.status==='partial'&&<p className="event-warning">Einige Bereiche konnten noch nicht vollständig geprüft werden. Angezeigt werden nur bestätigte Beiträge.</p>}
   <section aria-labelledby="important-news-title"><h3 id="important-news-title">Deutschland & Welt ({edition.important.length})</h3>
    {edition.important.length?<div className="top-news-grid">{edition.important.map((story,i)=><NewsCard key={story.sources[0].url} story={story} index={i} featured={i===0}/>)}</div>:<p className="empty">Keine neuen wichtigen Nachrichten in dieser Ausgabe bestätigt.</p>}
   </section>
   <section className="news-topics" aria-labelledby="local-news-title"><h3 id="local-news-title">Augsburg & Umgebung ({edition.local.length})</h3>
    {edition.local.length?<div className="top-news-grid">{edition.local.map((story,i)=><NewsCard key={story.sources[0].url} story={story} index={i}/>)}</div>:<p className="empty">Keine neuen wichtigen lokalen Nachrichten in dieser Ausgabe bestätigt.</p>}
   </section>
   <section className="news-topics" aria-labelledby="interest-news-title"><h3 id="interest-news-title">Interessante Artikel ({edition.interests.length})</h3>
    {edition.interests.length?<div className="top-news-grid">{edition.interests.map((story,i)=><NewsCard key={story.sources[0].url} story={story} index={i}/>)}</div>:<p className="empty">Heute keine neuen passenden Artikel bestätigt.</p>}
   </section>
   <p className="kayak-note">Recherche: {new Date(edition.published_at).toLocaleString('de-DE',{timeZone:'Europe/Berlin',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'})} Uhr · KI-Zusammenfassung mit direkten Quellen.</p>
  </>}
 </section>;
}
