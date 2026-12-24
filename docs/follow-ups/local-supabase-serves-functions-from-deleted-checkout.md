# 로컬 Supabase를 켠 폴더를 지우면 계정 삭제가 실패한다

**Symptom**: 앱에서 계정을 삭제하면 `계정 삭제를 끝내지 못했습니다. 다시 시도해 주세요.`가 나온다. `delete-account` 여정이 두 플랫폼에서 모두 실패하고 다른 여정은 통과한다. 로그인과 채팅은 정상이다.

**Observed evidence**: 2026-12-24 macOS에서 확인했다. 로컬 스택은 전날 다른 세션의 폴더에서 켰고, 그 폴더는 지워졌다. `docker inspect supabase_edge_runtime_turbo-repo-template`의 mount가 지워진 폴더의 `supabase/functions`를 가리켰고, 컨테이너 안에서 그 폴더는 비어 있었다. 함수 로그에는 `worker boot error: failed to bootstrap runtime: failed to determine entrypoint`가 남았다.

**Suspected cause**: `supabase start`는 실행한 폴더의 `supabase/functions`를 컨테이너에 연결한다. 로컬 스택은 모든 worktree가 함께 쓰므로, 스택을 켠 폴더를 지우면 나머지 폴더에서도 함수가 실행되지 않는다. 같은 이유로 다른 폴더에서 고친 함수도 실행 중인 스택에는 반영되지 않는다.

**What was tried**: 다른 세션이 켠 스택이라 다시 켜지 않았다. 남아 있는 폴더에서 `bun run db:stop && bun run db:start`를 실행하면 그 폴더의 함수를 다시 연결할 것으로 보지만 확인하지 않았다.

**Proposed next step**: 스택을 쓰는 다른 세션이 없을 때 위 명령으로 다시 켜고 `bun run e2e ios android delete-account`가 통과하는지 확인한다. 확인되면 `bun run e2e`와 `bun run dev:goto`가 시작할 때 함수 폴더가 남아 있는지 보고, 없으면 다시 켜는 명령을 알려 주게 한다.
