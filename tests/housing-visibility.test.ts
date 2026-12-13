import {test} from 'node:test';
import assert from 'node:assert/strict';
import {housingBudgetMatches,housingCurrentListing,hiddenHousingQuery,housingActionQuery,parseHousingAction} from '../lib/housing-visibility.ts';

test('legacy hide requests remain valid while restore accepts just one numeric property ID',()=>{
 assert.deepEqual(parseHousingAction('{"id":"12"}'),{id:'12',action:'hide'});
 assert.deepEqual(parseHousingAction('{"id":"12","action":"restore"}'),{id:'12',action:'restore'});
 for(const payload of ['null','{"id":12}','{"id":"0"}','{"id":"12; DROP TABLE"}','{"id":["12"]}','{"id":"12","action":"all"}','{"id":"12","action":null}','x'.repeat(1025)]){
  assert.equal(parseHousingAction(payload),null);
 }
});

test('hidden list and restore use the same narrow provenance, with no private fields returned',()=>{
 const list=hiddenHousingQuery();
 const restore=housingActionQuery('restore','12');
 const hide=housingActionQuery('hide','12');
 assert.deepEqual(restore.params.slice(1),list.params);
 assert.deepEqual(hide.params,restore.params);
 assert.equal(restore.params[0],'12');
 assert.match(list.query,/WHERE p\.user_decision='excluded' AND \(p\.user_reason=\$1::text OR starts_with\(p\.user_reason,\$2::text\)\)/);
 assert.match(restore.query,/WHERE id=\$1::bigint AND user_decision='excluded' AND/);
 assert.match(restore.query,/RETURNING id::text$/);
 assert.match(hide.query,/jsonb_build_object\('decision',user_decision,'reason',user_reason\)/);
 assert.match(restore.query,/THEN 'undecided'/);
 assert.match(list.query,/SELECT p\.id::text,p\.category,p\.title,p\.district,/);
});

test('housing budgets use current listing price and leave land unchanged',()=>{
 assert.match(housingBudgetMatches,/WHEN 'house' THEN .* BETWEEN 1 AND rules\.house_max_eur/);
 assert.match(housingBudgetMatches,/WHEN 'apartment' THEN .* BETWEEN 1 AND rules\.apartment_max_eur/);
 assert.match(housingBudgetMatches,/COALESCE\(l\.observed_price_eur,p\.price_eur\)/);
 assert.match(housingBudgetMatches,/ELSE true END/);
 assert.match(housingCurrentListing,/last_checked DESC NULLS LAST,id DESC LIMIT 1/);
 const {query}=hiddenHousingQuery();
 assert.ok(query.includes(housingBudgetMatches));
 assert.ok(query.includes(housingCurrentListing));
});
