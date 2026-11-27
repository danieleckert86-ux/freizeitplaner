import {getGoodbye} from '../../../../lib/goodbye';
export const runtime='nodejs';export const dynamic='force-dynamic';export const maxDuration=120;
export async function GET(){return Response.json(await getGoodbye(),{headers:{'Cache-Control':'private, no-store'}});}
