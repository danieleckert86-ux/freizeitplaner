export type NewsLink={name:string;url:string};
export type PersonalNewsStory={
 title:string;topic:string;publication_date:string;summary:string;context:string|null;sources:NewsLink[];
};
export type PersonalNewsEdition={
 edition_date:string;published_at:string;status:'complete'|'partial';
 important:PersonalNewsStory[];local:PersonalNewsStory[];interests:PersonalNewsStory[];
};
function validDate(value:unknown):value is string{
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
 const d=new Date(value+'T12:00:00Z');
 return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===value;
}
function bounded(value:unknown,max:number):value is string{
 return typeof value==='string'&&value.trim().length>0&&value.length<=max;
}
function parseJSON(value:unknown):unknown{
 try{return typeof value==='string'?JSON.parse(value):value;}catch{return null;}
}
function safeLink(value:unknown):NewsLink|null{
 if(!value||typeof value!=='object')return null;
 const {name,url}=value as Record<string,unknown>;
 if(!bounded(name,100)||!bounded(url,2048))return null;
 try{const parsed=new URL(url);if(parsed.protocol!=='https:'||parsed.username||parsed.password)return null;
  parsed.hash='';return{name,url:parsed.href};
 }catch{return null;}
}
function newsStory(value:unknown,editionDate:string):PersonalNewsStory|null{
 if(!value||typeof value!=='object')return null;
 const {title,topic,publication_date,summary,context,sources}=value as Record<string,unknown>;
 if(!bounded(title,240)||!bounded(topic,90)||!validDate(publication_date)||publication_date>editionDate||
    !bounded(summary,1200)||(context!==null&&!bounded(context,600))||!Array.isArray(sources)||sources.length<1||sources.length>4)return null;
 const links=sources.map(safeLink);
 if(links.some(link=>link===null))return null;
 return {title,topic,publication_date,summary,context,sources:links as NewsLink[]};
}
export function parsePersonalNews(value:unknown):PersonalNewsEdition|null{
 if(!value||typeof value!=='object')return null;
 const {edition_date,published_at,status,important,local,interests}=value as Record<string,unknown>;
 if(!validDate(edition_date)||typeof published_at!=='string'||!Number.isFinite(Date.parse(published_at))||
    (status!=='complete'&&status!=='partial'))return null;
 const main=parseJSON(important),region=parseJSON(local),personal=parseJSON(interests);
 if(!Array.isArray(main)||main.length>4||!Array.isArray(region)||region.length>3||!Array.isArray(personal)||personal.length>3)return null;
 const seenTitle=new Set<string>(),seenUrl=new Set<string>();
 const parsed=(items:unknown[])=>{
  const result:PersonalNewsStory[]=[];
  for(const item of items){
   const story=newsStory(item,edition_date);
   if(!story)return null;
   const title=story.title.trim().toLocaleLowerCase('de');
   if(seenTitle.has(title)||story.sources.some(s=>seenUrl.has(s.url)))return null;
   seenTitle.add(title);story.sources.forEach(s=>seenUrl.add(s.url));result.push(story);
  }
  return result;
 };
 const first=parsed(main),regional=parsed(region),second=parsed(personal);
 if(!first||!regional||!second)return null;
 return {edition_date,published_at,status,important:first,local:regional,interests:second};
}
