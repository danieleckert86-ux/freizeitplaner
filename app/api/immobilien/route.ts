import {NextResponse} from 'next/server';
import {housingLocation,visibleHousingListings} from '../../../lib/housing-location';
import {housingBudgetMatches,housingCurrentListing,housingDisplayPrice,hiddenHousingQuery,housingActionQuery,parseHousingAction,type HiddenHousing} from '../../../lib/housing-visibility';
export const dynamic='force-dynamic';
export const runtime='nodejs';
const privateHeaders={'Cache-Control':'private, no-store'};

async function databaseRequest(connection:string,query:string,params:string[]){
 const response=await fetch('https://'+new URL(connection).hostname+'/sql',{
  method:'POST',
  headers:{'Content-Type':'application/json','Neon-Connection-String':connection,'Neon-Raw-Text-Output':'true','Neon-Array-Mode':'false'},
  body:JSON.stringify({query,params}),cache:'no-store',signal:AbortSignal.timeout(12000),
 });
 if(!response.ok)throw Error('Database unavailable');
 const data=await response.json();
 if(!Array.isArray(data.rows))throw Error('Database response invalid');
 return data.rows;
}

export async function GET(request:Request){
 const hidden=new URL(request.url).searchParams.get('ausgeblendet')==='1';
 if(hidden&&(process.env.VERCEL_ENV==='preview'||request.headers.get('sec-fetch-site')==='cross-site')){
  return NextResponse.json({error:'Nicht erlaubt.'},{status:403,headers:privateHeaders});
 }
 try{
  const connection=process.env.WOHNRADAR_DATABASE_URL;
  if(!connection) throw new Error('Missing configuration');
  if(hidden){
   const {query,params}=hiddenHousingQuery();
   const rows:Record<string,unknown>[]=await databaseRequest(connection,query,params);
   const items:HiddenHousing[]=rows.map(row=>{
    const district=typeof row.district==='string'?row.district:null;
    const location=housingLocation(district,row.address);
    return {id:String(row.id),category:String(row.category),title:String(row.title),district,
      eligible:(row.eligible===true||row.eligible==='t')&&(location==='A'||location==='B'||location==='C')};
   });
   return NextResponse.json({items},{headers:privateHeaders});
  }
  const query=`SELECT p.id::text, p.category,p.title,p.district,p.address,p.living_m2,p.plot_m2,p.garden_m2,p.garden_private,p.rooms,p.notes,p.score,p.first_seen,p.status,CASE WHEN p.status='reserved' OR l.status='reserved' THEN 'reserved' WHEN p.status='unverified' OR l.status='unverified' THEN 'unverified' ELSE 'active' END AS listing_status,l.status AS listing_availability,l.url,l.image_url,(${housingDisplayPrice}) AS price_eur,l.last_checked,s.name AS source FROM properties p JOIN LATERAL ${housingCurrentListing} LEFT JOIN public.freizeitblick_housing_rule_revision rules ON true LEFT JOIN sources s ON s.id=l.source_id WHERE p.status IN ('active','reserved','unverified') AND p.user_decision IS DISTINCT FROM 'excluded' AND (${housingBudgetMatches}) ORDER BY p.first_seen DESC,p.score DESC NULLS LAST`;
  const rows:({district?:unknown;address?:unknown}&Record<string,unknown>)[]=await databaseRequest(connection,query,[]);
  const items=visibleHousingListings(rows).map(({address, ...row})=>({
   ...row,
   address:(row.location==='A'||row.location==='B')&&typeof address==='string'
    && /^.+\s\d+[a-z]?(?:\s[a-z])?,\s*861\d{2}\s+Augsburg$/iu.test(address.trim()) ? address.trim() : null,
  }));
  return NextResponse.json({items},{headers:{'Cache-Control':'no-store'}});
 }catch{return NextResponse.json({error:hidden?'Ausgeblendete Immobilien sind gerade nicht erreichbar.':'Wohnradar ist gerade nicht erreichbar.'},{status:503,headers:privateHeaders});}
}

export async function POST(request:Request){
 const headers=privateHeaders;
 let sameOrigin=false;
 try{const origin=new URL(request.headers.get('origin')||'');sameOrigin=origin.host===(request.headers.get('host')||new URL(request.url).host)&&['http:','https:'].includes(origin.protocol)&&(process.env.VERCEL!=='1'||origin.protocol==='https:');}catch{}
 if(!sameOrigin||request.headers.get('sec-fetch-site')==='cross-site'||process.env.VERCEL_ENV==='preview')return NextResponse.json({error:'Nicht erlaubt.'},{status:403,headers});
 if(!request.headers.get('content-type')?.startsWith('application/json'))return NextResponse.json({error:'JSON erwartet.'},{status:415,headers});
 const parsed=parseHousingAction(await request.text().catch(()=>''));
 if(!parsed)return NextResponse.json({error:'Ungültige Immobilienaktion.'},{status:400,headers});
 const {id,action}=parsed;
 try{
  const connection=process.env.WOHNRADAR_DATABASE_URL;if(!connection)throw Error();
  const {query,params}=housingActionQuery(action,id);
  const rows=await databaseRequest(connection,query,params);
  if(!rows.length)return NextResponse.json({error:action==='restore'
   ?'Diese Immobilie ist nicht über Freizeitblick ausgeblendet.'
   :'Diese Immobilie konnte nicht über Freizeitblick ausgeblendet werden.'},{status:404,headers});
  return NextResponse.json({ok:true},{headers});
 }catch{return NextResponse.json({error:action==='restore'?'Wieder einblenden konnte nicht gespeichert werden.':'Ausblenden konnte nicht gespeichert werden.'},{status:503,headers});}
}
