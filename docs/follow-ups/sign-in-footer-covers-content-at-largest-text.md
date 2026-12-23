# 가장 큰 글자 크기에서 로그인 화면의 버튼이 입력창을 덮는다

**Symptom**: iOS에서 글자 크기를 가장 크게 하면 로그인 화면 아래쪽 버튼이 제목과 입력창 위에 겹쳐 보인다. 키보드가 열린 동안에는 이메일과 인증 코드 입력창이 가려진다.

**Observed evidence**: 2026-12-23 iPhone 시뮬레이터의 Development Build에서 `accessibility-extra-extra-extra-large`로 확인했다. Android Emulator에서 글자 배율을 2.0으로 올렸을 때는 겹치지 않았다.

**Suspected cause**: 인증 화면의 공통 배치(`src/features/auth/ui/auth-layout.tsx`)가 버튼을 키보드 위에 고정한다. 제목과 버튼이 커지면 입력창이 놓일 자리가 남지 않는다.

**What was tried**: HeroUI Native를 걷어내다가 발견해 고치지 않았다. 화면을 직접 밀어 올리면 입력창이 보이는지는 확인하지 않았다.

**Proposed next step**: 글자가 아주 클 때는 버튼을 고정하지 않고 본문과 함께 스크롤되게 하거나, 입력창에 포커스가 가면 그 위치로 스크롤한다.
