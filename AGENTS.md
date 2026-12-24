# 한국어 글쓰기

한국어로 쓰는 채팅 답변, 사용자 안내, 문서, 카피, 커밋 메시지에 적용한다.

- **쉬운 일상어로 쓴다.** 개념어, 한자어, 외래어보다 누구나 바로 아는 말을 고른다. 코드는 작성하고, 일은 실행하고, 도구는 연결한다. 짜다, 굴리다, 쥐다, 도맡다, 닿다처럼 멋을 부린 동사는 피한다.
- **행동 주체를 분명히 밝힌다.** 사람의 판단과 행동은 사람을 주어로 능동태로 쓴다. 시스템의 동작이나 소유권을 설명할 때는 해당 시스템을 주어로 쓸 수 있다. 번역체 명사화와 피동은 동사로 푼다.
- **핵심부터 짧게 쓴다.** 한 문장에 한 가지 생각만 담고 바로 본론으로 들어간다. "이번 글에서는" 같은 예고, "정리하면"이나 "한마디로" 같은 끝맺음 요약, 이미 아는 배경 설명은 덜어낸다.
- **글의 성격에 맞는 어미를 쓴다.** 채팅 답변과 README 같은 사용자 안내는 말하듯 자연스러운 합니다체로 쓴다. 결정 계약, 명세, 작업 기록은 간결한 한다체로 쓴다. 앱 화면에 보이는 문구는 프로젝트 결정 계약을 따른다.
- **한 개념은 한 표현으로 부른다.** 같은 것을 매번 같은 말로 부르고 표기와 띄어쓰기까지 맞춘다.
- **문장을 줄표로 잇지 않는다.** 마침표, 쉼표, 괄호, 콜론을 사용한다. 코드와 인용문 안의 문자는 바꾸지 않는다.
- **기술 이름은 정확하게 보존한다.** 코드 식별자, API, 패키지, CLI 명령, 파일 경로와 제품의 공식 이름은 원문 표기를 유지한다. 나머지 설명은 자연스러운 한국어로 쓴다.

완료된 명세와 작업 기록은 새로운 내용 변경 없이 문체만 고치지 않는다.

# 프로젝트 결정

- 작업 주제와 맞는 결정 계약을 [결정 계약 색인](docs/decisions/README.md)에서 확인한다.
- 앱 화면 문구를 쓰거나 고칠 때는 [화면 문구 한국어 말투](docs/decisions/korean-ui-writing.md)를 따른다.
- Expo 화면이나 상호작용의 실제 구현 예가 필요하면 [Expo 참조 저장소 색인](docs/references/expo-reference-repos.md)에서 볼 저장소를 고른다.

# Hono 개발

- Hono 관련 작업을 시작할 때 `.agents/context/hono/llms.txt`에서 공식 문서 경로를 확인한다.
- 최신 문서는 `bunx @hono/cli@0.1.11 docs [path]`로 읽고, 주제 검색은 `bunx @hono/cli@0.1.11 search <query>`를 사용한다.
- 로컬 `llms.txt`는 Hono가 제공하는 `https://hono.dev/llms.txt`의 사본이다. Hono를 올릴 때 공식 원본으로 갱신한다.
- `apps/api`는 Cloudflare Workers에서 실행한다. 설정은 `apps/api/cloudflare.config.ts`에 두고 `cf` CLI를 쓴다. Wrangler와 `wrangler.jsonc`를 추가하지 않는다.
- Cloudflare 문서는 <https://developers.cloudflare.com/cf/llms.txt>에서 찾는다. 문서가 Wrangler 명령만 보여 주면 `cf` 명령으로 바꿔 쓴다.

# Astro 개발

- Astro 관련 작업을 시작할 때 `astro-docs` MCP의 `search_astro_docs`로 공식 문서를 확인한다.
- Astro는 `llms.txt`를 제공하지 않는다. 그래서 `.agents/context/`의 사본 대신 `.mcp.json`과 `.codex/config.toml`에 등록한 공식 문서 MCP 서버를 쓴다.
- 랜딩과 법적 고지 웹 페이지는 `apps/web`이 소유한다. 모바일 앱은 Expo Web을 개발하지 않는다.
- 웹 개발 서버는 `apps/web`에서 `bun run dev`로 띄우고 `bun run stop`으로 내린다. `astro dev`는 셸을 벗어나 백그라운드에 남으므로 끝나면 반드시 내린다. 상태는 `bunx astro dev status`로 본다.
- 루트의 `bun run dev`는 API, Metro와 기기만 관리한다. 웹 개발 서버는 시작하지도 멈추지도 않는다.

# Expo 스킬

`expo-*`와 `eas-*` 스킬은 Expo가 배포하는 원본이라 직접 고치지 않는다. 스킬의 안내가 아래 규칙이나 결정 계약과 다르면 이 저장소의 규칙을 따른다.

- 이 저장소는 Bun만 허용해 `npx`가 `EBADDEVENGINES` 오류로 끝난다. 스킬의 `npx --yes <패키지>`는 `bunx <패키지>`로 바꿔 실행한다.
- 스킬이 `@expo/agent-cli`로 실행하라는 `install`, `prebuild`, `export`, `config`는 `apps/mobile`에서 `bunx expo <명령>`으로 실행한다. `doctor`는 `bunx expo-doctor`로 실행한다.
- 앱을 띄우거나 다시 빌드할 때 `@expo/agent-cli`의 `dev`, `start`, `smoke`, `run:*`를 쓰지 않는다. 아래 "앱 실행"의 `bun run dev`를 쓴다. `status`는 `bun run dev`가 만든 빌드를 알지 못하므로 다시 빌드할지 판단하는 근거로 쓰지 않는다.
- `@expo/agent-cli agents:setup`을 실행하지 않는다. 이 파일의 명령을 바꾸고 사용자 홈에 플러그인을 설치한다.
- 설치된 SDK에 맞는 Expo 문서는 `apps/mobile`에서 `bunx @expo/agent-cli@1.0.47 docs:search <query>`로 찾는다.
- 스킬이 `expo-animation`을 불러오라고 하면 설치된 `animate-expo`를 쓴다. 애니메이션, 제스처와 키보드에 맞춰 움직이는 UI가 여기에 해당한다.
- Expo Go로 먼저 확인하라는 안내는 따르지 않는다. 이 앱은 Development Build로만 실행한다([모바일 개발 런타임](docs/decisions/mobile-development-runtime.md)).
- Tailwind를 쓰지 말고 인라인 스타일을 쓰라는 안내는 따르지 않는다. React Native UI는 Uniwind `className`으로 스타일을 지정한다([모바일 Uniwind 스타일 경계](docs/decisions/mobile-uniwind-styling.md)). `@expo/ui`를 쓸 자리는 [모바일 UI 렌더러 경계](docs/decisions/mobile-ui-renderer-boundaries.md)를 따른다.

# 앱 실행

- 앱은 저장소 루트의 `bun run dev <ios|android>`로 실행한다. 이 명령이 이 폴더 전용 포트로 API와 Metro를 띄우고 이 폴더에 배정한 기기에서 앱을 연다. 두 플랫폼이 필요하면 `bun run dev ios android`처럼 나열한다.
- `apps/mobile`의 `ios`, `android`, `start` 명령을 직접 쓰지 않는다. 포트와 기기를 관리하지 않아 다른 worktree의 Metro에 붙은 화면을 검증하게 된다.
- 어느 worktree가 어떤 slot, 포트, 기기를 쓰는지는 `bun run dev:status`로 확인한다. 읽기 전용이라 언제 실행해도 안전하다.
- 세션을 멈출 때는 `bun run dev:stop`, 이 폴더의 개발 자원을 반납할 때는 `bun run dev:remove`를 쓴다.
- 자세한 규칙은 [Worktree 개발 세션](docs/decisions/worktree-development-sessions.md)을 따른다.

# 인증 확인

- 로그인한 화면을 볼 때는 `bun run dev:goto <ios|android> <장면>`으로 바로 연다. 장면 없이 실행하면 목록이 나온다. 맞는 장면이 없으면 `apps/mobile/e2e/scenes/`에 추가한다.
- 로그인 화면 자체를 확인할 때는 로컬 이메일 코드 로그인을 쓴다. 앱에서 코드를 요청한 뒤 `bun run auth:otp -- --email <이번 실행에만 쓸 주소>`로 코드를 읽어 화면에 입력한다.
- 화면 검증은 `agent-device` 한 세션에서 앱 열기부터 로그아웃까지 이어서 진행하고 끝나면 세션을 닫는다.
- 관리자 API, `service_role`, 고정 JWT, 세션 주입으로 로그인을 대신하지 않는다. 이런 방법은 실제 인증 화면과 RLS 경로를 지나가지 않는다.
- 자세한 절차는 `README.md`의 "로컬 이메일 로그인 확인"을 따른다.

# 여정 테스트

- 사용자 흐름을 바꾸면 `bun run dev <ios|android> --fixed-ai`로 세션을 시작하고 `bun run e2e <ios|android>`로 여정을 확인한다.
- 여정이 실패하면 앱을 고친다. 통과시키려고 `apps/mobile/e2e/journeys/`를 고치지 않는다. 약속이 바뀌어 고쳐야 하면 먼저 사용자에게 확인받는다.
- 규칙은 [장면과 여정 테스트](docs/decisions/scenes-and-journeys.md)를 따른다.

# 앱 검증

- `apps/mobile`, `apps/api`, `apps/web`이 하는 일을 바꾸면 PR을 올리기 전에 그 앱의 `.claude/skills/verify/SKILL.md`를 따른다. 실제로 실행하고, 깨뜨려 보고, 본 것을 PR에 적는 절차다. 여러 앱을 바꿨으면 앱마다 따른다.
- 세션의 스킬 목록에 `verify`가 없으면 파일을 직접 읽는다. Codex와 self-hosted runner에서 실행하는 세션은 이 스킬을 자동으로 불러오지 못한다.
- `supabase/`를 바꾸면 그 데이터를 쓰는 앱의 절차를 따른다.
- `apps/`에 앱을 더하면 그 앱의 `verify` 스킬도 만든다.

# 커밋 정책

- 논리적인 작업 단위를 마칠 때마다 자동으로 커밋한다. 별도 요청을 기다리지 않는다.
- 하나의 커밋에는 하나의 논리적 변경만 담는다. 서로 관계없는 변경은 나눈다.
- Conventional Commits 형식의 메시지를 사용한다.
- 커밋과 푸시 때 실행되는 훅을 건너뛰지 않는다. 실패를 고친 뒤 다시 실행한다. 범위는 [커밋과 푸시 전 검사](docs/decisions/git-hooks.md)가 정한다.
- 사용자가 요청하지 않으면 원격 저장소에 푸시하지 않는다.

# 병합 규칙

- Claude가 올린 PR은 [Claude 병합](docs/decisions/claude-merges.md)의 조건을 통과하면 Claude가 병합한다. 병합해도 되는지 묻지 않는다.
- 병합하기 전에 [SECURITY.md](SECURITY.md)를 읽는다. 사람이 병합하는 변경이면 PR을 열어 두고 사용자에게 넘긴다.
- 결제, 민감한 데이터, 고객끼리 공유하는 내용을 처음 넣는 PR에서는 `SECURITY.md`의 "이 앱에만 있는 것"도 채운다.

<!-- toycrane-skills:start -->
<!-- Written by add-project-skills. The next install or update replaces edits made here. -->
## Toycrane skills

- When a decision changes whom the product is for, what it promises, its core
  loop, a key journey, or a boundary, find the sentences in root `PRODUCT.md`
  that no longer hold, show each with a proposed replacement, and wait. Once the
  user confirms, revise the file through `define-product`. Skip this when the
  repository has no `PRODUCT.md`.
- When a command of this repository fails, gives less than it says, needs
  something its instructions leave out, or leaves a change to undo, the next
  session meets the same while the reason stays in the repository. That holds
  after a step by hand, after another way to the result, and after you leave it
  alone as unrelated. Your final message does not reach that session, so invoke
  `project-knowledge` before you finish.
<!-- toycrane-skills:end -->
