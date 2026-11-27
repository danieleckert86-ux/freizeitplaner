import {readSharedWatchlist,updateSharedWatchlist} from '../../../lib/shared-watchlist-store';
import {validateOperations} from '../../../lib/shared-watchlist';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=60;
const headers={'Cache-Control':'private, no-store'};
export async function GET(){
 try{return Response.json(await readSharedWatchlist(),{headers});}
 catch{return Response.json({error:'Die gemeinsame Merkliste ist gerade nicht erreichbar. Deine lokale Kopie bleibt erhalten.'},{status:503,headers});}
}
export async function POST(request:Request){
 // This personal app is protected by Vercel Authentication. Mutations also require same-origin JSON.
 let sameOrigin=false;
 try{const origin=new URL(request.headers.get('origin')||'');sameOrigin=origin.host===(request.headers.get('host')||new URL(request.url).host)&&['http:','https:'].includes(origin.protocol)&&(process.env.VERCEL!=='1'||origin.protocol==='https:');}catch{}
 if(!sameOrigin||request.headers.get('sec-fetch-site')==='cross-site')return Response.json({error:'Nicht erlaubter Ursprung.'},{status:403,headers});
 if(!request.headers.get('content-type')?.startsWith('application/json'))return Response.json({error:'JSON erwartet.'},{status:415,headers});
 if(process.env.VERCEL_ENV==='preview')return Response.json({error:'Vorschauen ändern die persönliche Merkliste nicht.'},{status:403,headers});
 let operations;
 try{
  if(Number(request.headers.get('content-length')||0)>1_000_000)throw Error();
  const raw=await request.text();if(raw.length>1_000_000)throw Error();
  operations=validateOperations(JSON.parse(raw).operations);
 }catch{return Response.json({error:'Die Änderungen konnten nicht gelesen werden.'},{status:400,headers});}
 try{return Response.json(await updateSharedWatchlist(operations),{headers});}
 catch{return Response.json({error:'Synchronisierung gerade nicht möglich. Die Änderungen bleiben auf diesem Gerät vorgemerkt.'},{status:503,headers});}
}
