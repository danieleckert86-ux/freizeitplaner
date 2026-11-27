import test from 'node:test';
import assert from 'node:assert/strict';
import {aktivLink} from '../lib/aktiv-link.ts';
const sample='https://morgenassistent-daniel.vercel.app/anti-autopilot/uebersicht#e=abc.def&f=ghi.jkl&r=mno.pqr';
test('Aktiv preserves all three personal fragment tokens on the fixed original page',()=>assert.equal(aktivLink(sample),sample));
test('Aktiv rejects foreign origins, malformed or incomplete links',()=>{
 for(const value of [undefined,'',sample.replace('morgenassistent-daniel.vercel.app','example.com'),sample.replace('/uebersicht','/other'),sample.replace('#','?'),sample.replace('&r=mno.pqr',''),sample+'&x=1'])assert.equal(aktivLink(value),null);
});
