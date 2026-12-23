-- Preserve all existing public columns and grants; append the first time a
-- confirmed event entered Alltagsblick for a truthful "Heute neu" count.
CREATE OR REPLACE VIEW public.freizeitblick_events_feed WITH (security_barrier=true) AS
 SELECT id::text AS id, title, category, event_date::text AS event_date, end_date::text AS end_date,
        start_time, location, description, price, url, availability, last_verified_at, image_url, image_credit, first_published_at
 FROM public.freizeitblick_events
 WHERE is_active AND COALESCE(end_date,event_date) >= (now() AT TIME ZONE 'Europe/Berlin')::date;
