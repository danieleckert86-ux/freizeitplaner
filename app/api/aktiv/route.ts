import {aktivLink} from '../../../lib/aktiv-link';
import {overviewCategories,parseOverview,type AktivPlan,type AktivSnapshot} from '../../../lib/aktiv-overview';

// Vercel Authentication protects the project. Responses include personal capability links.
const headers={
 'Cache-Control':'private, no-store, max-age=0',
 'X-Robots-Tag':'noindex, nofollow',
 'Vary':'Origin',
};

async function readJson(url:URL){
 const response=await fetch(url,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(8000)});
 if(!response.ok)throw Error('Abruf fehlgeschlagen');
 return response.json();
}

export async function POST(request:Request){
 if(request.headers.get('origin')!==new URL(request.url).origin){
  return Response.json({error:'Nicht erlaubt.'},{status:403,headers});
 }
 const url=aktivLink(process.env.AKTIV_OVERVIEW_URL);
 if(!url)return Response.json({error:'Die Übersicht ist gerade nicht verfügbar.'},{status:503,headers});

 const upstream=new URL(url);
 const tokens=new URLSearchParams(upstream.hash.slice(1));
 const overviewPromise=readJson(new URL('/api/widget/anti-autopilot?t='+Date.now(),upstream))
  .then(value=>parseOverview(value)).catch(()=>null);
 const plansPromise=Promise.all(['e','f','r'].map(async key=>{
  const planUrl=new URL('/api/morning/initiative-plan',upstream);
  planUrl.searchParams.set('token',tokens.get(key)!);
  planUrl.searchParams.set('view','plans');
  try{
   const value=await readJson(planUrl);
   if(!Array.isArray(value?.plans))return null;
   return (value.plans as AktivPlan[]).filter(plan=>plan&&typeof plan.title==='string'&&
    typeof plan.requestId==='string'&&Number.isInteger(plan.target)&&
    Number.isFinite(Date.parse(plan.start))&&Number.isFinite(Date.parse(plan.end)));
  }catch{return null;}
 }));
 const [overview,plans]=await Promise.all([overviewPromise,plansPromise]);
 const payload:AktivSnapshot={url,overview,plans:{
  [overviewCategories[0]]:plans[0],
  [overviewCategories[1]]:plans[1],
  [overviewCategories[2]]:plans[2],
 }};
 return Response.json(payload,{headers});
}
