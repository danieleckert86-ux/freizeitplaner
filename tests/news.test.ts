import test from 'node:test';
import assert from 'node:assert/strict';
import {parseTopNews} from '../lib/news.ts';
const value={day:'2026-11-14',checkedAt:'2026-11-14T05:00:00Z',intro:'Tagesauswahl',status:'partial',stories:[{title:'Thema',summary:'Einordnung',date:'2026-11-14',url:'https://example.org',sources:[{name:'Original',url:'https://example.org'}]}]};
test('top-news keeps actual source time and partial status, no private extras',()=>{const result=parseTopNews({...value,calendar:'private'});assert.equal(result.checkedAt,value.checkedAt);assert.equal(result.status,'partial');assert.equal('calendar' in result,false);assert.equal(result.stories.length,1);});
test('top-news rejects unbounded or malformed payloads and unsafe URLs',()=>{for(const d of [{...value,stories:Array.from({length:6},()=>value.stories[0])},{...value,checkedAt:'not a date'},{...value,stories:[{...value.stories[0],url:'javascript:alert(1)'}]}])assert.throws(()=>parseTopNews(d));});
