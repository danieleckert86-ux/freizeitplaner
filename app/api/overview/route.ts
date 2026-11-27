import {loadSource,sources} from '../../../lib/sources';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=30;
export async function GET(request:Request){const id=new URL(request.url).searchParams.get('source');if(id&&!sources.some(s=>s.id===id&&s.id!=='muehle'))return Response.json({error:'Unbekannte Quelle.'},{status:400});return Response.json(await Promise.all(sources.filter(s=>s.id!=='muehle'&&(!id||s.id===id)).map(loadSource)),{headers:{'Cache-Control':'private, no-store'}});}
