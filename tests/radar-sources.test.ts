import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compactRadarCounts,projectGardenSources,housingRuleState,listingCountLabel,projectHousingSources,projectJobSources,projectReorientationCoverage,summarizeHousing,summarizeHousingProgress,summarizeRadarSources} from '../lib/radar-sources.ts';

test('Job coverage shows final, partial and open sources without private journal data',()=>{
 const data=projectJobSources([
  {name:'KUKA Group',status:'checked',checked_at:'2026-12-11T15:41:04.074Z',run_started_at:'2026-12-11T15:20:00Z',profile:'private',note:'private',url:'https://example.test'},
  {name:'Ambu',status:'not_checked'},{name:'Redl Karton',status:'partial',checked_at:'2026-12-11T15:40:00Z'},
  {name:'Not scheduled',status:'not_scheduled'},{name:'https://example.test'},{name:'KUKA Group'},
 ]);
 assert.deepEqual(data.names,['Ambu','KUKA Group','Not scheduled','Redl Karton']);
 assert.deepEqual(data.sources.map(x=>x.status),['not_checked','checked','not_scheduled','partial']);
 assert.equal(data.sources[1].checkedAt,'2026-12-11T15:41:04.074Z');
 assert.equal(data.startedAt,'2026-12-11T15:20:00.000Z');
 assert.equal(data.finishedAt,null);
 assert.equal(JSON.stringify(data).includes('private'),false);
 assert.deepEqual(summarizeHousing(data.sources),{checked:1,scheduled:3});
});
test('Housing gap and skipped scheduled cadence are distinct',()=>{
  const data=projectHousingSources([
    {name:'A',status:'checked',private_note:'private',run_started_at:'2026-12-11T13:00:00Z',run_finished_at:'2026-12-11 14:00:00.353518+00'},
    {name:'B',status:'partial'},{name:'C',status:'blocked'},
    {name:'D',status:'not_checked'},{name:'E',status:'not_scheduled'},
    {name:'F',status:'in_progress'},{name:'G',status:'bad'},
  ]);
  assert.equal(data.finishedAt,'2026-12-11T14:00:00.353Z');
  assert.deepEqual(data.sources.map(x=>x.status),['checked','partial','blocked','not_checked','not_scheduled','in_progress','not_checked']);
  assert.deepEqual(summarizeHousing(data.sources),{checked:1,scheduled:6});
  assert.deepEqual(data.sources[0],{name:'A',status:'checked'});
});

test('Housing metadata never returns private text and exact revision guards public summary',()=>{
 const fixture={name:'A',status:'checked',rule_version:'3.16',rule_updated_at:'2026-12-26 09:43:10.041+00',instructions:'private'};
 const data=projectHousingSources([fixture]);
 assert.deepEqual(data.ruleRevision,{version:'3.16',updatedAt:'2026-12-26T09:43:10.041Z'});
 assert.equal(JSON.stringify(data).includes('private'),false);
 assert.equal(housingRuleState(data.ruleRevision),'current');
 assert.equal(housingRuleState({...data.ruleRevision!,updatedAt:'2026-12-26T09:43:10.042Z'}),'changed');
 assert.equal(housingRuleState({version:'3.6',updatedAt:'2026-12-12T09:30:26.209Z'}),'changed');
 assert.equal(housingRuleState(projectHousingSources([{...fixture,rule_version:'injected text'}]).ruleRevision),'unknown');
 assert.equal(housingRuleState(null),'unknown');
});

test('Housing run status separates a finished partial search from source coverage',()=>{
 const started='2026-12-12T09:44:06.642Z', finished='2026-12-12T10:27:30.526Z';
 const data=projectHousingSources([
  {name:'A',status:'checked',run_started_at:started,activity_started_at:started,activity_finished_at:finished,activity_state:'partial',activity_live:'t',activity_observed_at:'2026-12-12T11:00:00Z',worker_token:'secret'},
  {name:'B',status:'partial'},{name:'C',status:'not_scheduled'},
 ]);
 assert.deepEqual(data.run,{state:'partial',startedAt:started,finishedAt:finished,observedAt:'2026-12-12T11:00:00.000Z',coverageMatchesRun:true});
 assert.deepEqual(summarizeHousingProgress(data.sources),{checked:1,processed:2,scheduled:2});
 assert.equal(JSON.stringify(data).includes('secret'),false);
});
test('Housing calls a run live only with an open run and a current lease',()=>{
 const row={name:'A',status:'in_progress',activity_state:'running',activity_started_at:'2026-12-12T10:00:00Z',run_started_at:'2026-12-12T09:00:00Z'};
 assert.equal(projectHousingSources([{...row,activity_live:'t'}]).run?.state,'running');
 assert.equal(projectHousingSources([{...row,activity_live:true}]).run?.coverageMatchesRun,false);
 assert.equal(projectHousingSources([{...row,activity_live:'f'}]).run?.state,'unknown');
 assert.equal(projectHousingSources([{...row,activity_live:null}]).run?.state,'unknown');
 assert.equal(projectHousingSources([{...row,activity_state:'failed',activity_finished_at:'2026-12-12T10:01:00Z'}]).run?.state,'failed');
 assert.equal(projectHousingSources([{...row,activity_state:'completed',activity_finished_at:'2026-12-12T10:01:00Z'}]).run?.state,'completed');
 assert.equal(projectHousingSources([]).run?.state,'never');
});

test('Jobs run banner shows a completed audit with gaps and does not invent a live lease',()=>{
 const started='2026-12-12T12:34:25Z', finished='2026-12-12T13:29:28Z';
 const rows=[
  {name:'A',status:'checked',run_started_at:started,run_finished_at:finished,run_observed_at:'2026-12-12T14:00:00Z'},
  {name:'B',status:'partial'},{name:'C',status:'not_scheduled'},
 ];
 const data=projectJobSources(rows);
 assert.equal(data.run?.state,'partial');
 assert.equal(data.run?.observedAt,'2026-12-12T14:00:00.000Z');
 assert.deepEqual(summarizeRadarSources(data.sources),{checked:1,processed:2,scheduled:2,monitored:0});
 assert.equal(projectJobSources([{...rows[0],run_finished_at:null},...rows.slice(1)]).run?.state,'unknown');
 assert.equal(projectJobSources([{...rows[0]},rows[2]]).run?.state,'completed');
 assert.equal(projectJobSources([{...rows[0],status:'failed'},rows[2]]).run?.state,'failed');
 assert.equal(projectJobSources([{name:'No run',status:'not_scheduled'}]).run?.state,'never');
});

test('Neuorientierung preserves source details and does not count monitor-only as fully checked',()=>{
 const now='2026-12-12T16:00:00Z';
 const sources=[
  {source_key:'plants',name:'Pflanzenzucht',url:'https://example.test/',track:'plants',kind:'employer_monitor',status:'monitor_checked',last_checked:now,evidence:'Keine öffentliche Stellenliste.'},
  {source_key:'applied',name:'Labor',url:'https://example.test/jobs',track:'applied',kind:'jobs',status:'checked',last_checked:now,evidence:null},
 ] as const;
 const run={id:'1',started_at:now,finished_at:now,status:'partial',source_count:52,checked_count:33,monitor_count:13,partial_count:6,blocked_count:0,confirmed_count:0,review_count:2};
 const data=projectReorientationCoverage({sources:[...sources],items:[],run});
 assert.equal(data.run?.state,'partial');
 assert.deepEqual(data.totals,{checked:33,monitored:13,processed:52,scheduled:52});
 assert.deepEqual(summarizeRadarSources(data.sources),{checked:1,monitored:1,processed:2,scheduled:2});
 assert.deepEqual(data.sources[1],{key:'plants',name:'Pflanzenzucht',status:'monitor_checked',checkedAt:'2026-12-12T16:00:00.000Z',href:'https://example.test/',track:'plants',evidence:'Keine öffentliche Stellenliste.'});
 assert.equal(projectReorientationCoverage({sources:[...sources],items:[],run:{...run,status:'running',finished_at:null}}).run?.state,'unknown');
});

test('Wohnradar separates activity from polling and rejects a false completion',()=>{
 const updated='2026-12-15T10:00:00.000Z';
 const info=projectHousingSources([{name:'Portal',activity_state:'completed',activity_finished_at:updated,activity_observed_at:'2026-12-15T11:00:00.000Z',updated,phase:'Mit Prüflücken',total:'52',good:'51',failed:'1',retries:'0',worker_token:'private'}]);
 assert.equal(info.run?.state,'partial');
 assert.equal(info.health?.updated,updated);
 assert.equal(info.health?.failed,1);
 assert.ok(!JSON.stringify(info).includes('private'));
});

test('listing counts are normalized and missing counts remain unknown',()=>{
 const data=projectJobSources([{name:'One',status:'partial',listing_counts:'[{"scope":"all","checked":6,"total":12}]'},{name:'Two',status:'checked',listing_counts:'[{"scope":"all","checked":8,"total":4}]'}]);
 assert.deepEqual(data.sources[0].listingCounts,[{scope:'all',checked:6,total:12}]);
 assert.equal(data.sources[1].listingCounts,undefined);
 const house=projectHousingSources([{name:'Housing',status:'partial',listing_counts:[{scope:'house',checked:null,total:171},{scope:'land',checked:0,total:0}]}]);
 assert.deepEqual(house.sources[0].listingCounts,[{scope:'house',checked:null,total:171},{scope:'land',checked:0,total:0}]);
});

test('email-alert counts are scoped without changing historic or catalog labels',()=>{
 const data=projectHousingSources([{name:'Housing',status:'partial',listing_counts:[
   {scope:'all',checked:0,total:0,basis:'email_alerts'},
   {scope:'house',checked:1,total:2,basis:'email_alerts'},
   {scope:'apartment',checked:null,total:3,basis:'email_alerts'},
   {scope:'land',checked:4,total:null,basis:'email_alerts'},
   {scope:'all',checked:1,total:2,basis:'portal_catalog'},
   {scope:'all',checked:1,total:2,basis:'invalid'},
 ]}]);
 const counts=data.sources[0].listingCounts!;
 assert.deepEqual(counts.map(listingCountLabel),[
   '0 von 0 Inseraten geprüft · aus Suchmails',
   '1 von 2 Inseraten geprüft · aus Suchmails',
   'Geprüfte Anzahl unbekannt · 3 Inserate gefunden · aus Suchmails',
   '4 Inserate geprüft · Gesamtzahl unbekannt · aus Suchmails',
   '1 von 2 Inseraten geprüft',
   '1 von 2 Inseraten geprüft',
 ]);
 assert.equal(counts[4].basis,'portal_catalog');
 assert.equal(counts[5].basis,undefined);
});

test('housing coverage keeps per-source timestamps, label codes and mixed search runs distinct',()=>{
 const rows=[
  {name:'A',status:'partial',run_started_at:'2026-12-19',reason_code:'pagination_incomplete',listing_counts:[{scope:'house',status:'blocked',reasonCode:'source_unreachable',checkedAt:'2026-12-19T13:00Z',checked:null,total:null}]},
  {name:'B',status:'blocked',run_started_at:'2026-12-20',reason_code:'private account',activity_started_at:'2026-12-20'},
 ];
 const data=projectHousingSources(rows);
 assert.equal(data.mixedSourceRuns,true);
 assert.equal(data.startedAt,'2026-12-20T00:00:00.000Z');
 assert.equal(data.run?.coverageMatchesRun,false);
 assert.equal(data.sources[0].reason,'Nicht alle Ergebnisseiten waren erreichbar.');
 assert.equal(data.sources[0].listingCounts?.[0].status,'blocked');
 assert.equal(data.sources[0].listingCounts?.[0].checkedAt,'2026-12-19T13:00:00.000Z');
 assert.equal(data.sources[0].listingCounts?.[0].total,null);
 assert.equal(data.sources[1].reason,undefined);
});

test('Compact radar summaries keep source gaps, open sources and different coverage scopes distinct',()=>{
 const started='2026-12-24T08:07:00Z',finished='2026-12-24T08:09:00Z';
 const common={run_started_at:started,run_finished_at:finished,run_state:'partial',new_count:0,source_totals_known:false};
 const garden=projectGardenSources([{...common,name:'Stadtverband',status:'checked',checked_count:0,total_count:0},{...common,name:'Portal',status:'partial',total_count:9,reason_code:'pagination_incomplete'},{...common,name:'Offen',status:'not_checked'}]);
 assert.equal(garden.run?.state,'partial');
 assert.equal(garden.newCount,0);
 assert.deepEqual(compactRadarCounts(garden),{processed:2,scheduled:3,checked:1,gaps:1,open:1,monitored:0,known:false});
 assert.deepEqual(garden.sources.find(s=>s.name==='Stadtverband')?.listingCounts,[{scope:'all',checked:0,total:0}]);
 assert.equal(projectGardenSources([]).run?.state,'never');
 assert.equal(projectGardenSources([{...common,run_finished_at:null,run_state:'running'}]).run?.state,'unknown');
 assert.equal(projectGardenSources([{...common,run_state:'completed',name:'A',status:'checked',source_totals_known:true}]).run?.state,'completed');
 assert.equal(projectGardenSources([{...common,run_state:'completed',name:'A',status:'checked'}]).run?.state,'partial');
 const jobs=projectJobSources([{name:'A',status:'checked',run_started_at:started,run_finished_at:finished,new_count:'0'},{name:'B',status:'failed'},{name:'C',status:'not_scheduled'}]);
 assert.equal(jobs.newCount,0);
 assert.deepEqual(compactRadarCounts(jobs),{processed:2,scheduled:2,checked:1,gaps:1,open:0,monitored:0,known:true});
 const housing=projectHousingSources([{name:'A',status:'checked',activity_started_at:started,activity_finished_at:finished,activity_state:'partial',updated:finished,phase:'Mit Prüflücken',processed:69,total:69,good:53,failed:0,limited:16,found_count:2,new_count:0}]);
 assert.deepEqual(compactRadarCounts(housing),{processed:69,scheduled:69,checked:53,gaps:16,open:0,monitored:0,known:true});
});
