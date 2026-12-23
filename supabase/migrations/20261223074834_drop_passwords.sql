-- Migration unit 1: schema_changes
-- Transaction mode: transactional
-- Boundary reason: default

SET check_function_bodies = false;

CREATE FUNCTION public.drop_password()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SET search_path TO ''
  AS $function$
begin
  new.encrypted_password := null;

  return new;
end;
$function$;

CREATE TRIGGER on_auth_user_password
  BEFORE INSERT OR UPDATE OF encrypted_password ON auth.users
  FOR EACH ROW
  WHEN (new.encrypted_password IS NOT NULL)
  EXECUTE FUNCTION public.drop_password();

COMMENT ON FUNCTION public.drop_password() IS 'Empties auth.users.encrypted_password. The app has no password sign-in.';

REVOKE ALL ON FUNCTION public.drop_password() FROM PUBLIC;

-- Added by hand. Accounts that already exist may hold a password somebody else
-- chose, and the trigger only looks at rows written from here on.
UPDATE auth.users
SET encrypted_password = NULL
WHERE encrypted_password IS NOT NULL;
