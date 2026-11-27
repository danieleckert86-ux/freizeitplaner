import {loadSwimming} from '../../../lib/swimming';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=30;
export async function GET(){return Response.json(await loadSwimming(),{headers:{'Cache-Control':'private, no-store'}});}
