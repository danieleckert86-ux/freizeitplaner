import { timingSafeEqual } from 'node:crypto';
import { housingLocation } from '../../../lib/housing-location';
import { housingBudgetMatches, housingCurrentListing, housingDisplayPrice } from '../../../lib/housing-visibility';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;
const cutoff = '2026-12-22T09:41:10.192098+00:00'; // object 60 already delivered via Gmail
const delivery = 'public.freizeitblick_wohnradar_mail_delivery';
type Row = Record<string, unknown>;
const out = (body: Row, status = 200) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } });

function authorized(request: Request) {
  const secret = process.env.CRON_SECRET;
  const got = request.headers.get('authorization') || '';
  if (!secret || secret.length < 24) return false;
  const a = Buffer.from('Bearer ' + secret), b = Buffer.from(got);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function db(query: string, params: string[] = []): Promise<Row[]> {
  const connection = process.env.WOHNRADAR_DATABASE_URL;
  if (!connection) throw Error('database configuration');
  const response = await fetch('https://' + new URL(connection).hostname + '/sql', {
    method: 'POST',
    headers: {'Content-Type':'application/json','Neon-Connection-String':connection,
      'Neon-Raw-Text-Output':'true','Neon-Array-Mode':'false'},
    body: JSON.stringify({query, params}), cache:'no-store', signal:AbortSignal.timeout(10000),
  });
  if (!response.ok) throw Error('database unavailable');
  const data = await response.json();
  if (!Array.isArray(data.rows)) throw Error('database response');
  return data.rows;
}

function val(v: unknown) { return v === null || v === undefined ? '' : String(v); }
function money(v: unknown) {
  const n = Number(v);
  return v == null || !Number.isFinite(n) ? 'Preis offen' : n.toLocaleString('de-DE') + ' €';
}
function url(v: unknown) {
  try { const u = new URL(val(v)); return u.protocol === 'https:' ? u.href : ''; }
  catch { return ''; }
}
function format(row: Row, test = false) {
  const subject = (test ? '[TEST] ' : '') + 'Wohnradar: ' + val(row.title).replace(/[\r\n]/g, ' ').slice(0, 130) + ' (Objekt ' + val(row.id) + ')';
  const date = new Intl.DateTimeFormat('de-DE',{timeZone:'Europe/Berlin',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date());
  const garden = row.garden_private === true || row.garden_private === 't' || row.garden_private === 'true'
    ? 'Privater Garten laut Wohnradar' + (row.garden_m2 ? ': ' + val(row.garden_m2) + ' m²' : '; Größe noch offen') : '';
  const outdoorNote = row.category === 'apartment'
    ? 'Außenbereich: ' + (garden || 'Garten/Dachterrasse und Nutzungsrecht gemäß Prüfhinweisen in Freizeitblick')
    : garden;
  const message = [
    date + ' Uhr · ' + (test ? 'Test des automatischen Wohnradar-Versands' : 'Neues geprüftes Wohnradar-Angebot'),
    val(row.title), [val(row.address), val(row.district)].filter(Boolean).join(' · '),
    [row.living_m2 && val(row.living_m2) + ' m² Wohnfläche', row.rooms && val(row.rooms) + ' Zimmer', row.plot_m2 && val(row.plot_m2) + ' m² Grundstück'].filter(Boolean).join(' · '),
    money(row.price_eur) + ' (Inseratspreis, Nebenkosten/Zuschläge prüfen)', outdoorNote,
    row.notes ? 'Prüfhinweise: ' + val(row.notes).slice(0,1000) : '',
    'Inserat: ' + url(row.url),
    'Freizeitblick: https://augsburg-freizeitblick.vercel.app/?bereich=immobilien',
    'Viele Grüße\nJuno',
  ].filter(Boolean).join('\n\n');
  return {subject, message};
}
async function candidates(test = false) {
  const query = `SELECT p.id::text, p.title,p.category,p.address,p.district,p.rooms,p.living_m2,
    p.plot_m2,p.garden_m2,p.garden_private,p.notes,(${housingDisplayPrice}) AS price_eur,l.url
    FROM properties p JOIN LATERAL ${housingCurrentListing}
    LEFT JOIN public.freizeitblick_housing_rule_revision rules ON true
    WHERE p.status='active' AND l.status='active' AND p.user_decision IS DISTINCT FROM 'excluded'
    AND p.last_verified IS NOT NULL AND l.last_checked IS NOT NULL
    AND (${housingBudgetMatches})
    AND ${test ? "p.id=60" : "p.first_seen > $1::timestamptz"}
    ${test ? "" : "AND NOT EXISTS (SELECT 1 FROM " + delivery + " d WHERE d.property_id=p.id AND d.state IN ('sent','failed','uncertain'))"}
    ORDER BY p.first_seen,p.id`;
  // Match the dashboard's A/B/C visibility; apply the batch cap after filtering.
  // The upstream playbook admits plausible outdoor-space candidates even if rights/area are open.
  return (await db(query, test ? [] : [cutoff])).filter(row => {
    const location = housingLocation(row.district,row.address);
    return (location === 'A' || location === 'B' || location === 'C') && !!url(row.url);
  }).slice(0,15);
}

async function send(subject: string, message: string, key: string) {
  const token = process.env.WOHNRADAR_RESEND_API_KEY;
  const to = process.env.WOHNRADAR_ALERT_RECIPIENT;
  if (!token || !to) throw Error('mail configuration');
  const res = await fetch('https://api.resend.com/emails',{
    method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json','Idempotency-Key':key},
    body:JSON.stringify({from:'Wohnradar <onboarding@resend.dev>',to:[to],subject,text:message}),
    signal:AbortSignal.timeout(10000),cache:'no-store'
  });
  if (!res.ok) {
    return {ok:false, retry:res.status===409 || res.status===429 || res.status>=500, code:'HTTP '+res.status,id:''};
  }
  const b = await res.json();
  if (typeof b.id !== 'string' || !b.id) throw Error('ambiguous provider response');
  return {ok:true,retry:false,code:'',id:b.id as string};
}

export async function GET(request: Request) {
  if (!authorized(request)) return out({error:'Not authorized'},401);
  if (process.env.VERCEL_ENV === 'preview') return out({error:'Production only'},403);
  if (!process.env.WOHNRADAR_RESEND_API_KEY || !process.env.WOHNRADAR_ALERT_RECIPIENT)
    return out({error:'Mail configuration missing'},503);
  try {
    await db(`UPDATE ${delivery} SET state='uncertain',last_error='Idempotency window expired'
      WHERE state IN ('sending','retry') AND first_attempt_at < clock_timestamp()-interval '20 hours'
      AND (lease_until IS NULL OR lease_until < clock_timestamp()) RETURNING property_id::text`);
    let sent = 0, failures = 0;
    const queue = await candidates();
    // One explicitly requested, one-time end-to-end test via the same automatic schedule.
    // Property 60 was already notified by Gmail; the separate Resend test is persisted here.
    const testState = await db(`SELECT state FROM ${delivery} WHERE property_id=60`);
    if (!testState.length || ['retry','sending'].includes(val(testState[0].state))) {
      const row = (await candidates(true))[0];
      if (row) queue.unshift(row);
    }
    for (const row of queue) {
      if (sent+failures >= 4) break; // bounded per invocation
      const id = val(row.id), formatted = id==='60' ? {
        subject:'[TEST] Wohnradar: Gartenwohnung Pfersee (Objekt 60)',
        message:'Test des unabhängigen Wohnradar-Versands. Flandernstraße 7, Augsburg-Pfersee-Nord. 115 m², 5 Zimmer. 460.000 € + 15.000 € Tiefgarage. Eigener Gartenanteil und Terrasse laut Exposé.\n\nhttps://www.immobilienscout24.de/expose/400357840\nhttps://augsburg-freizeitblick.vercel.app/?bereich=immobilien'
      } : format(row);
      // A claim is atomic and never replaces an existing notification payload.
      const claim = await db(`INSERT INTO ${delivery}
        (property_id,subject,message_text,state,first_attempt_at,lease_until,attempts)
        VALUES ($1::bigint,$2,$3,'sending',clock_timestamp(),clock_timestamp()+interval '3 minutes',1)
        ON CONFLICT (property_id) DO UPDATE SET state='sending',lease_until=clock_timestamp()+interval '3 minutes',
          attempts=${delivery.split('.').pop()}.attempts+1
        WHERE ${delivery.split('.').pop()}.state IN ('retry','sending')
          AND (${delivery.split('.').pop()}.lease_until IS NULL OR ${delivery.split('.').pop()}.lease_until<clock_timestamp())
          AND ${delivery.split('.').pop()}.first_attempt_at>clock_timestamp()-interval '20 hours'
        RETURNING subject,message_text,attempts::text`,[id,formatted.subject,formatted.message]);
      if (!claim.length) continue;
      const attempt=val(claim[0].attempts);
      try {
        const result = await send(val(claim[0].subject),val(claim[0].message_text),id==='60' ? 'wohnradar-freizeitblick-test-60-20261222' : 'wohnradar-new-property-'+id);
        if (result.ok) {
          await db(`UPDATE ${delivery} SET state='sent',sent_at=clock_timestamp(),provider_id=$2,lease_until=NULL,last_error=NULL
            WHERE property_id=$1::bigint AND attempts=$3::integer RETURNING property_id::text`,[id,result.id,attempt]); sent++;
        } else {
          await db(`UPDATE ${delivery} SET state=$2,lease_until=NULL,last_error=$3
            WHERE property_id=$1::bigint AND attempts=$4::integer RETURNING property_id::text`,[id,result.retry?'retry':'failed',result.code,attempt]); failures++;
        }
      } catch {
        // Network errors may be ambiguous. Resend's stable idempotency key protects retry within the 20h window.
        await db(`UPDATE ${delivery} SET state='retry',lease_until=NULL,last_error='Temporary or ambiguous send error'
          WHERE property_id=$1::bigint AND attempts=$2::integer RETURNING property_id::text`,[id,attempt]);
        failures++;
      }
    }
    console.info('wohnradar-mail scheduled check', JSON.stringify({sent,failures,eligible:queue.length}));
    return out({sent,failures},failures ? 502 : 200);
  } catch { console.warn('wohnradar-mail scheduled check unavailable'); return out({error:'Wohnradar notification service unavailable'},503); }
}
