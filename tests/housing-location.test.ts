import assert from 'node:assert/strict';
import test from 'node:test';
import {housingLocation,visibleHousingListings} from '../lib/housing-location.ts';

test('Wohnradar district names are normalized and classified in playbook order',()=>{
 const examples = {
  'Hochfeld (Bismarckviertel)':'A','Jakoberstadt-Süd':'A','Jakobervorstadt – Süd':'A','Lechviertel / Altstadt':'A',
  'Antonsviertel':'B','Spickel':'B','Hochfeld-Nord':'B','Stadtjägerviertel':'B','Frohsinn-/Völkstraße':'B',
  'Herrenbach':'C','Nord-Göggingen':'C','Pfersee jenseits der Wertach':'C',
  'Alt-Haunstetten':'edge','Haunstetten-West':'edge','Lechhausen':'edge','Lechhausen-Ost':'edge',
  'Hochzoll-Süd':'edge','Hammerschmiede':'edge','Jakobervorstadt-Nord':'excluded','Oberhausen':'excluded',
  'Innenstadt':'unknown','Hochfeld':'unknown','Spickel-Herrenbach':'unknown',
 };
 for(const [district,expected] of Object.entries(examples)) assert.equal(housingLocation(district),expected,district);
 assert.equal(housingLocation(null),'unknown');
});

test('feed only contains A, B and C without altering listing status',()=>{
 const rows=[{district:'Lechviertel',listing_status:'unverified'},{district:'Lechhausen'},{district:'Haunstetten'},{district:'Antonsviertel'},{district:'Herrenbach'},{district:null}];
 assert.deepEqual(visibleHousingListings(rows),[
  {district:'Lechviertel',location:'A',listing_status:'unverified'},
  {district:'Antonsviertel',location:'B'},{district:'Herrenbach',location:'C'},
 ]);
});
