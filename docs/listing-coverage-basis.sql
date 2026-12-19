-- Additive provenance for per-source listing-count cohorts; historic rows remain NULL.
ALTER TABLE public.freizeitblick_listing_coverage
  ADD COLUMN IF NOT EXISTS coverage_basis text
  CONSTRAINT freizeitblick_listing_coverage_basis_check
  CHECK (coverage_basis IS NULL OR coverage_basis = 'portal_catalog'
       OR (area = 'housing' AND coverage_basis = 'email_alerts'));

COMMENT ON COLUMN public.freizeitblick_listing_coverage.coverage_basis IS
  'Counted cohort: portal_catalog or email_alerts. Email-alert counts are unique listings in received alerts, not whole portal inventory. NULL preserves legacy or unknown provenance.';
