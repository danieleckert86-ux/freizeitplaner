-- Expand only the existing provider constraint; do not change any rows or grants.
BEGIN;
ALTER TABLE public.freizeitblick_media_picks
 DROP CONSTRAINT freizeitblick_media_picks_check2,
 ADD CONSTRAINT freizeitblick_media_picks_check2 CHECK(
  (kind='cinema' AND media_id ~ '^[0-9]{1,14}$' AND provider IS NULL AND media_type='movie' AND play_date IS NOT NULL)
  OR (kind='streaming' AND media_id ~ '^t[ms][0-9]{1,12}$' AND provider IN ('netflix','disney','prime') AND play_date IS NULL)
 );
COMMIT;
