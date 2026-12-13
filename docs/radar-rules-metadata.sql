CREATE OR REPLACE VIEW public.freizeitblick_housing_rule_revision WITH (security_barrier=true) AS
SELECT version, updated_at,
  replace(substring(split_part(instructions,'- **Häuser:** Kaufpreis maximal ',2) from '^([0-9][0-9.]*[0-9]) '),'.','')::numeric AS house_max_eur,
  replace(substring(split_part(instructions,'- **Wohnungen:** Kaufpreis maximal ',2) from '^([0-9][0-9.]*[0-9]) '),'.','')::numeric AS apartment_max_eur
FROM public.playbook_config
WHERE key='current';
REVOKE ALL ON public.freizeitblick_housing_rule_revision FROM PUBLIC, freizeitblick_reader;
GRANT SELECT ON public.freizeitblick_housing_rule_revision TO freizeitblick_reader;
