---
name: connect-services
description: Connect a new app made from this template to its own Sentry, PostHog, OneSignal, and OpenAI. Finds which connection values are missing, creates the vendor projects after one confirmation, fills the .env.local files, and proves each connection with data that actually arrives. Use when the user asks to connect, set up, resume, or check these services, or when the app or server stops because one of their values is missing. Do not use for Google or Apple login, remote Supabase, email delivery, deployment, push keys, or a key for any other service.
---

# Connect Services

이름을 정한 새 앱을 Sentry, PostHog, OneSignal, OpenAI에 연결한다. 값을 넣은 것과 연결된 것을
구분한다. 서비스에 기록이 실제로 도착했을 때만 연결됐다고 말한다.

SDK와 코드는 템플릿에 이미 있다. 서비스가 안내하는 설치 마법사를 실행하거나 패키지를 더하지
않는다.

## 현재 상태 확인

1. 다음 결정 계약을 읽는다.
   - `docs/decisions/service-connection-workflow.md`
   - `docs/decisions/observability.md`
   - `docs/decisions/push-notifications.md`
   - `docs/decisions/mobile-environment-configuration.md`
2. `scripts/setup/identity.ts`의 `IDENTITY_FIELDS`가 가리키는 값이 템플릿 기본값인지 본다.
   기본값이 남아 있으면 멈추고 `initialize-app`이나 `bun run setup`을 먼저 하라고 알린다.
   서비스에 만들 프로젝트 이름이 여기서 나온다.
3. `apps/mobile/.env.local`과 `apps/api/.env.local`이 없으면 옆의 `.env.example`을 복사한다.
   파일이 있는데 `.env.example`의 이름이 빠져 있으면 `add`로 빈 줄을 더한다.
4. 이름마다 값이 있는지 확인한다. 명령은 `set`이나 `empty`만 출력한다.

   ```bash
   node .agents/skills/add-env-key/scripts/env-key.mjs check apps/api/.env.local OPENAI_API_KEY
   ```

`apps/api/.env.local`에는 비밀 값이 있다. 파일 전체를 열거나 출력하지 않는다. 공개 값을 봐야 하면
그 이름의 줄만 읽는다.

값이 이미 있는 서비스는 새로 만들지 않고 [도착 확인](#도착-확인)만 한다. 파일에 진행 상태를 따로
저장하지 않는다.

## 만들 것을 한 번 확인받기

이미 있는 것을 먼저 조회한 다음 만들 것을 정한다.

| 서비스 | 만들 것 | 이름 |
| --- | --- | --- |
| Sentry | 앱용 프로젝트(`react-native`)와 서버용 프로젝트(`node-cloudflare-workers`) | `<slug>`, `<slug>-api` |
| PostHog | 프로젝트 하나. 앱과 서버가 함께 쓴다. | 앱 표시 이름 |
| OneSignal | 앱 하나 | 앱 표시 이름 |
| OpenAI | API 키 하나. 발급은 사용자가 한다. | `<slug>` |

- 조직이 하나면 그 조직을 쓴다. 둘 이상이면 어느 조직에 만들지 확인 목록에서 함께 묻는다.
- 같은 이름의 프로젝트가 이미 있으면 이 앱의 것인지 묻는다. 묻지 않고 다시 쓰거나 하나 더 만들지
  않는다.
- 커넥터가 기본으로 고른 프로젝트는 다른 앱의 것일 수 있다. 그 값을 가져다 쓰지 않는다.
- PostHog 무료 요금제는 조직 하나에 프로젝트 하나만 만들 수 있다. 자리가 없으면 만들기 전에
  알리고 요금제 변경, 다른 조직, 기존 프로젝트를 함께 쓰기 중에서 고르게 한다. 함께 쓰면 두 앱의
  기록이 섞인다고 알린다.

서비스, 조직, 이름을 표 하나로 보여 주고 한 번 확인받는다. 확인받은 목록 안에서는 다시 묻지 않는다.
목록이 달라지면 달라진 것만 다시 확인받는다.

## 만들고 값 넣기

서비스 커넥터가 연결돼 있으면 커넥터로 만든다. 없으면 사용자의 지침이 정한 로그인된 브라우저로
만든다. 둘 다 쓸 수 없으면 만들 페이지의 주소를 알려 주고, 공개 값만 대화로 받는다.

로그인, 결제, 약관 동의가 나오면 그 화면을 열어 둔 채 멈추고 무엇이 필요한지 알린다. 기다리는
동안 다른 서비스를 계속한다.

| 이름 | 파일 | 값을 찾는 곳 |
| --- | --- | --- |
| `EXPO_PUBLIC_SENTRY_DSN` | `apps/mobile/.env.local` | Sentry 앱용 프로젝트의 DSN |
| `SENTRY_DSN` | `apps/api/.env.local` | Sentry 서버용 프로젝트의 DSN |
| `EXPO_PUBLIC_POSTHOG_PROJECT_TOKEN` | `apps/mobile/.env.local` | PostHog 프로젝트 토큰(`phc_`로 시작) |
| `POSTHOG_PROJECT_TOKEN` | `apps/api/.env.local` | 위와 같은 값 |
| `EXPO_PUBLIC_POSTHOG_HOST` | `apps/mobile/.env.local` | 프로젝트 지역의 수집 주소. `https://us.i.posthog.com` 또는 `https://eu.i.posthog.com` |
| `POSTHOG_HOST` | `apps/api/.env.local` | 위와 같은 값 |
| `EXPO_PUBLIC_ONESIGNAL_APP_ID` | `apps/mobile/.env.local` | OneSignal의 **Settings > API keys and IDs**에 있는 App ID |

위 값은 모두 공개 값이므로 직접 적는다. PostHog의 personal API key(`phx_`로 시작)와 OneSignal의 API
key는 비밀 값이고 여기에 필요하지 않다. 만들거나 복사하지 않는다.

앱을 켜려면 같은 파일의 나머지 값도 있어야 한다. 비어 있을 때만 다음 값으로 채운다.

- Supabase: 로컬 스택이 꺼져 있으면 `bun run db:start`로 켜고 `bun run db:status`의 `API_URL`과
  `PUBLISHABLE_KEY`를 두 파일에 넣는다. `SUPABASE_JWKS_URL`은 `API_URL` 뒤에
  `/auth/v1/.well-known/jwks.json`을 붙인다. 출력에 함께 나오는 secret key는 쓰지 않는다.
- `EXPO_PUBLIC_API_URL`: `http://127.0.0.1:3900`
- 두 Google client ID: `placeholder.apps.googleusercontent.com`

빈 줄만 채운다. 이미 있는 값이 새 값과 다르면 두 값을 보여 주고 어느 쪽을 쓸지 묻는다.
`OPENAI_API_KEY`는 비교하지 않고 있는 값을 그대로 둔다.

`OPENAI_API_KEY`가 비어 있으면 `add-env-key`로 `apps/api/.env.local`에 받는다. 발급 페이지는
<https://platform.openai.com/api-keys>다. 대화로 받지 않는다. 사용자가 미루면 나머지 서비스를
계속한다. 앱과 서버는 이 값이 없어도 켜진다.

## 도착 확인

`bun run dev ios`로 앱을 켠다. iOS를 쓸 수 없으면 `android`로 한다. `--fixed-ai`는 붙이지 않는다.
그 서버는 Sentry와 PostHog에 아무것도 보내지 않는다. 값이 빠졌거나 형식이 틀리면 명령이 이름을
알려 주고 멈춘다.

환경 값이 `development`인 기록만 증거로 센다. 커넥터로 조회하고, 없으면 브라우저로 서비스 화면을 본다.

| 연결 | 하는 일 | 도착해야 하는 것 |
| --- | --- | --- |
| PostHog, 앱 | `bun run dev:goto ios home` | `$screen` 이벤트. 모아서 보내므로 앱을 켠 채로 30초쯤 기다린다. |
| OneSignal | 위에서 로그인한 상태 그대로 둔다. | **Audience > Users & subscriptions > Subscriptions**에 External ID가 있는 새 기기. 상태는 `Never Subscribed`여도 된다. |
| Sentry, 서버 | [시험 오류](#시험-오류-내기)를 낸다. | 서버용 프로젝트의 `connect-services 서버 시험 오류` |
| Sentry, 앱 | [시험 오류](#시험-오류-내기)를 낸다. | 앱용 프로젝트의 `connect-services 앱 시험 오류` |
| OpenAI와 PostHog, 서버 | `bun run dev:goto ios chat`으로 연 화면에서 질문 하나를 보낸다. | 앱에 보이는 실제 답변과 `$ai_generation` 이벤트 |

- OneSignal은 App ID가 틀려도 앱과 서버에 오류가 나지 않는다. 대시보드에서 기기를 보기 전에는
  연결됐다고 하지 않는다.
- 질문을 보내면 OpenAI 요금이 조금 든다. 질문은 한 번만 짧게 보낸다.
- 답변이 오지 않으면 Sentry 서버용 프로젝트에서 이유를 찾는다. 키가 틀렸거나 잔액이 없을 때의
  OpenAI 오류가 그대로 남는다.
- 도착하지 않으면 서비스의 프로젝트와 파일에 넣은 값이 같은지 먼저 비교한다. 1분 간격으로 세 번
  조회해도 없으면 `확인 못 함`으로 두고 다음으로 간다.

### 시험 오류 내기

아래 두 파일을 잠시 고친다. 시작하기 전에 두 파일에 커밋하지 않은 변경이 없는지 본다. 변경이
있으면 사용자에게 알리고 이 확인을 미룬다. 개발 세션이 파일 변경을 바로 읽으므로 다시 켜지 않는다.

1. 서버: `apps/api/src/features/health/route.ts`의 핸들러가
   `throw new Error("connect-services 서버 시험 오류")`를 실행하게 한다. `bun run dev`가 알려 준 API
   주소의 `/health`를 한 번 부른다. 500으로 답하면 되돌린다.
2. 앱: `apps/mobile/app/_layout.tsx` 끝에 다음 줄을 더하고 10초쯤 기다린 뒤 되돌린다.

   ```ts
   setTimeout(() => {
     throw new Error("connect-services 앱 시험 오류");
   }, 0);
   ```

도착했는지와 관계없이 바로 되돌리고, `git diff`에 두 파일이 없는지 확인한다. 시험 오류를 커밋하지
않는다.

## 이어서 하기

중간에 멈췄으면 처음부터 같은 순서로 다시 확인한다. 값이 있고 서비스에 이 앱의 `development` 기록이
이미 있으면 시험 오류를 다시 내지 않고 연결된 것으로 본다.

## 범위 지키기

- Google과 Apple 로그인, 원격 Supabase, 메일 발송, 배포, 푸시 키와 소스맵 토큰은 다루지 않는다.
  필요하면 `README.md`의 해당 절차를 알려 준다.
- PostHog의 오류 수집과 화면 녹화, Sentry의 성능 추적을 켜지 않는다. 대시보드와 알림 규칙도 만들지
  않는다.
- 서비스에 있던 프로젝트를 지우거나 이름을 바꾸지 않는다.

## 완료 보고하기

연결마다 다음 중 하나로 보고한다.

- `확인됨`: 도착한 기록을 직접 봤다. 어느 프로젝트에서 무엇을 봤는지 적는다.
- `값만 넣음`: 도착을 확인하지 못했다. 이유와 남은 일을 적는다.
- `아직`: 값이 없다. 사용자가 할 일을 적는다.

이어서 다음을 알린다.

- 새로 만든 프로젝트의 이름과 주소
- 값을 넣은 폴더. `.env.local`은 Git에 들어가지 않는다. 추가 worktree에서 실행했으면 그 폴더에만
  값이 있으므로 기본 저장소 폴더에도 복사해야 한다고 알린다.
- 다음에 할 일: 로그인을 붙일 때는 `README.md`의 "프로젝트 전용 인증 설정", 출시 전에는 "운영 도구
  준비"의 나머지 항목과 "배포"
