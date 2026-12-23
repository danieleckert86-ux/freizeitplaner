export const personalEventCategories=[
 {id:'concerts',label:'Konzerte'},
 {id:'spoken',label:'Kleinkunst'},
 {id:'cityfest',label:'Stadtfeste & Märkte'},
 {id:'flea',label:'Hofflohmärkte'},
 {id:'outdoor',label:'Outdoor & Reisevorträge'},
 {id:'kayak',label:'Kajak & Kanu'},
 {id:'architecture',label:'Stadt & Architektur'},
 {id:'creative',label:'Kurse & Handwerk'},
 {id:'garden',label:'Garten & Pflanzen'},
 {id:'democracy',label:'Demokratie & Vielfalt'},
 {id:'other',label:'Weitere Tipps'},
] as const;
export type PersonalCategory=typeof personalEventCategories[number]['id'];
export type PersonalEvent={
 id:string; title:string; category:PersonalCategory; event_date:string; end_date:string|null;
 start_time:string|null;location:string;description:string;price:string|null;url:string;
 availability:'announced'|'available'|'free';last_verified_at:string;first_published_at?:string;image_url?:string;image_credit?:string;
};
function validDate(value:unknown):value is string {
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
 const d=new Date(value+'T12:00:00Z');
 return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===value;
}
function boundedString(value:unknown,max:number):value is string{
 return typeof value==='string'&&value.trim().length>0&&value.length<=max;
}
export function publicPersonalEvent(row:unknown):PersonalEvent|null{
 if(!row||typeof row!=='object')return null;
 const {id,title,category,event_date,end_date,start_time,location,description,price,url,availability,last_verified_at,image_url,image_credit,first_published_at}=row as Record<string,unknown>;
 if(typeof id!=='string'||!/^\d{1,19}$/.test(id)||!boundedString(title,240)||
    !personalEventCategories.some(c=>c.id===category)||!validDate(event_date)||
    (end_date!==null&&(!validDate(end_date)||end_date<event_date))||
    (start_time!==null&&(typeof start_time!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(start_time)))||
    !boundedString(location,240)||!boundedString(description,900)||
    (price!==null&&!boundedString(price,160))||!boundedString(url,2048)||
    (availability!=='announced'&&availability!=='available'&&availability!=='free')||
    typeof last_verified_at!=='string'||!Number.isFinite(Date.parse(last_verified_at)))return null;
 try{
  const link=new URL(url);
  if(link.protocol!=='https:'||link.username||link.password)return null;
  let cover:string|undefined;
  if(typeof image_url==='string'&&image_url.length<=2048){try{
    const img=new URL(image_url);
    if(img.protocol==='https:'&&!img.username&&!img.password)cover=img.href;
  }catch{}}
  const credit=cover&&boundedString(image_credit,180)?image_credit:undefined;
  const published=typeof first_published_at==='string'&&/(?:Z|[+-]\d{2}(?::?\d{2})?)$/i.test(first_published_at)&&Number.isFinite(Date.parse(first_published_at))?first_published_at:undefined;
  return {id,title,category:category as PersonalCategory,event_date,end_date,start_time,location,description,price,url:link.href,availability,last_verified_at,...(published?{first_published_at:published}:{}),...(cover?{image_url:cover}:{}),...(credit?{image_credit:credit}:{})};
 }catch{return null;}
}
export function filterPersonalEvents(events:PersonalEvent[],category:PersonalCategory|'all',start:string,end?:string,day='all'){
 return events.filter(e=>(category==='all'||category===e.category)&&
    (e.end_date||e.event_date)>=start&&(!end||e.event_date<=end)&&
    (day==='all'||(e.event_date<=day&&(e.end_date||e.event_date)>=day)))
    .sort((a,b)=>(a.event_date+(a.start_time||'99:99')).localeCompare(b.event_date+(b.start_time||'99:99'))||a.title.localeCompare(b.title,'de'));
}
