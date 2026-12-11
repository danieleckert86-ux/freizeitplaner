import {NextResponse} from 'next/server';
import {publicJob} from '../../../lib/job-feed';

export const dynamic='force-dynamic';
export const runtime='nodejs';

export async function GET(){
  const headers={'Cache-Control':'no-store'};
  try {
    const connection=process.env.WOHNRADAR_DATABASE_URL;
    if(!connection) throw Error();
    const host=new URL(connection).hostname;
    const query='SELECT id,title,employer,location,url,first_published_at FROM public.freizeitblick_jobs_feed ORDER BY first_published_at DESC,id DESC LIMIT 100';
    const response=await fetch('https://'+host+'/sql',{
      method:'POST',
      headers:{'Content-Type':'application/json','Neon-Connection-String':connection,'Neon-Raw-Text-Output':'true','Neon-Array-Mode':'false'},
      body:JSON.stringify({query,params:[]}),
      cache:'no-store',
      signal:AbortSignal.timeout(12000),
    });
    if(!response.ok) throw Error();
    const payload=await response.json();
    if(!Array.isArray(payload.rows)) throw Error();
    const items=payload.rows.map(publicJob).filter(Boolean);
    return NextResponse.json({items},{headers});
  } catch {
    return NextResponse.json({error:'Der Jobradar ist gerade nicht erreichbar.'},{status:503,headers});
  }
}
