import {loadEventCategory,type EventCategory,type CategoryOverview} from '../../../../lib/event-categories';
import {loadFleaMarkets} from '../../../../lib/flea-markets';
import {mergeEventWeek,type WeekSource,tipCategories} from '../../../../lib/event-week';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=120;
export async function GET(request:Request){
 const period=new URL(request.url).searchParams.get('period')==='all'?'all':'week';
 const categories:EventCategory[]=['concerts','spoken','cityfest','outdoor','talks'];
 // Reuse the same source caches as the individual category pages.
 const results=await Promise.allSettled([...categories.map(loadEventCategory),loadFleaMarkets()]);
 const overviews:CategoryOverview[]=[],failures:WeekSource[]=[];
 for(let i=0;i<categories.length;i++){
  const result=results[i];
  if(result.status==='fulfilled')overviews.push(result.value as CategoryOverview);
  else failures.push({id:'failed:'+categories[i],name:tipCategories.find(t=>t.id===categories[i])?.label||'Reisevorträge',url:'',status:'error',checkedAt:null,error:'Kategorie derzeit nicht abrufbar.'});
 }
 const flea=results[5];
 const week=mergeEventWeek(overviews,flea.status==='fulfilled'?flea.value as Awaited<ReturnType<typeof loadFleaMarkets>>:null,new Date(),period);
 if(flea.status==='rejected')failures.push({id:'failed:flea',name:'Hofflohmärkte',url:'',status:'error',checkedAt:null,error:'Kategorie derzeit nicht abrufbar.'});
 week.sources.push(...failures);
 return Response.json(week,{headers:{'Cache-Control':'public, max-age=60, s-maxage=900, stale-while-revalidate=900'}});
}
