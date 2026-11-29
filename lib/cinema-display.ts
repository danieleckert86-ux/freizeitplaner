/** Use the film's release year or the series' first release, not its newest season. */
export function passesMediaYear(year?:number):boolean {
 return year===undefined||!Number.isFinite(year)||year<=0||year>=2006;
}

/** Only real scores meeting the source cutoff are shown. Legacy scores are Moviepilot scores. */
export function passesCinemaRating(rating:number|undefined,source?:'IMDb'|'Moviepilot'):boolean {
 const minimum=source==='IMDb'?6.4:6;
 return typeof rating==='number'&&Number.isFinite(rating)&&rating<=10&&rating>=minimum;
}

/** Country-only preference: unknown origins are not guessed from language or title. */
export function passesProductionCountry(countries?:readonly string[]):boolean {
 const excluded=new Set(['jp','jpn','japan','in','ind','india','indien','kr','kor','korea','south korea','suedkorea','südkorea','republic of korea','korea, republic of','kp','prk','north korea','nordkorea','cn','chn','china','volksrepublik china','people\'s republic of china']);
 const known=countries?.map(country=>country.trim().toLocaleLowerCase('de')).filter(Boolean)||[];
 return known.length===0||!known.every(country=>excluded.has(country));
}
