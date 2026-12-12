CREATE TABLE public.freizeitblick_job_coverage_runs (
 cycle text PRIMARY KEY CHECK (cycle ~ '^[A-Za-z0-9._:-]{1,120}$'),
 started_at timestamptz NOT NULL,
 finished_at timestamptz,
 journal_at timestamptz NOT NULL,
 sources jsonb NOT NULL,
 CHECK (finished_at IS NULL OR finished_at>=started_at),
 CHECK (journal_at>=started_at),
 CHECK (jsonb_typeof(sources)='array')
);

REVOKE ALL ON TABLE public.freizeitblick_job_coverage_runs FROM PUBLIC, freizeitblick_reader;

CREATE FUNCTION public.freizeitblick_record_job_coverage(p_cycle text,p_started timestamptz,p_finished timestamptz,p_journal_at timestamptz,p_sources jsonb) RETURNS void
LANGUAGE plpgsql SET search_path TO pg_catalog, public AS $coverage$
BEGIN
 IF p_sources IS NULL OR jsonb_typeof(p_sources)<>'array' OR jsonb_array_length(p_sources)>300 THEN RAISE EXCEPTION 'Invalid job source snapshot'; END IF;
 IF EXISTS (SELECT 1 FROM jsonb_array_elements(p_sources) a(s)
  WHERE jsonb_typeof(s)<>'object' OR s - ARRAY['name','status','checked_at'] <> '{}'::jsonb
  OR coalesce(s->>'name','') !~ '^[^[:cntrl:]/:@]{1,160}$'
  OR coalesce(s->>'status','') NOT IN ('checked','partial','blocked','failed','not_checked')
  OR (s->>'status'='not_checked') IS DISTINCT FROM (s->>'checked_at' IS NULL)
  OR (s->>'checked_at')::timestamptz NOT BETWEEN p_started AND p_journal_at)
  OR (SELECT count(*) FROM jsonb_array_elements(p_sources))<>(SELECT count(DISTINCT b->>'name') FROM jsonb_array_elements(p_sources) b)
  OR (p_finished IS NOT NULL AND p_finished>p_journal_at)
  THEN RAISE EXCEPTION 'Only valid public job check metadata is permitted'; END IF;
 INSERT INTO public.freizeitblick_job_coverage_runs AS r(cycle,started_at,finished_at,journal_at,sources)
 VALUES(p_cycle,p_started,p_finished,p_journal_at,p_sources)
 ON CONFLICT(cycle) DO UPDATE SET finished_at=EXCLUDED.finished_at,journal_at=EXCLUDED.journal_at,sources=EXCLUDED.sources
 WHERE r.started_at=EXCLUDED.started_at AND EXCLUDED.journal_at>=r.journal_at AND (r.finished_at IS NULL OR EXCLUDED.finished_at IS NOT NULL);
END
$coverage$;

REVOKE ALL ON FUNCTION public.freizeitblick_record_job_coverage(text,timestamptz,timestamptz,timestamptz,jsonb) FROM PUBLIC;

CREATE VIEW public.freizeitblick_job_coverage AS
WITH latest AS (
 SELECT started_at,finished_at,sources FROM public.freizeitblick_job_coverage_runs ORDER BY started_at DESC,cycle DESC LIMIT 1
), entries AS (
 SELECT s.name,s.status,s.checked_at FROM latest
 CROSS JOIN LATERAL jsonb_to_recordset(latest.sources) s(name text,status text,checked_at timestamptz)
), names AS (
 SELECT name FROM public.freizeitblick_job_source_names UNION SELECT name FROM entries
)
SELECT n.name,coalesce(e.status,'not_scheduled') AS status,e.checked_at,l.started_at AS run_started_at,l.finished_at AS run_finished_at
FROM names n LEFT JOIN entries e USING(name) LEFT JOIN latest l ON true;

GRANT SELECT ON public.freizeitblick_job_coverage TO freizeitblick_reader;
