-- Additive, read-only public status projection; no listing or search-rule changes.
CREATE TABLE IF NOT EXISTS public.freizeitblick_garden_runs (
 started_at timestamptz PRIMARY KEY,
 finished_at timestamptz,
 run_state text NOT NULL CHECK (run_state IN ('running','partial','completed','failed')),
 source_totals_known boolean NOT NULL DEFAULT false,
 new_count integer CHECK (new_count>=0),
 sources jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(sources)='array' AND jsonb_array_length(sources)<=150),
 CHECK (finished_at IS NULL OR finished_at>=started_at),
 CHECK ((run_state='running') = (finished_at IS NULL))
);
REVOKE ALL ON public.freizeitblick_garden_runs FROM PUBLIC, freizeitblick_reader;
CREATE OR REPLACE VIEW public.freizeitblick_garden_coverage AS
WITH latest AS (SELECT * FROM public.freizeitblick_garden_runs ORDER BY started_at DESC LIMIT 1)
SELECT l.started_at AS run_started_at,l.finished_at AS run_finished_at,l.run_state,l.source_totals_known,l.new_count,
       s.name,s.status,s.checked_at,s.checked_count,s.total_count,s.reason_code
FROM latest l LEFT JOIN LATERAL jsonb_to_recordset(l.sources) s(name text,status text,checked_at timestamptz,checked_count integer,total_count integer,reason_code text) ON true;
REVOKE ALL ON public.freizeitblick_garden_coverage FROM PUBLIC;
GRANT SELECT ON public.freizeitblick_garden_coverage TO freizeitblick_reader;
