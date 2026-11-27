'use client';
import {useEffect,useRef,useState} from 'react';
import {ArrowUpRight,Play,X} from 'lucide-react';
import type {MediaTrailer} from '../lib/media-watchlist';
import {useTrailerPlayback} from './useTrailerPlayback';

export default function MediaTrailerButton({title,poster,trailer,year}:{title:string;poster?:string;trailer?:MediaTrailer;year?:number}){
 const [playing,setPlaying]=useState(false);
 const [failed,setFailed]=useState(false);
 const dialog=useRef<HTMLDialogElement>(null);
 const claim=useTrailerPlayback();
 const search='https://www.youtube.com/results?search_query='+encodeURIComponent([title,year,'Trailer deutsch'].filter(Boolean).join(' '));
 useEffect(()=>{
  const target=dialog.current;if(!target)return;
  if(playing&&!target.open)target.showModal();
  if(!playing&&target.open)target.close();
 },[playing]);
 return <div className="saved-trailer-action">
  {trailer&&!failed?<button type="button" onClick={()=>{claim(()=>setPlaying(false));setPlaying(true);}} aria-label={'Trailer zu '+title+' ansehen'}><Play size={14}/>Trailer ansehen</button>
   :<a href={search} target="_blank" rel="noopener noreferrer"><Play size={14}/>Trailer suchen <ArrowUpRight size={12}/></a>}
  <dialog ref={dialog} className="saved-trailer-dialog" aria-label={'Trailer zu '+title}
   onCancel={()=>setPlaying(false)} onClose={()=>setPlaying(false)} onClick={event=>{if(event.target===event.currentTarget)setPlaying(false);}}>
   <div className="saved-trailer-dialog-heading"><h3>{title}</h3><button type="button" aria-label="Trailer schließen" onClick={()=>setPlaying(false)}><X size={20}/></button></div>
   {playing&&trailer?.kind==='mp4'&&<video controls autoPlay poster={poster} src={trailer.url} onError={()=>{setFailed(true);setPlaying(false);}} aria-label={'Trailer zu '+title}/>}
   {playing&&trailer?.kind==='youtube'&&<iframe title={'Trailer zu '+title} src={'https://www.youtube-nocookie.com/embed/'+trailer.id+'?autoplay=1'} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/>}
   {trailer?.kind==='youtube'&&<a href={'https://www.youtube.com/watch?v='+trailer.id} target="_blank" rel="noopener noreferrer">Auf YouTube öffnen <ArrowUpRight size={12}/></a>}
  </dialog>
 </div>;
}

