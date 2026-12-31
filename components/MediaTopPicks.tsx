'use client';
import {useEffect,useState} from 'react';
import {HideFindButton,useHiddenFinds} from './HiddenFinds';
import {makeFind} from '../lib/hidden-finds';
import {ArrowUpRight,Film,Star,RefreshCw,Bookmark} from 'lucide-react';
import {publicMediaPicks,verifyCinemaPick,verifyStreamingPick,upcomingShows,savedPick,watchedPick,type MediaPickKind,type VerifiedMediaPick} from '../lib/media-picks';
import type {Program} from '../lib/cinema';
import type {StreamingOverview,StreamingProvider} from '../lib/streaming';
import type {CatalogResult} from '../lib/watchlist-catalog';
import type {MediaWatchlist} from './useMediaWatchlist';
import {localDay} from '../lib/personal-leisure';
import type {Episode,GoodbyeOverview} from '../lib/goodbye';
import {newestGoodbyeEpisode,goodbyeFeedConfirmed} from '../lib/goodbye-top-pick';

async function read<T>(path:string,signal:AbortSignal):Promise<T|null>{
 try{const response=await fetch(path,{signal,cache:'no-store'});if(!response.ok)return null;return await response.json() as T;}catch{return null;}
}
const providerLabel={netflix:'Netflix',disney:'Disney+',prime:'Prime Video'};
const dateLabel=new Intl.DateTimeFormat('de-DE',{weekday:'short',day:'2-digit',month:'2-digit',timeZone:'Europe/Berlin'});
const scoreLabel=new Intl.NumberFormat('de-DE',{minimumFractionDigits:1,maximumFractionDigits:1});
function PickCard({item,watchlist,now,rank}:{item:VerifiedMediaPick;watchlist:MediaWatchlist;now:Date;rank:number}){
 const {pick}=item,shows=pick.play_date&&item.shows?upcomingShows(item.shows,pick.play_date,now):[],saved=savedPick(pick,watchlist.entries);
 return <article className="media-pick-card">
  <div className="media-pick-head">
   <div className="media-pick-poster">{item.poster?<img src={item.poster} alt="" loading="lazy"/>:<Film size={32} aria-hidden="true"/>}</div>
   <div className="media-pick-title">
    <span className="media-pick-kicker"><span className="media-pick-rank">{rank}</span>{pick.provider?providerLabel[pick.provider]: 'Augsburger Kino'} · {pick.media_type==='series'?'Serie':'Film'} · {pick.year}</span>
    <h4>{pick.title}</h4>
    <div className="media-pick-rating"><a href={pick.imdb_url} target="_blank" rel="noopener noreferrer"><Star size={15} aria-hidden="true"/> IMDb {scoreLabel.format(item.rating)}/10 <ArrowUpRight size={13} aria-hidden="true"/></a>{saved&&<span><Bookmark size={13} aria-hidden="true"/> Gemerkt</span>}</div>
   </div>
  </div>
  <div className="media-pick-copy"><p><strong>Warum:</strong> {pick.reason}</p>{pick.caveat&&<p className="media-pick-caveat"><strong>Vorbehalt:</strong> {pick.caveat}</p>}</div>
  {pick.play_date&&shows.length>0&&<div className="media-pick-shows"><strong>{dateLabel.format(new Date(pick.play_date+'T12:00:00Z'))}</strong><span>{shows.slice(0,3).map(s=>s.cinema+' '+s.time).join(' · ')}{shows.length>3?' · weitere Spielzeiten':''}</span></div>}
  <div className="media-pick-actions"><a className="media-pick-primary" href={item.href} target="_blank" rel="noopener noreferrer">{pick.provider?'Bei '+providerLabel[pick.provider]+' im Abo':'Zum Film & Programm'} <ArrowUpRight size={14} aria-hidden="true"/></a><div className="media-pick-sources"><a href={pick.description_url} target="_blank" rel="noopener noreferrer">Beschreibung ↗</a><a href={pick.review_url} target="_blank" rel="noopener noreferrer">Kritik: {pick.review_label} ↗</a></div><HideFindButton find={makeFind(pick.kind,pick.media_id,pick.title)}/></div>
 </article>;
}
export function GoodbyePickCard({episode}:{episode:Episode}){
 return <article className="media-pick-card goodbye-top-pick">
  <div className="media-pick-head">
   <div className="media-pick-poster"><Film size={32} aria-hidden="true"/></div>
   <div className="media-pick-title">
    <span className="media-pick-kicker"><span className="media-pick-rank">1</span>RTL+ · Neue Folge</span>
    <h4>Goodbye Deutschland</h4>
    <span className="goodbye-badge is-new">Neu bei RTL+</span>
   </div>
  </div>
  <div className="media-pick-copy"><p><strong>{episode.title}</strong></p><p>Folge {episode.number} · {episode.streamDate?'Verfügbar seit ':''}{dateLabel.format(new Date((episode.streamDate??episode.listedAt)+'T12:00:00Z'))}</p></div>
  <div className="media-pick-shows">{episode.streamDate?'Streamingdatum von RTL bestätigt.':'Neu laut Datumsabgleich auf RTL+.'}</div>
  <div className="media-pick-actions"><a className="media-pick-primary" href={episode.streamUrl??episode.url} target="_blank" rel="noopener noreferrer">Auf RTL+ ansehen <ArrowUpRight size={14} aria-hidden="true"/></a><HideFindButton find={makeFind('goodbye',episode.id,episode.title)}/></div>
 </article>;
}
export default function MediaTopPicks({kind,refreshVersion,watchlist}:{kind:MediaPickKind;refreshVersion:number;watchlist:MediaWatchlist}){
 const hidden=useHiddenFinds();
 const [goodbyeFeed,setGoodbyeFeed]=useState<GoodbyeOverview|null>(null),[goodbyeLoading,setGoodbyeLoading]=useState(false);
 const [items,setItems]=useState<VerifiedMediaPick[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState(false),[unconfirmed,setUnconfirmed]=useState(false),[now,setNow]=useState(()=>new Date());
 useEffect(()=>{
  let active=true;let round=0;let controller:AbortController|null=null;
  async function refresh(){
   controller?.abort();controller=new AbortController();const signal=controller.signal,run=++round,current=new Date();
   const isCurrent=()=>active&&!signal.aborted&&round===run;
   setNow(current);setLoading(true);setError(false);setUnconfirmed(false);setItems([]);
   if(kind==='streaming'){
    setGoodbyeLoading(true);setGoodbyeFeed(null);
    void read<GoodbyeOverview>('/api/streaming/goodbye',signal).then(feed=>{if(isCurrent()){setNow(new Date());setGoodbyeFeed(feed);setGoodbyeLoading(false);}});
   }else{setGoodbyeFeed(null);setGoodbyeLoading(false);}
   const payload=await read<{items:unknown}>('/api/media/recommendations?kind='+kind,signal);
   const picks=publicMediaPicks(payload?.items,kind);
   if(!isCurrent())return;
   if(!picks){setError(true);setLoading(false);return;}
   if(!picks.length){setLoading(false);return;}
   const verified:VerifiedMediaPick[]=[];
   if(kind==='cinema'){
    const dates=[...new Set(picks.flatMap(p=>p.play_date?[p.play_date]:[]))];
    const programs=new Map<string,Program|null>(await Promise.all(dates.map(async d=>[d,await read<Program>('/api/cinema?date='+encodeURIComponent(d),signal)] as const)));
    for(const pick of picks){const item=verifyCinemaPick(pick,programs.get(pick.play_date||'')??null,current);if(item)verified.push(item);}
   }else{
    const providers=[...new Set(picks.flatMap(p=>p.provider?[p.provider]:[]))];
    const feeds=new Map<StreamingProvider,StreamingOverview|null>(await Promise.all(providers.map(async p=>[p,await read<StreamingOverview>('/api/streaming?provider='+p,signal)] as const)));
    const catalogs=await Promise.all(picks.map(p=>read<CatalogResult>('/api/watchlist/details?id='+encodeURIComponent(p.media_id),signal)));
    picks.forEach((pick,i)=>{const item=verifyStreamingPick(pick,pick.provider?feeds.get(pick.provider)??null:null,catalogs[i],current);if(item)verified.push(item);});
   }
   if(isCurrent()){setItems(verified);setUnconfirmed(verified.length<picks.length);setLoading(false);}
  }
  void refresh();
  const timer=setInterval(()=>{if(!document.hidden)void refresh();},15*60000),clock=setInterval(()=>setNow(new Date()),60000);
  const focus=()=>{if(!document.hidden)void refresh();};window.addEventListener('focus',focus);
  return()=>{active=false;controller?.abort();clearInterval(timer);clearInterval(clock);window.removeEventListener('focus',focus);};
 },[kind,refreshVersion]);
 const latestGoodbye=kind==='streaming'?newestGoodbyeEpisode(goodbyeFeed,now):null;
 const goodbye=latestGoodbye&&hidden.visible('goodbye',latestGoodbye.id)?latestGoodbye:null;
 const visible=items.filter(item=>hidden.visible(item.pick.kind,item.pick.media_id)&&item.pick.valid_until>=localDay(now)&&!watchedPick(item.pick,watchlist.entries)&&(kind==='streaming'||!!item.pick.play_date&&!!item.shows&&upcomingShows(item.shows,item.pick.play_date,now).length>0)).slice(0,goodbye?2:3);
 const total=visible.length+(goodbye?1:0);
 return <section className="media-picks" aria-labelledby={'top-picks-'+kind}>
  <div className="media-picks-heading"><div><span className="eyebrow">Persönlich recherchiert</span><h3 id={'top-picks-'+kind}>Top 3 für dich</h3><p>{kind==='cinema'?'Kino in Augsburg · aktuelle Vorstellungen, unabhängig von deiner Listen-Auswahl':'Netflix, Disney+ & Prime Video · Filme und Serien'} · IMDb ab 7,8{kind==='streaming'?' · neue Goodbye-Deutschland-Folge hat Vorrang (RTL+)':''}</p></div><Star size={26} aria-hidden="true"/></div>
  {total>0&&<div className="media-picks-grid">{goodbye&&<GoodbyePickCard episode={goodbye}/>}{
   visible.map((item,index)=><PickCard key={item.pick.kind+item.pick.position+item.pick.media_id} item={item} watchlist={watchlist} now={now} rank={index+(goodbye?2:1)}/>)
  }</div>}
  {hidden.items===null?null:loading?<p className="media-picks-status" role="status"><RefreshCw className="spin" size={16}/> Empfehlungen und Verfügbarkeit werden geprüft …</p>:error?<p className="media-picks-status" role="alert">Die persönlichen Film- und Serienempfehlungen sind gerade nicht erreichbar.</p>:total>0?((total<3||unconfirmed)&&<p className="media-picks-status">Nur geprüfte, aktuell verfügbare Titel; fehlende Plätze werden nicht aufgefüllt.</p>):<p className="media-picks-status">{unconfirmed?'Aktuell konnte keine Empfehlung mit bestätigter Verfügbarkeit angezeigt werden.':'Noch keine inhaltlich geprüften, aktuell verfügbaren Titel mit belegtem IMDb ≥ 7,8.'}</p>}
  {kind==='streaming'&&(goodbyeLoading?<p className="media-picks-status" role="status">Neue RTL+-Folgen werden geprüft …</p>:!goodbyeFeedConfirmed(goodbyeFeed,now)?<p className="media-picks-status">Goodbye Deutschland: neue Folgen aktuell nicht sicher prüfbar.</p>:null)}
 </section>;
}
