import {allowedDate,berlinDate,getProgram} from '../../../lib/cinema';
export const runtime='nodejs';export const dynamic='force-dynamic';export const maxDuration=60;
export async function GET(request:Request){const date=new URL(request.url).searchParams.get('date')||berlinDate();if(!allowedDate(date))return Response.json({error:'Bitte einen Tag innerhalb der nächsten sieben Tage wählen.'},{status:400});return Response.json(await getProgram(date),{headers:{'Cache-Control':'private, no-store'}});}
