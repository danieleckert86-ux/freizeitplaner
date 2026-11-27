import {loadHighlights} from '../../../lib/event-highlights';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=120;
export async function GET(){return Response.json(await loadHighlights(),{headers:{'Cache-Control':'private, no-store'}});}
