/** Sort by addition to the streaming catalogue, independently of release year or rating. */
export function newestStreamingFirst<T extends {addedAt?:string}>(titles:readonly T[]):T[]{
 const time=(value?:string)=>{const parsed=value?Date.parse(value):NaN;return Number.isFinite(parsed)?parsed:0;};
 // Stable ties keep titles from jumping when ratings finish loading.
 return [...titles].sort((a,b)=>time(b.addedAt)-time(a.addedAt));
}
