import {loadBikeStatus} from '../../../../lib/bike-status';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=30;
export async function GET(){return Response.json(await loadBikeStatus(),{headers:{'Cache-Control':'no-store'}});}
