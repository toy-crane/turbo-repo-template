# 인증 코드 입력이 화면 읽기에 영어 문구를 전달한다

**Symptom**: 인증 코드 입력칸이 접근성 트리에 `0 of 6 digits entered`라는 영어 문구를 내보낸다. 앱의 다른 이름은 모두 한국어다.

**Observed evidence**: 2026-12-23 Development Build에서 `agent-device snapshot`으로 확인했다. iOS Simulator에서는 입력칸 이름이 `0 of 6 digits entered`로만 나와, 화면이 넘긴 `인증 코드`가 보이지 않았다. Android Emulator에서는 `인증 코드, 0 of 6 digits entered`로 나왔다.

**Suspected cause**: HeroUI Native `1.0.8`의 `src/primitives/input-otp/input-otp.tsx:264`가 이 문구를 영어로 고정한다.

**What was tried**: 다른 작업 중에 발견해 고치지 않았다. VoiceOver와 TalkBack이 실제로 읽는 문장은 확인하지 않았다.

**Proposed next step**: 화면이 넘기는 `textInputProps`로 이 값을 한국어로 바꿀 수 있는지 확인한다. 바꿀 수 없으면 인증 코드 입력을 앱이 소유할 때 함께 해결한다.
