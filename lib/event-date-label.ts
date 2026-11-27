export function eventDateLabel(value?:string){
 if(!value||!/^\d{4}-\d{2}-\d{2}$/.test(value))return 'Datum noch nicht bestätigt';
 const date=new Date(value+'T12:00:00Z');
 if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==value)return 'Datum noch nicht bestätigt';
 return date.toLocaleDateString('de-DE',{weekday:'short',day:'2-digit',month:'2-digit',year:'numeric',timeZone:'Europe/Berlin'});
}
