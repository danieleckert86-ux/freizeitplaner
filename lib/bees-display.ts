import type {BeeHive} from './bees';
export function beeChartPoints(h:BeeHive,bucketSeconds:number,relative=false){const base=relative?(h.points[0]?.v??0):0,out:{x:number;y:number|null}[]=[];h.points.forEach((p,i)=>{if(i&&p.t-h.points[i-1].t>Math.max(bucketSeconds*2000,3600000))out.push({x:p.t-1,y:null});out.push({x:p.t,y:p.v-base});});return out;}
