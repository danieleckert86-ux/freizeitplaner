import {buildDecision,cityRainForecast} from '../../../../lib/cycling-forecast';
import {cachedPublic} from '../../../../lib/public-cache';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=60;
export async function GET(){const [cycling,rain]=await Promise.all([cachedPublic('cycling:v1',15*60000,()=>buildDecision()),cachedPublic('city-rain:v1',15*60000,cityRainForecast)]);return Response.json({cycling,rain},{headers:{'Cache-Control':'private, no-store'}});}
