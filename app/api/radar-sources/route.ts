import {NextResponse} from 'next/server';
import {projectGardenSources,projectHousingSources,projectJobSources} from '../../../lib/radar-sources';

export const dynamic='force-dynamic';
export const runtime='nodejs';

export async function GET(request:Request){
  const headers={'Cache-Control':'no-store'};
  const area=new URL(request.url).searchParams.get('area');
  if(area!=='jobs'&&area!=='housing'&&area!=='garden')return NextResponse.json({error:'Ungültiger Bereich.'},{status:400,headers});
  try {
    const connection=process.env.WOHNRADAR_DATABASE_URL;
    if(!connection)throw Error();
    const host=new URL(connection).hostname;
    const coverageQuery=area==='jobs'
      ?`SELECT name,status,checked_at,run_started_at,run_finished_at,statement_timestamp() AS run_observed_at,(SELECT count(*) FROM public.freizeitblick_jobs_feed j WHERE j.first_published_at>=c.run_started_at AND j.first_published_at<=coalesce(c.run_finished_at,statement_timestamp())) AS new_count FROM public.freizeitblick_job_coverage c ORDER BY name`
      :`WITH latest AS (SELECT id,run_state,started_at,finished_at FROM public.search_runs WHERE run_state <> 'legacy' OR cardinality(expected_source_ids)>0 ORDER BY started_at DESC NULLS LAST,id DESC LIMIT 1) SELECT h.*, q.name,q.status,q.checked_at,to_jsonb(q)->>'reason_code' AS reason_code,q.run_started_at,q.run_finished_at,v.version AS rule_version,v.updated_at AS rule_updated_at,r.run_state AS activity_state,r.started_at AS activity_started_at,r.finished_at AS activity_finished_at,clock_timestamp() AS activity_observed_at,EXISTS(SELECT 1 FROM public.wohnradar_worker w WHERE w.run_id=r.id AND w.lease_until>clock_timestamp()) AS activity_live FROM (SELECT 1) a LEFT JOIN public.freizeitblick_housing_sources q ON true LEFT JOIN public.freizeitblick_housing_rule_revision v ON true LEFT JOIN latest r ON true LEFT JOIN public.freizeitblick_run_health h ON h.id=r.id ORDER BY q.name`;
    const query=area==='garden'?'SELECT *,statement_timestamp() AS run_observed_at FROM public.freizeitblick_garden_coverage ORDER BY name':`SELECT base.*, counts.listing_counts FROM (${coverageQuery}) base
      LEFT JOIN LATERAL (
        SELECT jsonb_agg(jsonb_build_object('scope',scope,'checked',checked_count,'total',total_count,'basis',coverage_basis,'status',to_jsonb(lc)->>'coverage_status','checkedAt',to_jsonb(lc)->>'coverage_checked_at','reasonCode',to_jsonb(lc)->>'reason_code') ORDER BY scope) AS listing_counts
        FROM public.freizeitblick_listing_coverage lc
        WHERE area=$1 AND source_name=base.name AND run_started_at=base.run_started_at
      ) counts ON TRUE ORDER BY base.name`;
    const response=await fetch('https://'+host+'/sql',{
      method:'POST',
      headers:{'Content-Type':'application/json','Neon-Connection-String':connection,'Neon-Raw-Text-Output':'true','Neon-Array-Mode':'false'},
      body:JSON.stringify({query,params:area==='garden'?[]:[area]}),
      cache:'no-store',
      signal:AbortSignal.timeout(12000),
    });
    if(!response.ok)throw Error();
    const payload=await response.json();
    if(!Array.isArray(payload.rows))throw Error();
    return NextResponse.json(area==='garden'?projectGardenSources(payload.rows):area==='jobs'?projectJobSources(payload.rows):projectHousingSources(payload.rows),{headers});
  }catch{
    return NextResponse.json({error:'Quellenübersicht ist gerade nicht erreichbar.'},{status:503,headers});
  }
}
