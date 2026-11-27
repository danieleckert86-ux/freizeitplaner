'use client';
import {useState} from 'react';
import {Play} from 'lucide-react';
import type {Lesson} from '../lib/kayak-learning';
import {lessonMedia,mediaLabel} from '../lib/kayak-lesson-media';

export default function KayakLessonContent({lesson}:{lesson:Lesson}){
 const [loaded,setLoaded]=useState(false);
 const media=lessonMedia[lesson.id];
 if(media.kind==='missing')return <p className="lesson-missing" role="status"><strong>Lehrquelle fehlt.</strong> {media.note}</p>;
 const steps=media.steps||lesson.steps;
 return <div className="lesson-simple">
  {media.kind==='video'?<>
   <div className="lesson-player">{loaded?<iframe title={media.author+': '+media.title} src={`https://www.youtube-nocookie.com/embed/${media.videoId}?rel=0&playsinline=1`} allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/>:<button className="lesson-load" onClick={()=>setLoaded(true)}><Play size={30} aria-hidden="true"/><strong>Erklärvideo laden</strong><span>{media.title}</span><small>{media.author} · {media.language||'Englisch'}</small><small>Verbindet erst beim Laden mit YouTube</small></button>}</div>
   <p className="lesson-credit"><a href={`https://www.youtube.com/watch?v=${media.videoId}`} target="_blank" rel="noopener noreferrer">Video auf YouTube öffnen ↗</a><span> · </span><a href={media.url} target="_blank" rel="noopener noreferrer">{media.author} · Originalquelle ↗</a></p>
  </>:<a className="lesson-guide" href={media.url} target="_blank" rel="noopener noreferrer"><strong>{mediaLabel(media.kind)} im Original öffnen ↗</strong><span>{media.title}</span><small>{media.author}</small></a>}
  {media.note&&<p className="lesson-source-note">{media.note}</p>}
  <section><h4>Schritt für Schritt</h4><ol>{lesson.safety&&<li>{lesson.safety}</li>}{steps.map((step,i)=><li key={i}>{step}</li>)}</ol></section>
  <section className="lesson-errors"><h4>Häufige Fehler</h4><ul>{(media.errors||lesson.errors.split(';').map(x=>x.trim())).map((error,i)=><li key={i}>{error}</li>)}</ul></section>
 </div>;
}
