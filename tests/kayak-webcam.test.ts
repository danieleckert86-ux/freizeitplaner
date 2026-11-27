import test from 'node:test';
import assert from 'node:assert/strict';
import {GET} from '../app/api/kayak/webcam/route.ts';

test('webcam checks the operator without reusing a cached upstream image',async t=>{
 const upstreamTime='Fri, 20 Nov 2026 06:06:09 GMT';
 const fetchMock=t.mock.method(globalThis,'fetch',async (url:URL,options:RequestInit)=>{
  assert.equal(url.origin+url.pathname,'https://www.eiskanal-augsburg.de/webcam/webcamimage.jpg');
  assert.match(url.searchParams.get('ver')??'',/^\d{13}$/);
  assert.equal(options.cache,'no-store');
  return new Response('image fixture',{headers:{'Content-Type':'image/jpeg','Last-Modified':upstreamTime}});
 });
 const response=await GET();
 assert.equal(fetchMock.mock.callCount(),1);
 assert.equal(response.status,200);
 assert.equal(response.headers.get('last-modified'),upstreamTime);
 assert.match(response.headers.get('cache-control')??'',/s-maxage=60/);
 assert.equal(await response.text(),'image fixture');
});

test('a non-image webcam response is an uncached error',async t=>{
 t.mock.method(globalThis,'fetch',async()=>new Response('<html>Offline</html>',{headers:{'Content-Type':'text/html'}}));
 const response=await GET();
 assert.equal(response.status,502);
 assert.equal(response.headers.get('cache-control'),'no-store');
});
