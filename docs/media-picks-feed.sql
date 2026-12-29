CREATE TABLE public.freizeitblick_media_picks (
 kind text NOT NULL CHECK(kind IN ('cinema','streaming')),
 position smallint NOT NULL CHECK(position BETWEEN 1 AND 3),
 media_id text NOT NULL,
 provider text,
 media_type text NOT NULL CHECK(media_type IN ('movie','series')),
 title text NOT NULL CHECK(length(btrim(title)) BETWEEN 1 AND 240),
 year integer NOT NULL CHECK(year BETWEEN 2006 AND 2100),
 play_date date,
 imdb_rating numeric(3,1) NOT NULL CHECK(imdb_rating BETWEEN 7.8 AND 10),
 imdb_url text NOT NULL CHECK(imdb_url ~ '^https://www[.]imdb[.]com/title/tt[0-9]+/?$'),
 reason text NOT NULL CHECK(length(btrim(reason)) BETWEEN 1 AND 500),
 caveat text CHECK(caveat IS NULL OR length(btrim(caveat)) BETWEEN 1 AND 300),
 description_url text NOT NULL CHECK(length(description_url) BETWEEN 10 AND 2048 AND description_url ~ '^https://[^/@[:space:]]+(/|$)' AND description_url !~ '[[:space:]]'),
 review_url text NOT NULL CHECK(length(review_url) BETWEEN 10 AND 2048 AND review_url ~ '^https://[^/@[:space:]]+(/|$)' AND review_url !~ '[[:space:]]' AND review_url<>description_url),
 review_label text NOT NULL CHECK(length(btrim(review_label)) BETWEEN 1 AND 100),
 checked_at timestamptz NOT NULL DEFAULT now(),
 valid_until date NOT NULL CHECK(valid_until >= (checked_at AT TIME ZONE 'Europe/Berlin')::date AND valid_until <= (checked_at AT TIME ZONE 'Europe/Berlin')::date+14),
 is_active boolean NOT NULL DEFAULT true,
 PRIMARY KEY(kind,position),
 CHECK((kind='cinema' AND media_id ~ '^[0-9]{1,14}$' AND provider IS NULL AND media_type='movie' AND play_date IS NOT NULL) OR
       (kind='streaming' AND media_id ~ '^t[ms][0-9]{1,12}$' AND provider IN ('netflix','disney','prime') AND play_date IS NULL))
);
REVOKE ALL ON public.freizeitblick_media_picks FROM PUBLIC, freizeitblick_reader;
CREATE VIEW public.freizeitblick_media_picks_feed WITH (security_barrier=true) AS
 SELECT kind,position,media_id,provider,media_type,title,year,play_date::text AS play_date,imdb_rating::text AS imdb_rating,imdb_url,reason,caveat,description_url,review_url,review_label,checked_at,valid_until::text AS valid_until
 FROM public.freizeitblick_media_picks
 WHERE is_active AND checked_at <= now() + interval '5 minutes'
  AND valid_until >= (now() AT TIME ZONE 'Europe/Berlin')::date
  AND (kind='streaming' OR play_date BETWEEN (now() AT TIME ZONE 'Europe/Berlin')::date AND (now() AT TIME ZONE 'Europe/Berlin')::date+6);
REVOKE ALL ON public.freizeitblick_media_picks_feed FROM PUBLIC;
GRANT SELECT ON public.freizeitblick_media_picks_feed TO freizeitblick_reader;
