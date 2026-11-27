import {cachedPublic} from './public-cache.ts';
export type NewsStory={title:string;summary:string;date:string;publicationDate?:string;importance?:string;open?:string;url:string;sources:{name:string;url:string}[]};
export type TopNews={day:string;checkedAt:string;intro?:string;status:'complete'|'partial'|'unavailable';stories:NewsStory[]};
function https(value:unknown){try{if(typeof value!=='string')return;const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:undefined;}catch{return;}}
export function parseTopNews(value:unknown):TopNews{
 const d=value as TopNews;if(!d||!/^\d{4}-\d{2}-\d{2}$/.test(d.day)||!Number.isFinite(Date.parse(d.checkedAt))||!['complete','partial','unavailable'].includes(d.status)||!Array.isArray(d.stories)||d.stories.length>5)throw Error('Nachrichtenformat nicht erkannt.');
 const stories=d.stories.map(n=>{const url=https(n.url);if(!url||typeof n.title!=='string'||!n.title.trim()||typeof n.summary!=='string'||!n.summary.trim()||!/^\d{4}-\d{2}-\d{2}$/.test(n.date)||!Array.isArray(n.sources))throw Error('Nachrichteninhalt unvollständig.');return {title:n.title,summary:n.summary,date:n.date,publicationDate:typeof n.publicationDate==='string'?n.publicationDate:undefined,importance:typeof n.importance==='string'?n.importance:undefined,open:typeof n.open==='string'?n.open:undefined,url,sources:n.sources.flatMap(s=>{const url=https(s.url);return url&&typeof s.name==='string'?[{name:s.name,url}]:[];})};});
 return {day:d.day,checkedAt:d.checkedAt,intro:typeof d.intro==='string'?d.intro:undefined,status:d.status,stories};
}
export function loadTopNews(){return cachedPublic('top-news:v1',3600000,async()=>{
 const token=process.env.FREIZEITBLICK_NEWS_TOKEN;if(!token)throw Error('Die Verbindung zu News am Morgen ist noch nicht eingerichtet.');
 const r=await fetch('https://news-am-morgen-daniel.vercel.app/api/news/top',{headers:{Authorization:'Bearer '+token},cache:'no-store',signal:AbortSignal.timeout(20000)});
 if(!r.ok)throw Error('News am Morgen ist gerade nicht erreichbar.');return parseTopNews(await r.json());
});}
