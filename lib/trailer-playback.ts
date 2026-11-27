/** One owner across native cinema videos and embedded streaming trailers. */
export function createTrailerPlayback() {
 let active: {owner: symbol; stop: () => void} | undefined;
 return {
  start(owner: symbol, stop: () => void) {
   const previous = active;
   active = {owner, stop};
   if (previous && previous.owner !== owner) previous.stop();
  },
  release(owner: symbol) {
   if (active?.owner === owner) active = undefined;
  }
 };
}
export const trailerPlayback = createTrailerPlayback();
