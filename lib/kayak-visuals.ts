import type {Lesson} from './kayak-learning';
export type ArtView='auto'|'top'|'front'|'side'|'blade';
export type Pose={shaft:[number,number,number];twist:[number,number,number];edge:[number,number,number];pitch:[number,number,number];face:'power'|'back';shaftText:string;bladeText:[string,string,string];body:string;context:string};
const upright:Pose={shaft:[72,76,65],twist:[0,0,0],edge:[0,0,0],pitch:[0,0,0],face:'power',shaftText:'Schaft steil · Vortrieb',bladeText:['Druckfläche nach hinten','Druckfläche trägt den Vortrieb','Blatt seitlich aus dem Wasser lösen'],body:'Rumpf dreht · Ellbogen bleiben geschützt',context:'Schlag auf der rechten Bootsseite; Schrägansicht separat vom Ablauf.'};
const set=(p:Partial<Pose>):Pose=>({...upright,...p});
export function visualPose(lesson:Lesson):Pose{const id=lesson.id;
 const specific:Record<string,Pose>={
 reverse:set({face:'back',bladeText:['Rückseite zum Bug belasten','Rückseite schiebt Wasser vorwärts','Blatt druckarm lösen']}),
 sweep:set({shaft:[28,24,24],bladeText:['Druckfläche quer zum Bogenweg','Blatt folgt dem weiten Bogen','Druck lösen, bevor Schulter nach hinten geht'],shaftText:'Schaft flacher · großer Bogen'}),
 draw:set({shaft:[78,80,80],twist:[90,90,0],bladeText:['Druckfläche zum Boot','Blatt zum Boot ziehen','Blatt schneidend zurückführen'],shaftText:'Schaft steil · seitliches Ziehen'}),
 pry:set({shaft:[78,80,80],twist:[90,90,0],face:'back',bladeText:['Blattrückseite nach außen','Wasser vom Boot wegdrücken','Druck lösen · schneidend zurück']}),
 rudder:set({shaft:[35,35,35],twist:[70,80,95],bladeText:['Blatt längs zur Anströmung','Kleinen Blattwinkel öffnen','Druck dosieren, dann lösen'],shaftText:'Schaft schräg · Blatt am Heck'}),
 duffek:set({shaft:[78,80,75],twist:[0,20,40],bladeText:['Blatt noch geschlossen / längs','Druckfläche vorsichtig öffnen','In aktiven Vorwärtsschlag überführen'],shaftText:'Schaft steil · Blatt am Bug'}),
 scull:set({shaft:[80,80,80],twist:[-18,18,-18],bladeText:['Führende Kante leicht öffnen','Richtung und Blattwinkel wechseln','Wieder zurück · Druck erhalten'],shaftText:'Schaft steil · kleine Winkeländerung'}),
 'low-brace':set({shaft:[5,5,10],twist:[0,0,75],face:'back',edge:[0,15,0],bladeText:['Rückseite nahezu parallel zum Wasser','Rückseite kurz nach unten belasten','Blatt aufschneiden und lösen'],shaftText:'Schaft niedrig · Ellbogen über Schaft',body:'Hüfte richtet Boot auf · Kopf kommt zuletzt'}),
 'high-brace':set({shaft:[10,8,15],twist:[0,0,75],edge:[0,18,0],bladeText:['Druckfläche nach unten','Kurzer Stützimpuls','Blatt aufschneiden · Boot schon aufgerichtet'],shaftText:'Schaft vor der Brust · Ellbogen darunter',body:'Ellbogen tief und vor dem Körper · keine hohe Schulter'}),
 edge:set({shaft:[15,15,15],edge:[0,14,14],bladeText:['Paddel locker bereit','Blatt bei Bedarf zur flachen Stütze','Druck lösen, wenn Balance stimmt'],shaftText:'Bereitschaft · kein vorgeschriebener Schlag',context:'Seitliche Anströmung trifft in der Frontansicht von Bild rechts.'}),
 lean:set({shaft:[15,15,15],edge:[0,18,14],bladeText:['Locker vor dem Körper','Stützbereitschaft erhalten','Zur aktiven Mitte zurück'],shaftText:'Paddel bereit · Boot und Oberkörper getrennt',body:'Vergleich: Körperneigung gegenüber kontrolliertem Ankanten'}),
 balance:set({shaft:[10,10,12],edge:[0,14,0],bladeText:['Stützbereitschaft','Kurzer flacher Gegenhalt','Blatt lösen · Kopf zuletzt'],shaftText:'Kleiner Impuls statt Dauerstütze'}),
 'stern-squirt':set({shaft:[35,35,20],twist:[0,65,0],edge:[0,-18,0],pitch:[0,-48,-78],face:'back',bladeText:['Bogen bereitet die Drehung vor','Gegenimpuls unterstützt das Unterschneiden','Kleine Impulse · Schulter geschützt'],shaftText:'Phasenabhängig · kein starrer Winkel',context:'Absichtliches Heck-Unterschneiden: Ausnahme zur stabilisierenden Kante.'}),
 'stern-stall':set({shaft:[20,15,20],pitch:[-45,-78,-40],edge:[0,0,0],bladeText:['Blattkontakt vorbereiten','Mit kleinen Stützimpulsen balancieren','Vertikallage kontrolliert lösen'],shaftText:'Paddel niedrig · keine hohe Schulter'}),
 'bow-ender':set({shaft:[70,60,20],pitch:[0,45,78],edge:[0,0,0],bladeText:['Tragfähiges Wasser finden','Kurze Impulse beim Eintauchen','Balance und kontrollierter Ausstieg'],shaftText:'Blattdruck klein und vor dem Körper'}),
 'bow-stall':set({shaft:[55,20,20],pitch:[40,78,60],edge:[0,0,0],bladeText:['Bug eintauchen lassen','Beide Seiten klein dosieren','Blattdruck beim Lösen anpassen'],shaftText:'Stütz- / Wriggimpulse · kein Dauerzug'}),
 boof:set({pitch:[0,-12,0],shaft:[72,78,65],bladeText:['Tragendes Wasser suchen','Blatt an der Lippe setzen','Aktiv weiterpaddeln'],shaftText:'Steiler Kraftimpuls · Timing entscheidet'}),
 'boof-angle':set({pitch:[0,-16,0],edge:[0,10,0],shaft:[72,76,62],twist:[0,20,0],bladeText:['Anfahrt und Blattkontakt vorbereiten','Vortrieb mit dosiertem Bogen verbinden','Auf Landelinie aktiv weiter'],shaftText:'Steiler Impuls mit Bogenanteil'}),
 trim:set({shaft:[35,35,35],body:'Aus der Hüfte verlagern, danach zurück zur Mitte',shaftText:'Bereitschaft · kein festgelegter Schlag'}),
 posture:set({shaft:[35,35,35],body:'Becken aufrecht · leichte Vorlage · Schultern locker',shaftText:'Arme vor dem Körper im mitdrehenden Rahmen'})
 };
 if(specific[id])return specific[id];
 return set({shaftText:'Beispiel: aktiver Vorwärtsschlag',bladeText:['Blattkontakt vorbereiten','Druck im tragfähigen Wasser','Druck lösen / Folgeschlag'],context:'Manöver kombiniert mehrere Schläge. Diese Ansicht zeigt einen Baustein, keinen verbindlichen Kantenwinkel.'});
}
