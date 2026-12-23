ALTER TABLE public.freizeitblick_events
 ADD COLUMN image_url text CHECK(image_url IS NULL OR (length(image_url) BETWEEN 10 AND 2048 AND image_url ~ '^https://[^/@[:space:]]+(/|$)' AND image_url !~ '[[:space:]]')),
 ADD COLUMN image_credit text CHECK(image_credit IS NULL OR length(image_credit) <= 180);
CREATE OR REPLACE VIEW public.freizeitblick_events_feed WITH (security_barrier=true) AS
 SELECT id::text AS id, title, category, event_date::text AS event_date, end_date::text AS end_date,
        start_time, location, description, price, url, availability, last_verified_at, image_url, image_credit
 FROM public.freizeitblick_events
 WHERE is_active AND COALESCE(end_date,event_date) >= (now() AT TIME ZONE 'Europe/Berlin')::date;
