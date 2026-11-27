import {load} from 'cheerio';
import type {Candidate} from './event-highlights.ts';
export const LIFE='https://lifeguide-augsburg.de/de/lgkalender';
const monthNames=['januar','februar','märz','april','mai','juni','juli','august','september','oktober','november','dezember'];
const clean=(s:string)=>s.replace(/\s+/g,' ').trim();
function safe(value:string|undefined,base:string,image=false){try{const u=new URL(value||'',base);return value&&u.protocol==='https:'&&(image||u.hostname===new URL(base).hostname)?u.href:undefined;}catch{return undefined;}}
function valid(y:number,m:number,d:number){const date=`${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`;return Number.isFinite(Date.parse(date))&&new Date(date+'T12:00:00Z').toISOString().slice(0,10)===date?date:undefined;}
/** Dates from article text, never its publication timestamp. A yearless day uses the article's month/year context. */
export function articleDates(text:string,now=new Date()):{date?:string;endDate?:string}{
 const months=monthNames.join('|');
 const named=new RegExp(`(\\d{1,2})\\.(?:\\s*(?:bis|und|[+–-])\\s*(\\d{1,2})\\.)?\\s*(${months})(?:\\s+(20\\d{2}))?`,'i');
 const numeric=/(\d{1,2})\.(?:\s*(?:bis|und|[+–-])\s*(\d{1,2})\.)?\s*(\d{1,2})\.(?:(20\d{2}))?/;
 const m=text.match(named)||text.match(numeric);if(!m)return {};
 const month=/^\d+$/.test(m[3])?Number(m[3]):monthNames.indexOf(m[3].toLowerCase())+1;
 let year=m[4]?Number(m[4]):now.getUTCFullYear();
 if(!m[4]&&month<now.getUTCMonth()+1-6)year++;if(!m[4]&&month>now.getUTCMonth()+1+6)year--;
 const date=valid(year,month,Number(m[1]));let endDate=m[2]?valid(year,month,Number(m[2])):undefined;
 if(date&&!endDate){const rest=text.slice((m.index||0)+m[0].length);if(/^\s*(?:bis|–|-)\s*(?:zum\s*)?\d/i.test(rest))endDate=articleDates(rest,new Date(date+'T12:00:00Z')).date;}
 return date?{date,...(endDate&&endDate>=date?{endDate}:{})}:{};
}
export function parseSzeneMagazineLinks(html:string):Candidate[]{
 const $=load(html),out=new Map<string,Candidate>();
 $('.front-view-magazin .views-field-title a').each((_,e)=>{const a=$(e),link=safe(a.attr('href'),'https://www.neue-szene.de/');if(!link?.includes('/magazin/'))return;
  const row=a.closest('.views-row');out.set(link,{id:link,title:clean(a.text()),url:link,image:safe(row.find('img').first().attr('src'),'https://www.neue-szene.de/',true),recommendations:[{name:'Neue Szene',url:link}]});
 });return [...out.values()];
}
export function parseSzeneMagazine(html:string,c:Candidate,now=new Date()):Candidate{
 const $=load(html),article=$('article').first();if(!article.find('h1').length)throw Error('Magazinartikel nicht erkannt.');
 const node=article.find('.field--name-body').first().clone();node.find('br').replaceWith(' ');node.find('p').append(' ');
 const summary=clean(article.find('.node__summary').text()),body=clean(node.text()),context=clean(summary+' '+body);
 const dateFragments=[...context.matchAll(/\d{1,2}\.(?:\s*(?:bis|und|[+–-])\s*\d{1,2}\.)?\s*(?:Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember|\d{1,2}\.)(?:\s*20\d{2})?/gi)];
 const choices=dateFragments.map(m=>articleDates(context.slice(m.index),now)).filter(d=>d.date);
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin'}).format(now);
 const dates=choices.find(d=>(d.endDate||d.date!)>=today)||articleDates(context,now),clock=body.match(/(?:Beginn\s*:?|\d{1,2}\.\d{1,2}\.,?)\s*(\d{1,2}):(\d{2})\s*Uhr/i);
 return {...c,...dates,title:clean(article.find('h1').first().text())||c.title,context,description:(summary||body).slice(0,220),time:clock?clock[1].padStart(2,'0')+':'+clock[2]:undefined,image:safe(article.find('.field--name-field-medienbild-media img').first().attr('src'),c.url,true)||c.image,category:clean(article.find('.node__rubriknews').text())};
}
export function parseLifeguide(html:string):Candidate[]{
 const $=load(html),out:Candidate[]=[];const container=$('.view-kalender');
 if(!container.length)throw Error('Lifeguide-Kalender im Seitenformat nicht erkannt.');
 container.find('.category-col').each((_,e)=>{
  const row=$(e),a=row.find('.title a').first(),link=safe(a.attr('href'),LIFE);if(!link?.includes('/de/kalender/'))return;
  const times=row.find('time[datetime]').map((_,t)=>$(t).attr('datetime')!).get();
  const first=times[0],date=first?.slice(0,10),last=times.at(-1)?.slice(0,10);
  // Some all-day ranges expose only the end date in the overview. Verify those on their detail page.
  const label=clean(row.find('.date-label').text()),displayDay=Number(label.match(/^\d+/)?.[0]);
  const needsDetail=!date||times.length===1&&displayDay!==Number(date.slice(8));
  out.push({id:link,title:clean(a.text()),url:link,date:needsDetail?undefined:date,endDate:!needsDetail&&last&&last!==date?last:undefined,time:!needsDetail?first?.match(/T(\d{2}:\d{2})/)?.[1]:undefined,needsDetail,category:clean(row.find('.category').first().text()),location:clean(row.find('.st-number').text()+' '+row.find('.ort').text()).replace(/^,?\s*Ort:\s*/,'').replace(/\s*,\s*/g,', '),description:clean(row.find('.untertitle').text()).slice(0,220),image:safe(row.find('img').first().attr('src'),LIFE,true),recommendations:[{name:'Lifeguide Augsburg',url:link}]});
 });
 if(!out.length&&!container.find('.view-empty').length)throw Error('Lifeguide liefert keine erkennbaren Kalendereinträge.');
 return [...new Map(out.map(c=>[c.url,c])).values()];
}
export function parseLifeguideDetail(html:string,c:Candidate):Candidate{
 const $=load(html),field=$('article .field--name-field-event-termin'),times=field.find('time[datetime]').map((_,e)=>$(e).attr('datetime')!).get();
 if(!times.length)throw Error('Lifeguide-Termin auf der Detailseite nicht erkennbar.');
 const date=times[0].slice(0,10),endDate=times.at(-1)!.slice(0,10);
 return {...c,date,endDate:endDate!==date?endDate:undefined,time:times[0].match(/T(\d{2}:\d{2})/)?.[1],needsDetail:false};
}
