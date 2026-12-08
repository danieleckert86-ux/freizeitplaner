import {load} from 'cheerio';
import {cachedPublic,fetchPublicText} from './public-cache.ts';
import {sledReportLinks,type SledState,type SledReport,type SledStatus} from './sled-status-types.ts';
const clean=(s:string)=>s.replace(/\s+/g,' ').trim();
export function reportDate(text:string){const m=text.match(/\b(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4}|\d{2})(?:\s*[,·]?\s*(\d{1,2}):(\d{2}))?/);if(!m)return null;const year=Number(m[3])+(m[3].length===2?2000:0),value=`${year}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`;const d=new Date(value+'T12:00:00Z');return Number.isFinite(d.getTime())&&d.toISOString().startsWith(value)?value:null;}
export function statedStatus(text:string):SledState{if(/geschlossen|gesperrt|kein(?:en)? (?:Rodel)?betrieb|nicht (?:geöffnet|offen|befahrbar)|saison beendet/i.test(text))return 'closed';if(/teilweise|eingeschränkt|in Vorbereitung/i.test(text))return 'limited';if(/geöffnet|offen|in Betrieb/i.test(text))return 'open';return 'unknown';}
function report(tourId:string,state:SledState,checkedAt:string,reportedAt:string|null,extra:Partial<SledReport>={}):SledReport{return {tourId,state,checkedAt,reportedAt,...sledReportLinks[tourId],kind:'operator',...extra};}
function pageText(html:string){const $=load(html);$('script,style,nav,footer').remove();$('p,h1,h2,h3,h4,h5,li,td,br').append(' ');return { $,text:clean($('main').text()||$('body').text())};}
export function parseFirstalm(html:string,at:string){const {text}=pageText(html),section=text.split('Aktuelle Rodelbedingungen:')[1]?.split('Öffnungszeiten:')[0];if(!section)throw Error('Rodelbericht fehlt.');return [report('firstalm',statedStatus(section),at,reportDate(section),{snow:snowText(section),note:clean(section).slice(0,170)})];}
export function snowText(text:string){const labels=[['sehr eisig|vereist','Vereist'],['eisig','Eisig'],['matschig|sulzig|Sulzschnee','Sulzig'],['Nassschnee|nass','Nassschnee'],['Pulverschnee|pulver','Pulverschnee'],['wenig Schnee|Schneemangel|Schneelücken','Wenig Schnee'],['nicht fahrbar|nicht befahrbar','Nicht fahrbar'],['sehr gut','Sehr gut'],['mittelmäßig|mittelmaessig|mäßig','Mäßig'],['schlecht','Schlecht'],['gut','Gut']];return labels.find(([pattern])=>new RegExp('(?:^|\\b)('+pattern+')(?:\\b|$)','i').test(text))?.[1];}
export function parseWallberg(html:string,at:string){const {$,text}=pageText(html),row=$('[class*="Title_title"]').filter((_,e)=>clean($(e).text())==='Rodelbahn').first(),status=clean(row.prev().text());if(!row.length||!status)throw Error('Rodelbahnstatus fehlt.');return [report('wallberg',statedStatus(status),at,reportDate(text.split('Zuletzt aktualisiert am')[1]||''))];}
export function parseHoernle(html:string,at:string){
 const $=load(html);
 const header=$('table thead th').filter((_,element)=>{
  const label=$(element);
  return clean(label.find('span').first().text()||label.text())==='Rodelbahn';
 }).first();
 const row=header.closest('table').find('tbody tr').first();
 const status=header.length?clean(row.children('td').eq(header.index()).text()):'';
 if(!status)throw Error('Rodelbahnstatus am Hörnle fehlt.');
 return [report('hoernle',statedStatus(status),at,null)];
}
export function parseEschach(html:string,at:string){const {text}=pageText(html),status=text.match(/Rodeln\s+(Kein Betrieb|Geschlossen|Geöffnet|Teilweise geöffnet|In Betrieb)/i)?.[1];if(!status)throw Error('Rodelstatus fehlt.');return [report('eschach',statedStatus(status),at,reportDate(text.split('Zuletzt aktualisiert:')[1]||''),{snow:snowText(text.split('WETTER & SCHNEEVERHÄLTNISSE')[1]?.split('Alles im Blick')[0]||'')})];}
export function parseStubental(html:string,at:string){const {$}=pageText(html),item=$('.item').filter((_,e)=>clean($(e).find('.name').text())==='Alpe Stubental – Jungholz').first();if(!item.length)throw Error('Rodelbahn Stubental fehlt.');return [report('stubental',statedStatus(item.find('.status').text()),at,null,{snow:snowText(item.find('.additional-content').text()),note:'Aktueller Anlagenbericht; kein eigenes Meldedatum veröffentlicht.'})];}
export function parseGarmisch(html:string,at:string){const {$,text}=pageText(html),row=$('td').filter((_,e)=>clean($(e).find('span.copyright').text())==='Rodelbahn Eckbauer').first(),icon=row.find('img').first().attr('src')?.match(/\/(\d+)\.gif/)?.[1];if(!row.length||!icon)throw Error('Eckbauer-Status fehlt.');const states:Record<string,SledState>={'169':'open','94':'closed','126':'limited','128':'unknown'};return [report('eckbauer',states[icon]||'unknown',at,reportDate(text.split('Letztes Update:')[1]||''))];}
const portalIds:Record<string,string>={'16':'firstalm','21':'hirschberg-rodel','23':'wallberg','26':'reiseralm','137':'milchhaeusl','28':'st-martin','54':'puerschling-rodel','97':'eckbauer','80':'tannenhuette','88':'hornbahn'};
export function parseRodelGuide(html:string,at:string){const $=load(html),out:SledReport[]=[];let matched=0;$('tr').each((_,row)=>{const cells=$(row).children('td'),link=cells.first().find('a'),key=link.attr('href')?.match(/\/rodeltour\/(\d+)-/)?.[1],id=key&&portalIds[key];if(!id)return;matched++;const condition=cells.eq(10),raw=clean(condition.text()+' '+condition.find('img').map((_,e)=>$(e).attr('alt')||$(e).attr('title')||'').get().join(' ')),date=reportDate(cells.eq(11).text());if(!date||/bitte melden/.test(raw))return;const state=/nicht fahrbar|nicht befahrbar/.test(raw)?'closed':'unknown';out.push(report(id,state,at,date,{kind:'community',source:'Rodelführer · Nutzermeldung',url:new URL(link.attr('href')!,'https://www.rodelfuehrer.de').href,snow:snowText(raw),note:raw.slice(0,170)}));});if(matched<5)throw Error('Bahnzustand-Tabelle nicht erkannt.');return out;}
export function resolveSledStatus(tourId:string,reports:SledReport[],now=new Date()):SledStatus{
 const all=reports.filter(r=>r.tourId===tourId),today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin'}).format(now);
 const fresh=(r:SledReport)=>{if(r.failed||now.getTime()-Date.parse(r.checkedAt)>24*3600000)return false;if(!r.reportedAt)return r.kind==='operator';const age=Date.parse(today+'T12:00:00Z')-Date.parse(r.reportedAt+'T12:00:00Z');return age>=0&&age<=2*86400000;};
 const recent=all.filter(fresh).sort((a,b)=>(b.reportedAt||today).localeCompare(a.reportedAt||today));
 const official=recent.find(r=>r.kind==='operator'&&r.state!=='unknown'),community=recent.find(r=>r.kind==='community');
 const conflict=official?.state==='open'&&community?.state==='closed';
 const communityOpen=community?.state!=='closed'&&(community?.snow==='Gut'||community?.snow==='Sehr gut');
 const communityState=communityOpen?'open':community&&(community.state==='closed'||community.snow)?'limited':'unknown';
 const state=conflict?'limited':official?.state??communityState;
 const snow=recent.find(r=>r.snow)?.snow||'Nicht gemeldet';
 const label=conflict?'Widersprüchliche Meldungen':official||communityOpen?{open:'Geöffnet',limited:'Eingeschränkt',closed:'Geschlossen',unknown:'Status unbekannt'}[state]:community?.state==='closed'?'Nicht fahrbar gemeldet':community?.snow?'Bahnzustand gemeldet':'Status unbekannt';
 return {tourId,state,label,snow,reports:all};
}
export const sledSources=[
 {id:'hoernle',url:sledReportLinks.hoernle.url,parse:parseHoernle},
 {id:'firstalm',url:sledReportLinks.firstalm.url,parse:parseFirstalm},
 {id:'wallberg',url:sledReportLinks.wallberg.url,parse:parseWallberg},
 {id:'eschach',url:sledReportLinks.eschach.url,parse:parseEschach},
 {id:'stubental',url:sledReportLinks.stubental.url,parse:parseStubental},
 {id:'garmisch',url:sledReportLinks.eckbauer.url,parse:parseGarmisch},
 {id:'rodelfuehrer:v2',url:'https://www.rodelfuehrer.de/rodelbahnen-alpen',parse:parseRodelGuide},
];
export async function loadSledStatus(){const results=await Promise.all(sledSources.map(source=>cachedPublic('sled-status:v1:'+source.id,2*3600000,async()=>source.parse(await fetchPublicText(source.url),new Date().toISOString()))));const reports=results.flatMap(r=>(r.data||[]).map(item=>({...item,failed:r.status!=='ok'})));return {checkedAt:new Date().toISOString(),items:Object.keys(sledReportLinks).map(id=>resolveSledStatus(id,reports))};}
