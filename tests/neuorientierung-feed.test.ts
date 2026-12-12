import {test} from 'node:test';
import {deepEqual, equal, throws} from 'node:assert/strict';
import {projectReorientation} from '../lib/neuorientierung-feed.ts';

const now = '2026-12-12T16:00:00Z';
const source = {source_key:'official-plants',name:'Pflanzenzucht',url:'https://example.test/jobs',track:'plants',
  kind:'employer_monitor',status:'monitor_checked',last_checked:now,evidence:'Keine öffentliche Stellenliste.',private:'not public'};
const item = {id: 42, title:'Labor',employer:'Labor',location:'Augsburg',url:'https://example.test/expose',
  track:'applied',status:'review',description:null,checked_at:now,source_key:'official-lab',private:'not public'};
const run = {id:1,started_at:now,finished_at:now,status:'completed',source_count:3,checked_count:1,
  monitor_count:1,partial_count:0,blocked_count:0,confirmed_count:0,review_count:1,private:'not public'};

test('reorientation projects only public properties and separates employer monitoring, review and coverage', () => {
  const result = projectReorientation({sources:[source],items:[item],run});
  equal(result.sources[0].status,'monitor_checked');
  equal(result.items[0].status,'review');
  equal(result.items[0].id,'42');
  equal(result.run?.checked_count,1);
  equal(result.run?.monitor_count,1);
  equal(result.run?.source_count,3);
  equal('private' in result.sources[0],false);
  equal('private' in result.items[0],false);
  equal('private' in (result.run ?? {}),false);
});
test('reorientation treats invalid / unsafe data as an error instead of a misleading zero', () => {
  for (const url of ['javascript:alert(1)','https://name:secret@example.test/jobs','http://example.test/jobs']) {
    throws(() => projectReorientation({sources:[{...source,url}],items:[],run}));
  }
  throws(() => projectReorientation({sources:[source],items:[],run:{...run,source_count:0}}));
  throws(() => projectReorientation({sources:{},items:[],run}));
});
test('reorientation distinguishes a new source from checked zero and accepts an empty initial feed', () => {
  deepEqual(projectReorientation({sources:[],items:[],run:null}),{sources:[],items:[],run:null});
  const result = projectReorientation({sources:[{...source,status:null,last_checked:null}],items:[],run:null});
  equal(result.sources[0].status,'not_checked');
  equal(result.sources[0].last_checked,null);
});
