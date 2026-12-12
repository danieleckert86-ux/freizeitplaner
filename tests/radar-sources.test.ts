import {test} from 'node:test';
import assert from 'node:assert/strict';
import {housingRuleState,projectHousingSources,projectJobSources,summarizeHousing,summarizeHousingProgress} from '../lib/radar-sources.ts';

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
 const fixture={name:'A',status:'checked',rule_version:'3.6',rule_updated_at:'2026-12-12 09:30:26.209+00',instructions:'private'};
 const data=projectHousingSources([fixture]);
 assert.deepEqual(data.ruleRevision,{version:'3.6',updatedAt:'2026-12-12T09:30:26.209Z'});
 assert.equal(JSON.stringify(data).includes('private'),false);
 assert.equal(housingRuleState(data.ruleRevision),'current');
 assert.equal(housingRuleState({...data.ruleRevision!,updatedAt:'2026-12-11T00:00:00.000Z'}),'changed');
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
