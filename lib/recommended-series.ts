import type {WatchlistEntry} from './media-watchlist.ts';

// Personal selection from 26 November 2026. Availability is checked independently.
export const RECOMMENDATION_BATCH='ripple-2026-11-26';
export const recommendedSeries:WatchlistEntry[]=[
 {
  "key": "streaming:other:series:ts83050",
  "id": "ts83050",
  "title": "A Million Little Things",
  "type": "series",
  "source": "streaming",
  "provider": "other",
  "url": "https://www.justwatch.com/de/Serie/A-Million-Little-Things",
  "poster": "https://images.justwatch.com/poster/302760451/s332/A-Million-Little-Things.jpg",
  "year": 2018,
  "rating": {
   "value": 7.9,
   "source": "IMDb",
   "url": "https://www.imdb.com/title/tt7608248/"
  },
  "description": "Eine Freundesgruppe hält nach einem Verlust zusammen und sucht neue Wege im Leben."
 },
 {
  "key": "streaming:other:series:ts251470",
  "id": "ts251470",
  "title": "Somebody Somewhere",
  "type": "series",
  "source": "streaming",
  "provider": "other",
  "url": "https://www.justwatch.com/de/Serie/Somebody-Somewhere",
  "poster": "https://images.justwatch.com/poster/259046902/s332/Somebody-Somewhere.jpg",
  "year": 2022,
  "rating": {
   "value": 8.3,
   "source": "IMDb",
   "url": "https://www.imdb.com/title/tt12759100/"
  },
  "description": "Leise, warmherzige Geschichte über Trauer, Musik und das Finden der eigenen Menschen."
 },
 {
  "key": "streaming:other:series:ts314105",
  "id": "ts314105",
  "title": "Shrinking",
  "type": "series",
  "source": "streaming",
  "provider": "other",
  "url": "https://www.justwatch.com/de/Serie/Shrinking",
  "poster": "https://images.justwatch.com/poster/341389773/s332/Shrinking.jpg",
  "year": 2023,
  "rating": {
   "value": 8.2,
   "source": "IMDb",
   "url": "https://www.imdb.com/title/tt15677150/"
  },
  "description": "Ein trauernder Therapeut wagt einen Neuanfang. Viel Herz und direkter Humor."
 },
 {
  "key": "streaming:other:series:ts21428",
  "id": "ts21428",
  "title": "Parenthood",
  "type": "series",
  "source": "streaming",
  "provider": "other",
  "url": "https://www.justwatch.com/de/Serie/Parenthood",
  "poster": "https://images.justwatch.com/poster/177983897/s332/Parenthood.jpg",
  "year": 2010,
  "rating": {
   "value": 8.3,
   "source": "IMDb",
   "url": "https://www.imdb.com/title/tt1416765/"
  },
  "description": "Die Familie Braverman durchlebt kleine Alltagskrisen und große Wendepunkte."
 },
 {
  "key": "streaming:other:series:ts88578",
  "id": "ts88578",
  "title": "Immer für dich da",
  "type": "series",
  "source": "streaming",
  "provider": "other",
  "url": "https://www.justwatch.com/de/Serie/Immer-fuer-dich-da",
  "poster": "https://images.justwatch.com/poster/304520862/s332/Immer-fuer-dich-da.jpg",
  "year": 2021,
  "rating": {
   "value": 7.7,
   "source": "IMDb",
   "url": "https://www.imdb.com/title/tt9012876/"
  },
  "description": "Zwei Freundinnen, drei Jahrzehnte und viele gemeinsame Höhen und Tiefen."
 },
 {
  "key": "streaming:other:series:ts381233",
  "id": "ts381233",
  "title": "Undercover im Seniorenheim",
  "type": "series",
  "source": "streaming",
  "provider": "other",
  "url": "https://www.justwatch.com/de/Serie/a-man-on-the-inside",
  "poster": "https://images.justwatch.com/poster/338948334/s332/a-man-on-the-inside.jpg",
  "year": 2024,
  "rating": {
   "value": 7.6,
   "source": "IMDb",
   "url": "https://www.imdb.com/title/tt26670955/"
  },
  "description": "Ein verwitweter Mann ermittelt undercover und findet neue Freundschaften."
 },
 {
  "key": "streaming:other:series:ts2727",
  "id": "ts2727",
  "title": "Derek",
  "type": "series",
  "source": "streaming",
  "provider": "other",
  "url": "https://www.justwatch.com/de/Serie/Derek",
  "poster": "https://images.justwatch.com/poster/194266527/s332/Derek.jpg",
  "year": 2013,
  "rating": {
   "value": 8.1,
   "source": "IMDb",
   "url": "https://www.imdb.com/title/tt2616280/"
  },
  "description": "Ein gutmütiger Pfleger, ein Seniorenheim und viel Menschlichkeit hinter derbem Humor."
 },
 {
  "key": "streaming:other:series:ts354407",
  "id": "ts354407",
  "title": "Tiny Beautiful Things",
  "type": "series",
  "source": "streaming",
  "provider": "other",
  "url": "https://www.justwatch.com/de/Serie/tiny-beautiful-things",
  "poster": "https://images.justwatch.com/poster/304578187/s332/tiny-beautiful-things.jpg",
  "year": 2023,
  "rating": {
   "value": 7.1,
   "source": "IMDb",
   "url": "https://www.imdb.com/title/tt20869432/"
  },
  "description": "Eine Frau gibt Lebensratschläge, während ihr eigenes Leben aus den Fugen gerät."
 },
 {
  "key": "streaming:other:series:ts285617",
  "id": "ts285617",
  "title": "Trying",
  "type": "series",
  "source": "streaming",
  "provider": "other",
  "url": "https://www.justwatch.com/de/Serie/Trying-2020",
  "poster": "https://images.justwatch.com/poster/348215563/s332/Trying-2020.jpg",
  "year": 2020,
  "rating": {
   "value": 8,
   "source": "IMDb",
   "url": "https://www.imdb.com/title/tt10982034/"
  },
  "description": "Ein Paar auf dem Weg zur Adoption: liebevoll, chaotisch und mit britischem Humor."
 }
];

export function addRecommendedSeries(current:WatchlistEntry[],dismissed:string[]=[]){
 const keys=new Set(current.map(entry=>entry.key));
 const ids=new Set(current.filter(entry=>entry.source==='streaming').map(entry=>entry.id));
 return [...current,...recommendedSeries.filter(entry=>!keys.has(entry.key)&&!ids.has(entry.id)&&!dismissed.includes(entry.key))];
}
