import {test} from 'node:test';
import assert from 'node:assert/strict';
import {HIDDEN_JOBS,parseHiddenJobs,publicJob,storeHiddenJobs,visibleJobs} from '../lib/job-feed.ts';

const first={id:'124',title:'Konstrukteur',employer:'Beispiel',location:'Augsburg',url:'https://example.test/jobs/124',first_published_at:'2026-12-11T00:00:00Z'};

test('Hiding survives reload and a fresh server feed without hiding a new job',()=>{
  let raw:string|null=null;
  const storage={
    getItem:(key:string)=>{assert.equal(key,HIDDEN_JOBS);return raw;},
    setItem:(key:string,value:string)=>{assert.equal(key,HIDDEN_JOBS);raw=value;},
  };
  storeHiddenJobs(storage,'124');
  const hiddenAfterReload=parseHiddenJobs(storage.getItem(HIDDEN_JOBS));
  const refresh=[{...first,title:'Konstrukteur (aktualisiert)'},{...first,id:'125'}];
  assert.deepEqual(visibleJobs(refresh,hiddenAfterReload).map(job=>job.id),['125']);
});

test('Corrupt storage is ignored and only valid IDs persist',()=>{
  assert.equal(parseHiddenJobs('{bad').size,0);
  assert.deepEqual([...parseHiddenJobs('["1",1,"001","-1",null,"7"]')],['1','7']);
});

test('Public projection omits personal fields and disallows unsuitable links',()=>{
  assert.deepEqual(publicJob({...first,profile:'private',search_notes:'private'}),first);
  assert.equal(publicJob({...first,url:'javascript:alert(1)'}),null);
  assert.equal(publicJob({...first,url:'https://user:password@example.test/jobs/124'}),null);
});
