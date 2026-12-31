import {publicSelectionPicks} from '../../../../lib/media-picks';
import {mediaQuery,mediaJson,readAllowed} from '../../../../lib/media-selection-db';
export const dynamic='force-dynamic';
export const runtime='nodejs';
export async function GET(request:Request){
 if(!readAllowed(request))return mediaJson({error:'Nicht erlaubt.'},403);
 const kind=new URL(request.url).searchParams.get('kind');
 if(kind!=='cinema'&&kind!=='streaming')return mediaJson({error:'Ungültiger Bereich.'},400);
 try{
  const rows=await mediaQuery('SELECT kind,position::text AS position,media_id,provider,media_type,title,year::text AS year,play_date,imdb_rating,imdb_url,reason,caveat,description_url,review_url,review_label,mood,new_since,checked_at,valid_until FROM public.freizeitblick_media_selection_feed WHERE kind=$1 ORDER BY position,media_id',[kind]);
  const items=publicSelectionPicks(rows,kind);
  if(!items)throw Error();
  return mediaJson({items});
 }catch{return mediaJson({error:'Persönliche Auswahl gerade nicht erreichbar.'},503);}
}
