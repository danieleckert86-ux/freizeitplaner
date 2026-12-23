CREATE TABLE public.freizeitblick_leisure_digest (
 edition_date date PRIMARY KEY,
 published_at timestamptz NOT NULL DEFAULT now(),
 status text NOT NULL DEFAULT 'complete' CHECK(status IN ('complete','partial')),
 today_ideas jsonb NOT NULL CHECK(jsonb_typeof(today_ideas)='array' AND jsonb_array_length(today_ideas)<=2),
 weekend_ideas jsonb NOT NULL CHECK(jsonb_typeof(weekend_ideas)='array' AND jsonb_array_length(weekend_ideas)<=2)
);
REVOKE ALL ON public.freizeitblick_leisure_digest FROM PUBLIC, freizeitblick_reader;
CREATE VIEW public.freizeitblick_leisure_feed WITH (security_barrier=true) AS
 SELECT edition_date::text AS edition_date,published_at,status,today_ideas,weekend_ideas
 FROM public.freizeitblick_leisure_digest
 WHERE edition_date BETWEEN (now() AT TIME ZONE 'Europe/Berlin')::date-7 AND (now() AT TIME ZONE 'Europe/Berlin')::date+1
 ORDER BY edition_date DESC LIMIT 1;
REVOKE ALL ON public.freizeitblick_leisure_feed FROM PUBLIC;
GRANT SELECT ON public.freizeitblick_leisure_feed TO freizeitblick_reader;
