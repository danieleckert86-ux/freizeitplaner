import {loadWalkStatus} from '../../../../lib/walk-status';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=30;
export async function GET(){return Response.json(await loadWalkStatus(),{headers:{'Cache-Control':'no-store'}});}
