CREATE TABLE public.freizeitblick_job_source_names (name text PRIMARY KEY CHECK (char_length(name) BETWEEN 1 AND 160 AND name=btrim(name) AND name !~ '[[:cntrl:]]' AND name NOT LIKE '%://%'));

REVOKE ALL ON public.freizeitblick_job_source_names FROM PUBLIC, freizeitblick_reader;

CREATE VIEW public.freizeitblick_job_sources AS SELECT name FROM public.freizeitblick_job_source_names;

REVOKE ALL ON public.freizeitblick_job_sources FROM PUBLIC, freizeitblick_reader;

GRANT SELECT ON public.freizeitblick_job_sources TO freizeitblick_reader;

CREATE FUNCTION public.freizeitblick_sync_job_sources(p_names text[]) RETURNS integer LANGUAGE plpgsql SET search_path TO 'pg_catalog' AS $$
DECLARE n integer;
BEGIN
  n := cardinality(p_names);
  IF n IS NULL OR n < 1 OR n > 250
      OR EXISTS(SELECT 1 FROM unnest(p_names) AS t(name) WHERE name IS NULL OR char_length(name) NOT BETWEEN 1 AND 160 OR name<>btrim(name) OR name ~ '[[:cntrl:]]' OR name LIKE '%://%')
      OR n <> (SELECT count(DISTINCT lower(name)) FROM unnest(p_names) AS t(name)) THEN
    RAISE EXCEPTION 'Invalid job source name list';
  END IF;
  LOCK TABLE public.freizeitblick_job_source_names IN SHARE ROW EXCLUSIVE MODE;
  INSERT INTO public.freizeitblick_job_source_names(name) SELECT unnest(p_names) ON CONFLICT DO NOTHING;
  DELETE FROM public.freizeitblick_job_source_names WHERE NOT (name = ANY(p_names));
  RETURN n;
END
$$;

REVOKE ALL ON FUNCTION public.freizeitblick_sync_job_sources(text[]) FROM PUBLIC, freizeitblick_reader;

CREATE VIEW public.freizeitblick_housing_sources WITH (security_barrier=true) AS
 WITH latest AS (
   SELECT id,started_at,finished_at,expected_source_ids
   FROM public.search_runs
   WHERE cardinality(expected_source_ids)>0
   ORDER BY started_at DESC NULLS LAST,id DESC LIMIT 1
 )
 SELECT s.name,
        CASE
         WHEN c.result='checked' THEN 'checked'
         WHEN c.result='partial' THEN 'partial'
         WHEN c.result='blocked' THEN 'blocked'
         WHEN c.result='failed' THEN 'failed'
         WHEN c.result IS NOT NULL THEN 'partial'
         WHEN EXISTS (SELECT 1 FROM public.wohnradar_portal_pages p
                      WHERE p.run_id=r.id AND p.source_id=s.id AND p.page_no>0
                        AND p.result IN ('next','checked','partial')) THEN
             CASE WHEN r.finished_at IS NULL THEN 'in_progress' ELSE 'partial' END
         WHEN s.id=ANY(r.expected_source_ids) OR r.id IS NULL THEN 'not_checked'
         ELSE 'not_scheduled'
        END::text AS status,
        c.checked_at AS checked_at,
        r.started_at AS run_started_at,
        r.finished_at AS run_finished_at
 FROM public.sources s
 LEFT JOIN latest r ON true
 LEFT JOIN LATERAL (
     SELECT c.result,c.checked_at FROM public.source_checks c
     WHERE c.run_id=r.id AND c.source_id=s.id
     ORDER BY c.checked_at DESC NULLS LAST LIMIT 1
 ) c ON true;

REVOKE ALL ON public.freizeitblick_housing_sources FROM PUBLIC, freizeitblick_reader;

GRANT SELECT ON public.freizeitblick_housing_sources TO freizeitblick_reader;
