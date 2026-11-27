import {eventPreviewWindow} from './event-date-filter.ts';
import {LIFE,parseLifeguide,parseLifeguideDetail,parseSzeneMagazineLinks,parseSzeneMagazine,articleDates} from './editorial-extra.ts';
import {load} from 'cheerio';
import {loadSource,sources,type Item} from './sources.ts';
import {sourceCache} from './source-cache.ts';

const SZENE='https://www.neue-szene.de/';
const HALLO='https://www.hallo-augsburg.de/';
const MONTHS=['jan','feb','mär','apr','mai','jun','jul','aug','sep','okt','nov','dez'];
export type Recommendation={name:'Neue Szene'|'Hallo Augsburg'|'Lifeguide Augsburg';url:string};
export type Highlight=Item&{date:string;recommendations:Recommendation[];description?:string;price?:string;detailUrl?:string;endDate?:string;imageNote?:string};
export type EditorialState={name:string;url:string;status:'ok'|'partial'|'stale'|'error';checkedAt:string|null;error?:string};
export type Highlights={items:Highlight[];undated?:Candidate[];sources:EditorialState[];start:string;end:string;attemptedAt:string;checkedAt:string|null;status:'ok'|'stale'|'error';eligibleCount:number};
export type Candidate=Item&{endDate?:string;imageNote?:string;needsDetail?:boolean;description?:string;price?:string;context?:string;recommendations:Recommendation[]};
const clean=(s:string)=>s.replace(/\s+/g,' ').trim();
export function dayBerlin(now=new Date()){return new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin'}).format(now);}
export function dateWindow(now=new Date()){return eventPreviewWindow(now);}
export function trimHighlights(data:Highlights,window:{start:string;end:string}):Highlights{
 const items=data.items.filter(i=>i.date<=window.end&&(i.endDate||i.date)>=window.start);
 return {...data,...window,items,eligibleCount:items.length};
}
function url(value:string|undefined,base:string,images=false){try{const u=new URL(value||'',base);return value&&u.protocol==='https:'&&(images||u.hostname===new URL(base).hostname)?u.href:undefined;}catch{return undefined;}}
function norm(s:string){return s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/ß/g,'ss').replace(/[^a-z0-9]+/g,' ').trim();}
function tokens(s:string){return norm(s).split(' ').filter(w=>w.length>3&&!['eine','einen','einem','einer','eines','dieser','diesem','augsburg','abend','konzert','theater','november','oktober','dezember','workshop','beim','durch','uber','unter','tipps'].includes(w));}
function price(s:string){return s.match(/(?:Vorverkauf|VVK|Eintritt|Tickets?)\s*:?\s*(?:ab\s*)?\d+(?:[.,]\d{1,2})?\s*(?:€|Euro)(?:\s*zzgl\.?\s*Gebühren)?/i)?.[0]||(/Eintritt\s+(?:ist\s+)?(?:frei|kostenlos)/i.test(s)?'Eintritt frei':undefined);}
function description(s:string){return clean(s).replace(/(\d)\.\s+(?=[A-Za-zÄÖÜäöü])/g,'$1.\u00a0').split(/(?<=[.!?]) /).find(x=>x.length>70&&x.length<230&&!/Einlass|Beginn|Vorverkauf|Location|Ticket/i.test(x))?.replaceAll('\u00a0',' ');}
export function parseSzeneTips(html:string):Candidate[]{
 const $=load(html),out:Candidate[]=[];const seen=new Set<string>();
 $('.front-view-termine.view-display-id-attachment_1 .views-row, .front-view-termine.view-display-id-block_4 .views-row').each((_,e)=>{
  const row=$(e),a=row.find('.views-field-title a').first(),link=url(a.attr('href'),SZENE);if(!link||seen.has(link))return;seen.add(link);
  out.push({id:link,title:clean(a.text()),url:link,category:clean(row.find('.views-field-field-eventkategorie').text()),location:clean(row.find('.views-field-field-eventlocation').text()),image:url(row.find('img').first().attr('src'),SZENE,true),recommendations:[{name:'Neue Szene',url:link}]});
 });
 if(!out.length)throw Error('Tagestipps wurden im Seitenformat nicht erkannt.');return out;
}
export function parseSzeneDetail(html:string,candidate:Candidate):Candidate{
 const $=load(html),article=$('article').first(),label=clean(article.find('.event-date').first().text());
 const m=label.match(/(\d{1,2})\s+([A-Za-zäöüÄÖÜ]+)\s+(20\d{2})\s*-\s*(\d{1,2}:\d{2})/);
 const month=m?MONTHS.findIndex(x=>norm(m[2]).startsWith(norm(x))):-1;
 const bodyNode=article.find('.field--name-body').first().clone();bodyNode.find('br').replaceWith(' ');bodyNode.find('p').append(' ');
 const body=clean(bodyNode.text());const start=body.match(/Beginn\s*:?\s*(\d{1,2})[.:](\d{2})\s*(?:Uhr)?/i);
 const date=m&&month>=0?`${m[3]}-${String(month+1).padStart(2,'0')}-${m[1].padStart(2,'0')}`:undefined;
 return {...candidate,date,time:start?`${start[1].padStart(2,'0')}:${start[2]}`:m?.[4],context:body,description:description(body),price:price(body),image:url(article.find('.node__veranstaltungsbild-media img').first().attr('src'),SZENE,true)||candidate.image};
}
export function parseHalloFeed(xml:string,now=new Date()){
 const $=load(xml,{xml:true});return $('item').toArray().map(e=>({title:clean($(e).find('title').text()),url:url($(e).find('link').text(),HALLO),published:$(e).find('pubDate').text()}))
 .filter(x=>x.url&&/tipps|wochenende.*(?:los|geboten|erleben)|(?:los|geboten).*wochenende/i.test(x.title)&&Date.parse(x.published)<=now.getTime()&&Date.parse(x.published)>=now.getTime()-32*86400000)
 .filter(x=>{if(!/wochenende/i.test(x.title))return true;const d=new Date(x.published);d.setUTCDate(d.getUTCDate()+((7-d.getUTCDay())%7));return dayBerlin(d)>=dayBerlin(now);})
 .sort((a,b)=>Date.parse(b.published)-Date.parse(a.published)) as {title:string;url:string;published:string}[];
}
export function parseHalloArticle(html:string,articleUrl:string):Candidate[]{
 const $=load(html),out:Candidate[]=[];
 const root=$('[itemprop="articleBody"]').first();
 (root.length?root.find('h3'):$('h3')).each((i,e)=>{const h=$(e),paragraphs=h.nextUntil('h2,h3').filter('p,ul,div');if(!paragraphs.length)return;
  const title=clean(h.text()),context=clean(paragraphs.text());if(title.length>150||context.length<35)return;
  const image=url(paragraphs.find('img').first().attr('src')||$('meta[property="og:image"]').attr('content'),articleUrl,true);
  out.push({id:articleUrl+'#tipp-'+i,title,url:articleUrl,image,imageNote:image?'Artikelbild · Hallo Augsburg':undefined,context,description:description(context),price:price(context),recommendations:[{name:'Hallo Augsburg',url:articleUrl}]});
 });
 if(!out.length)throw Error('Die Tipps im Artikel konnten nicht gelesen werden.');return out;
}
export function matchCity(candidate:Candidate,city:Item[]){
 const title=norm(candidate.title),context=norm(candidate.context||'');let best:Item|undefined,bestScore=0;
 for(const item of city){if(!item.date)continue;const name=norm(item.title),words=tokens(item.title);let score=0;
  if(name.length>=7&&(title.includes(name)||context.includes(name)))score=100+name.length;
  else if(title.length>=9&&name.includes(title))score=90+title.length;
  else {const overlap=words.filter(w=>title.split(' ').includes(w));if(overlap.length>=2&&overlap.length/words.length>=.75)score=60+overlap.length;}
  if(score>bestScore||(score===bestScore&&best&&item.date<best.date!)){best=item;bestScore=score;}
 }return best;
}
function explicitHalloDate(text:string,published:string,now:Date):string|undefined{
 // Only explicit dates; never use an article's publication date as an event date.
 const m=text.match(/(?:am|ab)\s+(\d{1,2})\.\s*(Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember)(?:\s+(20\d{2}))?/i);if(!m)return;
 const month=MONTHS.findIndex(x=>norm(m[2]).startsWith(norm(x)));const anchor=new Date(published||now);let year=m[3]?Number(m[3]):anchor.getUTCFullYear();
 if(!m[3]&&month<anchor.getUTCMonth()-6)year++;if(!m[3]&&month>anchor.getUTCMonth()+6)year--;
 const d=`${year}-${String(month+1).padStart(2,'0')}-${m[1].padStart(2,'0')}`;return month>=0&&new Date(d+'T12:00:00Z').toISOString().slice(0,10)===d?d:undefined;
}
export function selectHighlights(candidates:Candidate[],city:Item[],now=new Date(),published:Record<string,string>={}):Highlight[]{
 const {start,end}=dateWindow(now),out=new Map<string,Highlight>();
 const futureCity=city.filter(i=>i.date&&i.date>=start&&i.date<=end);
 for(const c of candidates){
  const explicitDate=c.date||(c.recommendations[0].name==='Hallo Augsburg'?explicitHalloDate(c.context||'',published[c.url]||'',now):undefined);
  if(explicitDate&&((c.endDate||explicitDate)<start||explicitDate>end))continue;
  const match=matchCity(c,explicitDate?futureCity.filter(i=>i.date===explicitDate):futureCity);const date=explicitDate||match?.date;
  if(!date||(c.endDate||date)<start||date>end)continue;
  const category=c.category||match?.category||'';
  // All recommendations from the three selected sources are shown, without a taste/category exclusion.
  const location=c.location||match?.location;const key=match?match.url+'/'+date:norm(c.title)+'/'+date;
  const existing=out.get(key);
  if(existing){if((!existing.image||existing.imageNote)&&c.image&&!c.imageNote){existing.image=c.image;existing.imageNote=undefined;}for(const r of c.recommendations)if(!existing.recommendations.some(x=>x.name===r.name))existing.recommendations.push(r);continue;}
  out.set(key,{id:key,title:c.title,url:c.url,date,time:c.time||match?.time,location,category,image:c.image||match?.image,description:c.description,price:c.price,recommendations:[...c.recommendations],detailUrl:match?.url,endDate:c.endDate,imageNote:c.imageNote});
 }
 return [...out.values()].sort((a,b)=>(a.date+(a.time||'')).localeCompare(b.date+(b.time||'')));
}
export function selectUndated(candidates:Candidate[],city:Item[],now=new Date(),published:Record<string,string>={}){
 const {start,end}=dateWindow(now),future=city.filter(i=>i.date&&i.date>=start&&i.date<=end),out=new Map<string,Candidate>();
 for(const c of candidates){if(c.date||c.recommendations[0].name==='Hallo Augsburg'&&explicitHalloDate(c.context||'',published[c.url]||'',now)||matchCity(c,future))continue;
  const key=norm(c.title);if(out.has(key))continue;
  const {context,needsDetail,...visible}=c;out.set(key,visible);
 }return [...out.values()];
}
async function mapLimited<T,R>(items:T[],fn:(item:T)=>Promise<R>){const out:R[]=[];for(let i=0;i<items.length;i+=3)out.push(...await Promise.all(items.slice(i,i+3).map(fn)));return out;}
async function getText(link:string){const response=await fetch(link,{cache:'no-store',signal:AbortSignal.timeout(20000),headers:{Accept:'text/html,application/rss+xml,application/xml'}});if(!response.ok)throw Error('Quelle antwortet mit HTTP '+response.status);if(new URL(response.url).hostname!==new URL(link).hostname)throw Error('Unerwartete Weiterleitung');const text=await response.text();if(text.length>5000000)throw Error('Quellseite zu groß');return text;}
let memo:Highlights|undefined;let inFlight:Promise<Highlights>|undefined;
const FRESH=6*60*60*1000;
export async function loadHighlights(now=new Date()):Promise<Highlights>{
 const window=dateWindow(now);if(memo?.start===window.start&&now.getTime()-Date.parse(memo.attemptedAt)<(memo.status==='ok'?FRESH:15*60000))return memo=trimHighlights(memo,window);
 if(inFlight)return inFlight;inFlight=refresh(now);try{return await inFlight;}finally{inFlight=undefined;}
}
async function refresh(now:Date):Promise<Highlights>{
 const window=dateWindow(now),cache=sourceCache(),key='editorial-highlights:v4:'+window.start;let previous=memo;
 try{const saved=await cache?.get(key);if(saved)previous=saved as Highlights;}catch{}
 if(previous?.start===window.start&&now.getTime()-Date.parse(previous.attemptedAt)<(previous.status==='ok'?FRESH:15*60000))return memo=trimHighlights(previous,window);
 const states:EditorialState[]=[];const candidates:Candidate[]=[];const published:Record<string,string>={};
 const checkedAt=now.toISOString();
 const [cityResult,szeneResult,halloResult,lifeResult]=await Promise.allSettled([
  loadSource(sources.find(s=>s.id==='city-events')!),
  (async()=>{const page=await getText(SZENE),tips=[...parseSzeneTips(page),...parseSzeneMagazineLinks(page)];let failed=0;const errors:string[]=[];const all=await mapLimited(tips,async tip=>{try{const html=await getText(tip.url);return tip.url.includes('/magazin/')?parseSzeneMagazine(html,tip,now):parseSzeneDetail(html,tip);}catch(e){failed++;errors.push(tip.url+': '+(e instanceof Error?e.message:'Abruf fehlgeschlagen'));return tip;}});return {items:all,failed,errors};})(),
  (async()=>{const articles=parseHalloFeed(await getText(HALLO+'Newsfeed'),now);let failed=0;const errors:string[]=[];const all=await mapLimited(articles,async a=>{published[a.url]=a.published;try{return parseHalloArticle(await getText(a.url),a.url).map(c=>{const anchor=new Date(a.published),dates=articleDates(c.context||'',anchor);return /^Bis zum/i.test(c.context||'')?{...c,endDate:dates.date}:{...c,...dates};});}catch(e){failed++;errors.push(a.url+': '+(e instanceof Error?e.message:'Abruf fehlgeschlagen'));return [] as Candidate[];}});return {items:all.flat(),failed,errors};})(),
  (async()=>{const rows=parseLifeguide(await getText(LIFE));let failed=0;const errors:string[]=[];const items=await mapLimited(rows,async c=>{if(!c.needsDetail)return c;try{return parseLifeguideDetail(await getText(c.url),c);}catch(e){failed++;errors.push(c.url+': '+(e instanceof Error?e.message:'Abruf fehlgeschlagen'));return c;}});return {items,failed,errors};})()
 ]);
 for(const [name,link,r] of [['Neue Szene',SZENE,szeneResult],['Hallo Augsburg',HALLO+'Newsfeed',halloResult],['Lifeguide Augsburg',LIFE,lifeResult]] as const){
  if(r.status==='fulfilled'&&!r.value.failed){candidates.push(...r.value.items);states.push({name,url:link,status:'ok',checkedAt});}
  else {
   if(r.status==='fulfilled')candidates.push(...r.value.items);
   const old=[...(previous?.items||[]),...(previous?.undated||[])].filter(i=>i.recommendations.some(x=>x.name===name));
   candidates.push(...old.map(i=>({...i,recommendations:i.recommendations.filter(r=>r.name===name)})));
   states.push({name,url:link,status:r.status==='fulfilled'?'partial':old.length?'stale':'error',checkedAt:previous?.sources.find(s=>s.name===name)?.checkedAt||null,error:r.status==='fulfilled'?r.value.errors.join(' · '):r.reason instanceof Error?r.reason.message:'Die Empfehlungen konnten nicht vollständig aktualisiert werden.'});
  }
 }
 const city=cityResult.status==='fulfilled'?cityResult.value:undefined;
 states.push({name:'Augsburg City · Termindetails',url:sources[0].url,status:city?.status||'error',checkedAt:city?.checkedAt||null});
 // City supplies details only. It never creates an editorial recommendation.
 const items=selectHighlights(candidates,city?.items||[],now,published);
 const undated=selectUndated(candidates,city?.items||[],now,published);
 const editorial=states.slice(0,3),status=editorial.every(s=>s.status==='ok')?'ok':items.length||undated.length?'stale':'error';
 const result:Highlights={...window,items,undated,eligibleCount:items.length,sources:states,attemptedAt:checkedAt,checkedAt:status==='ok'?checkedAt:previous?.checkedAt||null,status};
 memo=result;try{await cache?.set(key,result,{ttl:604800,name:'editorial-highlights'});}catch{}return result;
}
