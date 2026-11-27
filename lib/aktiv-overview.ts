function focusDay(now:Date){return new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin'}).format(now);}
function focusMonday(day:string){const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));return d.toISOString().slice(0,10);}
function focusAdd(day:string,n:number){const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
export const overviewCategories=['essen','freizeit','freiraum'] as const;
export type OverviewCategory=typeof overviewCategories[number];
export type OverviewState='done'|'overdue'|'today'|'tomorrow'|'later';
export type OverviewData={week:string;checkedAt:string;counts:Record<OverviewCategory,number>;goals:Record<OverviewCategory,number>;status:Record<OverviewCategory,OverviewState>;planned:{freiraum:number|null};history:{week:string;color:'green'|'red'|null}[]};
export function parseOverview(value:unknown,now=new Date()):OverviewData{
 const v=value as any;
 if(!v||v.available!==true||v.week!==focusMonday(focusDay(now))||!Number.isFinite(Date.parse(v.checkedAt)))throw Error('unavailable');
 for(const key of overviewCategories)if(!Number.isInteger(v.counts?.[key])||v.counts[key]<0||!Number.isInteger(v.goals?.[key])||v.goals[key]<1||v.goals[key]>14||!['done','overdue','today','tomorrow','later'].includes(v.status?.[key]))throw Error('unavailable');
 if(!Array.isArray(v.history)||v.history.length!==8||v.history.some((h:any,i:number)=>!h||!/^\d{4}-\d{2}-\d{2}$/.test(h.week)||h.week!==focusAdd(v.week,-7*(8-i))||![null,'green','red'].includes(h.color)))throw Error('unavailable');
 return {week:v.week,checkedAt:v.checkedAt,counts:v.counts,goals:v.goals,status:v.status,planned:{freiraum:Number.isInteger(v.planned?.freiraum)&&v.planned.freiraum>=0?v.planned.freiraum:null},history:v.history};
}
export function overviewTone(state:OverviewState){return state==='done'?'green':state==='overdue'?'red':state==='later'?'neutral':'orange';}
export function overviewSummary(data:OverviewData){const s=overviewCategories.map(k=>data.status[k]);return s.every(v=>v==='done')?{tone:'green',label:'Alle Wochenziele erreicht'}:s.includes('overdue')?{tone:'red',label:'Es sind noch Aufgaben überfällig'}:s.some(v=>v==='today'||v==='tomorrow')?{tone:'orange',label:'Dein nächster Schritt steht an'}:{tone:'green',label:'Du bist im Plan'};}
export function overviewWeekLabel(week:string){const d=new Date(week+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+3);const first=new Date(Date.UTC(d.getUTCFullYear(),0,4,12));first.setUTCDate(first.getUTCDate()-((first.getUTCDay()+6)%7));return 'KW '+(1+Math.round((Date.parse(week+'T12:00:00Z')-first.getTime())/604800000));}

export type AktivPlan={requestId:string;target:number;title:string;start:string;end:string;status:string};
export type AktivSnapshot={
 url:string;
 overview:OverviewData|null;
 plans:Record<OverviewCategory,AktivPlan[]|null>;
};
