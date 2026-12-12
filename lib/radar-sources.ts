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
export type RadarKind='jobs'|'housing';
export type HousingSource={name:string;status:HousingStatus;checkedAt?:string|null};
export type RuleRevision={version:string;updatedAt:string};
export type HousingRunState='running'|'partial'|'completed'|'failed'|'unknown'|'never';
export type HousingRun={state:HousingRunState;startedAt:string|null;finishedAt:string|null;observedAt:string|null;coverageMatchesRun:boolean};
export type RadarInfo={sources:HousingSource[];startedAt:string|null;finishedAt:string|null;ruleRevision:RuleRevision|null;run?:HousingRun};
export type JobInfo=RadarInfo & {names:string[]};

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
    byName.set(name,{name,status,checkedAt:safeDate(row.checked_at)});
  }
  const sources=[...byName.values()].sort((a,b)=>a.name.localeCompare(b.name,'de'));
  return {names:sources.map(x=>x.name),sources,ruleRevision:null,startedAt:safeDate(rows[0]?.run_started_at),finishedAt:safeDate(rows[0]?.run_finished_at)};
}

export function projectHousingSources(rows:Record<string,unknown>[]):RadarInfo{
  const sources:HousingSource[]=[];
  for(const row of rows){
    const name=nameOf(row);
    if(!name)continue;
    const status=typeof row.status==='string' && Object.hasOwn(housingStatus,row.status) ? row.status as HousingStatus : 'not_checked';
    const checkedAt=safeDate(row.checked_at);
    sources.push(checkedAt?{name,status,checkedAt}:{name,status});
  }
  sources.sort((a,b)=>a.name.localeCompare(b.name,'de'));
  const ver=rows[0]?.rule_version, updatedAt=safeDate(rows[0]?.rule_updated_at);
  const ruleRevision=typeof ver==='string' && /^\d{1,4}(?:\.\d{1,4}){0,3}$/.test(ver) && updatedAt?{version:ver,updatedAt}:null;
  const first=rows[0];
  const startedAt=safeDate(first?.run_started_at);
  const aStarted=safeDate(first?.activity_started_at), aFinished=safeDate(first?.activity_finished_at);
  const active=first?.activity_live===true||first?.activity_live==='t';
  const raw=first?.activity_state;
  const state:HousingRunState=aFinished?(raw==='failed'?'failed':raw==='partial'?'partial':raw==='completed'?'completed':'unknown'):
    raw==='running'&&aStarted&&active?'running':aStarted?'unknown':'never';
  return {sources,ruleRevision,startedAt,finishedAt:safeDate(first?.run_finished_at),run:{state,startedAt:aStarted,finishedAt:aFinished,observedAt:safeDate(first?.activity_observed_at),coverageMatchesRun:aStarted!==null&&aStarted===startedAt}};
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
  return revision.version==='3.6'&&revision.updatedAt==='2026-12-12T09:30:26.209Z'?'current':'changed';
}
