import test from 'node:test';import assert from 'node:assert/strict';
import {reportDate,statedStatus,snowText,parseFirstalm,parseWallberg,parseHoernle,parseEschach,parseStubental,parseGarmisch,parseRodelGuide,resolveSledStatus} from '../lib/sled-status.ts';
import type {SledReport} from '../lib/sled-status-types.ts';
const now=new Date('2026-11-16T12:00:00Z'),at=now.toISOString();
const base:SledReport={tourId:'firstalm',state:'open',reportedAt:'2026-11-16',checkedAt:at,source:'Betreiber',url:'https://example.org',kind:'operator'};
test('Report dates validate real calendar dates and short years',()=>{assert.equal(reportDate('20.03.26'),'2026-03-20');assert.equal(reportDate('16.11.2026, 10:30 Uhr'),'2026-11-16');assert.equal(reportDate('31.02.2026'),null);assert.equal(reportDate('kein Datum'),null);});
test('Negation and partial operation take precedence over open words',()=>{assert.equal(statedStatus('nicht geöffnet'),'closed');assert.equal(statedStatus('Teilweise geöffnet'),'limited');assert.equal(statedStatus('Kein Betrieb'),'closed');assert.equal(statedStatus('geöffnet'),'open');assert.equal(statedStatus('Hütte täglich bewirtschaftet'),'unknown');assert.equal(snowText('sehr eisig aber gut geräumt'),'Vereist');});
test('Firstalm only uses the current-report block, never static opening hours',()=>{const r=parseFirstalm('<p>Aktuelle Rodelbedingungen:</p><p>20.03.26</p><p>Rodelsaison beendet</p><p>Öffnungszeiten:</p><p>täglich geöffnet, Pulverschnee im Winter</p>',at);assert.equal(r[0].state,'closed');assert.equal(r[0].snow,undefined);assert.equal(resolveSledStatus('firstalm',r,now).state,'unknown');});
test('Wallberg uses the Rodelbahn row, independently of the ski route',()=>{const r=parseWallberg('<main><div>Geöffnet</div><div class="Title_title__x">Skiroute</div><div>Geschlossen</div><div class="Title_title__x">Rodelbahn</div><p>Zuletzt aktualisiert am 16.11.2026, 10:30 Uhr</p></main>',at);assert.equal(r[0].state,'closed');assert.equal(r[0].reportedAt,'2026-11-16');});
test('Hörnle follows the toboggan column independently of the lift and handles duplicate labels',()=>{
 const table=(sled:string)=>`<table><thead><tr><th>Sesselbahn</th><th><span>Rodelbahn</span><span>Rodelbahn</span></th></tr></thead><tbody><tr><td>In Betrieb!</td><td>${sled}</td></tr></tbody></table>`;
 assert.equal(parseHoernle(table('Geschlossen'),at)[0].state,'closed');
 assert.equal(parseHoernle(table('Geöffnet'),at)[0].state,'open');
 assert.equal(parseHoernle(table('—'),at)[0].state,'unknown');
 assert.throws(()=>parseHoernle('<p>Sesselbahn in Betrieb!</p>',at));
});
test('Eschach only accepts an explicit toboggan report, not generic lift operation',()=>{assert.equal(parseEschach('<main><h4>Lifte</h4><p>Geöffnet</p><h4>Rodeln</h4><p>Kein Betrieb</p><p>Zuletzt aktualisiert: 16.11.2026</p></main>',at)[0].state,'closed');assert.throws(()=>parseEschach('<main>Lifte geöffnet Rodeln -----</main>',at));});
test('Stubental matches the exact toboggan route instead of the hut',()=>{const r=parseStubental('<div class="item"><div class="name">Alpe Stubental</div><div class="status">Geöffnet</div></div><div class="item"><div class="name">Alpe Stubental – Jungholz</div><div class="status">Geschlossen</div></div>',at);assert.equal(r[0].state,'closed');});
test('Eckbauer decodes the published status icons and report date',()=>{const r=parseGarmisch('<table><tr><td><img src="https://sdds4.intermaps.com/gen_template/icons/status_icon_set_5/94.gif"><span class="copyright">Rodelbahn Eckbauer</span></td></tr></table><p>Letztes Update: 16.11.2026 00:03:48</p>',at);assert.equal(r[0].state,'closed');assert.equal(r[0].reportedAt,'2026-11-16');});
test('Fresh good community conditions count as open and less favorable reports do not',()=>{
 assert.equal(resolveSledStatus('firstalm',[base],now).state,'open');
 for(const [snow,state] of [['Gut','open'],['Sehr gut','open'],['Mäßig','limited'],['Schlecht','limited']]){
  const result=resolveSledStatus('firstalm',[{...base,kind:'community',state:'unknown',snow}],now);
  assert.equal(result.state,state);
  assert.equal(result.reports[0].kind,'community');
 }
});
test('Old, future, failed and expired reports cannot keep a green light or current snow quality',()=>{for(const extra of [{reportedAt:'2026-11-13'},{reportedAt:'2026-11-17'},{failed:true},{checkedAt:'2026-11-14T12:00:00Z'}]){const r=resolveSledStatus('firstalm',[{...base,snow:'Pulverschnee',...extra}],now);assert.equal(r.state,'unknown');assert.equal(r.snow,'Nicht gemeldet');}});
test('Fresh conflicting reports warn; closed operator status wins over positive community snow',()=>{const negative={...base,kind:'community' as const,state:'closed' as const,snow:'Nicht fahrbar'};assert.equal(resolveSledStatus('firstalm',[base,negative],now).label,'Widersprüchliche Meldungen');assert.equal(resolveSledStatus('firstalm',[{...base,state:'closed'},{...negative,state:'unknown',snow:'Gut'}],now).state,'closed');});
test('Portal without current reports is a valid empty result, not a closed or open claim',()=>{const keys=[16,21,23,26,137,28,54,97,80,88];const html='<table>'+keys.map(k=>'<tr><td><a href="/rodelbahnen-alpen/rodeltour/'+k+'-bahn">Bahn</a></td>'+Array.from({length:9},()=>'<td></td>').join('')+'<td>bitte melden</td><td>---</td></tr>').join('')+'</table>';assert.deepEqual(parseRodelGuide(html,at),[]);assert.throws(()=>parseRodelGuide('<html>Format geändert</html>',at));});
test('The dated Pürschling report counts as open while fresh',()=>{
 const keys=[16,21,23,26,54];
 const html='<table>'+keys.map(key=>{
  const condition=key===54?'<td>gut</td><td>14.11.2026</td>':'<td>bitte melden</td><td>---</td>';
  return `<tr><td><a href="/rodelbahnen-alpen/rodeltour/${key}-bahn">Bahn</a></td>${'<td></td>'.repeat(9)}${condition}</tr>`;
 }).join('')+'</table>';
 const reports=parseRodelGuide(html,at);
 assert.equal(reports.length,1);
 assert.equal(reports[0].kind,'community');
 assert.equal(reports[0].reportedAt,'2026-11-14');
 assert.equal(resolveSledStatus('puerschling-rodel',reports,now).label,'Geöffnet');
 assert.equal(resolveSledStatus('puerschling-rodel',reports,new Date('2026-11-17T12:00:00Z')).state,'unknown');
});
