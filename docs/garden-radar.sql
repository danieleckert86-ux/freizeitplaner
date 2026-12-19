CREATE TABLE IF NOT EXISTS public.freizeitblick_garden_listings (
 source text NOT NULL CHECK (char_length(btrim(source)) BETWEEN 1 AND 120),
 source_listing_id text NOT NULL CHECK (char_length(btrim(source_listing_id)) BETWEEN 1 AND 300),
 title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 200),
 url text NOT NULL CHECK (url ~ '^https://[^/?#[:space:]@]+/[^[:space:]]+' AND char_length(url) <= 2000),
 location text NOT NULL CHECK (char_length(btrim(location)) BETWEEN 1 AND 180),
 offer_kind text NOT NULL CHECK (offer_kind IN ('rent','lease','sale','unknown')),
 area_m2 integer CHECK (area_m2 > 0),
 price_note text CHECK (char_length(btrim(price_note)) BETWEEN 1 AND 120),
 checked_at timestamptz NOT NULL,
 is_active boolean NOT NULL DEFAULT true,
 PRIMARY KEY (source, source_listing_id)
);
CREATE OR REPLACE VIEW public.freizeitblick_garden_feed AS
SELECT DISTINCT ON (url) source,title,url,location,offer_kind,area_m2,price_note,checked_at
FROM public.freizeitblick_garden_listings WHERE is_active
ORDER BY url,checked_at DESC,source,source_listing_id;
GRANT SELECT ON public.freizeitblick_garden_feed TO freizeitblick_reader;
-- Producers upsert on (source,source_listing_id); only public verified offers.
-- Mark inactive only when explicitly verified, never when the source is temporarily inaccessible.
