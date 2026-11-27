import {load} from 'cheerio';
import type {CategoryEvent} from './event-categories.ts';
const clean=(s:string)=>s.replace(/\s+/g,' ').trim();
const today=(now:Date)=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin'}).format(now);
export function parseDavTalks(html:string,now=new Date()):CategoryEvent[]{
 const $=load(html),events=new Map<string,CategoryEvent>();
 $('.teaser-with-text').each((_,el)=>{const card=$(el),text=clean(card.text());if(!/vortrag/i.test(text))return;const m=text.match(/(\d{2})\.(\d{2})\.(\d{4})\s+(\d{2}:\d{2})/),href=card.find('a[href*="/events/veranstaltung/"]').first().attr('href');if(!m||!href)return;const date=`${m[3]}-${m[2]}-${m[1]}`;if(date<today(now)||/abgesagt|entfällt/i.test(text))return;const url=new URL(href,'https://www.dav-augsburg.de').href,title=clean(card.find('.text-font-regular-bold').first().text());if(!title)return;const image=card.find('img').first().attr('src');events.set(url,{id:'dav:'+url,title,url,date,time:m[4],location:'Augsburg · Spielort auf der Veranstalterseite',source:'DAV Augsburg',image:image?new URL(image,'https://www.dav-augsburg.de').href:undefined});});
 if(!$('.teaser-with-text').length)throw Error('DAV-Veranstaltungsformat nicht erkannt.');return [...events.values()];
}
export function vhsTalkLinks(html:string){const $=load(html);const links=[...new Set($('a[href*="-482-C-"]').map((_,el)=>new URL($(el).attr('href')!,'https://www.vhs-augsburg.de').href).get())];if(!links.length&&!$('vhs-course-search').length)throw Error('VHS-Kursliste nicht erkannt.');return links.slice(0,20);}
export function parseVhsTalk(html:string,url:string,now=new Date()):CategoryEvent[]{
 const $=load(html),state=JSON.parse($('#ng-state').text()||'null');if(!state)throw Error('VHS-Kursdaten fehlen.');
 const course=Object.values(state).map((v:any)=>v?.b).find((b:any)=>b?.globalId&&b?.dates&&typeof b?.title==='string') as any;
 if(!course)throw Error('VHS-Kursformat nicht erkannt.');if(course.cancelled||course.executionType==='Online'||!/vortr[aä]g|multivision|reisebericht/i.test(course.content+' '+course.title+' '+course.tags?.join(' ')))return [];
 const places=course.venues||[];if(!places.some((p:any)=>p.city==='Augsburg'))return [];
 return (course.dates||[]).flatMap((d:any)=>{const date=String(d.startDate).slice(0,10),time=String(d.startDate).match(/T(\d{2}:\d{2})/)?.[1];if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||date<today(now))return [];return [{id:'vhs:'+course.globalId+':'+date,title:clean(course.title),url,date,time,location:places.map((p:any)=>p.name+', '+p.city).join(' · '),source:'VHS Augsburg',image:course.imageUrl?new URL(course.imageUrl,'https://www.vhs-augsburg.de').href:undefined}];});
}
