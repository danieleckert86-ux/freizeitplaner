-- Daily editions contain public article facts only; private notes and interests stay outside the feed.
CREATE TABLE public.freizeitblick_news_digest (
 edition_date date PRIMARY KEY,
 published_at timestamptz NOT NULL DEFAULT now(),
 status text NOT NULL DEFAULT 'complete' CHECK(status IN ('complete','partial')),
 important jsonb NOT NULL CHECK(jsonb_typeof(important)='array' AND jsonb_array_length(important)<=4),
 local jsonb NOT NULL CHECK(jsonb_typeof(local)='array' AND jsonb_array_length(local)<=3),
 interests jsonb NOT NULL CHECK(jsonb_typeof(interests)='array' AND jsonb_array_length(interests)<=3)
);
REVOKE ALL ON public.freizeitblick_news_digest FROM PUBLIC, freizeitblick_reader;
CREATE VIEW public.freizeitblick_news_feed WITH (security_barrier=true) AS
 SELECT edition_date::text AS edition_date,published_at,status,important,local,interests
 FROM public.freizeitblick_news_digest
 WHERE edition_date <= (now() AT TIME ZONE 'Europe/Berlin')::date
 ORDER BY edition_date DESC LIMIT 1;
REVOKE ALL ON public.freizeitblick_news_feed FROM PUBLIC;
GRANT SELECT ON public.freizeitblick_news_feed TO freizeitblick_reader;
