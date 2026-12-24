# iOS에서 글씨를 크게 하면 대화 입력칸의 글자가 잘린다

**Symptom**: iOS 대화 화면에서 손쉬운 사용의 큰 글씨를 쓰면 입력칸의 안내 문구 `메시지를 입력하세요`가 아래쪽이 잘리고 뒷부분이 보이지 않는다.

**Observed evidence**: 2026-12-24 iOS 26.5 시뮬레이터에서 `xcrun simctl ui <UDID> content_size accessibility-extra-large`로 바꾸고 `chat-answered`와 `chat-failed` 장면에서 확인했다. 큰 글씨로 바꾼 뒤 장면을 다시 열어도 같았다. Android에서 `font_scale`을 2.0으로 했을 때는 잘리지 않았다. 직접 입력한 글자도 잘리는지는 확인하지 않았다.

**Suspected cause**: `apps/mobile/src/features/chat/ui/chat-panel.tsx`의 입력칸 높이는 `INPUT_MIN_HEIGHT`(48)에서 시작하고 `onContentSizeChange`가 알려 준 높이로만 커진다. 안내 문구만 있을 때는 이 값이 커지지 않는 것으로 보인다.

**What was tried**: 고치지 않았다. `verify` 스킬을 만들며 절차를 시험하다 발견했다.

**Proposed next step**: 글자 크기 배율(`useWindowDimensions().fontScale`)에 맞춰 최소 높이를 키우고, 큰 글씨에서 안내 문구와 한 줄, 세 줄 입력이 모두 보이는지 두 플랫폼에서 확인한다.
