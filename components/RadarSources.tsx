'use client';
import {useEffect,useState} from 'react';
import {ChevronDown,Info} from 'lucide-react';
import {housingRuleState,housingStatus,summarizeHousing,type HousingStatus,type RadarKind,type RadarInfo} from '../lib/radar-sources';
import styles from './RadarSources.module.css';

const date=new Intl.DateTimeFormat('de-DE',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Berlin'});

export default function RadarSources({kind,refreshVersion}:{kind:RadarKind;refreshVersion:number}){
  const [open,setOpen]=useState(false);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState(false);
  const [data,setData]=useState<RadarInfo|null>(null);
  const [retry,setRetry]=useState(0);

  useEffect(()=>{
    if(!open)return;
    const request=new AbortController();
    setLoading(true);setError(false);
    fetch('/api/radar-sources?area='+kind,{cache:'no-store',signal:request.signal})
      .then(async r=>{if(!r.ok)throw Error();return r.json();})
      .then(info=>{if(!request.signal.aborted)setData(info);})
      .catch(()=>{if(!request.signal.aborted)setError(true);})
      .finally(()=>{if(!request.signal.aborted)setLoading(false);});
    return()=>request.abort();
  },[kind,open,refreshVersion,retry]);

  return <details className={styles.root} onToggle={event=>setOpen(event.currentTarget.open)}>
    <summary className={styles.summary}>
      <Info size={16} aria-hidden="true"/>
      <span>Info: Quellen und Suchstand</span>
      <ChevronDown className={styles.chevron} size={16} aria-hidden="true"/>
    </summary>
    <div className={styles.panel}>
      <SearchRules kind={kind} revision={data?.ruleRevision??null}/>
      {loading?<p role="status">Quellen werden geladen …</p>:
        error?<p role="alert">Quellenübersicht ist gerade nicht erreichbar. <button type="button" className={styles.retry} onClick={()=>setRetry(x=>x+1)}>Erneut versuchen</button></p>:
        data&&<SourceCoverage data={data} kind={kind}/>}
    </div>
  </details>;
}

function SourceCoverage({data,kind}:{data:RadarInfo;kind:RadarKind}){
  const {checked,scheduled}=summarizeHousing(data.sources);
  return <>
    <h3>Quellen im letzten Suchlauf</h3>
    {data.startedAt?<p>
      {data.finishedAt?'Stand: ':'Suche läuft seit '}
      <time dateTime={data.finishedAt??data.startedAt}>{date.format(new Date(data.finishedAt??data.startedAt))} Uhr</time>
      {' · '}{checked} von {scheduled} eingeplanten Quellen vollständig geprüft.
    </p>:<p>Noch kein protokollierter Suchlauf.</p>}
    {kind==='jobs'&&data.startedAt&&<p>{data.sources.filter(x=>x.status==='partial').length} teilweise geprüft · {data.sources.filter(x=>x.status==='not_checked'||x.status==='in_progress').length} offen.</p>}
    {(Object.keys(housingStatus) as HousingStatus[]).map(status=>{
      const sources=data.sources.filter(x=>x.status===status);
      if(!sources.length)return null;
      return <div key={status} className={styles.group}>
        <h4>{housingStatus[status]} ({sources.length})</h4>
        <ul className={styles.list}>{sources.map(({name,checkedAt},i)=><li key={name+':'+i}>{name}{checkedAt&&<small className={styles.checkedAt}><time dateTime={checkedAt}>{date.format(new Date(checkedAt))} Uhr</time></small>}</li>)}</ul>
      </div>;
    })}
    {!data.sources.length&&<p>Noch keine Quellen eingetragen.</p>}
  </>;
}

function SearchRules({kind,revision}:{kind:RadarKind;revision:RadarInfo['ruleRevision']}){
  const state=housingRuleState(revision);
  return <section className={styles.group} aria-label="Suchregeln">
    <h3>Suchregeln (Kurzfassung)</h3>
    {kind==='jobs'?<>
      <p>Mit dem Jobradar abgeglichen am 11.12.2026. Persönliche Suchprofile sind nicht öffentlich.</p>
      <ul>
        <li>Neue oder nachweislich wieder offene Fachstellen im Raum Augsburg.</li>
        <li>Direkte Anstellung beim Arbeitgeber, keine Zeitarbeit oder Personalvermittlung.</li>
        <li>Karriereseiten und ergänzende öffentliche Quellen; Standort und aktive Originalanzeige werden geprüft.</li>
        <li>Mehrfach veröffentlichte Stellen erscheinen nur einmal.</li>
      </ul>
    </>:<>
      {state==='current'?<>
        <p>Aktuelle Playbook-Version {revision?.version}. Kurzfassung geprüft am 12.12.2026.</p>
        <ul>
          <li>Kaufangebote für Häuser, Wohnungen und Grundstücke in Augsburg.</li>
          <li>Nur zugeordnete A-, B- und C-Lagen. Randlagen wie Lechhausen, Haunstetten und Hochzoll werden nicht angezeigt.</li>
          <li>Privat nutzbarer Garten oder große private Dachterrasse (ab etwa 20 m²). Unklare Angaben zum Außenbereich oder zur Verfügbarkeit können als Prüfkandidat erscheinen.</li>
          <li>Den Grundriss bei Favoriten vertieft prüfen. Keine Punktwertung.</li>
          <li>Sanierungsbedarf schließt ein Angebot nicht automatisch aus.</li>
          <li>Portale, private Angebote, lokale Makler und weitere öffentliche Quellen werden geprüft. Nachweislich verkaufte oder deaktivierte Angebote werden ausgeschlossen.</li>
        </ul>
      </>:state==='changed'?
        <p>Aktuelle Playbook-Version {revision?.version}. Das Playbook wurde seit der letzten Prüfung der öffentlichen Kurzfassung geändert. Die Kurzfassung wird bis zum nächsten Abgleich nicht angezeigt.</p>:
        <p>Die aktuelle Playbook-Version ist gerade nicht bestätigt.</p>}
    </>}
  </section>;
}
