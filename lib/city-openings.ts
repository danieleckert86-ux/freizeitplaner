import type {Item} from './sources.ts';

// The source appends new listings inside each month. Keep month order intact.
export function newestOpeningsFirst(items:Item[]):Item[]{
 const months=new Map<string,Item[]>();
 for(const item of items){
  const key=item.month??'';
  if(!months.has(key))months.set(key,[]);
  months.get(key)!.push(item);
 }
 return [...months.values()].flatMap(group=>group.toReversed());
}
