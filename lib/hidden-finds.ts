import type {LeisureIdea} from './personal-leisure.ts';
export const findKinds=['event','idea','cinema','streaming','goodbye'] as const;
export type FindKind=typeof findKinds[number];
export type HiddenFind={kind:FindKind;item_key:string;title:string};
export type FindAction={action:'hide'|'restore';find:HiddenFind};
const clean=(s:string)=>s.normalize('NFKC').trim().replace(/\s+/gu,' ').toLocaleLowerCase('de-DE');
// Date and place keep distinct occurrences separate; wording/case and refresh timestamps do not affect identity.
export function leisureFindKey(idea:Pick<LeisureIdea,'date'|'title'|'place'>){return JSON.stringify([idea.date,clean(idea.title),clean(idea.place)]);}
export function makeFind(kind:FindKind,item_key:string,title:string):HiddenFind{return {kind,item_key,title};}
export function sameFind(a:Pick<HiddenFind,'kind'|'item_key'>,b:Pick<HiddenFind,'kind'|'item_key'>){return a.kind===b.kind&&a.item_key===b.item_key;}
export function parseFind(raw:unknown):HiddenFind|null{
 if(!raw||typeof raw!=='object')return null;
 const {kind,item_key,title}=raw as Record<string,unknown>;
 if(!findKinds.includes(kind as FindKind)||typeof item_key!=='string'||!item_key.trim()||item_key.length>700||typeof title!=='string'||!title.trim()||title.length>300)return null;
 if(kind==='idea'){
  try{const a=JSON.parse(item_key);if(!Array.isArray(a)||a.length!==3||!a.every(x=>typeof x==='string'&&x.trim())||!/^\d{4}-\d{2}-\d{2}$/.test(a[0])||JSON.stringify(a)!==item_key)return null;}catch{return null;}
 }else if(kind==='streaming'?!/^t[ms]\d{1,12}$/.test(item_key):kind==='goodbye'?!/^rtl:\d{1,19}$/.test(item_key):!/^\d{1,19}$/.test(item_key))return null;
 return {kind:kind as FindKind,item_key,title:title.trim()};
}
export function parseFindAction(raw:unknown):FindAction|null{
 if(!raw||typeof raw!=='object')return null;
 const {action,find}=raw as Record<string,unknown>,parsed=parseFind(find);
 return parsed&&(action==='hide'||action==='restore')?{action,find:parsed}:null;
}
export function applyFindAction(items:HiddenFind[],{action,find}:FindAction){return action==='restore'?items.filter(x=>!sameFind(x,find)):items.some(x=>sameFind(x,find))?items:[find,...items];}
