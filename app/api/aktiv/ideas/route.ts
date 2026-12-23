import {NextResponse} from 'next/server';
import {parseLeisureEdition} from '../../../../lib/personal-leisure';

export const dynamic='force-dynamic';
export const runtime='nodejs';

export async function GET(){
 const headers={'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow'};
 try {
  const connection=process.env.WOHNRADAR_DATABASE_URL;
  if(!connection)throw Error();
  const host=new URL(connection).hostname;
  const query='SELECT edition_date,published_at,status,today_ideas,weekend_ideas FROM public.freizeitblick_leisure_feed';
  const response=await fetch('https://'+host+'/sql',{
   method:'POST',
   headers:{'Content-Type':'application/json','Neon-Connection-String':connection,'Neon-Raw-Text-Output':'true','Neon-Array-Mode':'false'},
   body:JSON.stringify({query,params:[]}),
   cache:'no-store',
   signal:AbortSignal.timeout(12000),
  });
  if(!response.ok)throw Error();
  const payload=await response.json();
  if(!Array.isArray(payload.rows)||payload.rows.length>1)throw Error();
  if(payload.rows.length===0)return NextResponse.json({edition:null},{headers});
  const edition=parseLeisureEdition(payload.rows[0]);
  if(!edition)throw Error();
  return NextResponse.json({edition},{headers});
 }catch{
  return NextResponse.json({error:'Die Freizeittipps sind gerade nicht erreichbar.'},{status:503,headers});
 }
}
