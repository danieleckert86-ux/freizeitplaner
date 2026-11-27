import { getCache } from '@vercel/functions';
export function sourceCache(){
 return process.env.VERCEL==='1'?getCache({namespace:'augsburg-freizeitblick:sources:v1'}):undefined;
}
