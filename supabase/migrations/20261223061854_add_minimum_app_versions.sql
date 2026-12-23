-- Migration unit 1: schema_changes
-- Transaction mode: transactional
-- Boundary reason: default

CREATE TABLE public.minimum_app_versions (
  platform  text NOT NULL,
  version   text NOT NULL,
  store_url text NOT NULL
);

COMMENT ON TABLE public.minimum_app_versions IS 'Oldest app version that may still run. Delete a platform''s row to lift its block.';

COMMENT ON COLUMN public.minimum_app_versions.version IS 'Installed versions below this see only the update screen. Three numbers, such as 1.4.0.';

COMMENT ON COLUMN public.minimum_app_versions.store_url IS 'Where the update button leads. Must be reachable before the row is saved.';

ALTER TABLE public.minimum_app_versions
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.minimum_app_versions
  ADD CONSTRAINT minimum_app_versions_pkey PRIMARY KEY (platform);

ALTER TABLE public.minimum_app_versions
  ADD CONSTRAINT minimum_app_versions_platform_known CHECK (platform = ANY (ARRAY['ios'::text, 'android'::text]));

ALTER TABLE public.minimum_app_versions
  ADD CONSTRAINT minimum_app_versions_store_url_usable CHECK (store_url ~ '^https://[^\s/]+'::text);

ALTER TABLE public.minimum_app_versions
  ADD CONSTRAINT minimum_app_versions_version_usable CHECK (version ~ '^[0-9]{1,6}\.[0-9]{1,6}\.[0-9]{1,6}$'::text);

REVOKE ALL ON public.minimum_app_versions FROM anon, authenticated, service_role;

GRANT SELECT ON public.minimum_app_versions TO anon;

GRANT SELECT ON public.minimum_app_versions TO authenticated;

GRANT ALL ON public.minimum_app_versions TO service_role;

CREATE POLICY minimum_app_versions_select_all ON public.minimum_app_versions
  FOR SELECT
  TO anon, authenticated
  USING (true);
