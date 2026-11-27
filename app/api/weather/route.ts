import {loadWeather} from '../../../lib/kayak';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=60;
export async function GET(){return Response.json(await loadWeather(),{headers:{'Cache-Control':'private, no-store'}});}
