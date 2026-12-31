'use client';
import {Film,ArrowUpRight} from 'lucide-react';
import {HiddenFindsPanel} from './HiddenFinds';
import PersonalMediaSelection from './PersonalMediaSelection';
import {localDay} from '../lib/personal-leisure';
import type {MediaWatchlist} from './useMediaWatchlist';
export default function CinemaSection({refreshVersion=0,watchlist}:{refreshVersion?:number;watchlist:MediaWatchlist}){
 return <section className="cinema-section" id="cinema"><div className="section-top"><div><span className="eyebrow">LILIOM · CINEMAXX · CINESTAR · THALIA</span><h2>Was läuft in Augsburg?</h2></div><Film size={27}/></div>
 <HiddenFindsPanel kinds={['cinema']}/><PersonalMediaSelection kind="cinema" refreshVersion={refreshVersion} watchlist={watchlist}/>
 <a className="textlink" href={'https://www.kino-zeit.de/kinoprogramm/ort/Augsburg/tag/'+localDay(new Date()).split('-').reverse().join('-')} target="_blank" rel="noopener noreferrer">Vollständiges Kinoprogramm <ArrowUpRight size={15}/></a></section>;
}
