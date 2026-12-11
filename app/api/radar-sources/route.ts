import {NextResponse} from 'next/server';
import {projectHousingSources,projectJobSources} from '../../../lib/radar-sources';

export const dynamic='force-dynamic';
export const runtime='nodejs';

export async function GET(request:Request){
  const headers={'Cache-Control':'no-store'};
  const area=new URL(request.url).searchParams.get('area');
  if(area!=='jobs'&&area!=='housing')return NextResponse.json({error:'Ungültiger Bereich.'},{status:400,headers});
  try {
    const connection=process.env.WOHNRADAR_DATABASE_URL;
    if(!connection)throw Error();
    const host=new URL(connection).hostname;
    const query=area==='jobs'
      ?'SELECT name FROM public.freizeitblick_job_sources ORDER BY name'
      :'SELECT name,status,run_started_at,run_finished_at FROM public.freizeitblick_housing_sources ORDER BY name';
    const response=await fetch('https://'+host+'/sql',{
      method:'POST',
      headers:{'Content-Type':'application/json','Neon-Connection-String':connection,'Neon-Raw-Text-Output':'true','Neon-Array-Mode':'false'},
      body:JSON.stringify({query,params:[]}),
      cache:'no-store',
      signal:AbortSignal.timeout(12000),
    });
    if(!response.ok)throw Error();
    const payload=await response.json();
    if(!Array.isArray(payload.rows))throw Error();
    return NextResponse.json(area==='jobs'?projectJobSources(payload.rows):projectHousingSources(payload.rows),{headers});
  }catch{
    return NextResponse.json({error:'Quellenübersicht ist gerade nicht erreichbar.'},{status:503,headers});
  }
}
