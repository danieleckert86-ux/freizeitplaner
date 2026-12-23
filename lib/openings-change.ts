// The source gives month labels, not exact first-published dates. Use stable
// listing IDs and a device-local, successfully verified comparison baseline.
export const OPENINGS_BASELINE='alltagsblick:openings:seen:v1';
type StorageLike=Pick<Storage,'getItem'|'setItem'>;
type Snapshot={ids:string[];checkedAt:string};
type Baseline={knownIds:string[];checkedAt:string};
export type OpeningChange={kind:'initial'|'compared';count:number;baselineAt:string};
const LIMIT=4000;
function validStamp(value:unknown):value is string{
 return typeof value==='string'&&/(?:Z|[+-]\d{2}(?::?\d{2})?)$/i.test(value)&&Number.isFinite(Date.parse(value));
}
function listingId(value:unknown):string|null{
 if(typeof value!=='string')return null;
 try{
  const url=new URL(value);
  if(url.protocol!=='https:'||url.hostname!=='www.augsburg-city.de'||url.username||url.password)return null;
  const key=url.pathname.match(/^\/listings\/(\d+)(?:-[^/]+)?\/(\d+)(?:-[^/]+)?\/?$/);
  return key?key[1]+'/'+key[2]:null;
 }catch{return null;}
}
function baseline(value:string|null):Baseline|null{
 if(value===null)return null;
 const b=JSON.parse(value);
 if(!b||!validStamp(b.checkedAt)||!Array.isArray(b.knownIds)||b.knownIds.length>LIMIT||b.knownIds.some((id:unknown)=>typeof id!=='string'||!/^\d+\/\d+$/.test(id)))throw Error();
 return {checkedAt:b.checkedAt,knownIds:[...new Set<string>(b.knownIds)]};
}
export function openingSnapshot(payload:unknown,now=new Date()):Snapshot|null{
 const source=Array.isArray(payload)?payload.find(v=>v&&v.id==='openings'):payload;
 if(!source||typeof source!=='object'||source.id!=='openings'||source.status!=='ok'||!validStamp(source.checkedAt)||!Array.isArray(source.items)||source.items.length===0||source.items.length>LIMIT)return null;
 const age=now.getTime()-Date.parse(source.checkedAt);
 // The backend caches successfully checked source results for fifteen minutes.
 if(age<-5*60000||age>30*60000)return null;
 const ids=new Set<string>();
 for(const item of source.items){
  if(!item||typeof item!=='object')return null;
  const id=listingId(item.url);
  if(!id)return null;
  ids.add(id);
 }
 return {ids:[...ids],checkedAt:source.checkedAt};
}
export function openingChange(storage:StorageLike,payload:unknown,now=new Date(),visited=false):OpeningChange|null{
 const snapshot=openingSnapshot(payload,now);
 if(!snapshot)return null;
 try{
  const old=baseline(storage.getItem(OPENINGS_BASELINE));
  if(!old){
   storage.setItem(OPENINGS_BASELINE,JSON.stringify({knownIds:snapshot.ids,checkedAt:snapshot.checkedAt}));
   return {kind:'initial',count:0,baselineAt:snapshot.checkedAt};
  }
  // An older cached result may not claim nothing is new or acknowledge changes.
  if(Date.parse(snapshot.checkedAt)<Date.parse(old.checkedAt))return null;
  const known=new Set(old.knownIds),count=snapshot.ids.filter(id=>!known.has(id)).length;
  if(visited){
   const joined=[...new Set([...known,...snapshot.ids])];
   if(joined.length>LIMIT)return null;
   storage.setItem(OPENINGS_BASELINE,JSON.stringify({knownIds:joined,checkedAt:snapshot.checkedAt}));
  }
  // Comparing does not acknowledge the result: a background/poll refresh must
  // not erase the unseen notification before the owner can open the section.
  return {kind:'compared',count,baselineAt:old.checkedAt};
 }catch{return null;}
}
