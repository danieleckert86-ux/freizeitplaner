import {parseFind,parseFindAction} from '../../../lib/hidden-finds';
export const dynamic='force-dynamic';
export const runtime='nodejs';
const headers={'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow'};
const json=(data:unknown,status=200)=>Response.json(data,{status,headers});
async function query(sql:string,params:string[]=[]){
 const connection=process.env.WOHNRADAR_DATABASE_URL;if(!connection)throw Error();
 const response=await fetch('https://'+new URL(connection).hostname+'/sql',{method:'POST',headers:{'Content-Type':'application/json','Neon-Connection-String':connection,'Neon-Raw-Text-Output':'true','Neon-Array-Mode':'false'},body:JSON.stringify({query:sql,params}),cache:'no-store',signal:AbortSignal.timeout(12000)});
 if(!response.ok)throw Error();const result=await response.json();if(!Array.isArray(result.rows))throw Error();return result.rows as unknown[];
}
export async function GET(request:Request){
 if(request.headers.get('sec-fetch-site')==='cross-site'||process.env.VERCEL_ENV==='preview')return json({error:'Nicht erlaubt.'},403);
 try{const rows=await query('SELECT kind,item_key,title FROM public.freizeitblick_hidden_finds ORDER BY hidden_at DESC,kind,item_key');const items=rows.map(parseFind);if(items.some(x=>!x))throw Error();return json({items});}
 catch{return json({error:'Ausgeblendete Treffer sind gerade nicht erreichbar.'},503);}
}
export async function POST(request:Request){
 // The personal app uses Vercel Authentication. Reject cross-origin and preview writes as for Wohnradar.
 let sameOrigin=false;try{const origin=new URL(request.headers.get('origin')||'');sameOrigin=origin.host===(request.headers.get('host')||new URL(request.url).host)&&['http:','https:'].includes(origin.protocol)&&(process.env.VERCEL!=='1'||origin.protocol==='https:');}catch{}
 if(!sameOrigin||request.headers.get('sec-fetch-site')==='cross-site'||process.env.VERCEL_ENV==='preview')return json({error:'Nicht erlaubt.'},403);
 if(!request.headers.get('content-type')?.startsWith('application/json'))return json({error:'JSON erwartet.'},415);
 let parsed;try{if(Number(request.headers.get('content-length')||0)>5000)throw Error();const raw=await request.text();if(raw.length>5000)throw Error();parsed=parseFindAction(JSON.parse(raw));}catch{}
 if(!parsed)return json({error:'Ungültige Aktion.'},400);
 const {action,find:{kind,item_key,title}}=parsed;
 try{if(action==='hide')await query('INSERT INTO public.freizeitblick_hidden_finds(kind,item_key,title) VALUES ($1,$2,$3) ON CONFLICT(kind,item_key) DO NOTHING RETURNING item_key',[kind,item_key,title]);
 else await query('DELETE FROM public.freizeitblick_hidden_finds WHERE kind=$1 AND item_key=$2 RETURNING item_key',[kind,item_key]);return json({ok:true});}
 catch{return json({error:'Änderung konnte nicht gespeichert werden.'},503);}
}
