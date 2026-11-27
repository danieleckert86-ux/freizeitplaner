import test from 'node:test';
import assert from 'node:assert/strict';
import {forecastDays,weatherCondition} from '../lib/weather-display.ts';
import type {WeatherData} from '../lib/kayak';
test('seven-day forecast excludes past calendar days and keeps zero rain probability',()=>{const time=Array.from({length:9},(_,i)=>'2026-11-'+String(12+i).padStart(2,'0'));const data={current:{temperature_2m:5,apparent_temperature:3,precipitation:0,weather_code:0,wind_speed_10m:4},daily:{time,weather_code:time.map(()=>0),temperature_2m_max:time.map(()=>8),temperature_2m_min:time.map(()=>-2),precipitation_sum:time.map(()=>0),precipitation_probability_max:time.map(()=>0),wind_speed_10m_max:time.map(()=>10)}} as WeatherData;const days=forecastDays(data,'2026-11-13');assert.equal(days.length,7);assert.equal(days[0].date,'2026-11-13');assert.equal(days.at(-1)?.date,'2026-11-19');assert.equal(days[0].probability,0);});
test('winter and severe-weather codes retain meaningful labels',()=>{assert.equal(weatherCondition(71).label,'Schnee');assert.equal(weatherCondition(95).label,'Gewitter');assert.equal(weatherCondition(48).label,'Nebel');assert.equal(weatherCondition(999).label,'Wechselhaft');});

import {dailyPeriods,nextHourly} from '../lib/weather-display.ts';
function fixture(date='2026-11-15',count=25,start=Date.parse(date+'T00:00:00+01:00')/1000):WeatherData{
 const times=Array.from({length:count},(_,i)=>start+i*3600);
 return {current:{temperature_2m:6,apparent_temperature:5,weather_code:3,precipitation:0,wind_speed_10m:5},daily:{time:[date],weather_code:[61],temperature_2m_max:[8],temperature_2m_min:[2],precipitation_sum:[2],precipitation_probability_max:[90],wind_speed_10m_max:[12]},hourly:{time:times,weather_code:times.map(()=>0),temperature_2m:times.map(()=>6),apparent_temperature:times.map(()=>5),precipitation:times.map(()=>0),precipitation_probability:times.map(()=>0),wind_speed_10m:times.map(()=>10),is_day:times.map(()=>1)}};
}
function wet(d:WeatherData,hours:number[],code:number,rain=.3){for(const i of hours){d.hourly!.weather_code[i+1]=code;d.hourly!.precipitation[i+1]=rain;d.hourly!.precipitation_probability[i+1]=80;}return d;}
test('night-only rain does not change the daytime symbol or probability; totals use preceding-hour intervals',()=>{const d=wet(fixture(),[2,3,22],61);const x=forecastDays(d,'2026-11-15')[0];assert.equal(x.code,0);assert.equal(x.label,'Sonnig');assert.equal(x.daytime?.rain,0);assert.equal(x.daytime?.probability,0);assert.ok(Math.abs(x.night!.rain-.9)<1e-8);assert.equal(x.night?.timing,'02–04 Uhr · 22–23 Uhr');});
test('drizzle, isolated showers and sustained rain stay distinguishable',()=>{
 const drizzle=dailyPeriods(wet(fixture(),[10,11],51,.1),'2026-11-15').daytime!;assert.equal(drizzle.kind,'drizzle');assert.equal(drizzle.label,'Nieselregen');assert.equal(drizzle.code,53);
 const showers=dailyPeriods(wet(fixture(),[9,14],80),'2026-11-15').daytime!;assert.equal(showers.kind,'showers');assert.equal(showers.label,'Einzelne Schauer');assert.equal(showers.longestWetHours,1);
 const rain=dailyPeriods(wet(fixture(),[10,11,12,13,14,15],61),'2026-11-15').daytime!;assert.equal(rain.label,'Längerer Regen');assert.equal(rain.longestWetHours,6);assert.equal(rain.timing,'10–16 Uhr');
});
test('08 and 20 boundaries assign rainfall to the actual hour and final midnight stays on previous date',()=>{const p=dailyPeriods(wet(fixture(),[7,8,19,20,23],61),'2026-11-15');assert.equal(p.daytime?.wetHours,2);assert.equal(p.night?.wetHours,3);assert.equal(p.night?.timing,'07–08 Uhr · 20–21 Uhr · 23–24 Uhr');});
test('missing hour does not become dry; missing probability stays unknown',()=>{const d=fixture();d.hourly!.precipitation[11]=NaN;assert.equal(dailyPeriods(d,'2026-11-15').daytime,undefined);assert.equal(forecastDays(d,'2026-11-15')[0].label,'Regen');const n=fixture();n.hourly!.precipitation_probability[10]=null;assert.equal(dailyPeriods(n,'2026-11-15').daytime?.probability,null);});
test('dry thunderstorm signal survives a zero precipitation amount',()=>{const d=fixture();d.hourly!.weather_code[13]=95;const p=dailyPeriods(d,'2026-11-15').daytime!;assert.equal(p.kind,'storm');assert.equal(p.code,95);assert.match(p.label,/Gewitter/);});
test('Berlin DST day keeps both repeated night hours and seven-day data without hourly values uses explicit fallback',()=>{const d=fixture('2026-10-25',26,Date.parse('2026-10-24T22:00:00Z')/1000);const p=dailyPeriods(d,'2026-10-25');assert.ok(p.daytime);assert.ok(p.night);delete d.hourly;assert.equal(forecastDays(d,'2026-10-25')[0].daytime,undefined);});
test('hourly cards represent the preceding-hour rain bucket and skip partial current windows',()=>{const d=fixture();const rows=nextHourly(d,Date.parse('2026-11-15T09:30:00+01:00'));assert.equal(new Date(rows[0].time*1000).toISOString(),'2026-11-15T09:00:00.000Z');assert.equal(rows[0].endTime-rows[0].time,3600);});

test('ensemble rain risk is explicit even when the amount model stays dry',()=>{const d=fixture();for(let i=9;i<=20;i++)d.hourly!.precipitation_probability[i]=70;const p=dailyPeriods(d,'2026-11-15').daytime!;assert.equal(p.rain,0);assert.equal(p.probability,70);assert.match(p.timing,/Regenrisiko/);});
