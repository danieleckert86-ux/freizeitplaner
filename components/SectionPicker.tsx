'use client';
import type {ReactNode} from 'react';
import {ChevronDown} from 'lucide-react';
export default function SectionPicker({label,value,onChange,options,children}:{label:string;value:string;onChange:(value:string)=>void;options:{id:string;label:string}[];children:ReactNode}){
 return <div className="section-picker"><label className="mobile-section-picker"><span>{label}</span><span className="mobile-section-control"><select value={value} onChange={e=>onChange(e.target.value)} aria-label={label+' auswählen'}>{options.map(o=><option key={o.id} value={o.id}>{o.label}</option>)}</select><ChevronDown size={18} aria-hidden="true"/></span></label><div className="desktop-section-picker">{children}</div></div>;
}
