import {loadKayak,loadKayakHistory} from '../../../lib/kayak';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=60;
export async function GET(request:Request){const history=new URL(request.url).searchParams.get('history')==='1';return Response.json(history?await loadKayakHistory():await loadKayak(),{headers:{'Cache-Control':'private, no-store'}});}
