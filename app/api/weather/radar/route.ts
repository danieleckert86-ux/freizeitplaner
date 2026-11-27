import {loadRadar} from '../../../../lib/radar';
export const runtime='nodejs';export const dynamic='force-dynamic';
export async function GET(){return Response.json(await loadRadar(),{headers:{'Cache-Control':'private, no-store'}});}
