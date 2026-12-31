export const feedbackRatings=['great','good','not_for_me'] as const;
export type FeedbackRating=typeof feedbackRatings[number];
export const feedbackLabels:Record<FeedbackRating,string>={great:'Sehr gut',good:'Gut',not_for_me:'Nicht mein Geschmack'};
export type MediaFeedback={imdb_id:string;title:string;year:number;media_type:'movie'|'series';rating:FeedbackRating|null;watched:boolean;updated_at:string};
export type FeedbackAction={imdbId:string;action:'watched'|'restore';rating:FeedbackRating|null};
export function parseFeedbackAction(v:unknown):FeedbackAction|null{
 if(!v||typeof v!=='object')return null;const p=v as Record<string,unknown>;
 if(typeof p.imdbId!=='string'||!/^tt[0-9]{1,16}$/.test(p.imdbId)||(p.action!=='watched'&&p.action!=='restore')||(p.rating!==null&&!feedbackRatings.includes(p.rating as FeedbackRating))||(p.action==='restore'&&p.rating!==null))return null;
 return {imdbId:p.imdbId,action:p.action,rating:p.rating as FeedbackRating|null};
}
export function parseFeedback(value:unknown):MediaFeedback[]|null{
 if(!Array.isArray(value))return null;const result:MediaFeedback[]=[],seen=new Set<string>();
 for(const entry of value){
  if(!entry||typeof entry!=='object')return null;
  const {imdb_id,title,year,media_type,rating,watched,updated_at}=entry,number=Number(year);
  if(typeof imdb_id!=='string'||!/^tt[0-9]{1,16}$/.test(imdb_id)||seen.has(imdb_id)||typeof title!=='string'||!title.trim()||title.length>240||!Number.isInteger(number)||number<2006||number>2100||(media_type!=='movie'&&media_type!=='series')||(rating!==null&&!feedbackRatings.includes(rating))||![true,false,'t','f','true','false'].includes(watched)||typeof updated_at!=='string'||!Number.isFinite(Date.parse(updated_at)))return null;
  seen.add(imdb_id);result.push({imdb_id,title,year:number,media_type,rating,watched:watched===true||watched==='t'||watched==='true',updated_at});
 }
 return result;
}
