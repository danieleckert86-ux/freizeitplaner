import type {WatchlistEntry} from './media-watchlist.ts';
import type {CatalogResult} from './watchlist-catalog.ts';

export const myServices={netflix:'Netflix',magenta:'MagentaTV',disney:'Disney+',prime:'Prime Video'} as const;
export type MyService=keyof typeof myServices;
export type ServiceAvailability={service:MyService;status:'subscription'|'purchase'|'unavailable';url?:string};
export type CatalogOffer={monetizationType?:string;standardWebURL?:string;package?:{shortName?:string;clearName?:string}};

export function secureOfferUrl(value:unknown):string|undefined{
 if(typeof value!=='string')return;
 try{const url=new URL(value);if(url.protocol==='https:'&&!url.username&&!url.password)return url.href;}catch{}
}
export function summarizeOffers(offers:CatalogOffer[]):ServiceAvailability[]{
 return (Object.keys(myServices) as MyService[]).map(service=>{
  const matches=offers.filter(offer=>{
   const code=offer.package?.shortName;
   return service==='netflix'?code==='nfx'||code==='nfa':service==='disney'?code==='dnp':service==='prime'?code==='amp'||(code==='amz'&&(offer.monetizationType==='BUY'||offer.monetizationType==='RENT')):code==='mag'||code==='etv';
  });
  const subscription=matches.find(offer=>offer.monetizationType==='FLATRATE');
  const purchase=matches.find(offer=>offer.monetizationType==='BUY'||offer.monetizationType==='RENT');
  const match=subscription||purchase;
  return {service,status:subscription?'subscription':purchase?'purchase':'unavailable',...(match&&secureOfferUrl(match.standardWebURL)?{url:secureOfferUrl(match.standardWebURL)}:{})};
 });
}
export function validCatalogTarget(value:string){
 return /^t[ms]\d{1,12}$/.test(value)||/^\/de\/(?:Serie|Film)\/[A-Za-z0-9_%.-]{1,180}$/.test(value);
}

export function watchlistCatalogTarget(entry:WatchlistEntry):string|undefined{
 if(entry.source!=='streaming')return;
 try{const url=new URL(entry.url);if(url.origin==='https://www.justwatch.com'&&validCatalogTarget(url.pathname))return url.pathname;}catch{}
 if(validCatalogTarget(entry.id))return entry.id;
}

export type MediaAvailability='available'|'unavailable'|'unknown';
export type AvailabilityFilter='available'|'unavailable'|'all';
export function savedMediaAvailability(entry:WatchlistEntry,catalog:CatalogResult|null|undefined,cinema:{active:Set<string>;complete:boolean}|null):MediaAvailability{
 if(entry.source==='cinema')return cinema?.active.has(entry.key)?'available':cinema?.complete?'unavailable':'unknown';
 // A failed or stale lookup must never be mistaken for confirmed unavailability.
 if(catalog?.status!=='ok'||!catalog.checkedAt||!catalog.services)return 'unknown';
 if(catalog.services.some(service=>service.status==='subscription'||service.status==='purchase'))return 'available';
 return Object.keys(myServices).every(service=>catalog.services!.some(item=>item.service===service&&item.status==='unavailable'))?'unavailable':'unknown';
}

export function matchesAvailabilityFilter(status:MediaAvailability,filter:AvailabilityFilter):boolean{
 return filter==='all'||(filter==='available'?status!=='unavailable':status==='unavailable');
}
