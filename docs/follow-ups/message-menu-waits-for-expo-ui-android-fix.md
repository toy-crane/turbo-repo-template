# 메시지 메뉴를 운영체제 메뉴로 바꾸는 일은 `@expo/ui`의 Android 수정을 기다린다

**Symptom**: 채팅의 메시지 메뉴를 `@expo/ui/community/menu`의 `MenuView`로 바꾸면 Expo SDK 58의 Android에서 긴 메시지가 줄바꿈되지 않고 한 줄로 늘어나 화면 밖으로 나간다. 그래서 메뉴는 HeroUI Native를 그대로 쓴다.

**Observed evidence**: 2026-12-23 Android Emulator에서 `@expo/ui 58.2.1`로 확인했다. 같은 코드가 `57.0.11`에서는 정상으로 줄바꿈됐고, iOS는 두 버전 모두 정상이었다. 메뉴 모서리는 58에서 둥글어지지만, 메뉴는 말풍선의 왼쪽 끝에 맞춰 열리고 배경은 사용자의 배경화면에서 뽑은 색이다. `MenuView`에는 이 위치를 바꾸는 속성이 없다.

**Suspected cause**: Android `MenuView`는 자식을 `<RNHostView matchContents>`로 감싸 너비 제한 없이 크기를 잰다. iOS에도 같은 문제가 있었고 [expo/expo#52362](https://github.com/expo/expo/pull/52362)가 `boundedByHost`로 고쳤지만 iOS `MenuView`에만 적용했다. `59.0.6`의 `MenuView.android.tsx`도 아직 `boundedByHost` 없이 감싼다.

**What was tried**: 두 플랫폼에서 `MenuView`로 바꾼 구현을 확인한 뒤 되돌렸다. 구현은 커밋 [d48720d](https://github.com/toy-crane/turbo-repo-template/commit/d48720dc60ad60627c55adddb7c101f5e9ad8463)에 남아 있다. Android 메뉴를 직접 만드는 방법도 검토했지만 Expo의 수정을 기다리기로 했다.

**Proposed next step**: `@expo/ui`를 올릴 때마다 `MenuView.android.tsx`가 너비를 바깥 크기에 맞추는지 확인한다. 맞추면 위 커밋을 다시 적용하고 Android에서 세 줄짜리 메시지와 메뉴 위치, 색을 본다. 위치와 색은 줄바꿈이 고쳐져도 그대로일 수 있으므로, 그 모양을 받아들일지 함께 정한다.
