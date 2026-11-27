'use client';
import {useCallback, useEffect, useRef} from 'react';
import {trailerPlayback} from '../lib/trailer-playback';
export function useTrailerPlayback() {
 const owner = useRef(Symbol('trailer'));
 useEffect(() => {
  const id = owner.current;
  return () => trailerPlayback.release(id);
 }, []);
 return useCallback((stop: () => void) => trailerPlayback.start(owner.current, stop), []);
}
