'use client';
import {useEffect,useRef,useState} from 'react';
import {House,Eye,EyeOff,RotateCcw,X} from 'lucide-react';
import RadarSources from './RadarSources';
import type {VisibleHousingLocation} from '../lib/housing-location';
import type {HiddenHousing,HousingAction} from '../lib/housing-visibility';
import styles from './ImmobilienSection.module.css';
type Item={location:VisibleHousingLocation;listing_status:string;listing_availability:string;id:string;category:string;title:string;district:string|null;address:string|null;price_eur:string|null;living_m2:string|null;plot_m2:string|null;garden_m2:string|null;garden_private:string|null;rooms:string|null;notes:string|null;first_seen:string;last_checked:string|null;url:string;image_url:string|null;source:string|null};
const labels:Record<string,string>={house:'Häuser',apartment:'Wohnungen',land:'Grundstücke'};
const lageLabel:Record<VisibleHousingLocation,string>={A:'Besonders bevorzugt',B:'Bevorzugt',C:'Nachrangig',open:'Lage noch offen'};
function LageBadge({location:l}:{location:VisibleHousingLocation}){return <span title={lageLabel[l]} style={{fontWeight:700,fontSize:12,borderRadius:6,padding:'3px 7px',background:l==='A'?'#dcefe1':l==='B'?'#e1ebf8':'#f4e8d2',color:'#263b30'}}>{l==='open'?lageLabel[l]:l+'-Lage · '+lageLabel[l]}</span>;}
function safeUrl(s:string|null){try{const u=new URL(s||'');return u.protocol==='https:'||u.protocol==='http:'?u.href:null;}catch{return null;}}
function num(s:string|null){return s===null||s===''?'–':Number(s).toLocaleString('de-DE',{maximumFractionDigits:2});}
function Preview({url}:{url:string|null}){const [failed,setFailed]=useState(false);const src=safeUrl(url);return <div style={{aspectRatio:'16/9',background:'#e7ece9',display:'grid',placeItems:'center',overflow:'hidden'}}>{src&&!failed?<img src={src} alt="Vorschau der Immobilie" loading="lazy" referrerPolicy="no-referrer" onError={()=>setFailed(true)} style={{width:'100%',height:'100%',objectFit:'cover'}}/>:<div style={{display:'grid',justifyItems:'center',gap:6,color:'#52635b'}}><House size={32}/><small>Kein Vorschaubild verfügbar</small></div>}</div>}
type View='visible'|'hidden';
type Result={id:string;title:string};
type Undo=Result & {error?:string};

export default function ImmobilienSection({refreshVersion,onCountChange}:{refreshVersion:number;onCountChange?:(count:number|null)=>void}){
 const [items,setItems]=useState<Item[]>([]);
 const [countKnown,setCountKnown]=useState(false);
 useEffect(()=>{onCountChange?.(countKnown?items.length:null);},[countKnown,items,onCountChange]);
 const [hidden,setHidden]=useState<HiddenHousing[]>([]);
 const [view,setView]=useState<View>('visible');
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState('');
 const [category,setCategory]=useState('all');
 const [location,setLocation]=useState('all');
 const [revision,setRevision]=useState(0);
 const [pending,setPending]=useState<{id:string;action:HousingAction}|null>(null);
 const [mutationError,setMutationError]=useState('');
 const [notice,setNotice]=useState('');
 const [undo,setUndo]=useState<Undo|null>(null);
 const mutationInFlight=useRef(false);
 const requestVersion=useRef(0);

 useEffect(()=>{
  const controller=new AbortController();
  const requestId=++requestVersion.current;
  const isCurrent=()=>!controller.signal.aborted&&requestVersion.current===requestId;
  setLoading(true);setError('');
  fetch(view==='hidden'?'/api/immobilien?ausgeblendet=1':'/api/immobilien',{cache:'no-store',signal:controller.signal})
   .then(async r=>{if(!r.ok)throw Error();const data=await r.json();if(!Array.isArray(data.items))throw Error();
    if(isCurrent()){
     if(view==='hidden')setHidden(data.items);
     else {setItems(data.items);setCountKnown(true);}
    }
   }).catch(()=>{if(isCurrent()&&view==='visible')setCountKnown(false);if(isCurrent())setError(view==='hidden'?'Ausgeblendete Immobilien konnten nicht geladen werden.':'Wohnradar ist gerade nicht erreichbar. Bitte erneut aktualisieren.');})
   .finally(()=>{if(isCurrent())setLoading(false);});
  // The main counter always reflects eligible, non-hidden properties, even in the hidden view.
  if(view==='hidden')fetch('/api/immobilien',{cache:'no-store',signal:controller.signal})
   .then(async r=>{if(!r.ok)throw Error();const data=await r.json();if(!Array.isArray(data.items))throw Error();
    if(isCurrent()){setItems(data.items);setCountKnown(true);}
   }).catch(()=>{if(isCurrent())setCountKnown(false);});
  return()=>controller.abort();
 },[view,refreshVersion,revision]);

 function changeView(next:View){
  if(view===next)return;
  requestVersion.current++;
  setLoading(true);setError('');setMutationError('');setNotice('');
  setView(next);
 }

 async function updateVisibility(item:Result,action:HousingAction,fromUndo=false){
  if(mutationInFlight.current)return;
  if(action==='hide'&&!window.confirm('Diese Immobilie ausblenden?'))return;
  mutationInFlight.current=true;
  setPending({id:item.id,action});setMutationError('');setNotice('');
  if(fromUndo)setUndo(old=>old&&{...old,error:undefined});
  try{
   const r=await fetch('/api/immobilien',{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:item.id,action}),
   });
   if(!r.ok)throw Error();
   requestVersion.current++;
   if(action==='hide'){
    setItems(old=>old.filter(i=>i.id!==item.id));
    setUndo(item);
   }else{
    setHidden(old=>old.filter(i=>i.id!==item.id));
    setUndo(old=>old?.id===item.id?null:old);
    setNotice('Ausblendung aufgehoben. Das Objekt erscheint in den Treffern, wenn es die aktuellen Suchregeln erfüllt.');
   }
   setRevision(old=>old+1);
  }catch{
   const message=action==='hide'?'Ausblenden konnte nicht gespeichert werden.':'Wieder einblenden konnte nicht gespeichert werden.';
   if(fromUndo)setUndo(old=>old&&{...old,error:message});
   else setMutationError(message+' Bitte erneut versuchen.');
  }finally{mutationInFlight.current=false;setPending(null);}
 }

 const visible=items.filter(i=>(category==='all'||i.category===category)&&(location==='all'||i.location===location));
 return <section aria-label="Wohnradar"><RadarSources kind="housing" refreshVersion={refreshVersion}/>
  <nav className={`area-subtabs ${styles.views}`} aria-label="Immobilien anzeigen">
   <button type="button" aria-pressed={view==='visible'} onClick={()=>changeView('visible')}>Treffer</button>
   <button type="button" aria-pressed={view==='hidden'} onClick={()=>changeView('hidden')}>Ausgeblendete Immobilien</button>
  </nav>
  {mutationError&&<p role="alert" className="error">{mutationError}</p>}
  {notice&&<p role="status" className={styles.hint}>{notice}</p>}
  {undo&&<div className={styles.undo}>
   <div><p role="status">Immobilie ausgeblendet: {undo.title}</p>{undo.error&&<p role="alert" className={styles.mutationError}>{undo.error}</p>}</div>
   <div className={styles.undoActions}>
    <button className={styles.action} type="button" disabled={pending!==null} onClick={()=>updateVisibility(undo,'restore',true)}>
     <RotateCcw size={16} aria-hidden="true"/>{pending?.id===undo.id?'Speichert …':'Rückgängig'}
    </button>
    <button className={styles.action} type="button" disabled={pending!==null} aria-label="Hinweis schließen" onClick={()=>setUndo(null)}><X size={16} aria-hidden="true"/></button>
   </div>
  </div>}
  {view==='hidden'?<section aria-label="Ausgeblendete Immobilien">
   {loading?<p className="loading-panel" role="status">Ausgeblendete Immobilien werden geladen …</p>:
    error?<p role="alert" className="error">{error}</p>:
    hidden.length===0?<p className="loading-panel">Keine Immobilien ausgeblendet.</p>:<>
     <p className={styles.hint}>{hidden.length} manuell ausgeblendete Immobilien. Die Wohnradar-Suchregeln bleiben unverändert.</p>
     <ul className={styles.hiddenList}>{hidden.map(item=><li className={styles.hiddenCard} key={item.id}>
      <strong>{item.title}</strong>
      <small>{item.district||'Lage offen'} · {labels[item.category]||item.category}</small>
      {!item.eligible&&<small>Derzeit nicht in der Trefferliste, auch ohne Ausblendung.</small>}
      <button className={styles.action} type="button" disabled={pending!==null} aria-label={`Wieder einblenden: ${item.title}`} onClick={()=>updateVisibility(item,'restore')}>
       <Eye size={16} aria-hidden="true"/>{pending?.id===item.id?'Speichert …':'Wieder einblenden'}
      </button>
     </li>)}</ul>
    </>}
  </section>:<><nav className="area-subtabs" aria-label="Immobilienart">{['all','house','apartment','land'].map(c=><button type="button" key={c} aria-pressed={category===c} onClick={()=>setCategory(c)}>{c==='all'?'Alle':labels[c]}</button>)}</nav><nav className="area-subtabs" aria-label="Lagepriorität">{['all','A','B','C','open'].map(l=><button type="button" key={l} aria-pressed={location===l} onClick={()=>setLocation(l)}>{l==='all'?'Alle Lagen':l==='open'?'Lage offen':l+'-Lage'}</button>)}</nav>{loading?<p className="loading-panel">Wohnradar wird geladen …</p>:error?<p role="alert" className="error">{error}</p>:visible.length===0?<p className="loading-panel">Aktuell keine Angebote in dieser Kategorie. Neue Treffer aus Wohnradar erscheinen automatisch hier.</p>:<div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,260px),1fr))',gap:'var(--alltags-card-gap,14px)',alignItems:'stretch',marginTop:16}}>{visible.map(i=><article key={i.id} style={{border:'1px solid #d5dad6',borderRadius:'var(--alltags-card-radius,14px)',overflow:'hidden',display:'flex',flexDirection:'column',background:'var(--card-bg,transparent)'}}><Preview key={i.image_url||i.id} url={i.image_url}/><div style={{padding:14,display:'flex',flexDirection:'column',gap:8,flex:1}}><div><LageBadge location={i.location}/></div>{i.listing_status!=='active'&&<small style={{fontWeight:700,color:'#946000'}}>{i.listing_status==='reserved'?'Reserviert':i.listing_availability==='unverified'?'Prüfkandidat · Verfügbarkeit offen':'Prüfkandidat'}</small>}<small>{i.district||'Lage offen'} · {labels[i.category]||i.category}</small>{(i.location==='A'||i.location==='B')&&(i.address?<a href={'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(i.address)} target="_blank" rel="noopener noreferrer" style={{fontSize:13,fontWeight:600,overflowWrap:'anywhere'}} aria-label={`${i.address} in Google Maps öffnen`}>{i.address} · Google Maps ↗</a>:<small>Adresse noch nicht bestätigt</small>)}<strong style={{fontSize:17,lineHeight:1.35,minHeight:'2.7em',display:'-webkit-box',WebkitLineClamp:2,WebkitBoxOrient:'vertical',overflow:'hidden'}}>{i.title}</strong><strong style={{fontSize:22}}>{num(i.price_eur)} €</strong><div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:6,fontSize:13}}><span>Wohnfläche: {num(i.living_m2)} m²</span><span>Zimmer: {num(i.rooms)}</span><span>Grundstück: {num(i.plot_m2)} m²</span><span>Garten: {i.garden_m2?num(i.garden_m2)+' m²':'Größe offen'}</span></div>{i.category!=='land'&&i.garden_private===null&&<small style={{fontWeight:700,color:'#946000'}}>Private Gartennutzung offen</small>}{i.notes&&<p title={i.notes} style={{fontSize:13,margin:0,display:'-webkit-box',WebkitLineClamp:2,WebkitBoxOrient:'vertical',overflow:'hidden'}}>{i.notes}</p>}<small style={{marginTop:'auto'}}>{i.source||'Inserat'} · zuletzt geprüft: {i.last_checked?new Date(i.last_checked).toLocaleDateString('de-DE'):'offen'}</small>{safeUrl(i.url)&&<a href={safeUrl(i.url)!} target="_blank" rel="noopener noreferrer" style={{fontWeight:600}}>Zum Inserat ↗</a>}<button type="button" disabled={pending!==null} aria-label={`Ausblenden: ${i.title}`} onClick={()=>updateVisibility(i,'hide')} className={styles.action}><EyeOff size={16} aria-hidden="true"/>{pending?.id===i.id?'Speichert …':'Ausblenden'}</button></div></article>)}</div>}</>}</section>;
}
