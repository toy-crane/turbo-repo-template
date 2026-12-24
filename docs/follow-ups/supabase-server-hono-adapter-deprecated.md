# AI API가 없어질 `@supabase/server` Hono 어댑터에 묶여 있다

**Symptom**: `@supabase/server`를 어댑터가 빠진 버전으로 올리면 `apps/api`가
`@supabase/server/adapters/hono`를 찾지 못한다. 그때까지는 이 패키지의 인증 수정도 어댑터가 남은
버전 안에서만 받을 수 있다.

**Observed evidence**: 2026-12-24에 갱신한 `supabase-server` 스킬과 패키지 README가 어댑터를
폐기했고 2026년 12월 1일에 없앤다고 적었다. 새 코드는 `@supabase/middleware` 연결 파일을 쓰라고
안내한다. `apps/api`는 `@supabase/server` 1.4.1에 고정돼 있어 지금은 정상 동작한다. npm의 최신
버전 1.10.0에도 `./adapters/hono`가 아직 남아 있다. 어댑터를 쓰는 곳은
`apps/api/src/features/ai-chat/route.ts`와 `apps/api/src/app.test.ts`다.
[AI 서버 경계](../decisions/ai-server-boundary.md)도 이 어댑터를 쓰기로 정하고 있어 스킬의 안내와
다르다.

**Suspected cause**: Supabase가 프레임워크별 어댑터를 접고 `@supabase/middleware`로 합쳤다.
README에서 확인한 사실이다.

**What was tried**: 아무것도 바꾸지 않았다. 토큰을 확인하는 코드라 `SECURITY.md`에 따라 사람이
병합하는 변경이고, 스킬 갱신과 따로 봐야 한다.

**Proposed next step**: `@supabase/server`를 1.6.0 이상으로 올리고 어댑터를 공식 연결 파일의
`toHono([withRequiredClaims(), withSupabaseClient()])`로 바꾼다. `withClaims()`는 로그인하지 않은
요청도 통과시키므로 쓰지 않는다. 같은 PR에서 AI 서버 경계 결정을 고친다. 토큰이 없는 요청과 잘못된
토큰이 401을 받는지, 관리자 클라이언트가 만들어지지 않아 secret key 자리표시자를 지울 수 있는지
확인한다.
