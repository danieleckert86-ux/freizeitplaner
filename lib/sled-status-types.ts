export type SledState='open'|'limited'|'closed'|'unknown';
export type SledReport={tourId:string;state:SledState;snow?:string;note?:string;reportedAt:string|null;checkedAt:string;source:string;url:string;kind:'operator'|'community';failed?:boolean};
export type SledStatus={tourId:string;state:SledState;label:string;snow:string;reports:SledReport[]};
export type SledOverview={checkedAt:string;items:SledStatus[]};
export const sledReportLinks:Record<string,{source:string;url:string}>={
 hoernle:{source:'Hörnle Schwebebahn · Betriebsstatus',url:'https://www.hoernlebahn.de/'},
 'puerschling-rodel':{source:'Rodelführer · Nutzermeldungen',url:'https://www.rodelfuehrer.de/rodelbahnen-alpen/rodeltour/54-ammertal-unterammergau-puerschling'},
 firstalm:{source:'Obere Firstalm',url:'https://mondscheinrodeln.de/'},
 'huendeleskopf-rodel':{source:'Pfronten · Wintersportbericht',url:'https://www.pfronten.de/aktiv/winterurlaub-im-allgaeu/wintersportbericht/'},
 stubental:{source:'Tannheimer Tal · Anlagenbericht',url:'https://www.tannheimertal.com/de/live/geoeffnete-anlagen'},
 reiseralm:{source:'Rodelführer · Nutzermeldungen',url:'https://www.rodelfuehrer.de/rodelbahnen-alpen/rodeltour/26-bad-toelz-lenggries-reiseralm'},
 milchhaeusl:{source:'Rodelführer · Nutzermeldungen',url:'https://www.rodelfuehrer.de/rodelbahnen-alpen/rodeltour/137-bad-toelz-lenggries-milchhaeusl'},
 'hirschberg-rodel':{source:'Rodelführer · Nutzermeldungen',url:'https://www.rodelfuehrer.de/rodelbahnen-alpen/rodeltour/21-tegernsee-scharling-hirschberghaus'},
 wallberg:{source:'Wallbergbahn · Pistenstatus',url:'https://www.wallbergbahn.de/de/pistenstatus.html'},
 eschach:{source:'Schwärzenlifte · Schneebericht',url:'https://www.schwaerzenlifte.de/schneebericht-eschach'},
 hornbahn:{source:'Hornbahn · Betriebsstatus',url:'https://www.hornbahn-hindelang.de/infos/betriebsstatus-oeffnungszeiten.html'},
 eckbauer:{source:'Garmisch · Lift- & Pistenreport',url:'https://sdds4.intermaps.com/web_mobile_template_net/Default.aspx?ElementGroup=WINTERHIKE%2CTOBOGGAN&art=2&colorB=8892a3&reg=601'},
 tannenhuette:{source:'Rodelführer · Nutzermeldungen',url:'https://www.rodelfuehrer.de/rodelbahnen-alpen/rodeltour/80-garmisch-partenkirchen-garmisch-tannenhuette'},
 'st-martin':{source:'Rodelführer · Nutzermeldungen',url:'https://www.rodelfuehrer.de/rodelbahnen-alpen/rodeltour/28-garmisch-partenkirchen-garmisch-martinshuette'},
};
