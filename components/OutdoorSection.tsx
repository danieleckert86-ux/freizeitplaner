'use client';
import {useState} from 'react';
import EventCategorySection from './EventCategorySection';
export default function OutdoorSection({refreshVersion=0}:{refreshVersion?:number}){const [kind,setKind]=useState<'outdoor'|'talks'>('outdoor');return <><div className="event-source-filter" role="group" aria-label="Outdoor & Abenteuer"><button type="button" aria-pressed={kind==='outdoor'} onClick={()=>setKind('outdoor')}>Filmtouren</button><button type="button" aria-pressed={kind==='talks'} onClick={()=>setKind('talks')}>Reisevorträge</button></div><EventCategorySection key={kind} category={kind} refreshVersion={refreshVersion}/></>;}
