---
name: verify
description: "Check a change to the API by running the Worker locally, sending it real requests with a real sign-in, and trying to break it. Use before shipping any change to what apps/api does, but not for docs, tests or types alone."
---

테스트는 인증이나 모델, Worker 밖의 네트워크를 바꿔 끼운다. 여기서는 실제 Worker에 실제 로그인으로
받은 토큰을 보낸다. 모든 명령은 `apps/api`에서 실행하고, 로컬 Supabase가 켜져 있어야 한다
(`bun run db:start`).

## 실행

`.env.local`이 없으면 `.env.example`을 복사한다. 고정 답변만 쓸 때 `OPENAI_API_KEY`, Sentry와 PostHog
값은 형식만 맞는 가짜 값이면 된다. 코드를 읽는 `auth:otp`는 `apps/mobile/.env.local`도 필요하다.

```bash
eval "$(bunx supabase status -o env --workdir ../.. 2>/dev/null | grep -E '^(API_URL|PUBLISHABLE_KEY)=')"
SUPABASE_URL=$API_URL SUPABASE_PUBLISHABLE_KEY=$PUBLISHABLE_KEY \
SUPABASE_JWKS_URL=$API_URL/auth/v1/.well-known/jwks.json \
  bunx cf dev --mode fixed-ai --port <빈 포트> > <로그 파일> 2>&1 &
```

Vite는 한 폴더에서 API를 하나만 띄운다. `Found another Vite dev process`가 나오면 이미 켜 둔
`bun run dev` 세션의 API를 쓴다. 포트는 `bun run dev:status`에, 로그는 세션 시작 때 알려 준 폴더의
`api.log`에 있다.

`--mode fixed-ai`는 모델만 정해진 답변으로 바꾼다. `src/index.ts`나 `src/shared/`를 바꿨으면 이 옵션
없이도 실행해 배포하는 진입점을 확인한다. 실제 답변에는 `OPENAI_API_KEY`가 필요하다.

토큰은 앱과 같은 이메일 코드로 받는다. 관리자 API나 직접 만든 JWT를 쓰지 않는다. 위에서 읽은 주소와
키를 쓰므로 같은 셸에서 실행한다.

```bash
EMAIL="verify-$(date +%s)@example.test"
curl -s "$API_URL/auth/v1/otp" -H "apikey: $PUBLISHABLE_KEY" --json "{\"email\":\"$EMAIL\"}"
CODE=$(bun run --silent --cwd ../.. auth:otp -- --email "$EMAIL")
curl -s "$API_URL/auth/v1/verify" -H "apikey: $PUBLISHABLE_KEY" \
  --json "{\"type\":\"email\",\"email\":\"$EMAIL\",\"token\":\"$CODE\"}" | jq -r .access_token > <토큰 파일>
curl -sN -w '\n%{http_code}\n' http://127.0.0.1:<포트>/ai/chat \
  -H "Authorization: Bearer $(cat <토큰 파일>)" \
  --json '{"messages":[{"id":"1","role":"user","parts":[{"type":"text","text":"안녕"}]}]}'
```

## 깨뜨리기

바꾼 경로에 정상 요청을 보낸 다음 아래를 해 본다. 새 경로에는 그 경로의 경계를 더한다.

| 요청 | 기대 |
| --- | --- |
| 토큰 없음, 틀린 토큰 | 401. 본문이 잘못돼도 401이 먼저다 |
| 로그아웃한 뒤의 토큰(`POST $API_URL/auth/v1/logout`) | 401 |
| 깨진 JSON, 빈 `messages`, `system` 메시지 | 400 |
| 질문이 정확히 `fail` | 200 스트림 안에 `error`가 오고 원래 오류 문구는 보이지 않는다 |
| 정상 질문에 `-w '%{time_starttransfer} %{time_total}'` | 첫 조각이 끝보다 훨씬 먼저 온다. 같으면 답변을 모았다가 보내는 것이다 |
| 알아보기 쉬운 문장을 보내고 답변 도중 끊기(`curl --max-time 0.6`) | 로그에 `Request aborted on`이 남고 그 문장은 없다 |

## 보고

- 보낸 요청, 상태 코드와 로그에서 본 것을 PR에 적는다. 확인하지 못한 것도 적는다. 토큰은 적지 않는다.
- 새로 찾은 문제는 `src/app.test.ts`나 `worker-tests`에 테스트로 남긴다.
- 켠 서버를 끄고 토큰 파일을 지운다.
