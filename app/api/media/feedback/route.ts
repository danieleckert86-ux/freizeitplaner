import {mediaJson,mediaQuery,readAllowed,writeAllowed} from '../../../../lib/media-selection-db';
import {parseFeedback,parseFeedbackAction} from '../../../../lib/media-feedback';
export const dynamic='force-dynamic';
export const runtime='nodejs';
const columns='imdb_id,title,year::text AS year,media_type,rating,watched,updated_at';
export async function GET(request:Request){
 if(!readAllowed(request))return mediaJson({error:'Nicht erlaubt.'},403);
 try{const items=parseFeedback(await mediaQuery('SELECT '+columns+' FROM public.freizeitblick_media_feedback ORDER BY updated_at DESC'));if(!items)throw Error();return mediaJson({items});}
 catch{return mediaJson({error:'Bewertungen gerade nicht erreichbar.'},503);}
}
export async function POST(request:Request){
 if(!writeAllowed(request))return mediaJson({error:'Nicht erlaubt.'},403);
 if(!request.headers.get('content-type')?.startsWith('application/json'))return mediaJson({error:'JSON erwartet.'},415);
 let parsed;try{const raw=await request.text();if(raw.length>1500)throw Error();parsed=parseFeedbackAction(JSON.parse(raw));}catch{}
 if(!parsed)return mediaJson({error:'Ungültige Bewertung.'},400);
 try{
  const {imdbId,action,rating}=parsed;
  const rows=action==='restore'?await mediaQuery('UPDATE public.freizeitblick_media_feedback SET watched=false,updated_at=now() WHERE imdb_id=$1 RETURNING '+columns,[imdbId]):
  await mediaQuery(`WITH target AS (
    SELECT title,year,media_type FROM public.freizeitblick_media_selection_feed WHERE imdb_url IN ('https://www.imdb.com/title/'||$1||'/','https://www.imdb.com/title/'||$1)
    UNION ALL SELECT title,year,media_type FROM public.freizeitblick_media_feedback WHERE imdb_id=$1 LIMIT 1
   ) INSERT INTO public.freizeitblick_media_feedback(imdb_id,title,year,media_type,rating,watched)
   SELECT $1,title,year,media_type,$2,true FROM target
   ON CONFLICT(imdb_id) DO UPDATE SET rating=EXCLUDED.rating,watched=true,updated_at=now()
   RETURNING `+columns,[imdbId,rating]);
  const items=parseFeedback(rows);
  if(!items||items.length!==1)return mediaJson({error:'Titel nicht gefunden.'},404);
  return mediaJson({item:items[0]});
 }catch{return mediaJson({error:'Bewertung konnte nicht gespeichert werden.'},503);}
}
