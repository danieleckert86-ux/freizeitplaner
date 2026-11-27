import test from 'node:test';
import assert from 'node:assert/strict';
import {cinemaBookmark,cinemaWeek,currentCinemaBookings,readWatchlist,streamingBookmark,mediaRating,cinemaTrailer,youtubeTrailer} from '../lib/media-watchlist.ts';
import type {CinemaFilm,Program} from '../lib/cinema.ts';

const now=new Date('2026-11-20T17:30:00Z');
const film=(id:string,time:string):CinemaFilm=>({id,title:'Film '+id,detailUrl:'https://www.kino-zeit.de/node/'+id,poster:'https://www.kino-zeit.de/film.jpg',shows:[{cinema:'Thalia',time}]});
const day=(date:string,status:Program['status'],films:CinemaFilm[]=[]):Program=>({
 date,status,films,sourceUrl:'https://www.kino-zeit.de/',checkedAt:now.toISOString(),attemptedAt:now.toISOString(),
});

test('cinema availability checks Berlin time and every published program day',()=>{
 const dates=cinemaWeek(now);
 const programs=dates.map((date,i)=>day(date,'ok',i===0?[film('1','18:00'),film('2','19:30')]:i===6?[film('3','21:00')]:[]));
 assert.deepEqual(currentCinemaBookings(programs,now),{active:new Set(['cinema:2','cinema:3']),complete:true});
 assert.equal(currentCinemaBookings(programs.slice(0,6),now).complete,false);
 assert.equal(currentCinemaBookings([...programs.slice(0,6),day(dates[6],'stale',[film('3','21:00')])],now).complete,false);
});

test('saved titles keep their entry type and distinguish cinema and streaming services',()=>{
 const entry={id:'1',title:'Titel',type:'series' as const,url:'https://www.justwatch.com/de/Serie/Titel',addedAt:'2026-11-20',poster:'https://images.justwatch.com/poster.jpg'};
 const cinema=cinemaBookmark(film('1','19:00'));
 const netflix=streamingBookmark({...entry,provider:'netflix'});
 const disney=streamingBookmark({...entry,provider:'disney'});
 assert.deepEqual(readWatchlist(JSON.stringify([cinema,netflix,disney])),[cinema,netflix,disney]);
 assert.equal(new Set([cinema.key,netflix.key,disney.key]).size,3);
 assert.deepEqual(readWatchlist(JSON.stringify([{...disney,url:'javascript:0'}])),[]);
});


test('watchlist retains valid ratings and trailers without dropping older saved entries',()=>{
 const base=cinemaBookmark(film('1','19:00'));
 const rating=mediaRating(7.5,'IMDb','https://www.imdb.com/title/tt123/');
 const trailer=cinemaTrailer('https://s3.kino-zeit.de/trailer.mp4');
 const entry={...base,rating,trailer};
 assert.deepEqual(readWatchlist(JSON.stringify([entry])),[entry]);
 assert.deepEqual(readWatchlist(JSON.stringify([{...base,rating:{value:12,source:'IMDb'},trailer:{kind:'mp4',url:'https://example.org/trailer.mp4'}}])),[base]);
 assert.deepEqual(youtubeTrailer('AbC_dEf-193','Trailer · DE'),{kind:'youtube',id:'AbC_dEf-193',label:'Trailer · DE'});
 assert.equal(youtubeTrailer('not-a-youtube-id'),undefined);
});
