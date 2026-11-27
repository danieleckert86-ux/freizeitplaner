import {test} from 'node:test';
import assert from 'node:assert/strict';
import {passesCinemaRating,passesProductionCountry} from '../lib/cinema-display.ts';
test('Source-specific cutoffs keep the exact boundary and reject missing or invalid scores',()=>{
 const cases:Array<[number|undefined,'IMDb'|'Moviepilot'|undefined,boolean]>=[
  [5.9,'Moviepilot',false],[6,'Moviepilot',true],[6.3,'IMDb',false],
  [6,'IMDb',false],[6.4,'IMDb',true],[8.1,'IMDb',true],
  [undefined,'IMDb',false],[undefined,'Moviepilot',false],
  [NaN,'IMDb',false],[Infinity,'IMDb',false],[11,'Moviepilot',false],
  [5.9,undefined,false],[6,undefined,true]
 ];
 for(const [rating,source,expected] of cases)assert.equal(passesCinemaRating(rating,source),expected,`${source}: ${rating}`);
});

test('Country preference excludes Japan, India, both Koreas and China while keeping mixed coproductions',()=>{
 for(const country of ['JP','IN','KR','KP','CN','Japan','Indien','Südkorea','Nordkorea','China','South Korea','India'])assert.equal(passesProductionCountry([country]),false,country);
 assert.equal(passesProductionCountry(['JP','KR']),false);
 for(const countries of [undefined,[],['DE'],['US','GB'],['JP','US'],['CN','US'],['KR','US'],['TW'],['FR','PL'],['Mandarin'],['Japanisch']])assert.equal(passesProductionCountry(countries),true,JSON.stringify(countries));
});
