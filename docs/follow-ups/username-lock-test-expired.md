# 아이디 변경 제한 테스트가 2026년 9월 11일 뒤로 실패한다

**Symptom**: `apps/mobile`의 `bun run test`에서 `변경 제한 중에는 아이디만 잠그고 다시 바꿀 날짜를 보여 준다`가 항상 실패한다.

**Observed evidence**: 2026-12-23에 실행하자 `profile-edit-screen.test.tsx:350`에서 `editable`이 `false`여야 하는데 `true`였다. 테스트는 제한이 풀리는 시각을 `new Date(2026, 8, 11, 9, 0)`으로 고정하고 현재 시각은 고정하지 않는다.

**Suspected cause**: 고정한 날짜가 지나 화면이 제한을 이미 풀린 것으로 본다. 앱 동작의 문제가 아니라 테스트의 문제로 보인다.

**What was tried**: 다른 작업 중에 발견해 고치지 않았다.

**Proposed next step**: 이 테스트에서 현재 시각을 제한이 풀리기 전으로 고정하거나, 실행 시각을 기준으로 풀리는 날짜를 계산한다. 문구 검사도 같은 날짜를 쓰게 한다.
