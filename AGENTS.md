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

# Astro 개발

- Astro 관련 작업을 시작할 때 `astro-docs` MCP의 `search_astro_docs`로 공식 문서를 확인한다.
- Astro는 `llms.txt`를 제공하지 않는다. 그래서 `.agents/context/`의 사본 대신 `.mcp.json`과 `.codex/config.toml`에 등록한 공식 문서 MCP 서버를 쓴다.
- 랜딩과 법적 고지 웹 페이지는 `apps/web`이 소유한다. 모바일 앱은 Expo Web을 개발하지 않는다.
- 웹 개발 서버는 `apps/web`에서 `bun run dev`로 띄우고 `bun run stop`으로 내린다. `astro dev`는 셸을 벗어나 백그라운드에 남으므로 끝나면 반드시 내린다. 상태는 `bunx astro dev status`로 본다.
- 루트의 `bun run dev`는 API, Metro와 기기만 관리한다. 웹 개발 서버는 시작하지도 멈추지도 않는다.

# 앱 실행

- 앱은 저장소 루트의 `bun run dev <ios|android>`로 실행한다. 이 명령이 이 폴더 전용 포트로 API와 Metro를 띄우고 이 폴더에 배정한 기기에서 앱을 연다. 두 플랫폼이 필요하면 `bun run dev ios android`처럼 나열한다.
- `apps/mobile`의 `ios`, `android`, `start` 명령을 직접 쓰지 않는다. 포트와 기기를 관리하지 않아 다른 worktree의 Metro에 붙은 화면을 검증하게 된다.
- 어느 worktree가 어떤 slot, 포트, 기기를 쓰는지는 `bun run dev:status`로 확인한다. 읽기 전용이라 언제 실행해도 안전하다.
- 세션을 멈출 때는 `bun run dev:stop`, 이 폴더의 개발 자원을 반납할 때는 `bun run dev:remove`를 쓴다.
- 자세한 규칙은 [Worktree 개발 세션](docs/decisions/worktree-development-sessions.md)을 따른다.

# 인증 확인

- 로컬 이메일 코드 로그인으로 확인한다. 앱에서 코드를 요청한 뒤 `bun run auth:otp -- --email <이번 실행에만 쓸 주소>`로 코드를 읽어 화면에 입력한다.
- 화면 검증은 `agent-device` 한 세션에서 앱 열기부터 로그아웃까지 이어서 진행하고 끝나면 세션을 닫는다.
- 관리자 API, `service_role`, 고정 JWT, 세션 주입으로 로그인을 대신하지 않는다. 이런 방법은 실제 인증 화면과 RLS 경로를 지나가지 않는다.
- 자세한 절차는 `README.md`의 "로컬 이메일 로그인 확인"을 따른다.

# 커밋 정책

- 논리적인 작업 단위를 마칠 때마다 자동으로 커밋한다. 별도 요청을 기다리지 않는다.
- 하나의 커밋에는 하나의 논리적 변경만 담는다. 서로 관계없는 변경은 나눈다.
- Conventional Commits 형식의 메시지를 사용한다.
- 사용자가 요청하지 않으면 원격 저장소에 푸시하지 않는다.

<!-- toycrane-skills:start -->
<!-- Written by add-project-skills. The next install or update replaces edits made here. -->
## Toycrane skills

- When a decision changes whom the product is for, what it promises, its core
  loop, a key journey, or a boundary, find the sentences in root `PRODUCT.md`
  that no longer hold, show each with a proposed replacement, and wait. Once the
  user confirms, revise the file through `define-product`. Skip this when the
  repository has no `PRODUCT.md`.
<!-- toycrane-skills:end -->
