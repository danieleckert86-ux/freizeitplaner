'use client';
import {useEffect,useState} from 'react';
import {ChevronDown,ExternalLink} from 'lucide-react';
import {compactRadarCounts,listingCountLabel,coverageLabels,coverageOrder,housingRuleState,reorientationTracks,summarizeRadarSources,type CoverageInfo,type RadarKind,type RemoteRadarKind} from '../lib/radar-sources';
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
  const available=loading||error?null:data;
  const run=available?.run;
  const h=kind==='housing'?available?.health:undefined;
  const stale=h&&run?.observedAt&&!run.finishedAt&&Date.parse(run.observedAt)-Date.parse(h.updated)>=900000;
  const counts=compactRadarCounts(available);
  const title=error?'Suchstatus nicht erreichbar':loading?'Suchstatus wird geladen …':stale?'Suche ohne Aktivität':h?.phase&&run&&!run.finishedAt?h.phase:run?runLabels[run.state]:runLabels.unknown;
  const mainTime=run?.finishedAt??h?.updated??run?.startedAt;
  const fresh=h?.fresh??available?.newCount;
  return <details className={styles.root} data-state={run?.state??'unknown'} aria-label={radarLabels[kind]}>
    <summary className={styles.summary}>
      <div className={styles.summaryContent}>
        <div className={styles.titleRow}><strong role="status">{title}</strong>{mainTime&&<small><RunTime value={mainTime}/></small>}</div>
        {counts&&<span className={styles.metrics}>
          {counts.known?`${counts.processed}/${counts.scheduled} Quellen`:`${counts.processed} Quellen protokolliert`} · {counts.checked} vollständig
          {counts.gaps>0&&<> · <span className={styles.gap}>{counts.gaps} mit Prüflücken</span></>}
          {counts.open>0&&` · ${counts.open} offen`}
          {counts.monitored>0&&` · ${counts.monitored} gesichtet`}
        </span>}
        {fresh!==undefined&&<span className={styles.results}><b>{fresh} neu</b>{h&&h.found>h.fresh&&` · ${h.found-h.fresh} bestehende erneut erfasst`}</span>}
      </div>
      <ChevronDown className={styles.chevron} size={19} aria-hidden="true"/>
    </summary>
    <div className={styles.panel}>
      {error?<p role="alert">Suchstatus gerade nicht erreichbar. <button type="button" className={styles.retry} onClick={retry}>Erneut versuchen</button></p>:loading?<p role="status">Suchstatus wird geladen …</p>:<>
        <div className={styles.runDetails}>
          <h3>Suchstand</h3>
          {run?.startedAt&&<p>Start: <RunTime value={run.startedAt}/>{run.state==='unknown'&&!run.finishedAt&&' · kein aktiver Lauf bestätigt'}</p>}
          {run?.finishedAt&&<p>Beendet: <RunTime value={run.finishedAt}/></p>}
          {h&&<>
            <p>Letzte Aktivität: <RunTime value={h.updated}/></p>
            {h.current&&<p>{h.phase==='Aktiv'?'In Prüfung':'Als Nächstes'} · {h.current}</p>}
            <p>{h.good} vollständig · {h.limited} teilweise · {h.failed} gesperrt oder fehlgeschlagen · {Math.max(0,h.total-h.processed)} offen</p>
            {h.retries>0&&!run?.finishedAt&&<p>{h.retries} Nachprüfungen ausstehend</p>}
            <p>{h.resumes} Fortsetzungen{h.recoveries!==null&&<> · {h.breaks} Unterbrechungen · {h.recoveries} Wiederanläufe</>}</p>
            {h.issue&&<p>Hinweis: {h.issue}</p>}
          </>}
          {stale&&<p>Keine Aktivität seit mindestens 15 Minuten.</p>}
          {run?.observedAt&&<p>Suchstatus geprüft: <RunTime value={run.observedAt}/></p>}
        </div>
        {available&&<SourceCoverage data={available} kind={kind} track={track}/>}
        <SearchRules kind={kind} revision={available?.ruleRevision??null}/>
      </>}
    </div>
  </details>;
}

const runLabels={running:'Suche läuft',partial:'Beendet · Prüflücken',completed:'Beendet · vollständig',failed:'Beendet · fehlgeschlagen',unknown:'Suchstatus nicht bestätigt',never:'Noch kein Suchlauf protokolliert'} as const;
const radarLabels={housing:'Wohnradar-Suchstatus',jobs:'Jobradar-Suchstatus',garden:'Gartenradar-Suchstatus',neuorientierung:'Neuorientierung-Suchstatus'} as const;

function RunTime({value}:{value:string}){return <time dateTime={value}>{date.format(new Date(value))} Uhr</time>;}

function SourceCoverage({data,kind,track}:{data:CoverageInfo;kind:RadarKind;track:Track|'all'}){
  const {checked,scheduled,monitored}=data.totals??summarizeRadarSources(data.sources);
  const visible=data.sources.filter(x=>track==='all'||x.track===track);
  return <>
    <h3>{kind==='neuorientierung'?'Quellen und letzter Prüfstatus':kind==='housing'&&data.mixedSourceRuns?'Quellen und ihr jeweils letzter Prüfstand':kind==='housing'&&data.run&&!data.run.coverageMatchesRun?'Quellen des letzten Laufs mit Quellenprotokoll':'Quellen im letzten Suchlauf'}</h3>
    {data.mixedSourceRuns?<p>Die Quellen können zuletzt in unterschiedlichen Suchläufen geprüft worden sein. Das jeweilige Prüfdatum steht bei der Quelle.</p>:data.startedAt?<p>
      {data.finishedAt?'Stand: ':'Protokolliert seit '}
      <RunTime value={data.finishedAt??data.startedAt}/>
      {' · '}{data.sourceTotalsKnown===false?checked+' vollständig geprüfte, '+scheduled+' protokollierte Quellen (Gesamtzahl offen).':checked+' von '+scheduled+' eingeplanten Quellen vollständig geprüft.'}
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
          {(kind==='housing'||kind==='garden')&&(reason||['partial','blocked','failed'].includes(status))&&<small className={styles.evidence}>Grund: {reason??'Nicht öffentlich protokolliert.'}</small>}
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
    </>:kind==='garden'?<>
      <p>Eigenständig nutzbare Garten- und Freizeitgrundstücke zum Kauf, zur Miete oder Pacht. Baugrundstücke stehen im Wohnradar.</p>
      <ul><li>Nur konkrete öffentlich bestätigte Angebote; Wartelisten sind keine freien Parzellen.</li><li>Lagefilter wie im Wohnradar; Quelllücken werden offen ausgewiesen.</li></ul>
    </>:kind==='neuorientierung'?<>
      <p>Eigene Suche und Quellen, unabhängig vom Jobradar.</p>
      <ul>
        <li>Pflanzenzucht und Gemüseanbau sowie praxisnahe Fachrollen im Raum Augsburg.</li>
        <li>Offizielle Stellenanzeigen werden geprüft. Offene Voraussetzungen bleiben als Prüfkandidat erkennbar.</li>
      </ul>
    </>:<>
      {state==='current'?<>
        <p>Aktuelle Playbook-Version {revision?.version}. Kurzfassung geprüft am 27.12.2026.</p>
        <ul>
          <li>Kaufangebote für Häuser, Wohnungen und Grundstücke in Augsburg.</li>
          <li>A-, B- und C-Lagen sowie plausible Prüfkandidaten mit noch offener Lage. Eindeutige Randlagen und Ortsausschlüsse werden nicht angezeigt.</li>
          <li>Bei Wohnungen privat nutzbarer Garten oder große private Dachterrasse (ab etwa 20 m²); bei Häusern ist eine Außenfläche wünschenswert, aber keine Aufnahmebedingung. Unklare Angaben zum Außenbereich bei Wohnungen oder zur Verfügbarkeit können als Prüfkandidat erscheinen.</li>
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
