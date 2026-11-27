'use client';
import {useEffect,useState} from 'react';
import type {TopicStory} from '../lib/news-topics';
import type {TopNews} from '../lib/news';
import type {PublicResult} from '../lib/public-cache';
const portal='https://news-am-morgen-daniel.vercel.app/morgen';
const dayLabel=(day:string)=>new Intl.DateTimeFormat('de-DE',{day:'numeric',month:'long',year:'numeric',timeZone:'Europe/Berlin'}).format(new Date(day+'T12:00:00Z'));
export default function NewsSection({refreshVersion=0}:{refreshVersion?:number}){
 const [result,setResult]=useState<(PublicResult<TopNews>&{topics?:TopicStory[]})|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState('');
 useEffect(()=>{const controller=new AbortController();setLoading(true);fetch('/api/news',{signal:controller.signal}).then(async r=>{if(!r.ok)throw Error();return r.json();}).then(d=>{if(!controller.signal.aborted){setResult(d);setError('');}}).catch(()=>{if(!controller.signal.aborted)setError('Die Nachrichten konnten gerade nicht geladen werden.');}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});return()=>controller.abort();},[refreshVersion]);
 const data=result?.data,today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin'}).format(new Date()),old=!!data&&data.day!==today;
 const covered=new Set(data?.stories.flatMap(n=>[n.title.toLowerCase(),n.url,...n.sources.map(source=>source.url)])||[]);
 const topics=result?.topics?.filter(n=>{
  const title=n.title.toLowerCase();
  if(covered.has(title)||covered.has(n.url))return false;
  covered.add(title);
  covered.add(n.url);
  return true;
 }).filter((story,index,items)=>items.slice(0,index).filter(item=>item.topic===story.topic).length<2)
  .sort((a,b)=>b.date.localeCompare(a.date));
 return <section className="top-news-section" aria-labelledby="top-news-title"><div className="section-top"><div><span className="eyebrow">News am Morgen</span><h2 id="top-news-title">Top-News.</h2></div><a className="kayak-link" href={portal} target="_blank" rel="noopener noreferrer">News am Morgen öffnen ↗</a></div>

 {loading&&!result&&<p className="loading-panel" role="status">Deine Top-News werden geladen …</p>}{error&&<p className="error" role="alert">{error}</p>}{result?.error&&<p className="event-warning">{result.error}</p>}
 {data&&<><div className="top-news-edition"><strong>Ausgabe vom {dayLabel(data.day)}</strong><span>{data.stories.length} Meldungen</span></div>
 {(old||result?.status==='stale')&&<p className="event-warning">Gespeicherter Stand vom {dayLabel(data.day)}. Diese Meldungen beschreiben den damaligen Informationsstand.</p>}
 {data.status==='partial'&&<p className="event-warning">Einige Quellen waren nicht vollständig verfügbar. Die vorhandenen Meldungen wurden geprüft.</p>}
 {data.status==='unavailable'&&<p className="empty">Für heute liegt noch keine aktuelle, geprüfte Ausgabe vor. Die nächste kompakte Ausgabe erscheint am Morgen.</p>}

 <div className="top-news-grid">{data.stories.map((n,i)=><article className={'top-news-card'+(i===0?' featured':'')} key={n.url+':'+n.date}><div className="top-news-number">{String(i+1).padStart(2,'0')}<span>{dayLabel(n.publicationDate||n.date)}</span></div><h3>{n.title}</h3><p className="top-news-summary">{n.summary}</p>{(n.importance||n.open)&&<div className="top-news-context">{n.importance&&<><h4>Einordnung</h4><p>{n.importance}</p></>}{n.open&&<><h4>Offene Fragen</h4><p>{n.open}</p></>}</div>}<div className="top-news-sources"><span>Quellen</span>{(n.sources.length?n.sources:[{name:'Originalbericht',url:n.url}]).map(s=><a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer">{s.name} ↗</a>)}</div></article>)}</div>
 {data.status!=='unavailable'&&!data.stories.length&&<p className="empty">Keine Meldungen in dieser Ausgabe.</p>}
 <p className="kayak-note">Quellenstand: {new Date(data.checkedAt).toLocaleString('de-DE',{timeZone:'Europe/Berlin',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'})} Uhr · Mit KI aus geprüften Quellen aufbereitet.</p></>}
 {result&&<section className="news-topics" aria-labelledby="topic-news-title">
  <h3 id="topic-news-title">Energie, Umwelt & Elektroautos</h3>
  {topics?.length?<div className="top-news-grid">{topics.map(story=>
   <article className="top-news-card" key={story.url}>
    <div className="top-news-number">{story.topic}<span>{dayLabel(story.date.slice(0,10))}</span></div>
    <h3>{story.title}</h3>
    {story.summary&&<p className="top-news-summary">{story.summary}</p>}
    <div className="top-news-context">
     <h4>Einordnung</h4><p>{story.importance}</p>
     <h4>Offene Fragen</h4><p>{story.open}</p>
    </div>
    <div className="top-news-sources"><a href={story.url} target="_blank" rel="noopener noreferrer">{story.source} ↗</a></div>
   </article>
  )}</div>:<p className="empty">Momentan sind keine aktuellen Themenmeldungen verfügbar.</p>}
 </section>}
 </section>;
}
