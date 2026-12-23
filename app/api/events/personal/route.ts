import {NextResponse} from 'next/server';
import {publicPersonalEvent} from '../../../../lib/personal-events';

export const dynamic='force-dynamic';
export const runtime='nodejs';

export async function GET(){
 const headers={'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow'};
 try {
  const connection=process.env.WOHNRADAR_DATABASE_URL;
  if(!connection)throw Error();
  const host=new URL(connection).hostname;
  const query='SELECT id,title,category,event_date,end_date,start_time,location,description,price,url,availability,last_verified_at,image_url,image_credit,first_published_at FROM public.freizeitblick_events_feed ORDER BY event_date,start_time NULLS LAST,id';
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
  const items=payload.rows.map(publicPersonalEvent);
  if(items.some((item:unknown)=>item===null))throw Error();
  return NextResponse.json({items},{headers});
 }catch{
  return NextResponse.json({error:'Die Veranstaltungstipps sind gerade nicht erreichbar.'},{status:503,headers});
 }
}
