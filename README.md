# Turbo Repo Template

Bun, Turborepo, Ultracite, Expo와 Supabase로 만든 시작용 작업 공간입니다.
애플리케이션은 `apps/`에, 공유 패키지는 `packages/`에 추가합니다.

## 처음 실행할 때: 프로젝트 정보 설정

```bash
bun install
```

```bash
bun run setup
```

`bun run setup`은 프로젝트 슬러그, 표시 이름, 모바일 앱 식별자를 한 단계씩 묻습니다.
바꿀 필드마다 기존 값과 새 값을 보여주고, 사용자가 확인한 뒤에만 적용합니다.
질문은 한국어로 표시됩니다.

| 입력값 | 적용 위치 |
| --- | --- |
| 프로젝트 슬러그(영문 소문자 kebab-case, 첫 글자는 문자) | 루트 `package.json`의 `name`, Expo의 `slug`와 `scheme`, `supabase/config.toml`의 `project_id`와 로컬 Supabase 포트 |
| 표시 이름 | Expo의 `name` |
| 모바일 앱 식별자(완성된 reverse-DNS) | iOS의 `bundleIdentifier`, Android의 `package`, `supabase/config.toml`의 `[auth.external.apple]` `client_id` |

질문 없이 실행하려면 세 값을 모두 전달합니다.

```bash
bun run setup --project-slug aurora-notes --display-name "Aurora Notes" --mobile-app-id com.aurora.notes --yes
```

모바일 앱 식별자 하나를 두 플랫폼에 함께 사용하므로 iOS와 Android 규칙을 모두 충족해야 합니다.
하이픈과 밑줄, Java 또는 Kotlin 예약어는 사용할 수 없습니다.
프로젝트 슬러그는 Expo의 `scheme`이 되므로 숫자로 시작할 수 없습니다.

모든 식별자를 이미 바꾼 상태에서 다시 실행하면 현재 값을 보여주고 아무것도 수정하지 않습니다.
다시 적용하려면 `--force`를 전달합니다.
초기 설정은 위 표에 있는 필드만 수정하며 저장소 전체의 문자열을 치환하지 않습니다.
로컬 Supabase 스택을 시작하거나 중지하거나 초기화하지 않으며 환경 변수 파일도 읽거나 쓰지 않습니다.
로컬 PostgreSQL 데이터베이스의 실제 이름은 계속 `postgres`입니다.

로컬 Supabase 포트는 슬러그에서 계산하므로 앱마다 다릅니다. 이 템플릿으로 만든 앱 여러 개를 한 컴퓨터에서 함께 켤 수 있습니다.
드물게 다른 앱과 겹치면 `supabase/config.toml`의 포트를 직접 바꾸세요. 명령들은 모두 이 파일에서 포트를 읽습니다.
**이 문서에 나오는 `54321`과 `54324`는 템플릿의 포트입니다.** 새 앱의 주소는 `bun run db:status`에서 확인하세요.

이 템플릿으로 만든 앱에서는 Claude가 자기 PR을 직접 병합합니다. 직접 보고 병합할 변경은 [SECURITY.md](SECURITY.md)에서 확인하고, 앱에 맞지 않으면 고치세요.
병합 조건은 [Claude 병합](docs/decisions/claude-merges.md)에 있습니다.

## 첫날: 앱을 켜고 동작을 확인하기

로그인부터 첫 AI 답변까지 확인하는 순서입니다. Docker, Xcode나 Android Studio, [Maestro](#여정-테스트)가 필요합니다.

1. `bun run setup`으로 이름을 정하고 `bun run db:start`로 데이터베이스를 켭니다.
2. `.env.example`을 복사해 `apps/mobile/.env.local`과 `apps/api/.env.local`을 만듭니다.
   - Supabase 주소와 publishable key는 `bun run db:status`가 보여 줍니다.
   - Sentry, PostHog, OneSignal 값은 [운영 도구 준비](#처음-실행할-때-운영-도구-준비)에서 만듭니다.
   - Google 로그인을 아직 쓰지 않으면 `placeholder.apps.googleusercontent.com`을 두 client ID에 넣습니다. 이메일 로그인은 그대로 동작합니다.
   - Claude Code나 Codex를 쓰면 `connect-services` Skill이 이 단계와 4번의 OpenAI 연결을 대신합니다.
3. 정해진 AI 답변으로 가입, 첫 답변, 계정 삭제를 확인합니다. OpenAI 키가 필요 없습니다.

   ```bash
   bun run dev ios android --fixed-ai
   bun run e2e ios android
   ```

4. `apps/api/.env.local`에 `OPENAI_API_KEY`를 넣고 `bun run dev ios android`로 다시 켜서 실제 답변을 확인합니다.

## 처음 실행할 때: 프로젝트 전용 인증 설정

`bun run setup`은 앱 식별자만 바꿉니다. Google Cloud, Apple Developer와 원격 Supabase
프로젝트를 만들거나 자격 정보를 저장하지 않습니다. 템플릿으로 새 프로젝트를 시작한 사람은
이 절차를 직접 진행해야 합니다.

모든 설정을 첫날에 끝낼 필요는 없습니다.

| 필요한 시점 | 먼저 추가할 것 |
| --- | --- |
| 앱과 서버 실행 | Sentry, PostHog, OneSignal 연결 값([운영 도구 준비](#처음-실행할-때-운영-도구-준비)) |
| 로컬 이메일 로그인 개발 | `bun run setup`, 로컬 Supabase URL과 publishable key, Google client ID 자리를 채울 값([첫날](#첫날-앱을-켜고-동작을-확인하기)) |
| 원격 Supabase 사용 | 새 Supabase 프로젝트, 프로젝트 URL과 publishable key |
| Google 로그인 검증 | Google Cloud 프로젝트, Web·iOS·Android OAuth 클라이언트, Supabase Google Provider(로컬 또는 원격) |
| Apple 로그인 검증 | Apple Developer App ID와 capability, Supabase Apple Provider(로컬 또는 원격) |
| 원격 이메일 로그인 검증 | 전용 SMTP 발신자, 6자리 OTP 이메일 템플릿 |

이 템플릿에는 실제 OAuth client ID, client secret, 서명 자격 정보, SMTP 계정 또는 백엔드
비밀 값을 포함하지 않습니다. 새 프로젝트마다 다음 값을 새로 만드세요.

### 1. 앱 식별자 확정

먼저 `bun run setup`을 실행합니다.

```bash
bun run setup
```

실행 결과에서 다음 값을 확인합니다. 이후 제공자 설정의 값은 이 결과와 글자 하나까지 같아야
합니다.

| 확인할 값 | 사용하는 곳 |
| --- | --- |
| iOS bundle identifier | Google iOS OAuth client, Apple App ID, Supabase Apple Client IDs |
| Android package | Google Android OAuth client |
| Expo scheme | 앱 자체 링크가 필요한 향후 기능 |

bundle identifier나 package를 나중에 바꾸면 Google과 Apple 설정도 다시 만들어야 합니다.

### 2. Supabase 준비

로컬 이메일 로그인만 개발할 때는 원격 프로젝트가 필요하지 않습니다. `bun run db:start`로 로컬
스택을 시작하고 [Supabase 연결](#supabase-연결)에 따라 `apps/mobile/.env.local`에 로컬 API
URL과 publishable key를 넣습니다.

원격 환경이 필요하면 새 Supabase 프로젝트를 만든 뒤 다음 공개 값만
`apps/mobile/.env.local`에 넣습니다.

```dotenv
EXPO_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

`service_role`, secret key와 데이터베이스 비밀번호는 앱에 넣지 않습니다.
Google과 Apple 로그인은 원격 프로젝트가 없어도 검증할 수 있습니다. 앱이 브라우저 OAuth 대신
네이티브 `signInWithIdToken`을 사용하므로, Provider를 `supabase/config.toml`에 설정하면 로컬
스택이 ID 토큰을 검증합니다. 원격 프로젝트를 쓸 때는 `.env.local`이 해당 Provider를 설정한
프로젝트를 가리키는지 먼저 확인합니다. 이 템플릿은 로컬 값과 원격 값을 자동으로 바꾸지 않습니다.

### 3. Google 로그인 준비

이 템플릿은 Firebase를 추가하지 않는 Google Cloud 설정을 기본으로 사용합니다.
`google-services.json`과 `GoogleService-Info.plist`는 Google 로그인만을 위해 추가하지 않습니다.
Nitro Google Sign-In의 Expo config plugin, 공개 client ID와 iOS URL scheme을 사용합니다.

1. [Google Auth Platform](https://console.cloud.google.com/auth)을 열고 새 Google Cloud
   프로젝트를 만듭니다.
2. Branding, Audience와 Data Access를 설정합니다.
   - 앱이 External 테스트 상태라면 로그인 검증에 사용할 Google 계정을 Test users에 추가합니다.
   - `openid`, `https://www.googleapis.com/auth/userinfo.email`,
     `https://www.googleapis.com/auth/userinfo.profile`만 사용합니다. Google API 추가 scope는
     등록하지 않습니다.
3. 같은 Google Cloud 프로젝트에서 OAuth client를 만듭니다.

   | 유형 | 입력값 | 용도 |
   | --- | --- | --- |
   | Web application | Supabase callback URL(4번에서 등록) | 앱이 요청할 Google ID Token의 대상과 Supabase Provider 설정 |
   | iOS | `bun run setup`에서 정한 bundle identifier | iOS 네이티브 Google 로그인과 URL scheme |
   | Android | Android package와 서명 인증서 SHA-1 | Android Credential Manager에서 앱 신원 확인 |

4. Web client에 Authorized redirect URI를 등록합니다. 로컬 스택만 쓴다면 아래 주소 하나로
   충분합니다.

   ```text
   http://127.0.0.1:54321/auth/v1/callback
   ```

   원격 프로젝트도 쓴다면 그 callback도 함께 등록합니다.

   ```text
   https://<project-ref>.supabase.co/auth/v1/callback
   ```

   앱은 네이티브 `signInWithIdToken`만 사용하므로 이 주소로 실제 요청이 오지는 않습니다.
   Google이 Web client를 만들 때 요구하는 값이라 채웁니다.
5. 로컬 Development Build는 Expo 템플릿의 debug keystore로 서명합니다. 이 값은 프로젝트마다
   만들지 않고 그대로 복사하므로 머신과 worktree가 달라도 같습니다.

   ```text
   5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25
   ```

   직접 확인하려면 Android Development Build를 한 번 만든 뒤 keystore를 읽습니다.
   `apps/mobile/android`는 `bun run dev android`를 처음 실행할 때 생성됩니다.

   ```bash
   keytool -list -v -keystore apps/mobile/android/app/debug.keystore -storepass android -alias androiddebugkey
   ```

   Play 서명 값은 Google Play Console의 **Setup > App integrity**에서 확인합니다.
6. Android OAuth client는 서명 인증서마다 만듭니다. 최소한 실제로 사용하는 항목을 모두
   등록합니다.
   - 로컬 Development Build의 debug SHA-1
   - 배포 빌드의 release 또는 upload key SHA-1
   - Google Play에서 설치할 앱의 Play App Signing SHA-1
7. 공개 Web client ID와 iOS client ID를 `apps/mobile/.env.local`에 넣습니다.

   ```dotenv
   EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=<web-client-id>.apps.googleusercontent.com
   EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID=<ios-client-id>.apps.googleusercontent.com
   ```

   Android client ID는 앱 코드에 넣지 않습니다. Google은 package와 SHA-1로 Android 앱을
   확인합니다. Expo config plugin은 iOS client ID에 대응하는
   `com.googleusercontent.apps.<client-prefix>` URL scheme을 사용합니다.
8. Supabase에서 Google Provider를 활성화합니다. Client ID 목록에는 Web과 iOS client ID를
   쉼표로 연결하고 Web client ID를 첫 번째에 둡니다. nonce 검사는 끄지 않습니다.

   Android client ID는 넣지 않습니다. Android가 돌려주는 ID Token의 `aud`는 Web client ID이고
   Android client ID는 `azp`에만 들어가므로 Supabase가 검증에 사용하지 않습니다.

   **로컬 스택**은 `supabase/config.toml`을 읽습니다. client ID는 공개 값이지만 프로젝트마다
   달라서 `supabase/.env`에 두고 `config.toml`은 이름만 가리킵니다.
   [supabase/.env.example](supabase/.env.example)을 복사해 값을 채우세요.

   ```dotenv
   SUPABASE_AUTH_GOOGLE_CLIENT_IDS=<web-client-id>.apps.googleusercontent.com,<ios-client-id>.apps.googleusercontent.com
   ```

   값을 채운 뒤 `[auth.external.google]`의 `enabled`를 `true`로 바꾸고 스택을 다시 띄웁니다.
   변수가 비어 있으면 Supabase가 `env(...)` 문자열을 그대로 client ID로 씁니다. 그래서
   기본값은 `false`입니다.

   ```bash
   bun run db:stop && bun run db:start
   ```

   Client Secret은 로컬에서 필요하지 않습니다. ID 토큰 검증에는 secret을 사용하지 않습니다.

   **원격 프로젝트**는 Dashboard의 **Authentication > Sign In / Providers > Google**에서
   설정합니다. Client Secret에 Web client secret을 넣습니다.

Android에서 Google 버튼이 아무 반응 없이 끝나면 대부분 이 SHA-1 등록이 빠진 것입니다.
Credential Manager는 사용자가 창을 닫았을 때와 설정이 맞지 않을 때를 같은 값으로 알려 주므로
앱은 둘을 구분해서 알려 줄 수 없습니다. [문제 해결](#문제-해결)을 참고하세요.

Web client secret은 Supabase Dashboard에만 저장합니다. 모바일 환경 변수와 Git에는 넣지
않습니다. 자세한 내용은 [Expo Google 인증](https://docs.expo.dev/guides/google-authentication/),
[Nitro Google Sign-In 설정](https://react-native-nitro-google-sign-in.github.io/docs/setup/google-cloud),
[Supabase Google 로그인](https://supabase.com/docs/guides/auth/social-login/auth-google)을
참고하세요.

### 4. Apple 로그인 준비

Apple 로그인은 iOS 네이티브 방식만 사용합니다. Android와 웹용 Apple OAuth는 설정하지
않습니다.

1. [Apple Developer Identifiers](https://developer.apple.com/account/resources/identifiers/list)에서
   Explicit App ID를 만듭니다.
2. Bundle ID에는 `bun run setup`에서 정한 iOS bundle identifier를 그대로 입력합니다.
3. App ID의 capability에서 **Sign in with Apple**을 활성화합니다.
4. Supabase에서 Apple Provider를 활성화합니다. Client ID는 iOS bundle identifier입니다.

   로컬 스택은 `supabase/config.toml`의 `[auth.external.apple]`을 읽습니다. `client_id`는
   `bun run setup`이 `apps/mobile/app.json`의 bundle identifier와 같은 값으로 이미 채웠습니다.
   `enabled`를 `true`로 바꾸고 스택을 다시 띄우면 됩니다. Client Secret은 필요하지 않습니다.

   원격 프로젝트는 Dashboard의 **Authentication > Sign In / Providers > Apple**에서
   활성화하고 Client IDs에 같은 bundle identifier를 넣습니다.

이 템플릿은 네이티브 `signInWithIdToken`만 사용하므로 Services ID, 웹 callback, `.p8` signing
key와 6개월마다 바꿔야 하는 Apple OAuth secret이 필요하지 않습니다. 나중에 웹이나 Android에서
Apple 로그인을 추가한다면 별도의 웹 OAuth 설정이 필요합니다.

앱 설정에는 `expo-apple-authentication` config plugin과 `ios.usesAppleSignIn: true`가 있어야
합니다. 자세한 내용은 [Expo Apple 인증](https://docs.expo.dev/versions/latest/sdk/apple-authentication/),
[Supabase Apple 로그인](https://supabase.com/docs/guides/auth/social-login/auth-apple)을 참고하세요.

### 5. 이메일 OTP 준비

로컬 Supabase는 SMTP 설정이 필요하지 않습니다. `bun run db:start`가 시작한 Mailpit에서
이메일을 확인합니다.

원격 Supabase에서 실제 주소로 OTP를 보내려면 다음 설정을 추가합니다.

1. Supabase Dashboard의 **Authentication > SMTP Settings**에서 제품 전용 SMTP host, port,
   username, password, sender email과 sender name을 설정합니다.
2. 발신 서비스가 요구하는 도메인 DNS 인증을 완료합니다.
3. **Authentication > Email Templates**에서 **Magic Link**와 **Confirm signup** 템플릿을
   6자리 코드용으로 바꾸고 두 곳 모두에 `{{ .Token }}`을 넣습니다.
   `signInWithOtp`는 이미 가입한 주소에는 Magic Link 템플릿을, 처음 보는 주소에는
   Confirm signup 템플릿을 보냅니다. 한쪽만 바꾸면 나머지 한쪽이 앱에 없는 링크를 보냅니다.

   ```html
   <h2>로그인 코드</h2>
   <p>앱에 다음 코드를 입력하세요: {{ .Token }}</p>
   ```

   로컬 스택은 `supabase/templates/email-otp.html`과 `supabase/config.toml`이 같은 일을
   이미 해 둡니다.

4. Email Provider에서 가입을 허용하고 OTP 길이, 만료 시간, 다시 보내기 간격과 전송 한도를
   확인합니다. 이 템플릿의 기본값은 6자리, 1시간 만료입니다.
   **Confirm email**은 켜 둡니다. 끄면 누구나 남의 주소로 가입해 바로 세션을 얻습니다.
5. 실제 수신 주소로 전송과 코드 확인을 시험합니다.

Supabase 기본 메일 서버는 운영용이 아니며 수신 대상도 제한됩니다. 2026년 6월 이후 만든 Free
프로젝트는 기본 SMTP를 사용하는 동안 인증 이메일 템플릿을 바꿀 수 없으므로, 원격 OTP를
시험하기 전에 custom SMTP를 먼저 설정합니다. SMTP password는 Supabase Dashboard에만
저장합니다. 자세한 내용은 [Supabase 이메일 OTP](https://supabase.com/docs/guides/auth/auth-email-passwordless),
[Supabase custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp),
[Free 프로젝트 이메일 템플릿 변경 안내](https://supabase.com/changelog/46599-changes-to-email-template-customisation-on-free-tier)를
참고하세요.

### 6. Development Build 다시 만들기

Google client ID, iOS URL scheme, Apple capability 또는 인증용 네이티브 패키지가 바뀌면 기존
Development Build를 재사용할 수 없습니다. 생성된 `ios`와 `android` 폴더를 다시 만든 뒤 앱을
컴파일합니다.

```bash
cd apps/mobile
bunx expo prebuild --clean
```

```bash
bun run ios
bun run android
```

Expo Go와 Metro 재시작만으로는 Google 네이티브 로그인을 검증할 수 없습니다.

### 설정 완료 확인

- iOS bundle identifier가 Expo, Google iOS client와 Apple App ID에서 같다.
- Android package와 각 Android OAuth client의 package가 같다.
- 현재 설치본을 서명한 SHA-1이 Google에 등록되어 있다.
- Supabase Google Client IDs의 첫 값은 Web client ID다.
- Supabase Apple Client IDs에 iOS bundle identifier가 있다.
- `apps/mobile/.env.local`에는 공개 값만 있다.
- Web client secret, SMTP password, Supabase secret key와 `service_role`은 Git과 앱 번들에 없다.
- 원격 이메일 템플릿에는 링크 대신 `{{ .Token }}`이 있다.

## 처음 실행할 때: 운영 도구 준비

Sentry, PostHog, OneSignal의 연결 값은 필수입니다. 하나라도 없으면 앱이 빌드되지 않고 서버가 모든 요청에 실패로 답합니다.
세 서비스 모두 무료로 시작할 수 있습니다. PostHog 무료 요금제는 조직 하나에 프로젝트를 하나만 만들 수 있습니다.

Claude Code나 Codex에서 `connect-services` Skill을 실행하면 빠진 값을 찾아 프로젝트를 만들고, 기록이 실제로 도착하는지까지 확인합니다. 직접 하려면 아래 표를 따르세요.

| 서비스 | 만들 것 | 넣을 곳 |
| --- | --- | --- |
| [Sentry](https://sentry.io) | React Native 프로젝트와 Cloudflare Workers 프로젝트 | 앱은 `EXPO_PUBLIC_SENTRY_DSN`, 서버는 `SENTRY_DSN` |
| [PostHog](https://posthog.com) | 프로젝트 하나 | 앱은 `EXPO_PUBLIC_POSTHOG_PROJECT_TOKEN`과 `EXPO_PUBLIC_POSTHOG_HOST`, 서버는 `POSTHOG_PROJECT_TOKEN`과 `POSTHOG_HOST` |
| [OneSignal](https://onesignal.com) | 앱 하나 | 앱의 `EXPO_PUBLIC_ONESIGNAL_APP_ID` |

PostHog 주소는 프로젝트 지역에 따라 `https://us.i.posthog.com`이나 `https://eu.i.posthog.com`입니다.
개발 중에 생긴 기록은 `environment`가 `development`입니다. 대시보드에서는 `production`만 골라 보세요.

값만 넣으면 앱과 서버가 실행됩니다. 다음 작업은 필요한 때에 합니다.

- **실제 기기에서 알림 받기**: OneSignal의 **Settings > Push & in-app setup**에서 iOS에는 Apple Push 키(`.p8`)를, Android에는 Firebase 서비스 계정 키를 등록합니다. iOS는 Apple Developer에서 App ID에 Push Notifications와 App Groups도 켭니다. 앱에서는 설정의 `알림`을 켜야 받습니다.
- **TestFlight와 App Store용 iOS 빌드**: `apps/mobile/app.json`에서 `onesignal-expo-plugin`의 `mode`를 `production`으로 바꿉니다.
- **Release 빌드**: Sentry가 원래 코드 위치를 보여 주도록 빌드가 소스맵을 올립니다. `SENTRY_ORG`, `SENTRY_PROJECT`, `SENTRY_AUTH_TOKEN`을 빌드하는 곳의 환경 변수로 넣으세요. 올리지 않으려면 `SENTRY_DISABLE_AUTO_UPLOAD=true`를 넣습니다. 토큰은 비밀 값이므로 `EXPO_PUBLIC_` 이름으로 만들거나 Git에 넣지 않습니다.

무엇을 보내고 무엇을 보내지 않는지는 [오류와 사용 기록](docs/decisions/observability.md)과 [푸시 알림](docs/decisions/push-notifications.md)이 정합니다.

## 오래된 앱 막기

더는 지원하지 않는 버전을 쓰는 사람에게 업데이트 화면만 보여 줄 수 있습니다.
Supabase Dashboard의 Table Editor에서 `minimum_app_versions`에 행을 넣습니다.

| 열 | 값 |
| --- | --- |
| `platform` | `ios` 또는 `android` |
| `version` | 계속 쓸 수 있는 가장 낮은 버전. `1.4.0`처럼 숫자 세 개로 적습니다. |
| `store_url` | 스토어의 앱 주소. `https://`로 시작합니다. |

**새 버전을 스토어에서 받을 수 있게 된 뒤에 넣으세요.** 먼저 넣으면 사람들이 받을 수 없는 업데이트를 기다리게 됩니다.
앱을 다시 켜거나 다른 앱에서 돌아오면 적용됩니다. 행을 지우면 풀립니다.

## 로컬 이메일 로그인 확인

Google과 Apple은 각 프로젝트의 자격 정보가 있어야 확인할 수 있습니다.
이메일 코드 로그인은 로컬 스택만으로 처음부터 끝까지 확인할 수 있습니다.

로컬 Supabase는 메일을 밖으로 보내지 않고 Mailpit에 모읍니다.
`bun run db:start`을 실행한 뒤 <http://127.0.0.1:54324>에서 받은 메일을 볼 수 있습니다.

### 사람이 확인할 때

1. `bun run db:start`으로 로컬 스택을 켭니다.
2. `bun run dev ios` 또는 `bun run dev android`로 앱을 실행합니다.
3. 로그인 화면에서 **이메일로 계속하기**를 누르고, 이메일을 입력한 뒤 **인증 코드 받기**를 누릅니다.
   실행할 때마다 다른 주소를 사용하세요. 없는 주소면 계정이 새로 만들어집니다.
4. <http://127.0.0.1:54324>에서 방금 도착한 메일을 열고 6자리 코드를 확인합니다.
5. 앱에 코드를 입력합니다. 새 계정이면 닉네임 화면이 열립니다.
6. 닉네임을 정하고 **다음**, 아이디를 정하고 **시작하기**를 누르면 홈이 열립니다.
   두 값을 이미 정한 계정은 이 두 화면 없이 바로 홈으로 들어갑니다.
7. 설정 화면의 **로그아웃**을 누르면 이 기기의 세션만 끝나고 로그인 화면으로 돌아갑니다.

### AI 에이전트가 확인할 때

메일함을 눈으로 볼 수 없으므로 코드를 읽어 주는 명령을 사용합니다.

```bash
bun run auth:otp -- --email agent-20260809-01@example.test
```

이 명령은 해당 수신자에게 방금 도착한 코드만 표준 출력으로 보여줍니다.
코드를 요청하지도, 확인하지도, 세션을 만들지도 않습니다.
앱에서 코드를 요청한 뒤에 실행하세요.
실행할 때마다 다른 주소를 사용해야 예전 코드를 잘못 고르지 않습니다.
`EXPO_PUBLIC_SUPABASE_URL`이 로컬이 아니면 코드를 읽지 않고 종료합니다.
원격 프로젝트의 코드는 실제 받은 편지함에서 확인해야 합니다.

화면 검증은 `agent-device` 한 세션에서 다음 순서로 진행합니다.
세션을 여러 번 열지 말고, 끝나면 닫습니다.

1. 앱을 엽니다.
2. **이메일로 계속하기**를 누르고, 이번 실행에만 쓸 주소를 넣은 뒤 **인증 코드 받기**를 누릅니다.
3. 위 명령으로 코드를 읽습니다.
4. 인증 코드 입력에 코드를 넣습니다.
5. 닉네임 화면이 열렸는지 확인합니다. 새 주소로 로그인했으므로 프로필이 비어 있습니다.
6. 닉네임을 넣고 **다음**을 누릅니다.
   Android에서 닉네임 칸에 방금 넣은 코드가 들어가 있어도 앱 문제가 아닙니다.
   `agent-device`가 코드를 넣은 뒤 값을 다시 읽는데, 이때 화면이 이미 넘어가 있어
   닉네임 칸에 코드를 다시 칩니다. `agent-device 0.20.5`의 결함이며 앱 코드로는
   막을 수 없습니다. iOS는 `0.22.11`에서 고쳐졌고 Android는 아직 확인하지 않았습니다.
   확인만 하고 넘어가지 말고 닉네임을 반드시 직접 넣으세요.
   그대로 **다음**을 누르면 코드가 닉네임으로 저장됩니다.
   자세한 내용은 [모바일 테스트와 런타임 검증](docs/decisions/mobile-testing-and-verification.md)의
   보존할 근거를 읽으세요.
7. 아이디 입력에 이메일에서 만든 후보가 채워져 있는지, 잠시 뒤 사용할 수 있는 아이디
   표시가 나오는지 확인합니다. **시작하기**를 누릅니다.
8. 홈이 열렸는지 확인합니다.
9. 앱을 다시 시작해 온보딩 없이 홈이 열리는지 확인합니다.
10. Home 헤더의 **새 대화**를 눌러 대화 화면을 열고, 제목과 목록이 있는 답변을
    요청해 Markdown으로 나오는지 확인합니다. 뒤로 가기를 누르면 Home으로 돌아옵니다.
11. 설정에서 로그아웃합니다.
12. 로그인 화면으로 돌아왔는지 확인합니다.

10번을 실행하려면 [AI 채팅 API](#ai-채팅-api)가 떠 있어야 합니다.

Android에서는 헤더의 `설정 열기`를 누르면 Expo dev-client 메뉴가 열립니다.
설정 화면은 `bun run dev:goto android settings`로 엽니다.

화면 요소는 접근성 이름으로 찾습니다.
같은 이름을 React Native Testing Library 테스트도 사용합니다.

| 접근성 이름 | 위치 |
| --- | --- |
| `Google로 계속하기` | 로그인 화면 |
| `Apple로 계속하기` | 로그인 화면, iOS만 |
| `이메일로 계속하기` | 로그인 화면 버튼 |
| `이메일` | 이메일 화면 입력 |
| `인증 코드 받기` | 이메일 화면 버튼 |
| `인증 코드` | 인증 코드 화면 입력. 여섯 자리가 채워지면 바로 확인합니다 |
| `코드 다시 받기` | 인증 코드 화면 버튼 |
| `로그인 상태 확인 중` | 세션과 프로필 확인 중 화면 |
| `프로필 다시 불러오기` | 프로필을 읽지 못했을 때 화면 버튼 |
| `닉네임` | 닉네임 화면 입력 |
| `다음` | 닉네임 화면 버튼 |
| `아이디` | 아이디 화면 입력 |
| `아이디 확인 중` | 아이디 사용 가능 확인 중 표시 |
| `사용할 수 있는 아이디` | 아이디 사용 가능 표시 |
| `아이디 다시 확인하기` | 확인 요청이 실패했을 때 재시도 |
| `시작하기` | 아이디 화면 버튼 |
| `로그아웃` | 설정 화면 |
| `설정 닫기` | 설정 화면 닫기 버튼 |
| `프로필` | 설정 화면의 프로필 사진과 계정 섹션 항목 |
| `계정 삭제` | 프로필 화면 마지막 줄 |
| `사진 편집` | 프로필 화면의 사진과 문구 |
| `저장` | 프로필 화면 도구막대 |
| `메시지` | 대화 화면 입력 |
| `보내기` | 대화 화면 전송 버튼 |
| `답변 그만 받기` | 답변을 받는 동안의 전송 버튼 자리 |
| `답변 복사` | AI 답변 아래 아이콘 줄 |
| `답변 다시 받기` | AI 답변 아래 아이콘 줄 |
| `복사` | 메시지를 길게 눌러 여는 메뉴 항목 |
| `수정` | 메시지를 길게 눌러 여는 메뉴 항목 |
| `수정 그만두기` | 수정 상태의 그만두기 버튼 |
| `다시 시도하기` | 요청이 실패했을 때 오류 문구 옆 버튼 |
| `최신 메시지로 이동` | 이전 메시지를 읽을 때 입력창 위에 나타나는 버튼 |
| `새 대화` | Home 헤더의 새 대화 버튼 |
| `뒤로 가기` | 대화 화면 헤더의 뒤로 가기 버튼 |

온보딩 화면의 요소에는 `testID`도 있습니다.
`onboarding-nickname`, `onboarding-username`, `onboarding-username-checking`,
`onboarding-username-available`, `onboarding-username-suggestion`,
`onboarding-username-retry`, `onboarding-error-nickname`, `onboarding-error-username`입니다.
후보 버튼은 세 개가 같은 `testID`를 쓰고, 접근성 이름은 후보 값 자체입니다.

설정과 프로필 화면의 `testID`는 `settings-profile-photo`,
`settings-profile-name`, `settings-profile-username`, `profile-row`,
`sign-out-section`, `sign-out-button`, `profile-edit-photo`,
`profile-edit-photo-label`, `profile-nickname`, `profile-username`,
`profile-nickname-message`, `profile-username-message`,
`profile-username-suggestion`, `profile-username-policy`,
`profile-camera-denied`, `profile-save-failure`,
`account-deletion-section`, `delete-account-row`, `account-deletion-notice`,
`account-deletion-error`입니다.
검증 문구는 해당 상태일 때만 나타나므로 기본 상태에서는 찾을 수 없습니다.
`account-deletion-error`는 `account-deletion-notice` 자리를 대신하므로 둘이 같이
보이지 않습니다.

대화 화면의 요소에는 `testID`도 있습니다.

- 입력과 전송: `chat-composer-surface`, `chat-input`, `chat-send`, `chat-latest`
- 목록과 오류: `chat-list`, `chat-error`, `chat-retry`
- 메시지: `chat-message-row`, `chat-message-user`, `chat-message-assistant`
- 답변 아래 아이콘 줄: `chat-message-actions`
- 답변을 기다리는 동안: `chat-waiting`, `chat-waiting-sweep`
- 수정 상태: `chat-edit-notice`, `chat-edit-cancel`

`chat-send`는 한 자리의 이름입니다.
답변을 받는 동안에는 같은 `testID`가 중지 버튼을 가리킵니다.

`chat-composer-surface`는 입력창과 보내기 버튼을 함께 담은 영역입니다.
iOS 26 이상에서는 Liquid Glass이고 나머지 플랫폼에서는 같은 모양의 일반 surface입니다.
오류와 수정 안내는 이 영역 밖, 바로 위에 있습니다.

메시지 `testID`는 말풍선이 아니라 본문에 붙어 있습니다.
`chat-message-user`는 일반 텍스트이고 `chat-message-assistant`는 Markdown 렌더러입니다.
대화가 쌓이면 같은 이름이 여러 개가 되므로, 답변 하나를 이름으로 확인할 때는 새 대화를 열어 한 건만 보냅니다.

인증 코드 입력은 이름과 별개로 입력한 자릿수를 값으로 알려 줍니다.

관리자 API, `service_role`, 고정 JWT로 만든 세션은 로그인 확인으로 인정하지 않습니다.
이런 방법은 실제 인증 화면과 RLS 경로를 지나가지 않고, 서버 전용 비밀을 테스트 도구로 퍼뜨립니다.

### 데이터베이스와 통합 테스트

```bash
bun run db:test
bun run test:integration
```

`db:test`는 pgTAP으로 trigger, 권한, RLS를 확인합니다.
`db:lint`는 `public` 스키마의 함수를 정적으로 검사합니다.
`test:integration`은 실제 Supabase Auth와 Mailpit으로 가입부터 프로필 조회·수정까지 확인하고, 비밀번호로는 계정에 들어갈 수 없는지 확인합니다.
둘 다 로컬 스택이 켜져 있어야 합니다.
그래서 기본 `bun run test`에는 포함하지 않습니다.

### 원하는 화면을 바로 열기

`bun run dev`로 앱을 실행한 뒤, 이름을 붙인 장면을 명령 하나로 엽니다.
필요한 시드 계정으로 로그인하는 일까지 대신합니다.

```bash
bun run dev:goto ios settings
bun run dev:goto ios android onboarding
```

장면을 적지 않으면 전체 목록이 나옵니다.
기기가 이미 그 계정이면 로그인을 건너뜁니다. 로그인부터 다시 하려면 `--fresh`를 붙입니다.
새 장면은 `apps/mobile/e2e/scenes/`에 파일 하나로 추가하고, 계정 상태가 더 필요하면 `supabase/seeds/accounts.sql`에 더합니다.

### 여정 테스트

끊기면 안 되는 사용자 흐름을 실제 앱에서 확인합니다.
AI 답변이 정해진 API가 필요하므로 `--fixed-ai`로 세션을 시작합니다.

```bash
bun run dev ios android --fixed-ai
bun run e2e ios android
bun run e2e ios first-answer
```

두 명령 모두 [Maestro](https://docs.maestro.dev/)를 사용합니다. 한 번만 설치하면 됩니다.

```bash
brew tap mobile-dev-inc/tap
brew install mobile-dev-inc/tap/maestro
```

규칙은 [장면과 여정 테스트](docs/decisions/scenes-and-journeys.md)를 따릅니다.

## 자주 쓰는 명령

```bash
bun run dev ios
bun run dev:goto ios settings
bun run e2e ios
bun run dev:status
bun run dev:stop
bun run build
bun run check
bun run fix
bun run check-types
bun run test
bun run auth:otp -- --email <주소>
```

## 모바일 개발

Expo SDK 58 앱은 `apps/mobile`에 있습니다.
iOS와 Android 모두 앱 전용 Development Build를 사용합니다.

개발은 저장소 루트의 개발 세션 명령 하나로 시작합니다.
이 명령이 API와 Metro를 이 폴더 전용 포트로 띄우고, 이 폴더에 배정한 Simulator나 Emulator에서 앱을 엽니다.
앱이 Metro에 연결된 것을 확인한 뒤에 터미널을 돌려주고, 그다음부터는 백그라운드에서 계속 실행합니다.

```bash
bun run dev ios
bun run dev android
bun run dev ios android
bun run dev:status
bun run dev:stop
bun run dev:remove
```

플랫폼 인수는 필수입니다.
한 폴더에서 두 플랫폼을 함께 띄울 수 있습니다.
`bun run dev ios android`는 두 플랫폼을 한 줄로 함께 시작합니다. 기기 부팅과 fingerprint 계산은 두 플랫폼이 함께 진행하고, 빌드와 앱 열기는 적은 순서대로 합니다. 아무것도 실행 중이지 않으면 필요한 네이티브 준비를 모두 마친 뒤에 API와 Metro를 띄웁니다. 한 플랫폼이 실패해도 나머지는 계속 시작하고, 실패가 있으면 명령은 실패로 끝납니다.
이미 실행 중인 세션에 `bun run dev android`를 실행하면 iOS 세션이 살아 있는 채로 Android가 더해지고, 두 기기가 같은 API와 Metro에 붙습니다.
세션은 포트만 정하고 호스트는 앱이 정합니다. iOS는 `127.0.0.1`, Android Emulator는 `10.0.2.2`로 개발 컴퓨터에 닿습니다.
Metro 입력이나 환경이 바뀌어 API와 Metro를 다시 시작할 때는 붙어 있던 두 기기의 앱을 모두 다시 엽니다.

`bun run dev:status`는 모든 worktree의 slot, 포트, 프로세스, 붙은 플랫폼과 기기 배정을 보여 줍니다.
아무것도 바꾸지 않으므로 언제 실행해도 안전합니다.
배정된 기기는 이름으로 알아볼 수 있습니다. iOS Simulator는 배정하는 동안 `<slug>-slot-<번호>`라는 이름을 쓰고, Android Emulator는 표시 이름에 같은 표시가 들어갑니다. 풀로 돌아간 기기는 다시 풀 이름(`<slug>-dev-<번호>`)을 씁니다.

`bun run dev:stop`은 프로세스와 기기만 멈춥니다.
포트, 기기 배정, 설치한 앱과 로그인 상태는 그대로 두므로 다음 실행에서 이어집니다.
`bun run dev:remove`는 이 폴더에 배정한 기기를 초기화해 저장소 기기 풀로 돌려놓고 포트를 반납합니다.
Git worktree, 풀의 기기와 저장소 공용 빌드는 지우지 않습니다.

여러 Git worktree에서 같은 앱을 동시에 개발할 수 있습니다.
폴더마다 다른 포트와 다른 기기를 배정하고, 네이티브 빌드는 플랫폼과 native fingerprint가 같으면 저장소 전체에서 함께 씁니다.
Android 빌드를 새로 만들 때는 폴더별 Gradle 홈을 사용해 다른 worktree의 빌드 캐시와 섞이지 않습니다.
빌드가 끝난 뒤에는 이 폴더를 쓰는 Gradle daemon을 남기지 않습니다.
`dev:stop`은 이 캐시를 남기고, `dev:remove`는 해당 폴더의 Gradle 캐시도 지웁니다.
JavaScript만 바꾸면 다시 빌드하지 않습니다.
로컬 Supabase는 모든 폴더가 함께 쓰므로 개발 세션 명령이 시작하거나 중지하지 않습니다.
먼저 `bun run db:start`로 켜 두세요.

아래 앱별 명령은 수동 진단용입니다.
포트와 기기를 관리하지 않으므로 여러 worktree를 동시에 실행할 때는 쓰지 마세요.

```bash
bun run --cwd apps/mobile ios
bun run --cwd apps/mobile android
bun run --cwd apps/mobile start
bun run --cwd apps/mobile test:watch
```

저장소에 고정된 CLI로 로컬 기기 자동화 도구를 실행합니다.

```bash
bun run agent-device:doctor
```

### 모바일 UI 일관성 검토

모바일 화면, 공용 UI, 네이티브 셸, 스타일, 아이콘 또는 화면 문구를 바꾼 뒤에는 저장소 전용 검토 에이전트로 결정 계약과의 차이를 확인할 수 있습니다.
검토 에이전트는 읽기 전용이며 파일을 고치거나 앱을 실행하지 않습니다.
실제 화면에서만 확인할 수 있는 항목은 통과로 처리하지 않고 `UNVERIFIED`로 남깁니다.

| 도구 | 실행 위치 |
| --- | --- |
| Claude Code | `mobile-ui-consistency-reviewer` 하위 에이전트: [.claude/agents/mobile-ui-consistency-reviewer.md](.claude/agents/mobile-ui-consistency-reviewer.md) |
| Codex | [.codex/agents/mobile-ui-consistency-reviewer.toml](.codex/agents/mobile-ui-consistency-reviewer.toml) |
| 공용 검토 계약 | [.agents/reviewers/mobile-ui-consistency-reviewer.md](.agents/reviewers/mobile-ui-consistency-reviewer.md) |

## AI 채팅 API

`apps/api`는 Hono 앱이며 Cloudflare Workers에 배포합니다. 로컬에서도 같은 Workers 런타임으로 실행합니다.
`GET /health`는 인증 없이 서버 상태만 알려 주고, `POST /ai/chat`은 로그인한 사용자의 access token을 요구합니다.

1. [apps/api/.env.example](apps/api/.env.example)을 참고해 `apps/api/.env.local`을 만듭니다.

   ```dotenv
   OPENAI_API_KEY=<OpenAI API 키>
   SUPABASE_URL=http://127.0.0.1:54321
   SUPABASE_JWKS_URL=http://localhost:54321/auth/v1/.well-known/jwks.json
   SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   SENTRY_DSN=<Sentry DSN>
   POSTHOG_PROJECT_TOKEN=<PostHog 프로젝트 토큰>
   POSTHOG_HOST=https://us.i.posthog.com
   ```

2. 서버를 실행합니다. 3900 포트로 뜹니다.
   Next.js가 3000을 잡고 겹칠 때마다 1씩 올려 찾기 때문에 3000번대 앞쪽을 피했습니다.
   다른 포트를 쓰려면 끝에 `--port <번호>`를 붙입니다.

   ```bash
   bun run --cwd apps/api dev
   ```

3. `apps/mobile/.env.local`에 API 주소를 넣습니다.
   Simulator와 Emulator가 실제로 닿는 주소여야 하며, 자동으로 바꿔 주지 않습니다.

   | 실행 대상 | `EXPO_PUBLIC_API_URL` | `EXPO_PUBLIC_SUPABASE_URL` |
   | --- | --- | --- |
   | iOS Simulator | `http://127.0.0.1:3900` | `http://127.0.0.1:54321` |
   | Android Emulator | `http://10.0.2.2:3900` | `http://10.0.2.2:54321` |

   값을 바꾼 뒤에는 Metro를 다시 시작해야 번들에 반영됩니다.

모델은 서버 설정입니다. [apps/api/cloudflare.config.ts](apps/api/cloudflare.config.ts)의 `OPENAI_MODEL`에서 바꿉니다.
모바일 앱은 모델을 고르지 않고 요청에 모델 이름을 넣지 않습니다.
대화는 `useChat()` 메모리에만 있으므로 앱을 다시 시작하면 사라집니다.

### 배포

Worker 이름은 루트 `package.json`의 `name` 뒤에 `-api`를 붙인 값입니다. 먼저 `bun run setup`으로 이름을 정하세요.

1. Cloudflare에 로그인합니다.

   ```bash
   bun run --cwd apps/api cf auth login
   ```

2. `apps/api/.env.production.local`에 `.env.example`과 같은 이름으로 운영 값을 적습니다. Git은 이 파일을 무시합니다.
3. 처음에는 값과 함께 배포합니다.

   ```bash
   bun run --cwd apps/api deploy --secrets-file .env.production.local
   ```

4. `/health`가 `{"status":"ok"}`로 답하는지 확인합니다. 처음 배포한 직후 몇 초 동안은 주소가 준비되지 않아 404나 500이 나올 수 있으니 잠시 뒤 다시 확인하세요. Sentry나 PostHog 값이 빠졌으면 실패로 답하고, 빠진 이름이 Worker 로그에 남습니다.

그다음부터는 `bun run --cwd apps/api deploy`만 실행합니다. `--dry-run`을 붙이면 배포하지 않고 빌드와 설정만 확인합니다.

## 로컬 Supabase 스택

먼저 Docker를 실행해야 합니다.

```bash
bun run db:start
bun run db:status
bun run db:stop
bun run db:reset
bun run db:test
bun run db:lint
```

`db:lint`는 `public` 스키마만 검사합니다.
pgTAP은 `extensions` 스키마에 자체 함수를 많이 만들고 그 함수들이 검사 결과를 가리기 때문입니다.

`bun run db:start`는 API URL과 publishable key를 포함한 접속 정보를 출력합니다.
같은 정보는 `bun run db:status`로 다시 확인할 수 있습니다.

스택은 `db:start`를 실행한 폴더의 Edge Function을 실행합니다. 그 폴더를 지우면 계정 삭제가 실패합니다.
남아 있는 폴더에서 `bun run db:stop && bun run db:start`를 실행하면 풀립니다. 데이터는 그대로 남습니다.

## Supabase 스키마 변경

`supabase/schemas/`의 `.sql` 파일이 데이터베이스 구조의 원본입니다.
마이그레이션부터 직접 작성하지 마세요.

1. `supabase/schemas/`의 스키마 파일에 원하는 최종 상태를 작성합니다.
2. 마이그레이션을 생성합니다. 결과는 `supabase/migrations/<timestamp>_<name>.sql`에 저장됩니다.

   ```bash
   bun run db:diff -- -f <descriptive-name>
   ```

3. **생성된 마이그레이션은 초안으로 보고 검토 에이전트가 읽게 합니다.**
   파괴적인 변경, 권한과 RLS, 뷰와 함수의 보안, diff가 놓친 객체, 잠금과 실행 순서를 확인합니다.
4. 전체 마이그레이션 기록을 처음부터 재생합니다.

   ```bash
   bun run db:reset
   ```

5. 같은 로컬 스키마에서 공유 타입을 다시 생성합니다.
   결과는 `packages/supabase/src/database.types.ts`에 저장됩니다.

   ```bash
   bun run db:types
   ```

6. 데이터베이스 테스트를 실행합니다.
   테스트 파일은 `supabase/tests/*_test.sql`에 두고 pgTAP으로 작성합니다.

   ```bash
   bun run db:test
   ```

7. 스키마, 마이그레이션, 생성 타입과 관련 데이터베이스 테스트를 하나의 논리적 변경으로 커밋합니다.

이미 배포한 마이그레이션은 수정하지 마세요.
변경이 필요하면 앞으로 진행하는 새 마이그레이션을 추가합니다.
일반 마이그레이션 안에 임의의 `BEGIN` 또는 `COMMIT`을 넣지 마세요.
CI의 `Database` 작업이 PR마다 빈 데이터베이스에 마이그레이션을 처음부터 적용하고 데이터베이스 테스트를 실행합니다.

### 마이그레이션 검토

검토 에이전트는 읽기 전용입니다.
파일과 데이터베이스를 바꾸지 않습니다.
새로 재생하기, 데이터베이스 테스트, 운영 규모의 잠금 동작처럼 실행하지 못한 검사는 성공으로 처리하지 않고 `UNVERIFIED`로 보고합니다.

| 도구 | 실행 위치 |
| --- | --- |
| Claude Code | `supabase-reviewer` 하위 에이전트: [.claude/agents/supabase-reviewer.md](.claude/agents/supabase-reviewer.md) |
| Codex | [.codex/agents/supabase-reviewer.toml](.codex/agents/supabase-reviewer.toml) |
| 공용 검토 계약 | [.agents/reviewers/supabase-reviewer.md](.agents/reviewers/supabase-reviewer.md) |

### 스키마 파일 실행 순서

`supabase/config.toml`의 `schema_paths`는 `./schemas/*.sql`을 읽습니다.
Supabase는 파일을 이름의 사전순으로 실행합니다.
파일 이름에는 두 자리 숫자 접두사를 붙여 실행 순서를 바로 알 수 있게 합니다.
자세한 내용은 [supabase/schemas/README.md](supabase/schemas/README.md)를 참고하세요.

## 공유 데이터베이스 타입

`packages/supabase`는 `@repo/supabase`라는 타입 전용 패키지입니다.
모바일 앱과 앞으로 추가할 서버가 같은 `Database` 타입을 사용합니다.
런타임 의존성, 환경 변수 접근과 완성된 클라이언트는 이 패키지에 두지 않습니다.

`bun run db:types`는 `packages/supabase/src/database.types.ts`를 생성합니다.
이 파일을 직접 수정하지 마세요.
`packages/supabase/biome.jsonc`는 생성 결과를 그대로 유지하기 위해 이 파일만 lint 대상에서 제외합니다.
타입 생성에 실패하면 기존 파일을 그대로 남깁니다.

## Supabase 연결

Supabase URL과 publishable key는 사용자가 직접 설정합니다.

1. `bun run setup`으로 프로젝트 식별자를 설정합니다.
2. `bun run db:start`로 로컬 스택을 시작합니다.
3. 출력 결과나 `bun run db:status`에서 **API URL과 publishable key만** 확인합니다.
4. [apps/mobile/.env.example](apps/mobile/.env.example)을 참고해 `apps/mobile/.env.local`을 만듭니다.

   ```dotenv
   EXPO_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
   EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   ```

   이 두 값만으로는 모바일 앱을 실행할 수 없습니다. 같은 파일의 API URL과 Google client ID도
   [AI 채팅 API](#ai-채팅-api)와 [Google 로그인 준비](#3-google-로그인-준비)에 따라 모두 설정합니다.

5. 모바일 Development Build를 실행합니다.

   ```bash
   bun run dev ios
   ```

원격 Supabase 프로젝트를 사용하려면 같은 두 변수에 해당 프로젝트의 URL과 publishable key를 넣습니다.
`bun run setup`, `bun run db:start`와 모바일 실행 명령은 환경 변수 파일을 만들거나 덮어쓰지 않습니다.
로컬 값과 원격 값도 자동으로 전환하지 않습니다.

모바일 앱은 [apps/mobile/.env.example](apps/mobile/.env.example)에 선언한 값을 모두 필요로 합니다.
[apps/mobile/env.ts](apps/mobile/env.ts)가 Zod로 누락, 빈 값과 형식을 한 번에 확인합니다.
Expo가 앱 설정을 읽을 때 [apps/mobile/app.config.ts](apps/mobile/app.config.ts)가 같은 계약을 확인합니다.
따라서 `expo start`, `expo prebuild`, `expo run:*`, `expo export`는 하나라도 잘못되면 모든 문제의 변수 이름과 이유를 보여주고 종료합니다.

앱 코드는 검증된 환경 설정만 사용합니다. 새 공개 환경 변수는 [apps/mobile/env.ts](apps/mobile/env.ts)의
스키마와 정적으로 나열한 `process.env.EXPO_PUBLIC_...` 입력, [apps/mobile/.env.example](apps/mobile/.env.example)에 함께 추가합니다.
Expo가 번들할 때 점 표기법으로 직접 적은 이름만 값으로 바꾸므로 이름을 조립하거나 `process.env[name]`처럼 읽지 않습니다.

Supabase secret key, 데이터베이스 URL, 빌드 시점의 업로드 토큰처럼 기기에 전달하면 안 되는 값에는 `EXPO_PUBLIC_` 접두사를 붙이지 않습니다.
Expo는 접두사가 붙은 값만 번들에 넣습니다. 접두사가 없는 값은 앱 코드에서 읽어도 `undefined`이므로 모든 설치본에 값이 배포되는 일이 없습니다.

### 세션 저장 위치

로그인 세션은 디스크에 저장하기 전에 암호화합니다.
암호문은 앱의 SQLite 저장소에 둡니다.
AES-256-GCM 키는 로그인할 때 한 번 만들고, iOS keychain과 Android keystore를 사용하는 `expo-secure-store`에 저장합니다.
로그아웃하면 암호문과 키를 함께 지웁니다.
값이 변조되었거나 읽을 수 없으면 세션이 없는 것으로 처리합니다.
앱은 사용할 수 없는 상태로 실패하는 대신 사용자에게 다시 로그인을 요청합니다.

Supabase 세션에는 베어러 토큰이 들어 있습니다.
암호화하지 않으면 앱 파일을 읽을 수 있는 주체가 토큰도 평문으로 읽을 수 있습니다.

> **경고**: `EXPO_PUBLIC_` 값은 앱 번들에 그대로 들어가므로 공개 정보입니다.
> `service_role` 키나 secret key를 절대 넣지 마세요.
> `.env.local`은 Git에서 제외합니다.
> 저장소에는 변수 이름만 적은 예시 파일을 둡니다.

### 문제 해결

- **빌드나 앱이 환경 변수 누락을 보고할 때**: `.env.local`을 채우고 번들러를 다시 시작하세요. 오류 메시지에서 누락된 변수 이름을 확인할 수 있습니다.
- **앱이 로컬 API에 연결되지 않을 때**: `http://127.0.0.1:54321`은 iOS Simulator에서만 그대로 사용할 수 있습니다. Android Emulator는 `10.0.2.2`로 호스트의 loopback에 연결합니다. 실제 기기에서는 개발 컴퓨터의 LAN IP가 필요합니다. 사용하는 기기에서 접근할 수 있는 주소를 찾아 `EXPO_PUBLIC_SUPABASE_URL`에 넣으세요. 이 템플릿은 터널을 자동으로 만들거나 호스트 주소를 바꾸지 않습니다.
- **네이티브 모듈을 추가했을 때**: `expo-sqlite`처럼 네이티브 코드가 있는 의존성은 기존 Development Build에서 실행할 수 없습니다. `ios` 또는 `android` 명령으로 다시 빌드하세요.
- **Android에서 Google 버튼을 눌렀는데 아무 반응이 없을 때**: 앱이 취소로 처리한 것입니다. Credential Manager는 사용자가 창을 닫았을 때와 SHA-1, package, client ID가 맞지 않을 때를 같은 값으로 알려 주므로, 앱은 둘을 구분할 수 없습니다. 계정을 고른 뒤에 이렇게 되면 서명 지문 문제일 가능성이 큽니다. `adb logcat`에서 `NitroGoogleSignin` 경고를 확인하고, 지금 설치본을 서명한 SHA-1이 Android OAuth client에 등록되어 있는지 보세요. 배포 빌드라면 release 키와 Play App Signing 지문도 등록해야 합니다.
