import {Bookmark} from 'lucide-react';
import type {WatchlistEntry} from '../lib/media-watchlist';
import type {MediaWatchlist} from './useMediaWatchlist';

export default function MediaBookmarkButton({entry,watchlist,onSaved}:{entry:WatchlistEntry;watchlist:MediaWatchlist;onSaved?:()=>void}){
 const saved=watchlist.entries.some(item=>item.key===entry.key);
 return <button type="button" className="media-bookmark" disabled={!watchlist.ready} aria-pressed={saved}
  aria-label={saved?entry.title+' aus Merkliste entfernen':entry.title+' merken'} title={saved?'Aus Merkliste entfernen':'Titel merken'} onClick={()=>{watchlist.toggle(entry);if(!saved)onSaved?.();}}>
  <Bookmark size={16} aria-hidden="true" fill={saved?'currentColor':'none'}/>
  {saved?'Gemerkt':'Merken'}
 </button>;
}
