import {NextResponse} from 'next/server';
import {projectReorientation} from '../../../lib/neuorientierung-feed';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const query = `
SELECT jsonb_build_object(
  'sources', COALESCE((
    SELECT jsonb_agg(to_jsonb(s) ORDER BY s.track,s.name,s.source_key)
    FROM (SELECT source_key,name,url,track,kind,last_checked,status,evidence FROM public.freizeitblick_neuorientierung_sources) s
  ),'[]'::jsonb),
  'items', COALESCE((
    SELECT jsonb_agg(to_jsonb(f) ORDER BY (f.status='confirmed') DESC,f.checked_at DESC,f.id DESC)
    FROM (
      SELECT id,title,employer,location,url,track,status,description,checked_at,source_key
      FROM public.freizeitblick_neuorientierung_feed
      ORDER BY (status='confirmed') DESC,checked_at DESC,id DESC LIMIT 100
    ) f
  ),'[]'::jsonb),
  'run', (
    SELECT to_jsonb(r) FROM (
      SELECT id,started_at,finished_at,status,source_count,checked_count,monitor_count,partial_count,blocked_count,confirmed_count,review_count
      FROM public.freizeitblick_neuorientierung_runs ORDER BY started_at DESC,id DESC LIMIT 1
    ) r
  )
) AS data`;

export async function GET() {
  const headers = {'Cache-Control': 'no-store'};
  try {
    const connection = process.env.WOHNRADAR_DATABASE_URL;
    if (!connection) throw Error();
    const host = new URL(connection).hostname;
    const response = await fetch('https://' + host + '/sql', {
      method: 'POST',
      headers: {'Content-Type': 'application/json', 'Neon-Connection-String': connection, 'Neon-Raw-Text-Output': 'true', 'Neon-Array-Mode': 'false'},
      body: JSON.stringify({query, params: []}),
      cache: 'no-store',
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) throw Error();
    const raw = (await response.json()).rows?.[0]?.data;
    return NextResponse.json(projectReorientation(typeof raw === 'string' ? JSON.parse(raw) : raw), {headers});
  } catch {
    return NextResponse.json({error: 'Neuorientierung ist gerade nicht erreichbar.'}, {status: 503, headers});
  }
}
