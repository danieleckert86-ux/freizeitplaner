'use client';
import type {ReactNode} from 'react';
import {ChevronDown} from 'lucide-react';
export default function SectionPicker({label,value,onChange,options,children}:{label:string;value:string;onChange:(value:string)=>void;options:{id:string;label:string}[];children:ReactNode}){
 // Long option lists use one compact, labelled select on every screen.
 // Short lists keep their directly accessible buttons, including icons.
 if(options.length<=5)return <div className="section-picker section-picker-buttons">{children}</div>;
 return <div className="section-picker section-picker-select"><label className="standard-field"><span>{label}</span><span className="mobile-section-control"><select value={value} onChange={e=>onChange(e.target.value)} aria-label={label+' auswählen'}>{options.map(o=><option key={o.id} value={o.id}>{o.label}</option>)}</select><ChevronDown size={18} aria-hidden="true"/></span></label></div>;
}
