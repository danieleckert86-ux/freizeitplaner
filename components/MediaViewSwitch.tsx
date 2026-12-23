export type MediaView='top'|'all';
export default function MediaViewSwitch({value,onChange,label}:{value:MediaView;onChange:(value:MediaView)=>void;label:string}){
 return <div className="media-view-switch" role="group" aria-label={label}>
  <button type="button" aria-pressed={value==='top'} onClick={()=>onChange('top')}>Top 3</button>
  <button type="button" aria-pressed={value==='all'} onClick={()=>onChange('all')}>Alle Titel</button>
 </div>;
}
