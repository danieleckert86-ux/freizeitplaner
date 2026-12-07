import {NextResponse} from 'next/server';
export const dynamic='force-dynamic';
export const runtime='nodejs';
export async function GET(){
 try{
  const connection=process.env.WOHNRADAR_DATABASE_URL;
  if(!connection) throw new Error('Missing configuration');
  const host=new URL(connection).hostname;
  const query=`SELECT p.id::text, p.category,p.title,p.district,p.living_m2,p.plot_m2,p.garden_m2,p.garden_private,p.rooms,p.notes,p.score,p.first_seen,p.status,l.status AS listing_status,l.url,l.image_url,l.observed_price_eur AS price_eur,l.last_checked,s.name AS source FROM properties p JOIN LATERAL (SELECT * FROM listings WHERE property_id=p.id AND status IN ('active','unconfirmed','reserved') ORDER BY (status='active') DESC,last_checked DESC NULLS LAST,id DESC LIMIT 1) l ON true LEFT JOIN sources s ON s.id=l.source_id WHERE p.user_decision IS DISTINCT FROM 'excluded' ORDER BY p.first_seen DESC,p.score DESC NULLS LAST`;
  const r=await fetch('https://'+host+'/sql',{method:'POST',headers:{'Content-Type':'application/json','Neon-Connection-String':connection,'Neon-Raw-Text-Output':'true','Neon-Array-Mode':'false'},body:JSON.stringify({query,params:[]}),cache:'no-store',signal:AbortSignal.timeout(12000)});
  if(!r.ok)throw new Error('Database unavailable');
  const data=await r.json();
  return NextResponse.json({items:data.rows??[]},{headers:{'Cache-Control':'no-store'}});
 }catch{return NextResponse.json({error:'Wohnradar ist gerade nicht erreichbar.'},{status:503});}
}
