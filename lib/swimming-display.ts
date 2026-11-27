import type {PoolData} from './swimming';
export type DisplayHours={value:string|null;basis:'dated'|'regular'|'unknown';note?:string};
export function displayPoolHours(data:PoolData|null,date:string,sauna=false):DisplayHours{
 if(!data||!/^\d{4}-\d{2}-\d{2}$/.test(date))return {value:null,basis:'unknown'};
 const parsed=new Date(date+'T12:00:00Z');if(!Number.isFinite(parsed.getTime())||parsed.toISOString().slice(0,10)!==date)return {value:null,basis:'unknown'};
 const dated=(sauna?data.saunaDaily:data.daily).find(h=>h.date===date);if(dated)return {value:dated.value,basis:'dated'};
 const day=['So','Mo','Di','Mi','Do','Fr','Sa'][parsed.getUTCDay()];
 if(!sauna&&day==='Mo'&&data.earlySwimming)return {value:'Frühschwimmen ab 06:30 Uhr',basis:'unknown',note:'Widersprüchliche Montagsangaben; Endzeit auf der Badseite prüfen.'};
 const value=(sauna?data.saunaWeekly:data.weekly).find(h=>h.day===day)?.value;
 return value?{value,basis:'regular',note:'Regulärer Wochenplan · Feiertage und Schließungen können abweichen.'}:{value:null,basis:'unknown'};
}
