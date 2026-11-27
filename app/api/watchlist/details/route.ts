import {getWatchlistCatalog} from '../../../../lib/watchlist-catalog';
import {validCatalogTarget} from '../../../../lib/watchlist-availability';
import {getStreamingTrailer} from '../../../../lib/streaming-trailer';
import {youtubeTrailer} from '../../../../lib/media-watchlist';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=60;
export async function GET(request:Request){
 const params=new URL(request.url).searchParams;
 const target=params.get('path')||params.get('id')||'';
 if(!validCatalogTarget(target))return Response.json({error:'Ungültiger Titel.'},{status:400});
 const result=await getWatchlistCatalog(target);
 if(params.get('trailer')==='1'&&result.id&&result.title&&result.url&&result.type){
  const video=await getStreamingTrailer({id:result.id,title:result.title,type:result.type,url:result.url,year:result.year,imdbId:result.imdbId,addedAt:''});
  const trailer=youtubeTrailer(video.youtubeId,video.language==='de'?'Trailer · DE':'Trailer');
  if(trailer)return Response.json({...result,trailer},{headers:{'Cache-Control':'private, no-store'}});
 }
 return Response.json(result,{headers:{'Cache-Control':'private, no-store'}});
}
