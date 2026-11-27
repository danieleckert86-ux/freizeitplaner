import {loadFleaMarkets} from '../../../lib/flea-markets';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=120;
export async function GET(){return Response.json(await loadFleaMarkets(),{headers:{'Cache-Control':'private, no-store'}});}
