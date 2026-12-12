import {NextResponse} from 'next/server';
import {visibleHousingListings} from '../../../lib/housing-location';
export const dynamic='force-dynamic';
export const runtime='nodejs';
export async function GET(){
 try{
  const connection=process.env.WOHNRADAR_DATABASE_URL;
  if(!connection) throw new Error('Missing configuration');
  const host=new URL(connection).hostname;
  const query=`SELECT p.id::text, p.category,p.title,p.district,p.living_m2,p.plot_m2,p.garden_m2,p.garden_private,p.rooms,p.notes,p.score,p.first_seen,p.status,CASE WHEN p.status='reserved' OR l.status='reserved' THEN 'reserved' WHEN p.status='unverified' OR l.status='unverified' THEN 'unverified' ELSE 'active' END AS listing_status,l.status AS listing_availability,l.url,l.image_url,l.observed_price_eur AS price_eur,l.last_checked,s.name AS source FROM properties p JOIN LATERAL (SELECT * FROM listings WHERE property_id=p.id AND status IN ('active','unverified','reserved') ORDER BY CASE status WHEN 'active' THEN 0 WHEN 'reserved' THEN 1 ELSE 2 END,last_checked DESC NULLS LAST,id DESC LIMIT 1) l ON true LEFT JOIN sources s ON s.id=l.source_id WHERE p.status IN ('active','reserved','unverified') AND p.user_decision IS DISTINCT FROM 'excluded' ORDER BY p.first_seen DESC,p.score DESC NULLS LAST`;
  const r=await fetch('https://'+host+'/sql',{method:'POST',headers:{'Content-Type':'application/json','Neon-Connection-String':connection,'Neon-Raw-Text-Output':'true','Neon-Array-Mode':'false'},body:JSON.stringify({query,params:[]}),cache:'no-store',signal:AbortSignal.timeout(12000)});
  if(!r.ok)throw new Error('Database unavailable');
  const data=await r.json();
  return NextResponse.json({items:visibleHousingListings(data.rows??[])},{headers:{'Cache-Control':'no-store'}});
 }catch{return NextResponse.json({error:'Wohnradar ist gerade nicht erreichbar.'},{status:503});}
}

export async function POST(request:Request){
 const headers={'Cache-Control':'private, no-store'};
 let sameOrigin=false;
 try{const origin=new URL(request.headers.get('origin')||'');sameOrigin=origin.host===(request.headers.get('host')||new URL(request.url).host)&&['http:','https:'].includes(origin.protocol)&&(process.env.VERCEL!=='1'||origin.protocol==='https:');}catch{}
 if(!sameOrigin||request.headers.get('sec-fetch-site')==='cross-site'||process.env.VERCEL_ENV==='preview')return NextResponse.json({error:'Nicht erlaubt.'},{status:403,headers});
 if(!request.headers.get('content-type')?.startsWith('application/json'))return NextResponse.json({error:'JSON erwartet.'},{status:415,headers});
 let id:string;
 try{const raw=await request.text();if(raw.length>1024)throw Error();const body=JSON.parse(raw);if(typeof body.id!=='string'||!/^[1-9][0-9]{0,17}$/.test(body.id))throw Error();id=body.id;}catch{return NextResponse.json({error:'Ungültige Immobilie.'},{status:400,headers});}
 try{
 const connection=process.env.WOHNRADAR_DATABASE_URL;if(!connection)throw Error();
 const query="UPDATE properties SET user_decision='excluded',user_reason=CASE WHEN user_decision='excluded' THEN user_reason ELSE 'Manuell im Freizeitblick ausgeblendet' END WHERE id=$1::bigint RETURNING id::text";
 const r=await fetch('https://'+new URL(connection).hostname+'/sql',{method:'POST',headers:{'Content-Type':'application/json','Neon-Connection-String':connection,'Neon-Raw-Text-Output':'true','Neon-Array-Mode':'false'},body:JSON.stringify({query,params:[id]}),cache:'no-store',signal:AbortSignal.timeout(12000)});
 if(!r.ok)throw Error();const data=await r.json();if(!data.rows?.length)return NextResponse.json({error:'Immobilie nicht gefunden.'},{status:404,headers});
 return NextResponse.json({ok:true},{headers});
 }catch{return NextResponse.json({error:'Ausblenden konnte nicht gespeichert werden.'},{status:503,headers});}
}
