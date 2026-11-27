const seasons:Record<string, {kind:'Sommerwanderung'|'Winterwanderung';start:number;end:number}>={};
const summer='Sommerwanderung',winter='Winterwanderung';
for(const id of ['aufacker','reuterwanne','edelsberg','alpspitz','hochschergen','hoellschlucht','starzlachklamm']){
 seasons[id]={kind:summer,start:5,end:10};
}
for(const id of ['schoenkahler','brunnenkopfhaeuser','bleick','edelsberg-gipfel','wertacher-spieser']){
 seasons[id]={kind:summer,start:6,end:10};
}
for(const id of ['puerschling-winter','edelsberg-winter']){
 seasons[id]={kind:winter,start:12,end:3};
}

const monthNumber=new Intl.DateTimeFormat('de-DE',{month:'numeric',timeZone:'Europe/Berlin'});
const monthName=new Intl.DateTimeFormat('de-DE',{month:'long',timeZone:'Europe/Berlin'});

export function berlinHikeMonth(now=new Date()){
 return Number(monthNumber.format(now));
}

export function hikeSeason(id:string,month:number){
 const season=seasons[id];
 if(!season)return null;
 const {kind,start,end}=season;
 const inSeason=start<=end?month>=start&&month<=end:month>=start||month<=end;
 const transition=kind===winter&&(month===11||month===4);
 const name=(value:number)=>monthName.format(new Date(Date.UTC(2026,value-1,15,12)));
 return {
  kind,
  months:name(start)+'–'+name(end),
  current:name(month),
  status:inSeason?'suitable':transition?'transition':'outside',
  label:inSeason?'Saisonal passend':transition?'Übergangsmonat':'Außerhalb der empfohlenen Saison',
 };
}
