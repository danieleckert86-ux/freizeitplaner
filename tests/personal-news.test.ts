import assert from 'node:assert/strict';
import test from 'node:test';
import {parsePersonalNews} from '../lib/personal-news.ts';
const story={title:'Beispiel',topic:'Welt',publication_date:'2026-12-23',summary:'Aktueller Artikel.',context:null,sources:[{name:'Quelle',url:'https://example.org/a'}]};
const row={edition_date:'2026-12-23',published_at:'2026-12-23T20:00:00Z',status:'complete',important:[story],local:[],interests:[]};
test('validates daily edition and strips extra fields',()=>{
 assert.deepEqual(parsePersonalNews({...row,private:'a',important:[{...story,private:'b'}]}),row);
 assert.deepEqual(parsePersonalNews({...row,important:JSON.stringify(row.important),local:'[]',interests:'[]'}),row);
});
test('enforces caps, unique story titles and links across both areas',()=>{
 assert.equal(parsePersonalNews({...row,important:Array(5).fill(story)}),null);
 assert.equal(parsePersonalNews({...row,interests:Array(4).fill(story)}),null);
 assert.equal(parsePersonalNews({...row,local:Array(4).fill(story)}),null);
 assert.equal(parsePersonalNews({...row,local:[story]}),null);
 assert.equal(parsePersonalNews({...row,interests:[{...story,title:'Anderer Titel'}]}),null);
 assert.equal(parsePersonalNews({...row,interests:[{...story,sources:[{name:'Andere Quelle',url:'https://example.org/b'}]}]}),null);
});
test('rejects invalid URLs or future publication dates and allows unfilled sections',()=>{
 assert.equal(parsePersonalNews({...row,important:[{...story,publication_date:'2026-12-24'}]}),null);
 assert.equal(parsePersonalNews({...row,important:[{...story,sources:[{name:'Bad',url:'javascript:alert(1)'}]}]}),null);
 assert.deepEqual(parsePersonalNews({...row,important:[],local:[],interests:[]}),{...row,important:[],local:[],interests:[]});
});
