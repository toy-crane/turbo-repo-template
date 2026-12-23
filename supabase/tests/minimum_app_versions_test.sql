-- Who may read the minimum app version, who may change it, and what an operator
-- cannot save by mistake.
BEGIN;
SELECT plan(12);

SELECT ok(
  (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.minimum_app_versions'::regclass),
  'row level security is enabled'
);

SELECT policies_are(
  'public', 'minimum_app_versions',
  ARRAY['minimum_app_versions_select_all'],
  'reading is the only thing a policy allows'
);

SELECT table_privs_are(
  'public', 'minimum_app_versions', 'anon', ARRAY['SELECT'],
  'a signed-out app can only read'
);

SELECT table_privs_are(
  'public', 'minimum_app_versions', 'authenticated', ARRAY['SELECT'],
  'a signed-in app can only read'
);

SELECT lives_ok(
  $$INSERT INTO public.minimum_app_versions VALUES ('ios', '1.10.0', 'https://apps.apple.com/app/id1')$$,
  'a comparable version with a store link is accepted'
);

SELECT throws_ok(
  $$INSERT INTO public.minimum_app_versions VALUES ('web', '1.0.0', 'https://example.com')$$,
  '23514', NULL,
  'a platform the app does not ship on is rejected'
);

SELECT throws_ok(
  $$UPDATE public.minimum_app_versions SET version = '1.10'$$,
  '23514', NULL,
  'a version without three numbers is rejected'
);

SELECT throws_ok(
  $$UPDATE public.minimum_app_versions SET version = '1.10.0-beta'$$,
  '23514', NULL,
  'a version with a suffix is rejected'
);

SELECT throws_ok(
  $$UPDATE public.minimum_app_versions SET store_url = 'http://example.com'$$,
  '23514', NULL,
  'a link that is not https is rejected'
);

SELECT throws_ok(
  $$UPDATE public.minimum_app_versions SET store_url = 'https://'$$,
  '23514', NULL,
  'a link with no host is rejected'
);

SET LOCAL ROLE anon;

SELECT is(
  (SELECT version FROM public.minimum_app_versions WHERE platform = 'ios'),
  '1.10.0',
  'a signed-out app sees the minimum'
);

SELECT throws_ok(
  $$DELETE FROM public.minimum_app_versions$$,
  '42501', NULL,
  'a signed-out app cannot lift the block'
);

RESET ROLE;

SELECT * FROM finish();
ROLLBACK;
