# iOS 시뮬레이터에서 `사진 찍기`를 누르면 앱이 꺼진다

**Symptom**: iOS 시뮬레이터의 `프로필` 화면에서 `사진 편집`, `사진 찍기`를 차례로 누르고 카메라를 허용하면 앱이 바로 종료된다. 카메라가 있는 실제 기기에서는 일어나지 않는 상황이다.

**Observed evidence**: 2026-12-23 `expo-image-picker` 58의 Development Build에서 확인했다. 충돌 기록은 `ImagePickerModule.launchLegacyImagePicker`에서 `UIImagePickerController`의 `sourceType`을 정하다가 난 `SIGABRT`를 가리킨다.

**Suspected cause**: 패키지가 카메라가 있는지 확인하지 않고 카메라를 연다. 네이티브 예외라 앱의 `try`로는 잡을 수 없다.

**What was tried**: 앱에서 카메라가 있는지 미리 묻는 방법을 찾았다. `expo-image-picker`는 이 정보를 주지 않고, `expo-device`는 [이 저장소에서 쓰지 않기로 했다](../decisions/observability.md).

**Proposed next step**: 시뮬레이터에서는 `사진 보관함에서 선택`으로 확인한다. `expo-image-picker`가 고쳐지면 이 파일을 지운다.
