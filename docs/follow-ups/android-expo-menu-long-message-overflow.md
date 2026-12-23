# Android에서 긴 메시지가 줄바꿈되지 않고 화면 밖으로 나간다

**Symptom**: Expo SDK 58의 Android 대화 화면에서 사용자가 보낸 긴 메시지가 한 줄로 늘어나 화면 오른쪽 밖으로 나간다. 짧은 메시지와 iOS는 정상이다.

**Observed evidence**: 2026-12-23 Android Emulator에서 `@expo/ui 58.2.1`로 확인했다. 같은 코드가 `57.0.11`에서는 정상으로 줄바꿈됐다. 메뉴는 말풍선의 왼쪽 끝에 맞춰 열리고 배경은 사용자의 배경화면에서 뽑은 색이다. `MenuView`에는 이 위치를 바꾸는 속성이 없다.

**Suspected cause**: 메시지를 감싼 `@expo/ui/community/menu`의 Android `MenuView`가 자식을 `<RNHostView matchContents>`로 감싸 너비 제한 없이 크기를 잰다. iOS에도 같은 문제가 있었고 [expo/expo#52362](https://github.com/expo/expo/pull/52362)가 `boundedByHost`로 고쳤지만 iOS `MenuView`에만 적용했다. `59.0.6`의 `MenuView.android.tsx`도 아직 `boundedByHost` 없이 감싼다.

**What was tried**: 고치지 않았다. 당장 이 템플릿으로 만들 Android 앱이 없어 Expo의 수정을 기다리기로 했다.

**Proposed next step**: `@expo/ui`를 올릴 때마다 세 줄짜리 메시지를 Android에서 보내 줄바꿈되는지 확인한다. Android 앱을 출시할 때까지 고쳐지지 않으면 말풍선에 화면 너비로 계산한 최대 너비를 직접 주는 방법을 시험한다. 이 방법은 아직 확인하지 않았다.
