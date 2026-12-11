CREATE TABLE public.freizeitblick_jobs (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 job_key text NOT NULL UNIQUE CHECK(length(job_key) BETWEEN 1 AND 260),
 url text NOT NULL UNIQUE CHECK(length(url) BETWEEN 10 AND 2048 AND url ~ '^https://[^/@[:space:]]+(/|$)' AND url !~ '[[:space:]]'),
 title text NOT NULL CHECK(length(btrim(title)) BETWEEN 1 AND 240),
 employer text NOT NULL CHECK(length(btrim(employer)) BETWEEN 1 AND 160),
 location text NOT NULL CHECK(length(btrim(location)) BETWEEN 1 AND 160),
 first_published_at timestamptz NOT NULL DEFAULT now(),
 last_verified_at timestamptz NOT NULL DEFAULT now(),
 is_active boolean NOT NULL DEFAULT true
);
REVOKE ALL ON public.freizeitblick_jobs FROM PUBLIC, freizeitblick_reader;
CREATE VIEW public.freizeitblick_jobs_feed WITH (security_barrier=true) AS
 SELECT id::text AS id, title, employer, location, url, first_published_at
 FROM public.freizeitblick_jobs
 WHERE is_active AND last_verified_at >= now() - interval '21 days';
REVOKE ALL ON public.freizeitblick_jobs_feed FROM PUBLIC;
GRANT SELECT ON public.freizeitblick_jobs_feed TO freizeitblick_reader;
