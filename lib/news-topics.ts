import {load} from 'cheerio';

const feeds = [
 {topic:'Energiewende', name:'pv magazine', url:'https://www.pv-magazine.de/feed/'},
 {topic:'Umweltschutz', name:'Bundesamt für Naturschutz', url:'https://www.bfn.de/feeds/news.rss'},
 {topic:'Elektroautos', name:'heise Autos', url:'https://www.heise.de/autos/rss/news-atom.xml',
  filter:/elektroauto|elektromobil|elektro[- ]?(?:suv|wagen|fahrzeug|transporter|pick-up)|e[- ]?(?:auto|mobilität)|ladeinfrastruktur|ladesäule|schnelllade|\bbev\b/i},
];

export type TopicStory = {
 topic:string;
 source:string;
 title:string;
 summary:string;
 url:string;
 date:string;
 importance:string;
 open:string;
};

const contextRules=[
 {match:/insolvenz/i,
  importance:'Die Insolvenz betrifft einen Anbieter aus dem Markt für erneuerbare Energien. Für Kunden und Projektpartner zählt, ob laufende Projekte und vertragliche Leistungen fortgeführt werden.',
  open:'Welche Projekte laufen weiter, und wie werden bestehende Kundenverträge behandelt?'},
 {match:/ladepunkte|ladesäulen|ladeinfrastruktur|schnellladestationen/i,
  importance:'Die Zahl der Ladepunkte zeigt, wie das öffentliche Netz wächst. Für den Alltag sind auch die Verteilung der Standorte und die verfügbare Ladeleistung wichtig.',
  open:'Wo fehlen weiterhin Ladepunkte, und wie viele der neuen Standorte eignen sich zum schnellen Laden auf Langstrecken?'},
 {match:/zulassung fehlt|prototyp|vorbestellungen|konzeptfahrzeug|studie (?:eines|für ein).*fahrzeug/i,
  importance:'Bei einem Fahrzeug in der Entwicklungsphase zeigen Prototypen die geplante Technik. Für einen Kauf zählen später die Daten des Serienmodells und der tatsächliche Marktstart.',
  open:'Wann steht der Serienstart fest, und welche technischen Daten und Preise gelten dann für das Serienmodell?'},
 {match:/eeg.entwurf|gesetzesentwurf|einspeisevergütung|redispatch|systembetrieb|netzentgelt|netzanschluss/i,
  importance:'Regeln für Vergütung und Netzintegration beeinflussen, wie Betreiber erneuerbare Anlagen planen und wirtschaftlich betreiben können.',
  open:'Welche Regelung wird verbindlich, ab wann gilt sie und welche Anlagen betrifft sie?'},
 {match:/förderprogramm|förderung|ausschreibungsrunde/i,
  importance:'Förderbedingungen geben vor, welche Projekte von der Maßnahme profitieren können. Fristen, Teilnahmebedingungen und die verfügbaren Mittel bestimmen die Reichweite.',
  open:'Wie viele Vorhaben können unterstützt werden, und nach welchen Kriterien werden sie ausgewählt?'},
 {match:/zulassungszahlen|neuzulassungen|marktanteil|absatz/i,
  importance:'Zulassungs- und Absatzzahlen zeigen, wie sich die Nachfrage entwickelt. Für die Einordnung kommt es auf den Vergleichszeitraum und auf den Anteil an allen Fahrzeugen an.',
  open:'Hält die Entwicklung in den nächsten Monaten an, und wie verteilt sie sich auf private und gewerbliche Käufer?'},
 {match:/direktleitung|bürg(?:erenergie|erwind)|solarpark|windpark|photovoltaikanlage|batteriespeicher|stromspeicher/i,
  importance:'Solche Projekte zeigen, wie Erzeugung, Speicher oder Stromabnahme vor Ort organisiert werden. Für eine Übertragung auf andere Standorte zählen die jeweiligen Netz- und Vertragsbedingungen.',
  open:'Unter welchen Netz- und Kostenbedingungen lässt sich das Vorhaben an anderen Standorten umsetzen?'},
 {match:/artenschutz|biodiversität|artenvielfalt|renaturierung|schutzgebiet|ökosystem|naturschutz/i,
  importance:'Für den Naturschutz zählt, welche Lebensräume und Arten eine Maßnahme tatsächlich erreicht. Das lässt sich an den umgesetzten Flächen und an beobachteten Veränderungen beurteilen.',
  open:'Wie wird die Wirkung auf Lebensräume und Arten überprüft, und wann liegen erste Ergebnisse vor?'},
];

export function isCurrentTopicNews(date:string,now=Date.now()){
 const age=now-Date.parse(date);
 return age>=0&&age<=72*3600000;
}

function topicContext(title:string,description:string){
 const matchingRule=contextRules.find(rule=>rule.match.test(title)) ??
  contextRules.find(rule=>rule.match.test(description.slice(0,400)));
 return matchingRule?{importance:matchingRule.importance,open:matchingRule.open}:null;
}

async function readFeed(feed:(typeof feeds)[number]):Promise<TopicStory[]> {
 const response=await fetch(feed.url,{
  next:{revalidate:7200},
  signal:AbortSignal.timeout(9000),
  headers:{Accept:'application/rss+xml, application/atom+xml, application/xml, text/xml'},
 });
 if (!response.ok) return [];
 const xml=await response.text();
 if (xml.length>2_000_000) return [];
 const $=load(xml,{xmlMode:true});
 const now=Date.now();
 return $('item, entry').toArray().flatMap(item=>{
  const title=$(item).children('title').first().text().trim();
  const rawSummary=$(item).children('description, summary').first().text();
  const description=load(rawSummary).text().replace(/\s+/g,' ').trim();
  const published=Date.parse($(item).children('pubDate, published, date').first().text() ||
   $(item).children('updated').first().text());
  if (!title || !Number.isFinite(published) || !isCurrentTopicNews(new Date(published).toISOString(),now) ||
   (feed.filter && !feed.filter.test(title+' '+description.slice(0,280)))) return [];
  const context=topicContext(title,description);
  if(!context)return [];
  const link=$(item).children('link');
  try {
   const url=new URL(link.filter('[rel="alternate"]').first().attr('href') || link.first().attr('href') || link.first().text(),feed.url);
   if (url.protocol!=='https:' || url.hostname!==new URL(feed.url).hostname || url.username || url.password) return [];
   url.hash='';
   return [{topic:feed.topic,source:feed.name,title,summary:description,url:url.href,date:new Date(published).toISOString(),...context}];
  } catch { return []; }
 }).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5);
}

export async function loadTopicNews():Promise<TopicStory[]> {
 const results=await Promise.allSettled(feeds.map(readFeed));
 return results.flatMap(result=>result.status==='fulfilled'?result.value:[]);
}
