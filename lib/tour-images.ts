// Original tour artwork, downloaded 2026-11-14. Exact URL match avoids reusing an old poster for a new edition.
const copies:Record<string,string>={
"https://de.bikefilmtour.eu/media/pages/tickets/18417d2f47-1789727621/ef_260701_threepeaks0933_redu-1200x630-crop-79-1-62-6.jpg":"/tours/bike.jpg",
  "https://de.eoft.eu/media/pages/tickets/748963f486-1789746193/keyvisual_3000x2000-1200x630-crop-50-1-63-8.jpg": "/tours/eoft.jpg",
  "https://banff-tour.eu/media/pages/mediapool/keyvisual/05ebdcc15f-1782895120/keyvisual_3000x2000_focuspoint-1200x630-crop-37-6-11-8.jpg": "/tours/banff.jpg",
  "https://de.oceanfilmtour.com/media/pages/tickets/dcc9a8c738-1786006171/previsual_3000x2000-1200x630-crop.jpg": "/tours/ocean.jpg"
};
export function tourImage(url:string){return copies[url]||url;}

// Some editions omit the image field, and ticket-page image paths can change.
// This fallback is scoped to the confirmed 2027 edition.
export function eventTourImage(event:{url:string;title:string;image?:string}){
 if(/^https:\/\/de\.bikefilmtour\.eu\/de\/tickets\/bike-film-tour-2027-/.test(event.url))return '/tours/bike.jpg';
 return event.image?tourImage(event.image):undefined;
}
