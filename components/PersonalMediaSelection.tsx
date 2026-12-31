'use client';
import {useEffect,useState,useRef} from 'react';
import {ArrowUpRight,Film,Star,RefreshCw,Check,Search} from 'lucide-react';
import {HideFindButton,useHiddenFinds} from './HiddenFinds';
import {makeFind} from '../lib/hidden-finds';
import {publicSelectionPicks,verifyCinemaPick,verifyCatalogPick,upcomingShows,watchedPick,pickImdbId,newInSubscription,mediaMoods,type MediaPickKind,type MediaMood,type VerifiedSelectionPick} from '../lib/media-picks';
import {parseFeedback,feedbackLabels,feedbackRatings,type MediaFeedback,type FeedbackRating,type FeedbackAction} from '../lib/media-feedback';
import {mediaRating,cinemaTrailer,type WatchlistEntry,type MediaTrailer} from '../lib/media-watchlist';
import type {Program,FilmDetails} from '../lib/cinema';
import type {CatalogResult} from '../lib/watchlist-catalog';
import type {MediaWatchlist} from './useMediaWatchlist';
import {localDay} from '../lib/personal-leisure';
import type {GoodbyeOverview} from '../lib/goodbye';
import {newestGoodbyeEpisode,goodbyeFeedConfirmed} from '../lib/goodbye-top-pick';
import {GoodbyePickCard} from './MediaTopPicks';
import MediaBookmarkButton from './MediaBookmarkButton';
import MediaTrailerButton from './MediaTrailerButton';

const labels={netflix:'Netflix',disney:'Disney+',prime:'Prime Video'};
const dateLabel=new Intl.DateTimeFormat('de-DE',{weekday:'short',day:'2-digit',month:'2-digit',timeZone:'Europe/Berlin'});
const scoreLabel=new Intl.NumberFormat('de-DE',{minimumFractionDigits:1,maximumFractionDigits:1});
async function read<T>(path:string,signal:AbortSignal):Promise<T|null>{try{const r=await fetch(path,{signal,cache:'no-store'});return r.ok?await r.json() as T:null;}catch{return null;}}
const moodLabel=(text:string)=>text.charAt(0).toUpperCase()+text.slice(1);
function LazyTrailer({item}:{item:VerifiedSelectionPick}){
 const [trailer,setTrailer]=useState<MediaTrailer|undefined>(),[opened,setOpened]=useState(false),[loading,setLoading]=useState(false);
 const {pick}=item;
 async function load(){setLoading(true);const c=new AbortController();
  if(pick.kind==='streaming'){
   const data=await read<CatalogResult>('/api/watchlist/details?id='+encodeURIComponent(pick.media_id)+'&trailer=1',c.signal);
   setTrailer(data?.trailer);
  }else{
   const data=await read<FilmDetails>('/api/cinema/film?id='+encodeURIComponent(pick.media_id)+'&date='+pick.play_date,c.signal);
   setTrailer(cinemaTrailer(data?.trailer));
  }
  setOpened(true);setLoading(false);
 }
 return opened?<MediaTrailerButton title={pick.title} poster={item.poster} year={pick.year} trailer={trailer}/>:<button className="media-bookmark" type="button" disabled={loading} onClick={()=>void load()}>{loading?'Trailer wird gesucht …':'Trailer'}</button>;
}
function RatingButtons({onRate,pending}:{onRate:(r:FeedbackRating|null)=>void;pending:boolean}){
 return <div className="personal-rating-buttons">{feedbackRatings.map(r=><button type="button" key={r} disabled={pending} onClick={()=>onRate(r)}>{feedbackLabels[r]}</button>)}<button type="button" disabled={pending} onClick={()=>onRate(null)}>Ohne Bewertung</button></div>;
}
function Card({item,watchlist,now,onRate,pending}:{item:VerifiedSelectionPick;watchlist:MediaWatchlist;now:Date;onRate:(r:FeedbackRating|null)=>void;pending:boolean}){
 const {pick}=item,[rate,setRate]=useState(false),shows=pick.play_date&&item.shows?upcomingShows(item.shows,pick.play_date,now):[];
 const metadata={id:pick.media_id,title:pick.title,year:pick.year,url:item.href,poster:item.poster,rating:mediaRating(item.rating,'IMDb',pick.imdb_url)};
 const bookmark:WatchlistEntry=pick.kind==='cinema'?{...metadata,key:'cinema:'+pick.media_id,source:'cinema',type:'movie'}:{...metadata,key:'streaming:'+pick.provider+':'+pick.media_type+':'+pick.media_id,source:'streaming',type:pick.media_type,provider:pick.provider!};
 return <article className="media-pick-card personal-media-card">
  <div className="media-pick-head"><div className="media-pick-poster">{item.poster?<img src={item.poster} alt="" loading="lazy"/>:<Film size={32} aria-hidden="true"/>}</div><div className="media-pick-title">
   <span className="media-pick-kicker">{pick.provider?labels[pick.provider]:'Kino Augsburg'} · {pick.media_type==='series'?'Serie':'Film'} · {pick.year}</span>
   <h4>{pick.title}</h4><div className="media-pick-rating"><a href={pick.imdb_url} target="_blank" rel="noopener noreferrer"><Star size={15}/> IMDb {scoreLabel.format(item.rating)}/10 <ArrowUpRight size={13}/></a><span>{moodLabel(pick.mood)}</span>{newInSubscription(pick,now)&&<span className="goodbye-badge is-new">Neu im Abo</span>}</div>
  </div></div>
  <div className="media-pick-copy"><p>{pick.reason}</p>{pick.caveat&&<p className="media-pick-caveat">{pick.caveat}</p>}</div>
  {pick.play_date&&shows.length>0&&<div className="media-pick-shows"><strong>{dateLabel.format(new Date(pick.play_date+'T12:00:00Z'))}</strong><span>{shows.slice(0,5).map(s=>s.cinema+' '+s.time).join(' · ')}</span></div>}
  <div className="media-pick-actions">
   <a className="media-pick-primary" href={item.href} target="_blank" rel="noopener noreferrer">{pick.provider?'Bei '+labels[pick.provider]+' ansehen':'Zum Film & Programm'}<ArrowUpRight size={14}/></a>
   <div className="personal-media-controls"><LazyTrailer item={item}/><MediaBookmarkButton entry={bookmark} watchlist={watchlist}/><button type="button" className="media-bookmark" aria-expanded={rate} onClick={()=>setRate(!rate)}><Check size={16}/> Gesehen</button><HideFindButton find={makeFind(pick.kind,pick.media_id,pick.title)}/></div>
   {rate&&<div><p className="cinema-note">Wie hat dir der Titel gefallen?</p><RatingButtons pending={pending} onRate={onRate}/></div>}
   <div className="media-pick-sources"><a href={pick.description_url} target="_blank" rel="noopener noreferrer">Beschreibung ↗</a><a href={pick.review_url} target="_blank" rel="noopener noreferrer">{pick.review_label} ↗</a></div>
  </div>
 </article>;
}
export default function PersonalMediaSelection({kind,refreshVersion,watchlist,mediaType='movie'}:{kind:MediaPickKind;refreshVersion:number;watchlist:MediaWatchlist;mediaType?:'movie'|'series'}){
 const hidden=useHiddenFinds();
 const [items,setItems]=useState<VerifiedSelectionPick[]>([]),[feedback,setFeedback]=useState<MediaFeedback[]|null>(null),[pending,setPending]=useState(false),[feedbackError,setFeedbackError]=useState('');
 const [loading,setLoading]=useState(true),[error,setError]=useState(false),[unconfirmed,setUnconfirmed]=useState(0),[now,setNow]=useState(()=>new Date());
 const [mood,setMood]=useState<MediaMood|'all'>('all'),[provider,setProvider]=useState<'all'|'netflix'|'disney'|'prime'>('all'),[search,setSearch]=useState('');
 const [goodbyeFeed,setGoodbyeFeed]=useState<GoodbyeOverview|null>(null),[goodbyeLoading,setGoodbyeLoading]=useState(false);
 const feedbackSequence=useRef(0),busy=useRef(false);
 useEffect(()=>{
  let active=true,controller:AbortController|null=null,round=0;
  async function refresh(){
   controller?.abort();controller=new AbortController();const signal=controller.signal,current=new Date(),run=++round;
   const alive=()=>active&&!signal.aborted&&round===run;
   setLoading(true);setError(false);setNow(current);
   if(kind==='streaming'){setGoodbyeLoading(true);void read<GoodbyeOverview>('/api/streaming/goodbye',signal).then(f=>{if(alive()){setGoodbyeFeed(f);setGoodbyeLoading(false);}});}
   if(!busy.current){const n=++feedbackSequence.current;void read<{items:unknown}>('/api/media/feedback',signal).then(f=>{if(alive()&&n===feedbackSequence.current){const parsed=parseFeedback(f?.items);if(parsed){setFeedback(parsed);setFeedbackError('');}else setFeedbackError('Bewertungen konnten nicht geladen werden.');}});}
   const data=await read<{items:unknown}>('/api/media/selection?kind='+kind,signal),picks=publicSelectionPicks(data?.items,kind);
   if(!alive())return;
   if(!picks){setError(true);setItems([]);setLoading(false);return;}
   const selected=picks.filter(p=>kind==='cinema'||p.media_type===mediaType);
   const verified:VerifiedSelectionPick[]=[];
   if(kind==='cinema'){
    const days=[...new Set(selected.flatMap(p=>p.play_date?[p.play_date]:[]))];
    const programs=new Map(await Promise.all(days.map(async day=>[day,await read<Program>('/api/cinema?date='+day,signal)] as const)));
    for(const p of selected){const item=verifyCinemaPick(p,programs.get(p.play_date??'')??null,new Date());if(item)verified.push({...item,pick:p});}
   }else{
    // Bounded requests; render each confirmed batch without waiting for the entire catalogue.
    for(let i=0;i<selected.length;i+=4){
     const rows=await Promise.all(selected.slice(i,i+4).map(async p=>verifyCatalogPick(p,await read<CatalogResult>('/api/watchlist/details?id='+encodeURIComponent(p.media_id),signal),new Date())));
     if(!alive())return;
     verified.push(...rows.filter((x):x is VerifiedSelectionPick=>x!==null));setItems([...verified]);
    }
   }
   if(alive()){setItems(verified);setUnconfirmed(selected.length-verified.length);setLoading(false);}
  }
  setItems([]);setUnconfirmed(0);void refresh();
  const interval=setInterval(()=>{if(!document.hidden)void refresh();},15*60000),clock=setInterval(()=>setNow(new Date()),60000);
  const focus=()=>{if(!document.hidden)void refresh();};window.addEventListener('focus',focus);
  return()=>{active=false;controller?.abort();clearInterval(interval);clearInterval(clock);window.removeEventListener('focus',focus);};
 },[kind,refreshVersion,mediaType]);
 async function save(action:FeedbackAction){
  if(busy.current||feedback===null)return;
  busy.current=true;feedbackSequence.current++;setPending(true);setFeedbackError('');
  try{const r=await fetch('/api/media/feedback',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(action)});
   if(!r.ok)throw Error();const v=await r.json(),rows=parseFeedback([v.item]);if(!rows)throw Error();
   setFeedback(prev=>[rows[0],...(prev??[]).filter(f=>f.imdb_id!==rows[0].imdb_id)]);
  }catch{setFeedbackError('Bewertung konnte nicht gespeichert werden. Bitte erneut versuchen.');}
  finally{busy.current=false;setPending(false);}
 }
 const seen=new Set(feedback?.filter(f=>f.watched).map(f=>f.imdb_id));
 const all=items.filter(({pick,shows})=>hidden.visible(kind,pick.media_id)&&feedback!==null&&!seen.has(pickImdbId(pick))&&!watchedPick(pick,watchlist.entries)&&pick.valid_until>=localDay(now)&&(kind==='cinema'?!!pick.play_date&&!!shows&&upcomingShows(shows,pick.play_date,now).length>0:pick.media_type===mediaType));
 const visible=all.filter(({pick})=>(mood==='all'||pick.mood===mood)&&(kind==='cinema'||provider==='all'||pick.provider===provider)&&pick.title.toLocaleLowerCase('de-DE').includes(search.toLocaleLowerCase('de-DE')));
 const latest=kind==='streaming'?newestGoodbyeEpisode(goodbyeFeed,now):null;
 const goodbye=latest&&hidden.visible('goodbye',latest.id)?latest:null;
 const feedbackItems=(feedback??[]).filter(f=>f.watched);
 return <section className="media-picks personal-media-selection" aria-label="Persönliche Auswahl">
  <div className="media-picks-heading"><div><span className="eyebrow">Persönlich ausgewählt</span><h3>{kind==='cinema'?'Kino für dich':mediaType==='movie'?'Filme für dich':'Serien für dich'}</h3><p>{kind==='cinema'?'Aktuelle Spielzeiten in Augsburg':'Neue und ältere Titel, aktuell in deinen Abos'}. Nur geprüfte Empfehlungen.</p></div><Star size={26}/></div>
  {goodbye&&<div className="media-picks-grid personal-goodbye-feature"><GoodbyePickCard episode={goodbye}/></div>}
  {kind==='streaming'&&goodbyeLoading&&<p className="media-picks-status">Neue RTL+-Folgen werden geprüft …</p>}
  {kind==='streaming'&&!goodbyeLoading&&!goodbyeFeedConfirmed(goodbyeFeed,now)&&<p className="media-picks-status">Goodbye Deutschland: neue Folgen aktuell nicht sicher prüfbar.</p>}
  <div className="personal-media-filters">
   <label>Stimmung<select value={mood} onChange={e=>setMood(e.target.value as MediaMood|'all')}><option value="all">Alle Stimmungen</option>{mediaMoods.map(m=><option key={m} value={m}>{moodLabel(m)}</option>)}</select></label>
   {kind==='streaming'&&<label>Anbieter<select value={provider} onChange={e=>setProvider(e.target.value as typeof provider)}><option value="all">Alle Anbieter</option>{Object.entries(labels).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>}
   <label className="personal-media-search">Titel suchen <span><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Titel …"/></span></label>
  </div>
  {feedbackError&&<p role="alert" className="error">{feedbackError}</p>}
  {loading&&<p role="status" className="media-picks-status"><RefreshCw className="spin" size={16}/> Verfügbarkeit wird geprüft …</p>}
  {error&&<p role="alert" className="media-picks-status">Die persönliche Auswahl ist vorübergehend nicht erreichbar.</p>}
  {visible.length>0&&<><p className="cinema-note">{visible.length} passende Titel</p><div className="media-picks-grid">{visible.map((item)=><Card key={item.pick.media_id} item={item} watchlist={watchlist} now={now} pending={pending} onRate={rating=>void save({imdbId:pickImdbId(item.pick),action:'watched',rating})}/>)}</div></>}
  {!loading&&!error&&feedback!==null&&hidden.items!==null&&visible.length===0&&<p className="media-picks-status">{all.length?'Keine Titel für diese Filter.':'Aktuell keine weiteren bestätigten Empfehlungen.'}</p>}
  {!loading&&unconfirmed>0&&<p className="media-picks-status">{unconfirmed} Titel aktuell nicht sicher verfügbar; sie werden bei bestätigter Verfügbarkeit wieder angezeigt.</p>}
  <details className="personal-media-history"><summary>Gesehene und bewertete Titel ({feedbackItems.length})</summary>{feedback===null?<p className="cinema-note">Bewertungen werden geladen …</p>:feedbackItems.length?feedbackItems.map(f=><div key={f.imdb_id} className="personal-history-row"><div><strong>{f.title} ({f.year})</strong><p>{f.rating?feedbackLabels[f.rating]:'Gesehen ohne Bewertung'}</p></div><RatingButtons pending={pending} onRate={rating=>void save({imdbId:f.imdb_id,action:'watched',rating})}/><button className="media-bookmark" disabled={pending} onClick={()=>void save({imdbId:f.imdb_id,action:'restore',rating:null})}>Wieder anzeigen</button></div>):<p className="cinema-note">Noch keine Titel als gesehen markiert.</p>}</details>
 </section>;
}
