CREATE VIEW public.freizeitblick_housing_rule_revision WITH (security_barrier=true) AS SELECT version,updated_at FROM public.playbook_config WHERE key='current';
REVOKE ALL ON public.freizeitblick_housing_rule_revision FROM PUBLIC, freizeitblick_reader;
GRANT SELECT ON public.freizeitblick_housing_rule_revision TO freizeitblick_reader;
