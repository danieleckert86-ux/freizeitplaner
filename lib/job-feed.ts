export type Job = {id:string; title:string; employer:string; location:string; url:string; first_published_at:string};
export const HIDDEN_JOBS = 'freizeitblick:jobs:hidden:v1';

function jobId(id:unknown): id is string {
  return typeof id==='string' && /^[1-9][0-9]{0,18}$/.test(id);
}

export function parseHiddenJobs(raw:string|null): Set<string> {
  try {
    const ids:unknown=JSON.parse(raw ?? '[]');
    return new Set(Array.isArray(ids) ? ids.filter(jobId) : []);
  } catch { return new Set(); }
}

export function storeHiddenJobs(storage:Pick<Storage,'getItem'|'setItem'>,id:string):Set<string> {
  if(!jobId(id)) throw new Error('Invalid job ID');
  const ids=parseHiddenJobs(storage.getItem(HIDDEN_JOBS));
  ids.add(id);
  storage.setItem(HIDDEN_JOBS,JSON.stringify([...ids]));
  return ids;
}

export function visibleJobs(jobs:Job[],hidden:Set<string>):Job[] {
  return jobs.filter(job=>!hidden.has(job.id));
}

export function publicJob(row:unknown):Job|null {
  if(typeof row!=='object' || row===null) return null;
  const {id,title,employer,location,url,first_published_at}=row as Record<string,unknown>;
  if(!jobId(id) || typeof title!=='string' || typeof employer!=='string' || typeof location!=='string' ||
      typeof first_published_at!=='string' || !Number.isFinite(Date.parse(first_published_at)) || typeof url!=='string') return null;
  try {
    const link=new URL(url);
    if(link.protocol!=='https:' || link.username || link.password) return null;
    return {id,title,employer,location,url:link.href,first_published_at};
  } catch { return null; }
}
