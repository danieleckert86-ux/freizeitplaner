'use client';
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,ArrowRight,Check,CheckCircle2,Search} from 'lucide-react';
import {filterLessons,learningGroups,lessons,type LearnGroup,type Lesson} from '../lib/kayak-learning';
import KayakLessonContent from './KayakLessonContent';
import {lessonMedia,mediaLabel} from '../lib/kayak-lesson-media';
function TechniquePreview({id,title}:{id:string;title:string}){
 const media=lessonMedia[id];
 const [failed,setFailed]=useState(false);
 return media.videoId&&!failed?<div className="lesson-card-photo"><img src={`https://i.ytimg.com/vi/${media.videoId}/hqdefault.jpg`} alt={`Videovorschau: ${title} · ${media.author}`} width={480} height={360} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={()=>setFailed(true)}/><span className="lesson-photo-label">▶ Lehrvideo</span></div>:<div className={'lesson-media-card '+media.kind}><span aria-hidden="true">{media.kind==='missing'?'!':'↗'}</span><strong>{mediaLabel(media.kind)}</strong><small>{media.kind==='video'?'Vorschaubild nicht verfügbar':media.author||'Noch keine passende Lehrquelle'}</small></div>;
}
const STORAGE='freizeitblick.kayak.practised.v1';
export default function KayakLearning(){
 const [group,setGroup]=useState<LearnGroup>('strokes'),[query,setQuery]=useState(''),[level,setLevel]=useState('all'),[only,setOnly]=useState(false),[practised,setPractised]=useState<string[]>([]),[storageReady,setStorageReady]=useState(false),[storageError,setStorageError]=useState(false),[selected,setSelected]=useState<Lesson|null>(null);
 const heading=useRef<HTMLHeadingElement>(null),lastCard=useRef<HTMLButtonElement|null>(null);
 useEffect(()=>{try{const saved=JSON.parse(localStorage.getItem(STORAGE)||'[]');if(Array.isArray(saved))setPractised(saved.filter((id:unknown)=>typeof id==='string'&&lessons.some(l=>l.id===id)));}catch{setStorageError(true);}setStorageReady(true);},[]);
 function toggle(id:string){const next=practised.includes(id)?practised.filter(x=>x!==id):[...practised,id];setPractised(next);try{localStorage.setItem(STORAGE,JSON.stringify(next));setStorageError(false);}catch{setStorageError(true);}}
 function open(lesson:Lesson,card?:HTMLButtonElement){if(card)lastCard.current=card;setSelected(lesson);requestAnimationFrame(()=>{heading.current?.focus();heading.current?.closest('article')?.scrollIntoView({block:'start',behavior:'smooth'});});}
 function close(){setSelected(null);requestAnimationFrame(()=>lastCard.current?.focus());}
 const list=filterLessons(group,query,level,only,practised),currentGroup=learningGroups.find(g=>g.id===group)!;
 return <section className="kayak-learning" aria-label="Kajak lernen">
 {!selected&&<header className="learn-compact-heading"><h2 id="learn-title">Kajak lernen</h2><span><CheckCircle2 size={16}/>{practised.length} / {lessons.length} geübt</span></header>}
 {selected?<article className="learn-detail">
 <button className="learn-back" onClick={close}><ArrowLeft size={16}/>Zur Übersicht</button>
 <div className="learn-detail-heading"><div><span className="learn-level">Übungsniveau WW {['','I','II','III','IV'][selected.level]}</span><h3 ref={heading} tabIndex={-1}>{selected.title}</h3><p>{selected.alias}{selected.discipline==='freestyle'?' · Freestyle, keine Gewässereinstufung':''}</p></div><button className={'learn-practised '+(practised.includes(selected.id)?'checked':'')} disabled={!storageReady} aria-pressed={practised.includes(selected.id)} onClick={()=>toggle(selected.id)}><Check size={17}/>{practised.includes(selected.id)?'Bereits geübt':'Als geübt markieren'}</button></div>
 <KayakLessonContent key={selected.id} lesson={selected}/>
 </article>:<>
 <div className="learn-group-tabs" role="group" aria-label="Lernthemen">{learningGroups.map((g,i)=><button key={g.id} aria-pressed={group===g.id} onClick={()=>{setGroup(g.id);setQuery('');setLevel('all');}}><span>0{i+1}</span><strong>{g.title}</strong><small>{lessons.filter(l=>l.group===g.id).length} Techniken</small></button>)}</div>
 <div className="learn-list-heading"><div><h3>{currentGroup.title}</h3></div><span>{list.length} Treffer</span></div>
 <div className="learn-filters"><label className="learn-search"><Search size={17}/><input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Technik oder Begriff suchen" aria-label="Lerninhalte durchsuchen"/></label><label className="learn-level-filter"><span className="sr-only">Übungsniveau</span><select value={level} onChange={e=>setLevel(e.target.value)}><option value="all">Alle Übungsniveaus</option><option value="1">WW I · Grundlagen</option><option value="2">WW II · Verbinden</option><option value="3">WW III · Mit Anleitung</option><option value="4">WW IV · Fortgeschritten</option></select></label><button className="learn-only" aria-pressed={only} onClick={()=>setOnly(v=>!v)}><Check size={16}/>Nur geübte</button></div>
 <div className="learn-card-grid">{list.map((l,i)=><button className="learn-card" key={l.id} onClick={e=>open(l,e.currentTarget)}><div className="learn-card-art"><TechniquePreview id={l.id} title={l.title}/><span className="learn-card-number">{String(i+1).padStart(2,'0')}</span>{practised.includes(l.id)&&<span className="learn-card-done"><Check size={14}/>Geübt</span>}</div><div className="learn-card-copy"><span className="learn-level">WW {['','I','II','III','IV'][l.level]}{l.discipline==='freestyle'?' · Freestyle':l.level>=3?' · Anleitung':''}</span><h4>{l.title}</h4><p>{l.intro}</p><span className="learn-card-open">Technik entdecken<ArrowRight size={16}/></span></div></button>)}</div>
 {!list.length&&<p className="learn-empty">Keine passende Technik. Ändere den Suchbegriff oder die Filter.</p>}

 </>}
 {storageError&&<p className="learn-storage-note" role="status">Dein Browser erlaubt gerade kein dauerhaftes Speichern. Markierungen gelten für diese Sitzung.</p>}
 </section>;
}
