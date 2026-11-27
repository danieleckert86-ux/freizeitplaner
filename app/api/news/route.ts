import {loadTopicNews} from '../../../lib/news-topics';
import {loadTopNews} from '../../../lib/news';
export const dynamic='force-dynamic';
export const runtime='nodejs';
export const maxDuration=30;
export async function GET(){const [edition,topics]=await Promise.all([loadTopNews(),loadTopicNews()]);return Response.json({...edition,topics},{headers:{'Cache-Control':'public, max-age=60, s-maxage=300, stale-while-revalidate=60','X-Robots-Tag':'noindex, nofollow'}});}
