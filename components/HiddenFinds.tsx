'use client';
import {createContext,useContext,useCallback,useEffect,useRef,useState,type ReactNode} from 'react';
import {Eye,EyeOff} from 'lucide-react';
import {applyFindAction,parseFind,sameFind,type FindAction,type HiddenFind,type FindKind} from '../lib/hidden-finds';
import styles from './ImmobilienSection.module.css';
type Store={items:HiddenFind[]|null;error:string;pending:boolean;visible:(kind:FindKind,key:string)=>boolean;change:(action:FindAction)=>Promise<void>;reload:()=>Promise<void>};
const Context=createContext<Store|null>(null);
export function useHiddenFinds(){const store=useContext(Context);if(!store)throw Error('Missing HiddenFindsProvider');return store;}
export function HiddenFindsProvider({children}:{children:ReactNode}){
 const [items,setItems]=useState<HiddenFind[]|null>(null),[error,setError]=useState(''),[pending,setPending]=useState(false);
 const sequence=useRef(0),working=useRef(false);
 const reload=useCallback(async()=>{if(working.current)return;const run=++sequence.current;
  try{const r=await fetch('/api/hidden-finds',{cache:'no-store'});if(!r.ok)throw Error();const data=await r.json();if(!Array.isArray(data.items))throw Error();const next=data.items.map(parseFind);if(next.some((x:HiddenFind|null)=>!x))throw Error();if(run===sequence.current){setItems(next);setError('');}}
  catch{if(run===sequence.current)setError('Ausgeblendete Treffer konnten nicht geladen werden.');}
 },[]);
 useEffect(()=>{void reload();const focus=()=>{void reload();};window.addEventListener('focus',focus);const tick=setInterval(()=>{if(!document.hidden)void reload();},15*60000);return()=>{sequence.current++;window.removeEventListener('focus',focus);clearInterval(tick);};},[reload]);
 async function change(action:FindAction){if(working.current||items===null)return;working.current=true;sequence.current++;setPending(true);setError('');
  try{const r=await fetch('/api/hidden-finds',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(action)});if(!r.ok||!(await r.json()).ok)throw Error();setItems(old=>old===null?old:applyFindAction(old,action));}
  catch{setError('Änderung konnte nicht gespeichert werden. Bitte erneut versuchen.');}
  finally{working.current=false;setPending(false);}
 }
 return <Context.Provider value={{items,error,pending,change,reload,visible:(kind,item_key)=>items!==null&&!items.some(x=>sameFind(x,{kind,item_key}))}}>{children}</Context.Provider>;
}
export function HideFindButton({find}:{find:HiddenFind}){const s=useHiddenFinds();return <button className={styles.action+' hide-find-action'} type="button" disabled={s.pending||s.items===null} aria-label={'Ausblenden: '+find.title} onClick={()=>void s.change({action:'hide',find})}><EyeOff size={16} aria-hidden="true"/> Ausblenden</button>;}
export function HiddenFindsPanel({kinds}:{kinds:FindKind[]}){const s=useHiddenFinds();const entries=s.items?.filter(x=>kinds.includes(x.kind))||[];return <div className="hidden-finds-panel">
 {s.error&&<p className="error" role="alert">{s.error} <button type="button" className={styles.action} onClick={()=>void s.reload()}>Erneut versuchen</button></p>}
 {s.items===null?<p role="status" className="loading-panel">Ausblendungen werden geladen …</p>:<details><summary>Ausgeblendete Treffer ({entries.length})</summary>{entries.length?<ul className={styles.hiddenList}>{entries.map(find=><li className={styles.hiddenCard} key={find.kind+':'+find.item_key}><strong>{find.title}</strong><button className={styles.action} type="button" disabled={s.pending} onClick={()=>void s.change({action:'restore',find})}><Eye size={16} aria-hidden="true"/> Wieder einblenden</button></li>)}</ul>:<p className="muted">Keine Treffer ausgeblendet.</p>}</details>}
 </div>;}
