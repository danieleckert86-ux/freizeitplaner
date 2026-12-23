import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
test('Shared choices and fields retain accessible touch targets and a clear selected state',async()=>{
 const css=await readFile(new URL('../app/globals.css',import.meta.url),'utf8');
 const picker=await readFile(new URL('../components/SectionPicker.tsx',import.meta.url),'utf8');
 assert.match(css,/--control-height:44px/);assert.match(css,/--control-selected:#304c3e/);
 for(const name of ['area-subtabs','kayak-area-switch','weather-area-switch','media-view-switch','event-source-filter','cinema-days','kayak-range','bees-legend'])assert.ok(css.includes('.'+name));
 assert.match(css,/button\[aria-pressed="true"\]/);assert.match(css,/:focus-within\{outline:3px solid/);
 assert.match(picker,/options.length<=5/);assert.match(picker,/aria-label=\{label\+' auswählen'\}/);
});
