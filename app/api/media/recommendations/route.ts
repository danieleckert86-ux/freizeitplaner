import {NextResponse} from 'next/server';
import {publicMediaPicks} from '../../../../lib/media-picks';
export const dynamic='force-dynamic';
export const runtime='nodejs';

export async function GET(request:Request){
 const headers={'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow'};
 const kind=new URL(request.url).searchParams.get('kind');
 if(kind!=='cinema'&&kind!=='streaming')return NextResponse.json({error:'Ungültiger Empfehlungsbereich.'},{status:400,headers});
 try{
  const connection=process.env.WOHNRADAR_DATABASE_URL;
  if(!connection)throw Error();
  const host=new URL(connection).hostname;
  const query='SELECT kind,position::text AS position,media_id,provider,media_type,title,year::text AS year,play_date,imdb_rating,imdb_url,reason,caveat,description_url,review_url,review_label,checked_at,valid_until FROM public.freizeitblick_media_picks_feed WHERE kind=$1 ORDER BY position';
  const response=await fetch('https://'+host+'/sql',{method:'POST',headers:{'Content-Type':'application/json','Neon-Connection-String':connection,'Neon-Raw-Text-Output':'true','Neon-Array-Mode':'false'},body:JSON.stringify({query,params:[kind]}),cache:'no-store',signal:AbortSignal.timeout(12000)});
  if(!response.ok)throw Error();
  const payload=await response.json(),items=publicMediaPicks(payload.rows,kind);
  if(!items)throw Error();
  return NextResponse.json({items},{headers});
 }catch{return NextResponse.json({error:'Persönliche Empfehlungen gerade nicht erreichbar.'},{status:503,headers});}
}
