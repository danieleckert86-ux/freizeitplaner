'use client';
import {useEffect,useState} from 'react';
import {ChevronDown,ExternalLink,Info} from 'lucide-react';
import {listingCountLabel,coverageLabels,coverageOrder,housingRuleState,reorientationTracks,summarizeRadarSources,type CoverageInfo,type RadarKind,type RemoteRadarKind} from '../lib/radar-sources';
import type {Track} from '../lib/neuorientierung-feed';
import styles from './RadarSources.module.css';

const date=new Intl.DateTimeFormat('de-DE',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Berlin'});

type Props={kind:RemoteRadarKind;refreshVersion:number} |
  {kind:'neuorientierung';data:CoverageInfo|null;loading:boolean;error:boolean;retry:()=>void;track:Track|'all'};

export default function RadarSources(props:Props){
  return props.kind==='neuorientierung'
    ? <RadarStatusPanel {...props}/>
    : <RemoteRadarSources {...props}/>;
}

function RemoteRadarSources({kind,refreshVersion}:{kind:RemoteRadarKind;refreshVersion:number}){
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState(false);
  const [data,setData]=useState<CoverageInfo|null>(null);
  const [retry,setRetry]=useState(0);

  useEffect(()=>{
    let request:AbortController|undefined;
    const fetchStatus=()=>{
      if(request&&!request.signal.aborted)return;
      const current=new AbortController();
      request=current;
      fetch('/api/radar-sources?area='+kind,{cache:'no-store',signal:AbortSignal.any([current.signal,AbortSignal.timeout(16000)])})
        .then(async r=>{if(!r.ok)throw Error();const info=await r.json();if(!Array.isArray(info?.sources))throw Error();return info;})
        .then(info=>{if(!current.signal.aborted){setData(info);setError(false);}})
        .catch(()=>{if(!current.signal.aborted)setError(true);})
        .finally(()=>{if(!current.signal.aborted){setLoading(false);request=undefined;}});
    };
    setLoading(true);setError(false);fetchStatus();
    const timer=window.setInterval(()=>{if(document.visibilityState==='visible')fetchStatus();},20000);
    const resume=()=>{if(document.visibilityState==='visible')fetchStatus();};
    document.addEventListener('visibilitychange',resume);
    return()=>{document.removeEventListener('visibilitychange',resume);request?.abort();window.clearInterval(timer);};
  },[kind,refreshVersion,retry]);

  return <RadarStatusPanel kind={kind} data={data} loading={loading} error={error} retry={()=>setRetry(x=>x+1)}/>;
}

function RadarStatusPanel({kind,data,loading,error,retry,track='all'}:{
  kind:RadarKind;data:CoverageInfo|null;loading:boolean;error:boolean;retry:()=>void;track?:Track|'all';
}){
  return <>
    <RunBanner kind={kind} data={loading?null:data} loading={loading} error={error} retry={retry}/>
    <details className={styles.root}>
      <summary className={styles.summary}>
        <Info size={16} aria-hidden="true"/>
        <span>Info: Quellen und Suchstand</span>
        <ChevronDown className={styles.chevron} size={16} aria-hidden="true"/>
      </summary>
      <div className={styles.panel}>
        <SearchRules kind={kind} revision={data?.ruleRevision??null}/>
        {loading?<p role="status">Quellen werden geladen …</p>:
          error?<p role="alert">Quellenübersicht ist gerade nicht erreichbar. <button type="button" className={styles.retry} onClick={retry}>Erneut versuchen</button></p>:
          data&&<SourceCoverage data={data} kind={kind} track={track}/>}
      </div>
    </details>
  </>;
}

const runLabels={running:'Suche läuft',partial:'Suche beendet · mit Prüflücken',completed:'Suche beendet · vollständig',failed:'Suche beendet · fehlgeschlagen',unknown:'Suchstatus nicht bestätigt',never:'Noch kein Suchlauf protokolliert'} as const;
const radarLabels={housing:'Wohnradar-Suchstatus',jobs:'Jobradar-Suchstatus',neuorientierung:'Neuorientierung-Suchstatus'} as const;

function RunTime({value}:{value:string}){return <time dateTime={value}>{date.format(new Date(value))} Uhr</time>;}

function RunBanner({kind,data,loading,error,retry}:{kind:RadarKind;data:CoverageInfo|null;loading:boolean;error:boolean;retry:()=>void}){
  const run=error?undefined:data?.run;
  const h=kind==='housing'&&!error?data?.health:undefined;
  const stale=h&&run?.observedAt&&!run.finishedAt&&Date.parse(run.observedAt)-Date.parse(h.updated)>=900000;
  const {processed,scheduled,checked,monitored}=data?.totals??summarizeRadarSources(data?.sources??[]);
  return <section className={styles.runBanner} data-state={run?.state??'unknown'} aria-label={radarLabels[kind]}>
    <strong role="status">{error?'Suchstatus gerade nicht erreichbar':stale?'Keine Aktivität seit mindestens 15 Minuten':h?.phase&&run&&!run.finishedAt?h.phase:run?runLabels[run.state]:loading?'Suchstatus wird geladen …':runLabels.unknown}</strong>
    {error?<button type="button" className={styles.retry} onClick={retry}>Erneut versuchen</button>:<>
      {h&&<>
        {run?.finishedAt&&run.startedAt&&<span>Start <RunTime value={run.startedAt}/></span>}
        <span>Letzte Aktivität <RunTime value={h.updated}/></span>
        {h.current&&<span>{h.phase==='Aktiv'?'In Prüfung':'Als Nächstes'} · {h.current}</span>}
        <span>{h.processed} von {h.total} bearbeitet · {h.good} vollständig · {h.total-h.processed} offen · {h.limited} teilweise · {h.failed} gesperrt oder fehlgeschlagen</span>
        {h.retries>0&&!run?.finishedAt&&<span>{h.retries} Nachprüfungen ausstehend</span>}
        <span>{h.found} Immobilien im Lauf erfasst · {h.fresh} neu</span>
        <small>{h.resumes} Fortsetzungen{h.recoveries!==null&&<> · {h.breaks} Unterbrechungen · {h.recoveries} Wiederanläufe</>}</small>
        {h.issue&&<span>Hinweis · {h.issue}</span>}
      </>}
      {run?.finishedAt?<span>Beendet: <RunTime value={run.finishedAt}/></span>:run?.startedAt&&<span>Gestartet: <RunTime value={run.startedAt}/>{run.state==='unknown'&&' · kein aktiver Lauf bestätigt'}</span>}
      {!h&&run?.coverageMatchesRun&&scheduled>0&&<span>{processed} von {scheduled} Quellen bearbeitet · {checked} vollständig geprüft{monitored>0&&` · ${monitored} Betriebsseiten ohne Stellenliste gesichtet`}</span>}
      {run?.observedAt&&<small>Suchstatus geprüft: <RunTime value={run.observedAt}/></small>}
    </>}
  </section>;
}

function SourceCoverage({data,kind,track}:{data:CoverageInfo;kind:RadarKind;track:Track|'all'}){
  const {checked,scheduled,monitored}=data.totals??summarizeRadarSources(data.sources);
  const visible=data.sources.filter(x=>track==='all'||x.track===track);
  return <>
    <h3>{kind==='neuorientierung'?'Quellen und letzter Prüfstatus':kind==='housing'&&data.mixedSourceRuns?'Quellen und ihr jeweils letzter Prüfstand':kind==='housing'&&data.run&&!data.run.coverageMatchesRun?'Quellen des letzten Laufs mit Quellenprotokoll':'Quellen im letzten Suchlauf'}</h3>
    {data.mixedSourceRuns?<p>Die Quellen können zuletzt in unterschiedlichen Suchläufen geprüft worden sein. Das jeweilige Prüfdatum steht bei der Quelle.</p>:data.startedAt?<p>
      {data.finishedAt?'Stand: ':'Protokolliert seit '}
      <RunTime value={data.finishedAt??data.startedAt}/>
      {' · '}{checked} von {scheduled} eingeplanten Quellen vollständig geprüft.
    </p>:<p>Noch kein protokollierter Suchlauf.</p>}
    {kind==='jobs'&&data.startedAt&&<p>{data.sources.filter(x=>x.status==='partial').length} teilweise geprüft · {data.sources.filter(x=>x.status==='not_checked'||x.status==='in_progress').length} offen.</p>}
    {kind==='neuorientierung'&&<>
      {monitored>0&&<p>Betriebsseiten ohne öffentliche Stellenliste werden separat gezählt. Ihre Sichtung ist kein bestätigter Nulltreffer.</p>}
      {track!=='all'&&<p>Quellen in der gewählten Suchrichtung: {reorientationTracks[track]} ({visible.length}). Die Zahlen zum Lauf darüber gelten für alle Quellen.</p>}
    </>}
    {coverageOrder.map(status=>{
      const sources=visible.filter(x=>x.status===status);
      if(!sources.length)return null;
      return <div key={status} className={styles.group}>
        <h4>{coverageLabels[status]} ({sources.length})</h4>
        <ul className={styles.list}>{sources.map(({name,checkedAt,key,href,track:sourceTrack,evidence,listingCounts,reason},i)=><li key={key??name+':'+i}>
          {href?<a className={styles.sourceLink} href={href} target="_blank" rel="noopener noreferrer">{name} <ExternalLink size={12} aria-hidden="true"/></a>:name}
          {(sourceTrack||checkedAt||kind==='housing'&&status!=='not_scheduled')&&<small className={styles.checkedAt}>{sourceTrack&&reorientationTracks[sourceTrack]}{sourceTrack&&checkedAt&&' · '}{kind==='housing'?'Zuletzt geprüft: ':''}{checkedAt?<RunTime value={checkedAt}/>:kind==='housing'?'Zeitpunkt unbekannt':null}</small>}
          {kind!=='neuorientierung'&&status!=='not_scheduled'&&<small className={styles.listingCounts}>
            {listingCounts?.length?listingCounts.map(count=><span key={count.scope}>{count.scope==='all'?'':({house:'Häuser',apartment:'Wohnungen',land:'Grundstücke'} as const)[count.scope]+': '}{listingCountLabel(count)}{kind==='housing'&&count.scope!=='all'&&<> · {count.status?coverageLabels[count.status]:'Prüfstatus unbekannt'} · {count.checkedAt?<>zuletzt geprüft: <RunTime value={count.checkedAt}/></>:'Prüfzeitpunkt unbekannt'}</>}{kind==='housing'&&count.reason&&<> · Grund: {count.reason}</>}</span>):listingCountLabel()}
          </small>}
          {kind==='housing'&&(reason||['partial','blocked','failed'].includes(status))&&<small className={styles.evidence}>Grund: {reason??'Nicht öffentlich protokolliert.'}</small>}
          {evidence&&<small className={styles.evidence}>{evidence}</small>}
        </li>)}</ul>
      </div>;
    })}
    {!visible.length&&<p>{track==='all'?'Noch keine Quellen eingetragen.':'Keine Quellen in dieser Auswahl.'}</p>}
  </>;
}

function SearchRules({kind,revision}:{kind:RadarKind;revision:CoverageInfo['ruleRevision']}){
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
    </>:kind==='neuorientierung'?<>
      <p>Eigene Suche und Quellen, unabhängig vom Jobradar.</p>
      <ul>
        <li>Pflanzenzucht und Gemüseanbau sowie praxisnahe Fachrollen im Raum Augsburg.</li>
        <li>Offizielle Stellenanzeigen werden geprüft. Offene Voraussetzungen bleiben als Prüfkandidat erkennbar.</li>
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
