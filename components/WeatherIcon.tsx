'use client';
import {useId} from 'react';
export default function WeatherIcon({code,isDay=true,size=64}:{code:number;isDay?:boolean;size?:number}){
 const id=useId().replace(/:/g,''),clear=code===0,part=code===1||code===2,fog=[45,48].includes(code),snow=[71,73,75,77,85,86].includes(code),storm=[95,96,99].includes(code),drizzle=[51,53,55].includes(code),shower=[80,81,82].includes(code),rain=[56,57,61,63,65,66,67,80,81,82].includes(code);
 return <svg width={size} height={size} viewBox="0 0 80 80" aria-hidden="true" className="weather-symbol"><defs><linearGradient id={id+'sun'} x2="1" y2="1"><stop stopColor="#ffe58a"/><stop offset="1" stopColor="#f1a82d"/></linearGradient><linearGradient id={id+'cloud'} x2="0" y2="1"><stop stopColor="#fff"/><stop offset="1" stopColor={rain||storm?'#a9becf':'#dce5eb'}/></linearGradient><mask id={id+'moon'}><rect width="80" height="80" fill="white"/><circle cx="39" cy="20" r="17" fill="black"/></mask></defs>
 {(clear||part||shower)&&<g transform={clear?'translate(10 10)':undefined}>{isDay?<g stroke="#efb13a" strokeWidth="2.6" strokeLinecap="round">{Array.from({length:8},(_,i)=><line key={i} x1="30" y1="7" x2="30" y2="2" transform={'rotate('+i*45+' 30 28)'}/>)}<circle cx="30" cy="28" r="15" stroke="none" fill={'url(#'+id+'sun)'}/></g>:<circle cx="29" cy="27" r="18" fill="#b9c7e9" mask={'url(#'+id+'moon)'}/>}</g>}
 {!clear&&<path d="M22 54C8 54 7 35 20 32C23 14 49 13 54 33C72 31 77 54 59 56H22Z" fill={'url(#'+id+'cloud)'} stroke="#c2cdd6" strokeWidth="1.2"/>}
 {drizzle&&[25,40,55].map((x,i)=><g key={x} fill="#7eb7d2"><circle cx={x} cy={63+i%2*3} r="1.8"/><circle cx={x-2} cy={70+i%2*3} r="1.5"/></g>)}
 {rain&&(shower?[29,50]:[25,40,55]).map((x,i)=><path key={x} d={'M'+x+' 61l-4 '+(code===61?6:9)} stroke={shower?'#55a5d5':'#438fca'} strokeWidth={code===65||code===82?4.2:3.2} strokeLinecap="round" transform={'translate(0 '+(i%2?3:0)+')'}/>)}
 {snow&&[24,42,60].map(x=><g key={x} stroke="#73b4d1" strokeWidth="1.6" strokeLinecap="round"><path d={'M'+x+' 61v12m-5-9 10 6m-10 0 10-6'}/></g>)}
 {storm&&<path d="M43 54l-8 13h8l-5 12 17-19h-9l5-6Z" fill="#f5bb3e" stroke="#e7a52d" strokeWidth=".8"/>}{fog&&[60,66,72].map((y,i)=><path key={y} d={'M'+(16+i%2*5)+' '+y+'h46'} stroke="#aabac3" strokeWidth="3" strokeLinecap="round"/>)}</svg>;
}
