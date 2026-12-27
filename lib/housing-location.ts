type RankedHousingLocation = 'A' | 'B' | 'C';
export type VisibleHousingLocation = RankedHousingLocation | 'open';
export type HousingLocation = RankedHousingLocation | 'edge' | 'excluded' | 'unknown';

function normalize(value: string) {
  return value.normalize('NFKC').toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').replace(/[^a-z0-9]+/g,' ').trim();
}

function explicitStreet(s: string): RankedHousingLocation | undefined {
  if (/\b(?:lessing|mozart|beethoven|frohsinn|voelk)(?:strasse|str)\b|\b(?:baeckergasse|kirchgasse|pfaffengaesschen)\b/.test(s)) return 'A';
  if (/\b(?:schertlin|gesundbrunnen|burgfrieden)(?:strasse|str)\b|\b(?:klinkerberg|von paris (?:strasse|str))\b/.test(s)) return 'B';
}

// Use only the same precise Augsburg address format already eligible for the map link.
// An exact address is stronger evidence than a generic district, but must never override
// the expressly excluded areas. No approximate location or advertised proximity counts.
function verifiedStreet(address: unknown): string {
  if (typeof address !== 'string') return '';
  const match = address.trim().match(/^(.+?)\s+\d+[a-z]?(?:\s[a-z])?,\s*861\d{2}\s+Augsburg$/iu);
  return match ? normalize(match[1]) : '';
}

function cityFacing(s: string): boolean {
  return !/\b(?:nicht|unklar|unbestaetigt)\b/.test(s) &&
    /\b(?:innenstadtzugewandt(?:e[rs]?)?|innenstadtnah(?:e[rs]?)?|innenstadtseite|stadtseitig(?:e[rs]?)?|stadtzugewandt(?:e[rs]?)?)\b/.test(s);
}

export function housingLocation(district: unknown, address?: unknown): HousingLocation {
  const s = typeof district === 'string' ? normalize(district) : '';
  if (/\b(oberhausen|baerenkeller|kriegshaber)\b|\bjakober(?:vor)?stadt nord\b|\bnoerdliche jakober(?:vor)?stadt\b/.test(s)) return 'excluded';
  if (/\b(lechhausen|haunstetten|hochzoll|hammerschmiede|firnhaberau|in(n)?ingen|bergheim|siebenbrunn|universitaetsviertel|bannacker)\b/.test(s)) return 'edge';

  const street = explicitStreet(verifiedStreet(address));
  if (street) return street;
  const districtStreet = explicitStreet(s);
  if (districtStreet) return districtStreet;
  if (/\b(bismarck ?viertel|beethoven ?viertel|ulrichs ?viertel|lech ?viertel|vogeltor)\b|\b(?:oestlich(?:es|e)? domviertel|domviertel ost|suedliche jakober(?:vor)?stadt|jakober(?:vor)?stadt sued)\b/.test(s)) return 'A';

  // 3.16: a verified, expressly documented city-facing Spickel is B.
  // The combined Spickel-Herrenbach district and Spickel without that evidence are C.
  if (/\bspickel(?:viertel)?\b|\b(?:laubenweg|heimgartenweg)\b/.test(s))
    return !/\bherrenbach\b/.test(s) && cityFacing(s) ? 'B' : 'C';

  if (/\b(thelott(?:viertel)?|rosenau(?:viertel)?|stadtjaegerviertel|antonsviertel|kammgarnquartier)\b|\b(?:noerdliches hochfeld|hochfeld nord)\b/.test(s)) return 'B';
  if (/\btextilviertel\b/.test(s) && cityFacing(s)) return 'B';
  // The Proviantbach exception is conditional. The upstream search must explicitly
  // document the especially good match in the location classification.
  if (/\bproviantbach(?:quartier)?\b/.test(s) && /\bbesonders (?:gut(?:es)?|passend(?:es)?)\b/.test(s)) return 'B';
  if (/\b(herrenbach|herrenbachviertel|nord goeggingen|goeggingen nord|noerdliches goeggingen|pfersee (?:jenseits der wertach|west))\b/.test(s)) return 'C';
  return 'unknown';
}

type HousingCandidate = {district?:unknown;address?:unknown;status?:unknown;notes?:unknown};
// An open location is admitted only after the radar explicitly assessed the
// listing against the remaining criteria. Historic unknowns are not resurrected.
export function visibleHousingLocation(row: HousingCandidate): VisibleHousingLocation | undefined {
  const location = housingLocation(row.district,row.address);
  if (location === 'A' || location === 'B' || location === 'C') return location;
  if (location !== 'unknown' || row.status !== 'unverified' ||
      typeof row.notes !== 'string' || !/\bLage noch offen\b/i.test(row.notes)) return;
  const district = typeof row.district === 'string' ? normalize(row.district) : '';
  if (/\b(?:goeggingen sued|suedliches goeggingen|hochfeld sued|suedliches hochfeld|domviertel west|westliches domviertel|neusaess|stadtbergen|koenigsbrunn|gersthofen|friedberg|diedorf)\b/.test(district)) return;
  return 'open';
}

export function visibleHousingListings<T extends HousingCandidate>(rows: T[]) {
  return rows.flatMap(row => {
    const location = visibleHousingLocation(row);
    return location ? [{...row,location}] : [];
  });
}
