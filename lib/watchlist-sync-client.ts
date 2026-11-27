import {WATCHLIST_KEY,readWatchlist,type WatchlistEntry,type WatchlistMetadata} from './media-watchlist.ts';
import {applyWatchlistOperations,emptySharedWatchlist,type SharedWatchlist,type WatchlistOperation} from './shared-watchlist.ts';

export const SYNC_OUTBOX_KEY=WATCHLIST_KEY+':central-outbox:v2';
export const MIGRATED_KEY=WATCHLIST_KEY+':central-imported:v2';
export const LEGACY_BACKUP_KEY=WATCHLIST_KEY+':before-central:v2';
type Change=WatchlistOperation extends infer Operation?Operation extends {id:string}?Omit<Operation,'id'>:never:never;
type LocalStorage=Pick<Storage,'getItem'|'setItem'>;
export type SyncView={entries:WatchlistEntry[];ready:boolean;syncing:boolean;pending:number;error:string;lastSyncedAt:string|null};
type Transport=(operations?:WatchlistOperation[])=>Promise<SharedWatchlist>;

export class WatchlistSyncClient{
 private initialized=false;
 private base=emptySharedWatchlist();
 private pending:WatchlistOperation[]=[];
 private active:Promise<void>|null=null;
 private view:SyncView={entries:[],ready:false,syncing:false,pending:0,error:'',lastSyncedAt:null};
 private storage:LocalStorage;
 private transport:Transport;
 private publish:(view:SyncView)=>void;
 private createId:()=>string;
 constructor(storage:LocalStorage,transport:Transport,publish:(view:SyncView)=>void,createId:()=>string=()=>crypto.randomUUID()){
  this.storage=storage;this.transport=transport;this.publish=publish;this.createId=createId;
 }
 private render(){
  this.view={...this.view,entries:applyWatchlistOperations(this.base,this.pending,false).entries,pending:this.pending.length};
  this.publish({...this.view});
 }
 private persist(){this.storage.setItem(SYNC_OUTBOX_KEY,JSON.stringify(this.pending));}
 init(){
  try{
   const raw=this.storage.getItem(WATCHLIST_KEY);
   const entries=readWatchlist(raw);
   // Keep the original browser data separately, even after central snapshots arrive.
   if(raw!==null&&this.storage.getItem(LEGACY_BACKUP_KEY)===null)this.storage.setItem(LEGACY_BACKUP_KEY,raw);
   this.base={...emptySharedWatchlist(),entries};
   const outbox=JSON.parse(this.storage.getItem(SYNC_OUTBOX_KEY)||'[]');
   if(!Array.isArray(outbox))throw Error();
   this.pending=outbox;
   if(this.storage.getItem(MIGRATED_KEY)!=='1'&&!this.pending.some(operation=>operation.type==='import')){
    this.pending.push({id:this.createId(),type:'import',entries});this.persist();
   }
   this.initialized=true;this.view.ready=true;this.render();
  }catch{this.view={...this.view,ready:true,error:'Die lokale Merkliste konnte nicht gelesen werden. Bitte keine Browserdaten löschen.'};this.render();}
 }
 get entries(){return this.view.entries;}
 queue(change:Change){
  const operation={...change,id:this.createId()} as WatchlistOperation;
  this.pending.push(operation);
  try{this.persist();this.view.error='';}
  catch{this.view.error='Änderung noch nicht lokal gesichert. Bitte dieses Fenster bis zur Synchronisierung geöffnet lassen.';}
  this.render();
 }
 complete(key:string,details:WatchlistMetadata){
  const entry=this.entries.find(item=>item.key===key);if(!entry)return;
  const missing=Object.fromEntries(Object.entries(details).filter(([field,value])=>value!==undefined&&entry[field as keyof WatchlistMetadata]===undefined));
  if(Object.keys(missing).length)this.queue({type:'complete',key,details:missing});
 }
 sync():Promise<void>{
  if(!this.initialized)return Promise.resolve();
  if(this.active)return this.active;
  this.active=this.run().finally(()=>{this.active=null;});
  return this.active;
 }
 private async run(){
  this.view.syncing=true;this.render();
  try{
   do{
    const sent=this.pending.slice(0,100);
    const state=await this.transport(sent.length?sent:undefined);
    if(state.version!==1||!Number.isSafeInteger(state.revision)||!Array.isArray(state.entries))throw Error();
    if(state.revision>=this.base.revision)this.base=state;
    const acknowledged=new Set(sent.map(operation=>operation.id));
    this.pending=this.pending.filter(operation=>!acknowledged.has(operation.id));
    this.persist();
    if(sent.some(operation=>operation.type==='import'))this.storage.setItem(MIGRATED_KEY,'1');
    this.storage.setItem(WATCHLIST_KEY,JSON.stringify(applyWatchlistOperations(this.base,this.pending,false).entries));
    this.view.error='';this.view.lastSyncedAt=new Date().toISOString();this.render();
   }while(this.pending.length);
  }catch{
   this.view.error=this.pending.length?'Noch nicht synchronisiert. Deine Änderungen bleiben auf diesem Gerät vorgemerkt und werden erneut übertragen.':'Die gemeinsame Merkliste ist gerade nicht erreichbar. Die letzte lokale Kopie wird angezeigt.';
  }finally{this.view.syncing=false;this.render();}
 }
}
