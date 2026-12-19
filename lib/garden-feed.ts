const kinds={rent:'Miete',lease:'Pacht',sale:'Kauf',unknown:'Angebotsart offen'} as const;
export type GardenKind=keyof typeof kinds;
export const gardenKinds=kinds;
export type GardenListing={source:string;title:string;url:string;location:string;offerKind:GardenKind;areaM2:number|null;priceNote:string|null;checkedAt:string};

function publicText(value:unknown,limit:number){
  return typeof value==='string'&&value.trim()&&value.trim().length<=limit&&!/[\x00-\x1f\x7f]/.test(value)?value.trim():null;
}
export function projectGardenFeed(rows:unknown[]):GardenListing[]{
  const results:GardenListing[]=[];
  const seen=new Set<string>();
  for(const item of rows){
    if(!item||typeof item!=='object')continue;
    const r=item as Record<string,unknown>;
    const source=publicText(r.source,120),title=publicText(r.title,200),location=publicText(r.location,180),rawUrl=publicText(r.url,2000);
    if(!source||!title||!location||!rawUrl||typeof r.offer_kind!=='string'||!Object.hasOwn(kinds,r.offer_kind)||typeof r.checked_at!=='string'||!Number.isFinite(Date.parse(r.checked_at)))continue;
    let url:URL;
    try{url=new URL(rawUrl);}catch{continue;}
    if(url.protocol!=='https:'||url.username||url.password||url.pathname==='/'||!url.hostname.includes('.')||url.hostname.endsWith('.local'))continue;
    url.hash='';
    const href=url.toString();
    if(seen.has(href))continue;
    seen.add(href);
    const n=typeof r.area_m2==='number'||typeof r.area_m2==='string'&&/^\d+$/.test(r.area_m2)?Number(r.area_m2):null;
    results.push({source,title,location,url:href,offerKind:r.offer_kind as GardenKind,areaM2:n&&Number.isSafeInteger(n)&&n>0?n:null,priceNote:publicText(r.price_note,120),checkedAt:new Date(r.checked_at).toISOString()});
  }
  return results;
}
