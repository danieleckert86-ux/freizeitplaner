export type HousingAction = 'hide' | 'restore';
export type HiddenHousing = {id:string;category:string;title:string;district:string|null;eligible:boolean};

const manualReason = 'Manuell im Freizeitblick ausgeblendet';
// Preserve the older exact marker for ordinary hides, and retain any prior
// decision/reason on newer hides without exposing that metadata to the browser.
const snapshotPrefix = manualReason + ' [FB:v1] ';

export function parseHousingAction(raw:string):{id:string;action:HousingAction}|null {
  if(raw.length>1024)return null;
  try {
    const body=JSON.parse(raw);
    if(!body || typeof body.id!=='string' || !/^[1-9][0-9]{0,17}$/.test(body.id))return null;
    const action=body.action===undefined?'hide':body.action;
    return action==='hide'||action==='restore'?{id:body.id,action}:null;
  }catch{return null;}
}

export function hiddenHousingQuery(){
  return {
    query:`SELECT p.id::text,p.category,p.title,p.district,
      (p.status IN ('active','reserved','unverified') AND EXISTS(
         SELECT 1 FROM listings l WHERE l.property_id=p.id AND l.status IN ('active','reserved','unverified')
       )) AS eligible FROM properties p
      WHERE p.user_decision='excluded' AND (p.user_reason=$1::text OR starts_with(p.user_reason,$2::text))
      ORDER BY p.first_seen DESC,p.id DESC`,
    params:[manualReason,snapshotPrefix],
  };
}

export function housingActionQuery(action:HousingAction,id:string){
  const manual="(user_reason=$2::text OR starts_with(user_reason,$3::text))";
  const oldDecision="CASE WHEN user_reason=$2::text THEN 'undecided' ELSE (substr(user_reason,char_length($3::text)+1)::jsonb->>'decision') END";
  const oldReason="CASE WHEN user_reason=$2::text THEN NULL ELSE (substr(user_reason,char_length($3::text)+1)::jsonb->>'reason') END";
  return {
    query:action==='restore'
      ?`UPDATE properties SET user_decision=${oldDecision},user_reason=${oldReason}
       WHERE id=$1::bigint AND user_decision='excluded' AND ${manual} RETURNING id::text`
      :`UPDATE properties SET user_decision='excluded',user_reason=CASE
        WHEN user_decision='excluded' THEN user_reason
        WHEN user_decision='undecided' AND user_reason IS NULL THEN $2::text
        ELSE $3::text || jsonb_build_object('decision',user_decision,'reason',user_reason)::text END
       WHERE id=$1::bigint AND (user_decision<>'excluded' OR ${manual}) RETURNING id::text`,
    params:[id,manualReason,snapshotPrefix],
  };
}
