'use client';
import {useState} from 'react';
import {ImageOff} from 'lucide-react';
export default function EventCover({src}:{src?:string}){
 const [failed,setFailed]=useState(false);
 return <div className="event-cover">{src&&!failed?<img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" onError={()=>setFailed(true)}/>:<span className="event-cover-missing"><ImageOff size={27} aria-hidden="true"/>{failed?'Bild derzeit nicht verfügbar':'Kein Veranstalterfoto'}</span>}</div>;
}
