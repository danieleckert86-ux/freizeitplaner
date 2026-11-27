import {loadSledStatus} from '../../../../lib/sled-status';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=60;
export async function GET(){return Response.json(await loadSledStatus(),{headers:{'Cache-Control':'public, max-age=300, s-maxage=1800, stale-while-revalidate=300'}});}
