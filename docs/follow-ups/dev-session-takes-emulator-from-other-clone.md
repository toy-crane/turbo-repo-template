# 다른 clone의 에뮬레이터를 내 기기로 알고 쓴다

**Symptom**: 한 컴퓨터에서 저장소 clone 두 개가 `bun run dev android`를 실행하면, 나중에 시작한 쪽이
먼저 켜진 에뮬레이터에 자기 앱을 설치하고 `adb reverse`까지 바꾼다. 명령은 성공했다고 끝난다. 먼저
실행한 쪽은 남의 브랜치 번들을 보게 된다.

**Observed evidence**: 2026-12-24 Mac mini에서 self-hosted runner 두 곳이 각자 clone한 폴더로
확인했다. 상태 파일이 clone마다 따로여서 둘 다 slot 0과 콘솔 포트 5554를 받았다. 5554에는
`turbo-repo-mobile_dev_1`이 켜져 있었는데, 나중 명령은 `turbo-repo-mobile_dev_3`을 같은 포트로
띄우고 "android 개발 세션이 준비됐습니다"를 출력했다. `adb -s emulator-5554 emu avd name`은
`turbo-repo-mobile_dev_1`을 답했고 `bun run dev:status`는 `turbo-repo-mobile_dev_3`을 `꺼짐`으로
보여 줬다.

**Suspected cause**: 확인했다. `scripts/dev/adapters/processes.ts`의 `isPortFree`는 `0.0.0.0`에만
묶어 본다. 에뮬레이터는 `127.0.0.1:5554`와 `[::1]:5554`에서 듣는데, macOS는 이때 `0.0.0.0:5554`를
묶게 해 준다. 같은 포트를 `127.0.0.1`로 묶으면 `EADDRINUSE`가 난다. 그래서 `startEmulator`의 포트
검사를 지나가고, 이어지는 `waitForBoot`는 `emulator-5554`가 켜졌는지만 보고 어느 AVD인지는 보지
않는다.

**What was tried**: 나중에 켠 에뮬레이터와 개발 세션을 끄고 먼저 실행한 쪽에 알렸다. 코드는 바꾸지
않았다. 스킬을 갱신하던 작업이라 범위 밖이었다.

**Proposed next step**: `isPortFree`가 `0.0.0.0`과 함께 `127.0.0.1`도 묶어 보게 고친다. 그러면
`startEmulator`가 이미 있는 포트 충돌 오류로 멈춘다. `127.0.0.1`에서만 듣는 서버를 띄운 채
`isPortFree`가 `false`를 돌려주는지 테스트로 남긴다.
