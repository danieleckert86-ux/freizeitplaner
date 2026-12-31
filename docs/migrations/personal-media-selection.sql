-- Additive migration: the previous recommendation feed remains unchanged for existing callers.
CREATE TABLE IF NOT EXISTS public.freizeitblick_media_selection (
 kind text NOT NULL CHECK(kind IN ('cinema','streaming')),
 media_id text NOT NULL,
 position smallint NOT NULL CHECK(position BETWEEN 1 AND 40),
 provider text,
 media_type text NOT NULL CHECK(media_type IN ('movie','series')),
 title text NOT NULL CHECK(length(btrim(title)) BETWEEN 1 AND 240),
 year integer NOT NULL CHECK(year BETWEEN 2006 AND 2100),
 play_date date,
 imdb_rating numeric(3,1) NOT NULL CHECK(imdb_rating BETWEEN 7.3 AND 10),
 imdb_url text NOT NULL CHECK(imdb_url ~ '^https://www[.]imdb[.]com/title/tt[0-9]+/?$'),
 reason text NOT NULL CHECK(length(btrim(reason)) BETWEEN 1 AND 500),
 caveat text CHECK(caveat IS NULL OR length(btrim(caveat)) BETWEEN 1 AND 300),
 description_url text NOT NULL CHECK(description_url ~ '^https://[^/@[:space:]]+(/|$)' AND length(description_url) BETWEEN 10 AND 2048),
 review_url text NOT NULL CHECK(review_url ~ '^https://[^/@[:space:]]+(/|$)' AND length(review_url) BETWEEN 10 AND 2048 AND review_url<>description_url),
 review_label text NOT NULL CHECK(length(btrim(review_label)) BETWEEN 1 AND 100),
 mood text NOT NULL CHECK(mood IN ('warmherzig','humorvoll','spannend','nachdenklich','inspirierend')),
 new_since date,
 checked_at timestamptz NOT NULL DEFAULT now(),
 valid_until date NOT NULL CHECK(valid_until >= (checked_at AT TIME ZONE 'Europe/Berlin')::date AND valid_until <= (checked_at AT TIME ZONE 'Europe/Berlin')::date+14),
 is_active boolean NOT NULL DEFAULT true,
 PRIMARY KEY(kind,media_id),
 CHECK((kind='cinema' AND media_id ~ '^[0-9]{1,14}$' AND provider IS NULL AND media_type='movie' AND play_date IS NOT NULL AND imdb_rating>=7.8 AND new_since IS NULL) OR
       (kind='streaming' AND provider IN ('netflix','disney','prime') AND play_date IS NULL AND ((media_type='movie' AND media_id ~ '^tm[0-9]{1,12}$') OR (media_type='series' AND media_id ~ '^ts[0-9]{1,12}$'))))
);
REVOKE ALL ON public.freizeitblick_media_selection FROM PUBLIC, freizeitblick_reader;
CREATE OR REPLACE VIEW public.freizeitblick_media_selection_feed WITH (security_barrier=true) AS
 SELECT kind,position,media_id,provider,media_type,title,year,play_date::text AS play_date,imdb_rating::text AS imdb_rating,imdb_url,reason,caveat,description_url,review_url,review_label,mood,new_since::text AS new_since,checked_at,valid_until::text AS valid_until
 FROM public.freizeitblick_media_selection
 WHERE is_active AND checked_at <= now() + interval '5 minutes'
  AND valid_until >= (now() AT TIME ZONE 'Europe/Berlin')::date
  AND (kind='streaming' OR play_date BETWEEN (now() AT TIME ZONE 'Europe/Berlin')::date AND (now() AT TIME ZONE 'Europe/Berlin')::date+6);
REVOKE ALL ON public.freizeitblick_media_selection_feed FROM PUBLIC;
GRANT SELECT ON public.freizeitblick_media_selection_feed TO freizeitblick_reader;

CREATE TABLE IF NOT EXISTS public.freizeitblick_media_feedback (
 imdb_id text PRIMARY KEY CHECK(imdb_id ~ '^tt[0-9]{1,16}$'),
 title text NOT NULL CHECK(length(btrim(title)) BETWEEN 1 AND 240),
 year integer NOT NULL CHECK(year BETWEEN 2006 AND 2100),
 media_type text NOT NULL CHECK(media_type IN ('movie','series')),
 rating text CHECK(rating IS NULL OR rating IN ('great','good','not_for_me')),
 watched boolean NOT NULL DEFAULT true,
 updated_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON public.freizeitblick_media_feedback FROM PUBLIC;
GRANT SELECT, INSERT, UPDATE ON public.freizeitblick_media_feedback TO freizeitblick_reader;
