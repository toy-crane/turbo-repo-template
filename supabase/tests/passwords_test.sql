-- No account may hold a password: whoever registers an address first would keep
-- a way into the account after its owner signs in with a mailed code.
BEGIN;
SELECT plan(3);

INSERT INTO auth.users (id, email, encrypted_password)
VALUES ('11111111-1111-4111-8111-111111111111', 'password-a@example.test', 'hash');

SELECT is(
  (SELECT encrypted_password FROM auth.users WHERE id = '11111111-1111-4111-8111-111111111111'),
  NULL,
  'signing up with a password stores none'
);

UPDATE auth.users
SET encrypted_password = 'hash'
WHERE id = '11111111-1111-4111-8111-111111111111';

SELECT is(
  (SELECT encrypted_password FROM auth.users WHERE id = '11111111-1111-4111-8111-111111111111'),
  NULL,
  'setting a password later stores none'
);

SELECT function_privs_are(
  'public', 'drop_password', ARRAY[]::name[], 'anon', ARRAY[]::text[],
  'anon cannot execute drop_password'
);

SELECT * FROM finish();
ROLLBACK;
