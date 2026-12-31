import test from 'node:test';
import assert from 'node:assert/strict';
import {publicSelectionPicks,verifyCatalogPick,newInSubscription,pickImdbId} from '../lib/media-picks.ts';
import {parseFeedback,parseFeedbackAction} from '../lib/media-feedback.ts';
import {readAllowed,writeAllowed} from '../lib/media-selection-db.ts';
import type {CatalogResult} from '../lib/watchlist-catalog.ts';
const now=new Date('2026-12-31T12:00:00Z'),stamp=now.toISOString();
const raw={kind:'streaming',position:'18',media_id:'tm123',provider:'netflix',media_type:'movie',title:'Testfilm',year:'2014',play_date:null,
 imdb_rating:'7.3',imdb_url:'https://www.imdb.com/title/tt123/',reason:'Glaubwürdige Figuren.',caveat:null,description_url:'https://www.netflix.com/title/1',
 review_url:'https://www.justwatch.com/de/Film/test',review_label:'JustWatch',mood:'warmherzig',new_since:null,checked_at:stamp,valid_until:'2027-01-05'};
const pick=publicSelectionPicks([raw],'streaming')![0];
const catalog:CatalogResult={status:'ok',checkedAt:stamp,attemptedAt:stamp,id:'tm123',title:'Testfilm',type:'movie',year:2014,imdbId:'tt123',services:[{service:'netflix',status:'subscription',url:'https://www.netflix.com/title/1'}],rating:{source:'IMDb',value:7.3}};
test('Personal selection can include older catalogue titles, no mandatory new-arrivals feed or three-entry limit',()=>{
 assert.equal(pick.position,18);assert.equal(pick.year,2014);assert.equal(pickImdbId(pick),'tt123');
 assert.equal(verifyCatalogPick(pick,catalog,now)?.href,'https://www.netflix.com/title/1');
 const other={...raw,position:30,media_id:'tm2'};
 assert.equal(publicSelectionPicks([raw,other],'streaming')?.length,2);
 for(const patch of [{imdb_rating:7.2},{position:41},{mood:'unknown'},{new_since:'wrong'},{year:2005}])assert.equal(publicSelectionPicks([{...raw,...patch}],'streaming'),null);
 assert.equal(publicSelectionPicks([raw,raw],'streaming'),null);
});
test('Reject stale, wrong identity, paid or non-authorized provider, invalid links and rating drops',()=>{
 for(const patch of [{status:'stale'},{year:2015},{imdbId:'tt999'},{id:'tm999'},{rating:{source:'IMDb',value:7.2}},{services:[{service:'netflix',status:'purchase',url:'https://www.netflix.com/title/1'}]},{services:[{service:'netflix',status:'subscription',url:'https://example.com/'}]}]){
  assert.equal(verifyCatalogPick(pick,{...catalog,...patch} as CatalogResult,now),null);
 }
 const alternate={...catalog,services:[{service:'disney',status:'subscription',url:'https://www.disneyplus.com/browse/entity-test'}]} as CatalogResult;
 assert.equal(verifyCatalogPick({...pick,new_since:'2026-12-30'},alternate,now)?.pick.provider,'disney');
 assert.equal(verifyCatalogPick({...pick,new_since:'2026-12-30'},alternate,now)?.pick.new_since,null);
 assert.equal(newInSubscription(pick,now),false);
 assert.equal(newInSubscription({...pick,new_since:'2026-12-30'},now),true);
 assert.equal(newInSubscription({...pick,new_since:'2027-01-01'},now),false);
});
test('Feedback actions validate IMDb ID, controlled rating, and restore without deleting',()=>{
 assert.deepEqual(parseFeedbackAction({imdbId:'tt123',action:'watched',rating:'great'}),{imdbId:'tt123',action:'watched',rating:'great'});
 assert.ok(parseFeedbackAction({imdbId:'tt123',action:'restore',rating:null}));
 for(const patch of [{imdbId:'invalid'},{rating:'5'},{action:'delete'},{action:'restore',rating:'good'}])assert.equal(parseFeedbackAction({imdbId:'tt123',action:'watched',rating:'good',...patch}),null);
 const row={imdb_id:'tt123',title:'Testfilm',year:'2014',media_type:'movie',rating:'great',watched:'t',updated_at:stamp};
 assert.equal(parseFeedback([row])?.[0].watched,true);
 assert.equal(parseFeedback([{...row,watched:'f'}])?.[0].watched,false);
 assert.equal(parseFeedback([row,row]),null);
});
test('Feedback enforces same-origin writes and rejects cross-site reads',()=>{
 const bad=new Request('https://app.example/api/media/feedback',{headers:{origin:'https://evil.example','sec-fetch-site':'cross-site',host:'app.example'}});
 assert.equal(readAllowed(bad),false);assert.equal(writeAllowed(bad),false);
 const good=new Request('https://app.example/api/media/feedback',{headers:{origin:'https://app.example','sec-fetch-site':'same-origin',host:'app.example'}});
 assert.equal(writeAllowed(good),true);
 assert.equal(writeAllowed(new Request('https://app.example/api/media/feedback')),false);
});
