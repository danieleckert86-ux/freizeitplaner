export const myServices={netflix:'Netflix',magenta:'MagentaTV',disney:'Disney+'} as const;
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
   return service==='netflix'?code==='nfx'||code==='nfa':service==='disney'?code==='dnp':code==='mag'||code==='etv';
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
