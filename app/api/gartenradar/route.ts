import {NextResponse} from 'next/server';
import {projectGardenFeed} from '../../../lib/garden-feed';
export const dynamic='force-dynamic';
export const runtime='nodejs';

export async function GET(){
  const headers={'Cache-Control':'no-store'};
  try{
    const connection=process.env.WOHNRADAR_DATABASE_URL;
    if(!connection)throw Error();
    const host=new URL(connection).hostname;
    const response=await fetch('https://'+host+'/sql',{
      method:'POST',
      headers:{'Content-Type':'application/json','Neon-Connection-String':connection,'Neon-Raw-Text-Output':'true','Neon-Array-Mode':'false'},
      body:JSON.stringify({query:'SELECT source,title,url,location,offer_kind,area_m2,price_note,checked_at FROM public.freizeitblick_garden_feed ORDER BY checked_at DESC, title, url',params:[]}),
      cache:'no-store',
      signal:AbortSignal.timeout(12000),
    });
    if(!response.ok)throw Error();
    const payload=await response.json();
    if(!Array.isArray(payload.rows))throw Error();
    return NextResponse.json({listings:projectGardenFeed(payload.rows)},{headers});
  }catch{
    return NextResponse.json({error:'Gartenradar gerade nicht erreichbar.'},{status:503,headers});
  }
}
