-- 화면 검증에 쓰는 시드 계정. `bun run db:reset`과 `bun run dev:goto`, `bun run e2e`가 넣는다.
--
-- 계정 하나가 검증할 상태 하나를 대표한다. 새 앱은 여기에 자기 상태를 더한다.
--
--   new      프로필이 없다. 로그인하면 닉네임 화면이 열린다.
--   member   온보딩을 마쳤다. 특별한 상태가 필요 없을 때 쓴다.
--   locked   아이디를 방금 바꿔서 30일 동안 다시 바꿀 수 없다.
--   leaving  온보딩을 마쳤다. 계정 삭제를 확인할 때만 쓴다. 지워져도 다시 만든다.
--
-- 로그인은 실제 이메일 코드 화면으로 한다. 여기서는 `auth.users`만 넣고 프로필은 트리거가
-- 만든다. 세션이나 토큰은 만들지 않는다. 주소는 `<계정>@seed.test`다.
--
-- 다시 실행하면 검증하며 바뀐 값을 위 상태로 되돌린다. 계정은 지우지 않으므로 앱의 로그인은
-- 유지된다. UUID는 적지 않는다.

insert into auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at,
  confirmation_token,
  recovery_token,
  email_change_token_new,
  email_change
)
select
  '00000000-0000-0000-0000-000000000000',
  gen_random_uuid(),
  'authenticated',
  'authenticated',
  seed.email,
  now(),
  '{"provider": "email", "providers": ["email"]}'::jsonb,
  '{}'::jsonb,
  now(),
  now(),
  '',
  '',
  '',
  ''
from (
  values
    ('new@seed.test'),
    ('member@seed.test'),
    ('locked@seed.test'),
    ('leaving@seed.test')
) as seed (email)
where not exists (
  select 1 from auth.users existing where existing.email = seed.email
);

do $seed$
declare
  seed_ids uuid[] := array(
    select id from auth.users
    where email in (
      'new@seed.test', 'member@seed.test', 'locked@seed.test', 'leaving@seed.test'
    )
  );
begin
  -- 같은 주소로 코드를 다시 받으려면 원래 60초를 기다려야 한다. 마지막으로 보낸 시각을
  -- 비워 기다리지 않게 한다. 제한 자체는 앱이 안내하는 값이라 바꾸지 않는다.
  update auth.users
  set recovery_sent_at = null, confirmation_sent_at = null
  where id = any (seed_ids);

  -- 아이디를 비우면 트리거가 잠금과 이전 아이디 보호를 남긴다. 잠금을 풀고, 비우고, 그때 남은
  -- 기록을 지우는 순서로 처음 상태를 만든다.
  update public.profiles
  set username_locked_until = null
  where id = any (seed_ids);

  update public.profiles
  set display_name = null,
      username = null,
      avatar_url = null,
      avatar_path = null,
      avatar_chosen_by_user = false,
      account_deletion_started_at = null
  where id = any (seed_ids);

  update public.profiles
  set username_locked_until = null, username_changed_at = null
  where id = any (seed_ids);

  delete from public.retired_usernames
  where retired_by = any (seed_ids);

  update public.profiles
  set display_name = seed.display_name, username = seed.username
  from (
    values
      ('member@seed.test', '시드 회원', 'seed_member'),
      ('locked@seed.test', '시드 잠금', 'seed_before'),
      ('leaving@seed.test', '시드 탈퇴', 'seed_leaving')
  ) as seed (email, display_name, username)
  join auth.users account on account.email = seed.email
  where public.profiles.id = account.id;

  -- 실제로 아이디를 한 번 바꿔서, 잠금 시각을 앱이 쓰는 트리거가 정하게 한다.
  update public.profiles
  set username = 'seed_locked'
  from auth.users account
  where account.email = 'locked@seed.test'
    and public.profiles.id = account.id;
end;
$seed$;
