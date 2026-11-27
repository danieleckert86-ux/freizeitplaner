import {readWatchlist,type WatchlistEntry,type WatchlistMetadata} from './media-watchlist.ts';
import {addRecommendedSeries,RECOMMENDATION_BATCH} from './recommended-series.ts';

export type WatchlistOperation={id:string}&(
 |{type:'import';entries:WatchlistEntry[]}
 |{type:'add';entry:WatchlistEntry}
 |{type:'remove';keys:string[]}
 |{type:'complete';key:string;details:WatchlistMetadata}
);
export type SharedWatchlist={version:1;revision:number;entries:WatchlistEntry[];deletedKeys:string[];appliedOperations:string[];recommendationBatches:string[]};
export function emptySharedWatchlist():SharedWatchlist{return {version:1,revision:0,entries:[],deletedKeys:[],appliedOperations:[],recommendationBatches:[]};}

export function validateOperations(value:unknown):WatchlistOperation[]{
 if(!Array.isArray(value)||value.length>100)throw Error('Ungültige Änderungen.');
 return value.map((item:any)=>{
  if(!item||typeof item.id!=='string'||!/^[-a-zA-Z0-9:]{1,100}$/.test(item.id))throw Error('Ungültige Änderung.');
  const validEntry=(entry:any)=>{
   if(!entry||typeof entry.title!=='string'||entry.title.length>500||typeof entry.key!=='string'||entry.key.length>250||typeof entry.id!=='string'||entry.id.length>100||typeof entry.url!=='string'||entry.url.length>4000||entry.description&&String(entry.description).length>3000)throw Error('Ungültiger Titel.');
   const parsed=readWatchlist(JSON.stringify([entry]));
   if(parsed.length!==1)throw Error('Ungültiger Titel.');
   return parsed[0];
  };
  if(item.type==='import'){
   if(!Array.isArray(item.entries)||item.entries.length>1000)throw Error('Ungültiger Import.');
   return {id:item.id,type:'import',entries:item.entries.map(validEntry)};
  }
  if(item.type==='add')return {id:item.id,type:'add',entry:validEntry(item.entry)};
  const key=(v:unknown):v is string=>typeof v==='string'&&v.length<=250&&/^(cinema:|streaming:)/.test(v);
  if(item.type==='remove'&&Array.isArray(item.keys)&&item.keys.length<=1000&&item.keys.every(key))return {id:item.id,type:'remove',keys:item.keys};
  if(item.type==='complete'&&key(item.key)&&item.details&&typeof item.details==='object'){
   // Reuse the existing rating/trailer sanitizers, never accept identity fields as metadata.
   const dummy:WatchlistEntry={key:'cinema:0',id:'0',title:'Metadata',url:'https://example.com',source:'cinema',type:'movie'};
   const {rating,trailer,year}=readWatchlist(JSON.stringify([{...dummy,rating:item.details.rating,trailer:item.details.trailer,year:item.details.year}]))[0];
   return {id:item.id,type:'complete',key:item.key,details:{...(rating?{rating}:{}),...(trailer?{trailer}:{}),...(year?{year}:{})}};
  }
  throw Error('Unbekannte Änderung.');
 });
}

export function applyWatchlistOperations(state:SharedWatchlist,operations:WatchlistOperation[],seed=true):SharedWatchlist{
 let entries=[...state.entries];
 const deleted=new Set(state.deletedKeys),applied=new Set(state.appliedOperations),batches=new Set(state.recommendationBatches);
 let changed=false;
 for(const operation of operations){
  if(applied.has(operation.id))continue;
  applied.add(operation.id);changed=true;
  if(operation.type==='remove'){
   for(const key of operation.keys)deleted.add(key);
   entries=entries.filter(entry=>!deleted.has(entry.key));
  }else if(operation.type==='import'){
   // Old device snapshots cannot bring back titles removed centrally.
   for(const entry of operation.entries){
    if(deleted.has(entry.key))continue;
    const index=entries.findIndex(item=>item.key===entry.key);
    if(index===-1)entries.push(entry);
    else entries[index]={...entry,...entries[index]};
   }
  }else if(operation.type==='add'){
   deleted.delete(operation.entry.key);
   const previous=entries.find(entry=>entry.key===operation.entry.key);
   entries=[{...previous,...operation.entry},...entries.filter(entry=>entry.key!==operation.entry.key)];
  }else{
   entries=entries.map(entry=>{
    if(entry.key!==operation.key)return entry;
    const missing=Object.fromEntries(Object.entries(operation.details).filter(([field,value])=>value!==undefined&&entry[field as keyof WatchlistMetadata]===undefined));
    return {...entry,...missing};
   });
  }
 }
 if(seed&&!batches.has(RECOMMENDATION_BATCH)){
  entries=addRecommendedSeries(entries,[...deleted]);batches.add(RECOMMENDATION_BATCH);changed=true;
 }
 return changed?{version:1,revision:state.revision+1,entries,deletedKeys:[...deleted],appliedOperations:[...applied].slice(-10000),recommendationBatches:[...batches]}:state;
}
