import {loadBees} from '../../../lib/bees';
export const runtime='nodejs';export const dynamic='force-dynamic';export const maxDuration=60;
export async function GET(request:Request){const days=Number(new URL(request.url).searchParams.get('days')||7);if(![1,7,30,365].includes(days))return Response.json({error:'Ungültiger Zeitraum.'},{status:400});return Response.json(await loadBees(days),{headers:{'Cache-Control':'private, no-store'}});}
