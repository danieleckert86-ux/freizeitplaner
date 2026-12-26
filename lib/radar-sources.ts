import type {ReorientationFeed, Track} from './neuorientierung-feed';

export const housingStatus = {
  partial:'Teilweise geprüft',
  blocked:'Gesperrt',
  failed:'Prüfung fehlgeschlagen',
  in_progress:'In Prüfung',
  not_checked:'Noch nicht geprüft',
  checked:'Vollständig geprüft',
  not_scheduled:'Für diesen Lauf nicht eingeplant',
} as const;
export type HousingStatus=keyof typeof housingStatus;
export type RemoteRadarKind='jobs'|'housing'|'garden';
export type RadarKind=RemoteRadarKind|'neuorientierung';
const housingReasons={
  access_blocked:'Der Zugriff wurde von der Quelle blockiert.',
  technical_error:'Technischer Fehler beim Abruf.',
  pagination_incomplete:'Nicht alle Ergebnisseiten waren erreichbar.',
  total_unavailable:'Die Quelle lieferte keine verifizierbare Gesamtzahl.',
  detail_unavailable:'Nicht alle Inseratdetails waren überprüfbar.',
  email_access_unavailable:'Die Suchmails waren nicht zugänglich.',
  email_window_partial:'Der Suchmail-Zeitraum war nur teilweise prüfbar.',
  not_yet_checked:'Die Prüfung steht noch aus.',
  source_unreachable:'Die Quelle war nicht erreichbar.',
  timeout:'Die Quelle antwortete nicht rechtzeitig.',
} as const;
function reasonOf(input:unknown){
  return typeof input==='string'&&Object.hasOwn(housingReasons,input)?housingReasons[input as keyof typeof housingReasons]:undefined;
}
export type ListingCount={scope:'all'|'house'|'apartment'|'land';checked:number|null;total:number|null;basis?:'portal_catalog'|'email_alerts';checkedAt?:string;status?:HousingStatus;reason?:string};
export type HousingSource={name:string;status:HousingStatus;reason?:string;checkedAt?:string|null;listingCounts?:ListingCount[]};
export type RuleRevision={version:string;updatedAt:string};
export type HousingRunState='running'|'partial'|'completed'|'failed'|'unknown'|'never';
export type HousingRun={state:HousingRunState;startedAt:string|null;finishedAt:string|null;observedAt:string|null;coverageMatchesRun:boolean};
export type Health={updated:string;phase:string;current:string|null;issue:string|null;total:number;processed:number;good:number;failed:number;limited:number;retries:number;breaks:number;resumes:number;recoveries:number|null;found:number;fresh:number};
export type RadarInfo={health?:Health;mixedSourceRuns?:boolean;sources:HousingSource[];startedAt:string|null;finishedAt:string|null;ruleRevision:RuleRevision|null;run?:HousingRun};
export type JobInfo=RadarInfo & {names:string[];newCount?:number};
export type CoverageStatus=HousingStatus|'monitor_checked';
export type CoverageSource=Omit<HousingSource,'status'> & {status:CoverageStatus; key?:string; href?:string; track?:Track; evidence?:string|null};
export type CoverageTotals={checked:number; scheduled:number; processed:number; monitored:number};
export type CoverageInfo=Omit<RadarInfo,'sources'> & {sources:CoverageSource[]; totals?:CoverageTotals;newCount?:number;sourceTotalsKnown?:boolean};
export const coverageLabels={...housingStatus,monitor_checked:'Betriebsseiten ohne öffentliche Stellenliste'} as const;
export const coverageOrder:CoverageStatus[]=['partial','blocked','failed','in_progress','not_checked','checked','monitor_checked','not_scheduled'];
export const reorientationTracks:Record<Track,string>={plants:'Pflanzenzucht',applied:'Angewandte Fachrollen'};

function listingCounts(value:unknown,housing=false){
  try{
    const rows:unknown=typeof value==='string'?JSON.parse(value):value;
    if(!Array.isArray(rows))return {};
    const counts:ListingCount[]=rows.flatMap(row=>{
      if(!row||!['all','house','apartment','land'].includes(row.scope))return [];
      const safe=(n:unknown)=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0?n:null;
      const checked=safe(row.checked),total=safe(row.total);
      const status:HousingStatus|undefined=housing&&typeof row.status==='string'&&Object.hasOwn(housingStatus,row.status)?row.status:undefined;
      const checkedAt=housing?safeDate(row.checkedAt):null;
      const reason=housing?reasonOf(row.reasonCode):undefined;
      if(checked===null&&total===null&&!status&&!checkedAt&&!reason||checked!==null&&total!==null&&checked>total)return [];
      const basis=row.basis;
      return [{scope:row.scope,checked,total,...(status?{status}:{}),...(checkedAt?{checkedAt}:{}),...(reason?{reason}:{}),...(basis==='portal_catalog'||basis==='email_alerts'?{basis}:{})}];
    });
    return counts.length?{listingCounts:counts}:{};
  }catch{return {};}
}

const listingNumber=new Intl.NumberFormat('de-DE');
export function listingCountLabel(count?:ListingCount){
  const checked=count?.checked??null,total=count?.total??null;
  const suffix=count?.basis==='email_alerts'?' · aus Suchmails':'';
  if(checked!==null&&total!==null)return `${listingNumber.format(checked)} von ${listingNumber.format(total)} Inseraten geprüft${suffix}`;
  if(checked!==null)return `${listingNumber.format(checked)} Inserate geprüft · Gesamtzahl unbekannt${suffix}`;
  if(total!==null)return `Geprüfte Anzahl unbekannt · ${listingNumber.format(total)} Inserate gefunden${suffix}`;
  return 'Geprüfte Anzahl und Gesamtzahl unbekannt'+suffix;
}

function nameOf(row:Record<string,unknown>):string|null{
  const {name}=row;
  return typeof name==='string' && name.trim() && name.length<=160 && !/[\x00-\x1F\x7F]|:\/\//.test(name) ? name.trim() : null;
}

function safeDate(value:unknown):string|null{
  return typeof value==='string' && Number.isFinite(Date.parse(value)) ? new Date(value).toISOString() : null;
}

export function projectJobSources(rows:Record<string,unknown>[]):JobInfo{
  const byName=new Map<string,HousingSource>();
  for (const row of rows) {
    const name=nameOf(row);
    if (!name || byName.has(name)) continue;
    const status=typeof row.status==='string' && Object.hasOwn(housingStatus,row.status) ? row.status as HousingStatus : 'not_scheduled';
    byName.set(name,{name,status,checkedAt:safeDate(row.checked_at),...listingCounts(row.listing_counts)});
  }
  const sources=[...byName.values()].sort((a,b)=>a.name.localeCompare(b.name,'de'));
  const first=rows[0], startedAt=safeDate(first?.run_started_at), finishedAt=safeDate(first?.run_finished_at);
  const {checked,scheduled}=summarizeHousing(sources);
  const failed=sources.filter(x=>x.status==='failed').length;
  const state:HousingRunState=!startedAt?'never':!finishedAt||!scheduled?'unknown':
    checked===scheduled?'completed':failed===scheduled?'failed':'partial';
  const newCount=safeCount(first?.new_count);
  return {names:sources.map(x=>x.name),sources,ruleRevision:null,startedAt,finishedAt,...(newCount===undefined?{}:{newCount}),
    run:{state,startedAt,finishedAt,observedAt:safeDate(first?.run_observed_at),coverageMatchesRun:startedAt!==null}};
}

export function projectHousingSources(rows:Record<string,unknown>[]):RadarInfo{
  const sources:HousingSource[]=[];
  for(const row of rows){
    const name=nameOf(row);
    if(!name)continue;
    const status=typeof row.status==='string' && Object.hasOwn(housingStatus,row.status) ? row.status as HousingStatus : 'not_checked';
    const checkedAt=safeDate(row.checked_at);
    const reason=reasonOf(row.reason_code);
    sources.push({name,status,...(checkedAt?{checkedAt}:{}),...(reason?{reason}:{}),...listingCounts(row.listing_counts,true)});
  }
  sources.sort((a,b)=>a.name.localeCompare(b.name,'de'));
  const ver=rows[0]?.rule_version, updatedAt=safeDate(rows[0]?.rule_updated_at);
  const ruleRevision=typeof ver==='string' && /^\d{1,4}(?:\.\d{1,4}){0,3}$/.test(ver) && updatedAt?{version:ver,updatedAt}:null;
  const first=rows[0];
  const sourceRuns=[...new Set(rows.map(row=>safeDate(row.run_started_at)).filter((date):date is string=>date!==null))].sort();
  const startedAt=sourceRuns.at(-1)??null;
  const finishedAt=safeDate(rows.find(row=>safeDate(row.run_started_at)===startedAt)?.run_finished_at);
  const mixedSourceRuns=sourceRuns.length>1;
  const aStarted=safeDate(first?.activity_started_at), aFinished=safeDate(first?.activity_finished_at);
  const active=first?.activity_live===true||first?.activity_live==='t';
  const raw=first?.activity_state;
  const updated=safeDate(first?.updated);
  const health:Health|undefined=updated&&typeof first?.phase==='string'?{
    updated,phase:first.phase,current:nameOf({name:first.current_source})||null,
    issue:typeof first.issue==='string'?first.issue:null,
    total:Number(first.total),processed:Number(first.processed),good:Number(first.good),
    failed:Number(first.failed),limited:Number(first.limited),retries:Number(first.retries),
    breaks:Number(first.breaks),resumes:Number(first.resumes),recoveries:first.recoveries==null?null:Number(first.recoveries),
    found:Number(first.found_count),fresh:Number(first.new_count)
  }:undefined;
  const state:HousingRunState=aFinished?(raw==='failed'?'failed':raw==='partial'?'partial':raw==='completed'?(health&&(health.good!==health.total||health.retries>0)?'partial':'completed'):'unknown'):
    raw==='running'&&aStarted&&active?'running':aStarted?'unknown':'never';
  return {...(health?{health}:{}),sources,ruleRevision,startedAt,finishedAt,...(mixedSourceRuns?{mixedSourceRuns}:{}),run:{state,startedAt:aStarted,finishedAt:aFinished,observedAt:safeDate(first?.activity_observed_at),coverageMatchesRun:!mixedSourceRuns&&aStarted!==null&&aStarted===startedAt}};
}

export function summarizeHousing(sources:HousingSource[]){
  return {checked:sources.filter(x=>x.status==='checked').length,
    scheduled:sources.filter(x=>x.status!=='not_scheduled').length};
}

export function summarizeHousingProgress(sources:HousingSource[]){
  const {checked,scheduled}=summarizeHousing(sources);
  const processed=sources.filter(x=>['checked','partial','blocked','failed'].includes(x.status)).length;
  return {checked,scheduled,processed};
}

export function housingRuleState(revision:RuleRevision|null){
  if(!revision)return 'unknown';
  return revision.version==='3.16'&&revision.updatedAt==='2026-12-26T09:43:10.041Z'?'current':'changed';
}

export function summarizeRadarSources(sources:CoverageSource[]):CoverageTotals{
  return {checked:sources.filter(x=>x.status==='checked').length,
    scheduled:sources.filter(x=>x.status!=='not_scheduled').length,
    processed:sources.filter(x=>['checked','partial','blocked','failed','monitor_checked'].includes(x.status)).length,
    monitored:sources.filter(x=>x.status==='monitor_checked').length};
}

export function projectReorientationCoverage(data:ReorientationFeed):CoverageInfo{
  const {run}=data;
  const startedAt=safeDate(run?.started_at), finishedAt=safeDate(run?.finished_at);
  const state:HousingRunState=!startedAt?'never':!finishedAt?'unknown':
    run?.status==='partial'?'partial':run?.status==='completed'?'completed':run?.status==='failed'?'failed':'unknown';
  const totals=run?{checked:run.checked_count,scheduled:run.source_count,monitored:run.monitor_count,
    processed:run.checked_count+run.monitor_count+run.partial_count+run.blocked_count}:undefined;
  const sources:CoverageSource[]=data.sources.map(source=>({
    key:source.source_key,name:source.name,status:source.status,checkedAt:safeDate(source.last_checked),
    href:source.url,track:source.track,evidence:source.evidence,
  })).sort((a,b)=>a.name.localeCompare(b.name,'de'));
  return {sources,startedAt,finishedAt,ruleRevision:null,totals,
    run:{state,startedAt,finishedAt,observedAt:null,coverageMatchesRun:startedAt!==null}};
}

function safeCount(value:unknown):number|undefined {
  const number=typeof value==='number'||typeof value==='string'&&/^\d+$/.test(value)?Number(value):NaN;
  return Number.isSafeInteger(number)&&number>=0?number:undefined;
}

export function projectGardenSources(rows:Record<string,unknown>[]):CoverageInfo {
  const first=rows[0],startedAt=safeDate(first?.run_started_at),finishedAt=safeDate(first?.run_finished_at);
  const sources:CoverageSource[]=[];
  for(const row of rows){
    const name=nameOf(row);
    if(!name||sources.some(s=>s.name===name))continue;
    const status=typeof row.status==='string'&&Object.hasOwn(housingStatus,row.status)?row.status as HousingStatus:'not_checked';
    const reason=reasonOf(row.reason_code);
    const checked=safeCount(row.checked_count),total=safeCount(row.total_count);
    const listingCounts:ListingCount[]|undefined=checked!==undefined||total!==undefined?
      checked!==undefined&&total!==undefined&&checked>total?undefined:[{scope:'all',checked:checked??null,total:total??null}]:undefined;
    sources.push({name,status,checkedAt:safeDate(row.checked_at),...(reason?{reason}:{}),...(listingCounts?{listingCounts}:{})});
  }
  sources.sort((a,b)=>a.name.localeCompare(b.name,'de'));
  const known=first?.source_totals_known===true||first?.source_totals_known==='t';
  const totals=summarizeRadarSources(sources);
  const raw=first?.run_state;
  const state:HousingRunState=!startedAt?'never':!finishedAt?'unknown':raw==='failed'?'failed':
    raw==='completed'&&known&&totals.scheduled>0&&totals.checked===totals.scheduled?'completed':'partial';
  const newCount=safeCount(first?.new_count);
  return {sources,startedAt,finishedAt,ruleRevision:null,sourceTotalsKnown:known,totals,
    ...(newCount===undefined?{}:{newCount}),
    run:{state,startedAt,finishedAt,observedAt:safeDate(first?.run_observed_at),coverageMatchesRun:startedAt!==null}};
}

/** Keep all compact summaries based on actual counters, not a guessed complete run. */
export function compactRadarCounts(data:CoverageInfo|undefined|null){
  if(!data)return null;
  const h=data.health;
  if(h)return {processed:h.processed,scheduled:h.total,checked:h.good,gaps:h.limited+h.failed,
    open:Math.max(0,h.total-h.processed),monitored:0,known:true};
  if(!data.run?.coverageMatchesRun)return null;
  const totals=data.totals??summarizeRadarSources(data.sources);
  if(!totals.scheduled)return null;
  return {processed:totals.processed,scheduled:totals.scheduled,checked:totals.checked,
    gaps:Math.max(0,totals.processed-totals.checked-totals.monitored),
    open:Math.max(0,totals.scheduled-totals.processed),monitored:totals.monitored,known:data.sourceTotalsKnown!==false};
}
