const headers={'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow'};
export const mediaJson=(data:unknown,status=200)=>Response.json(data,{status,headers});
export function readAllowed(request:Request){return request.headers.get('sec-fetch-site')!=='cross-site'&&process.env.VERCEL_ENV!=='preview';}
export function writeAllowed(request:Request){
 if(!readAllowed(request))return false;
 try{const origin=new URL(request.headers.get('origin')||'');return origin.host===(request.headers.get('host')||new URL(request.url).host)&&['http:','https:'].includes(origin.protocol)&&(process.env.VERCEL!=='1'||origin.protocol==='https:');}catch{return false;}
}
export async function mediaQuery(query:string,params:(string|null)[]=[]):Promise<unknown[]>{
 const connection=process.env.WOHNRADAR_DATABASE_URL;if(!connection)throw Error();
 const response=await fetch('https://'+new URL(connection).hostname+'/sql',{method:'POST',headers:{'Content-Type':'application/json','Neon-Connection-String':connection,'Neon-Raw-Text-Output':'true','Neon-Array-Mode':'false'},body:JSON.stringify({query,params}),cache:'no-store',signal:AbortSignal.timeout(12000)});
 if(!response.ok)throw Error();const result=await response.json();if(!Array.isArray(result.rows))throw Error();return result.rows;
}
