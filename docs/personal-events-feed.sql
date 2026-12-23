-- Only public, confirmed event facts. No profiles, preferences or personal notes.
CREATE TABLE public.freizeitblick_events (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 event_key text NOT NULL UNIQUE CHECK(length(event_key) BETWEEN 1 AND 500),
 title text NOT NULL CHECK(length(btrim(title)) BETWEEN 1 AND 240),
 category text NOT NULL CHECK(category IN ('concerts','spoken','cityfest','flea','outdoor','kayak','architecture','creative','garden','democracy','other')),
 event_date date NOT NULL,
 end_date date CHECK(end_date >= event_date),
 start_time text CHECK(start_time IS NULL OR start_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
 location text NOT NULL CHECK(length(btrim(location)) BETWEEN 1 AND 240),
 description text NOT NULL CHECK(length(btrim(description)) BETWEEN 1 AND 900),
 price text CHECK(price IS NULL OR length(price) <= 160),
 url text NOT NULL CHECK(length(url) BETWEEN 10 AND 2048 AND url ~ '^https://[^/@[:space:]]+(/|$)' AND url !~ '[[:space:]]'),
 availability text NOT NULL DEFAULT 'announced' CHECK(availability IN ('announced','available','free')),
 first_published_at timestamptz NOT NULL DEFAULT now(),
 last_verified_at timestamptz NOT NULL DEFAULT now(),
 is_active boolean NOT NULL DEFAULT true
);
REVOKE ALL ON public.freizeitblick_events FROM PUBLIC, freizeitblick_reader;
CREATE VIEW public.freizeitblick_events_feed WITH (security_barrier=true) AS
 SELECT id::text AS id, title, category, event_date::text AS event_date, end_date::text AS end_date,
        start_time, location, description, price, url, availability, last_verified_at
 FROM public.freizeitblick_events
 WHERE is_active AND COALESCE(end_date,event_date) >= (now() AT TIME ZONE 'Europe/Berlin')::date;
REVOKE ALL ON public.freizeitblick_events_feed FROM PUBLIC;
GRANT SELECT ON public.freizeitblick_events_feed TO freizeitblick_reader;
