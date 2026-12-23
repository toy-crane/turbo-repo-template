# AI 모델 라우팅

## 결정

- `apps/api`는 AI SDK의 OpenAI 연결 패키지(`@ai-sdk/openai`)로 OpenAI를 직접 호출한다. 중간에 AI Gateway를 두지 않는다.
- 모델 이름은 `apps/api/cloudflare.config.ts`의 `OPENAI_MODEL`로 관리한다. 모바일 앱은 모델을 고르거나 요청에 모델 이름을 넣지 않는다.
- OpenAI에 응답을 보관하지 않도록 모든 호출에 `store: false`를 지정한다.

## 경계

- 모델을 만드는 코드는 `apps/api/src/features/ai-chat/config.ts`에만 둔다. 나머지 코드는 AI SDK의 `LanguageModel`만 안다.
- API 키 `OPENAI_API_KEY`는 서버만 소유한다.
- 이 결정은 fallback 순서, 예산과 사용량 제한을 정하지 않는다.

## 이유

템플릿으로 만든 앱들이 OpenAI를 직접 호출한다. 템플릿도 같은 방식을 쓰면 앱을 시작한 뒤 서버를 다시 바꾸지 않아도 된다. 앱과 주고받는 형식과 스트리밍은 AI SDK가 맡으므로 Gateway를 빼도 모바일 코드는 달라지지 않는다.

대신 AI 회사를 바꿀 때 Gateway보다 코드를 더 고쳐야 한다. 그 범위를 줄이려고 모델을 만드는 자리를 한 파일로 모은다.

앱은 요청마다 대화 전체를 보낸다. 그래서 OpenAI에 대화를 남겨 둘 필요가 없다. OpenAI의 기본값은 보관이므로 직접 꺼야 한다.

## 재검토 조건

- 여러 회사의 모델을 함께 쓰거나 자주 바꿔야 할 때
- OpenAI 장애 때 다른 모델로 자동 전환해야 할 때
- OpenAI에 저장된 이전 응답을 이어 쓰는 기능이 필요할 때

## 계속 제외하는 대안

- Vercel AI Gateway: 모델과 회사를 문자열 하나로 바꿀 수 있지만 서버가 Vercel을 벗어난 뒤에도 Vercel 계정과 키를 따로 관리해야 한다. 위 재검토 조건에 해당할 때만 다시 검토한다.
