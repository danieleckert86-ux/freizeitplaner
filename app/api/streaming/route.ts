import {annotateStreamingAnime} from '../../../lib/media-tags';
import {getStreamingWeek,streamingProvider} from '../../../lib/streaming';
export const runtime='nodejs';export const dynamic='force-dynamic';export const maxDuration=120;
export async function GET(request:Request){const provider=streamingProvider(new URL(request.url).searchParams.get('provider'));if(!provider)return Response.json({error:'Unbekannter Streaming-Anbieter.'},{status:400});const week=await getStreamingWeek(provider);return Response.json({...week,titles:await annotateStreamingAnime(week.titles)},{headers:{'Cache-Control':'private, no-store'}});}
