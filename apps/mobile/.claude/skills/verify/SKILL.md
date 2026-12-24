---
name: verify
description: "Check a change to the mobile app by opening the changed screen on the iOS Simulator and Android Emulator and trying to break it. Use before shipping any change to what apps/mobile shows or does, but not for docs, tests or types alone."
---

Jest는 네이티브 화면을 그리지 않는다. 글자가 잘리거나 헤더에 가려져도 통과한다. 여기서는 실제
앱에서 바뀐 화면을 보고 깨뜨려 본다. 모든 명령은 저장소 루트에서 실행하고, 로컬 Supabase가 켜져
있어야 한다(`bun run db:start`).

## 실행

`.env.local`이 없으면 `apps/mobile`과 `apps/api`에서 `.env.example`을 복사한다. Supabase는
`bun run db:status`의 로컬 값을 넣는다. 나머지는 형식만 맞는 가짜 값이면 된다(`apps/mobile/env.ts`가
형식을 정한다).

```bash
bun run dev ios android --fixed-ai
bun run dev:goto ios <장면>
bun run dev:goto android <장면>
```

네이티브 빌드를 새로 만들면 몇 분 걸리므로 뒤에서 실행한다. 장면 없이 실행하면 목록이 나온다. 바뀐
화면의 장면이 없으면 `apps/mobile/e2e/scenes/`에 더한다. 장면 밖의 화면은 `agent-device`로 찾아간다.
오른쪽 위 톱니바퀴는 개발 빌드의 도구 단추이므로 앱의 문제로 보지 않는다.

기기의 UDID와 serial은 `bun run dev:status`에 있다. `adb`는 `~/Library/Android/sdk/platform-tools`에
있다.

| | iOS | Android |
| --- | --- | --- |
| 캡처 | `xcrun simctl io <UDID> screenshot <파일>` | `adb -s <serial> exec-out screencap -p > <파일>` |
| 다크 모드 | `xcrun simctl ui <UDID> appearance dark` | `adb -s <serial> shell cmd uimode night yes` |
| 큰 글씨 | `xcrun simctl ui <UDID> content_size accessibility-extra-large` | `adb -s <serial> shell settings put system font_scale 2.0` |
| 되돌리기 | `appearance light`, `content_size large` | `night no`, `font_scale 1.0` |

iOS는 보통 크기로 장면을 연 뒤에 글씨를 키운다. 큰 글씨로 `dev:goto`를 실행하면 개발 메뉴 안내가
화면을 덮어 실패한다. Android는 설정을 바꾸면 앱이 홈으로 돌아가므로 장면을 다시 연다.

## 깨뜨리기

두 플랫폼에서 바뀐 화면을 보통 상태로 먼저 캡처하고, 아래에서 이 변경이 깨뜨릴 만한 것을 해 본다.
캡처한 그림을 직접 본다. 장면이 열렸다는 출력은 화면이 맞다는 뜻이 아니다.

- 다크 모드와 큰 글씨: 글자가 잘리거나 겹치거나 배경에 묻히지 않는지
- 긴 글, 띄어쓰기 없는 긴 글, 빈 값
- 키보드가 올라온 상태: 입력칸과 아래쪽 단추가 가려지지 않는지
- 같은 단추를 빠르게 두 번 누르기, 진행 중에 뒤로 가기, 앱을 나갔다 돌아오기
- 답변 실패(`chat-failed`)와 다시 시도하기
- 두 플랫폼의 차이

사용자 흐름을 바꿨으면 `bun run e2e ios android`도 실행한다. 여정이 실패하면 여정 파일이 아니라 앱을
고친다. 단, `delete-account`만 실패하고 `docker logs supabase_edge_runtime_<project_id>`에
`failed to determine entrypoint`가 있으면 앱 문제가 아니다.
[로컬 Supabase를 켠 폴더가 지워진 것](../../../../../docs/follow-ups/local-supabase-serves-functions-from-deleted-checkout.md)이다.

## 보고

- 연 장면, 플랫폼, 해 본 것과 본 것을 스크린샷과 함께 PR에 적는다. 확인하지 못한 플랫폼이나 상태도
  적는다. 실행이 안 되면 오류를 그대로 남긴다.
- 새로 찾은 문제가 이 변경 때문이면 고치고, 다시 볼 수 있게 테스트나 장면, 여정으로 남긴다. 원래 있던
  문제면 `docs/follow-ups/`에 남긴다.
- 바꾼 기기 설정을 되돌리고 `bun run dev:stop`으로 끈다.
