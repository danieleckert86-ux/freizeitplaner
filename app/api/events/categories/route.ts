import {loadEventCategory,type EventCategory} from '../../../../lib/event-categories';
export const runtime='nodejs';export const dynamic='force-dynamic';export const maxDuration=120;
export async function GET(request:Request){const category=new URL(request.url).searchParams.get('category')||'cityfest';if(!['cityfest','spoken','outdoor','talks','concerts'].includes(category))return Response.json({error:'Unbekannte Kategorie.'},{status:400});return Response.json(await loadEventCategory(category as EventCategory),{headers:{'Cache-Control':'private, no-store'}});}
