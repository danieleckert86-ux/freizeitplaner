import {test} from 'node:test';
import assert from 'node:assert/strict';
import {projectHousingSources,projectJobSources,summarizeHousing} from '../lib/radar-sources.ts';

test('Job source names are the only public fields',()=>{
  assert.deepEqual(projectJobSources([
    {name:'KUKA Group',profile:'private',note:'private',url:'https://example.test'},
    {name:'Ambu',location:'private'}, {name:'KUKA Group'}, {name:'https://example.test'},
    {name:'bad\nname'}, {name:null},
  ]),{names:['Ambu','KUKA Group']});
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
