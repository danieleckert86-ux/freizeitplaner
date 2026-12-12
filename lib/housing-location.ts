export type VisibleHousingLocation = 'A' | 'B' | 'C';
export type HousingLocation = VisibleHousingLocation | 'edge' | 'excluded' | 'unknown';

export function housingLocation(district: unknown): HousingLocation {
  if (typeof district !== 'string') return 'unknown';
  const s = district.toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').replace(/[^a-z0-9]+/g,' ').trim();
  if (/\b(oberhausen|baerenkeller|kriegshaber)\b|\bjakober(?:vor)?stadt nord\b|\bnoerdliche jakober(?:vor)?stadt\b/.test(s)) return 'excluded';
  if (/\b(lechhausen|haunstetten|hochzoll|hammerschmiede|firnhaberau|in(n)?ingen|bergheim|siebenbrunn|universitaetsviertel|bannacker)\b/.test(s)) return 'edge';
  if (/\bspickel herrenbach\b/.test(s)) return 'unknown';
  if (/\b(bismarckviertel|lessingstrasse|mozartstrasse|lechviertel|baeckergasse|kirchgasse|pfaffengaesschen|vogeltor)\b|\b(?:oestlich(?:es|e)? (?:domviertel|ulrichsviertel)|(?:domviertel|ulrichsviertel) ost|suedliche jakober(?:vor)?stadt|jakober(?:vor)?stadt sued)\b/.test(s)) return 'A';
  if (/\b(thelott(?:viertel)?|rosenau(?:viertel)?|spickel|laubenweg|heimgartenweg|schertlinstrasse|frohsinnstrasse|voelkstrasse|stadtjaegerviertel|klinkerberg|gesundbrunnenstrasse|antonsviertel|burgfriedenstrasse|von paris strasse|textilviertel|kammgarnquartier)\b|\b(?:noerdliches hochfeld|hochfeld nord|frohsinn voelkstrasse)\b/.test(s)) return 'B';
  if (/\b(herrenbach|nord goeggingen|goeggingen nord|noerdliches goeggingen|pfersee (?:jenseits der wertach|west))\b/.test(s)) return 'C';
  return 'unknown';
}

export function visibleHousingListings<T extends {district?:unknown}>(rows: T[]) {
  return rows.flatMap(row => {
    const location = housingLocation(row.district);
    return location === 'A' || location === 'B' || location === 'C' ? [{...row,location}] : [];
  });
}
