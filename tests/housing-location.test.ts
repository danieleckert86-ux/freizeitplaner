import assert from 'node:assert/strict';
import test from 'node:test';
import {housingLocation,visibleHousingLocation,visibleHousingListings} from '../lib/housing-location.ts';

test('Wohnradar district names are normalized and classified in playbook 3.16 order',()=>{
 const examples = {
  'Hochfeld (Bismarckviertel)':'A','Jakoberstadt-Süd':'A','Jakobervorstadt – Süd':'A','Lechviertel / Altstadt':'A',
  'Ulrichsviertel':'A','Beethovenviertel':'A','Beethoven-Viertel':'A','Mozartstraße':'A','Beethovenstraße':'A',
  'Frohsinn-/Völkstraße':'A','Frohsinnstraße':'A','Völkstraße':'A','östliches Domviertel':'A','Domviertel-Ost':'A',
  'Antonsviertel':'B','Hochfeld-Nord':'B','Stadtjägerviertel':'B','Thelottviertel':'B','Rosenau':'B',
  'Kammgarnquartier':'B','stadtseitiges Textilviertel':'B','innenstadtzugewandter Spickel':'B',
  'Spickel (innenstadtzugewandt)':'B','Spickel – innenstadtnah':'B',
  'Herrenbach':'C','Wolfram- und Herrenbachviertel':'C','Nord-Göggingen':'C','Pfersee jenseits der Wertach':'C',
  'Spickel':'C','Spickel-Herrenbach':'C','Spickel-Süd':'C','Spickel (Lage unklar)':'C',
  'Spickel (nicht innenstadtnah)':'C','Laubenweg':'C','Heimgartenweg':'C',
  'Alt-Haunstetten':'edge','Haunstetten-West':'edge','Lechhausen':'edge','Lechhausen-Ost':'edge',
  'Hochzoll-Süd':'edge','Hammerschmiede':'edge','Jakobervorstadt-Nord':'excluded','Oberhausen':'excluded',
  'Innenstadt':'unknown','Hochfeld':'unknown','Textilviertel':'unknown','Proviantbachquartier':'unknown','Domviertel':'unknown',
  'Proviantbachquartier (besonders passend)':'B',
 };
 for(const [district,expected] of Object.entries(examples)) assert.equal(housingLocation(district),expected,district);
 assert.equal(housingLocation(null),'unknown');
});

test('precise Augsburg street resolves vague or divergent district without widening excluded areas',()=>{
 assert.equal(housingLocation('Innenstadt','Beethovenstraße 2, 86150 Augsburg'),'A');
 assert.equal(housingLocation('Antonsviertel','Völkstr. 15a, 86150 Augsburg'),'A');
 assert.equal(housingLocation('Hochfeld','Schertlinstraße 8, 86159 Augsburg'),'B');
 assert.equal(housingLocation('Innenstadt','Frohsinnstraße'),'unknown');
 assert.equal(housingLocation(null,'Weg 5, 86150 Augsburg'),'unknown');
 assert.equal(housingLocation('Spickel','Laubenweg 4, 86161 Augsburg'),'C');
 assert.equal(housingLocation('Kriegshaber','Mozartstraße 4, 86150 Augsburg'),'excluded');
 assert.equal(housingLocation('Lechhausen','Mozartstraße 4, 86150 Augsburg'),'edge');
});

test('feed only contains A, B and C without altering listing status',()=>{
 const rows=[{district:'Lechviertel',listing_status:'unverified'},{district:'Lechhausen'},{district:'Haunstetten'},{district:'Antonsviertel'},{district:'Herrenbach'},{district:'Spickel'},{district:'Spickel (stadtseitig)'},{district:'Innenstadt',address:'Mozartstraße 2, 86150 Augsburg'},{district:null}];
 assert.deepEqual(visibleHousingListings(rows),[
  {district:'Lechviertel',location:'A',listing_status:'unverified'},
  {district:'Antonsviertel',location:'B'},{district:'Herrenbach',location:'C'},
  {district:'Spickel',location:'C'},{district:'Spickel (stadtseitig)',location:'B'},
  {district:'Innenstadt',address:'Mozartstraße 2, 86150 Augsburg',location:'A'},
 ]);
});

test('explicitly assessed open locations are visible without inventing a ranking',()=>{
 const candidate={status:'unverified',notes:'Lage noch offen: Teilviertel nicht veröffentlicht.'};
 for(const district of ['Innenstadt','Göggingen','Jakobervorstadt','Hochfeld','Domviertel','Textilviertel','Augsburg']) {
  assert.equal(visibleHousingLocation({...candidate,district}),'open',district);
 }
 for(const district of ['Oberhausen','Haunstetten','Lechhausen','Kriegshaber','Jakobervorstadt-Nord','Göggingen-Süd','Hochfeld-Süd','Neusäß']) {
  assert.equal(visibleHousingLocation({...candidate,district}),undefined,district);
 }
 assert.equal(visibleHousingLocation({district:'Innenstadt',status:'unverified',notes:'Alte Notiz'}),undefined);
 assert.equal(visibleHousingLocation({...candidate,district:'Innenstadt',status:'active'}),undefined);
 assert.equal(visibleHousingLocation({...candidate,district:'Innenstadt',address:'Mozartstraße 2, 86150 Augsburg'}),'A');
 assert.deepEqual(visibleHousingListings([{...candidate,district:'Göggingen'},{...candidate,district:'Oberhausen'}]),[{...candidate,district:'Göggingen',location:'open'}]);
});
