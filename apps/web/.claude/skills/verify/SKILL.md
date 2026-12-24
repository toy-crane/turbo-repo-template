---
name: verify
description: "Check a change to the web site by building it, opening the built pages, and trying to break them. Use before shipping any change to what apps/web renders, but not for docs or type-only changes."
---

`apps/web`에는 테스트가 없다. CI가 통과해도 페이지가 제대로 보이는지는 아무도 확인하지 않았다.
모든 명령은 `apps/web`에서 실행한다.

1. 빌드해서 연다. `preview`는 `dist/`를 보여 주므로 고칠 때마다 다시 빌드한다.

   ```bash
   SUPPORT_EMAIL=help@example.test bun run build
   bun run preview --port <빈 포트>
   ```

   주소는 출력된 `http://localhost:<포트>`를 그대로 쓴다. `127.0.0.1`로는 열리지 않는다.
2. 바뀐 페이지를 화면 없는 브라우저로 열고 스크린샷을 직접 본다. 200 응답은 화면에 대해 아무것도
   알려 주지 않는다.
3. 깨뜨려 본다.
   - 휴대폰 폭(390px)에서 `scrollWidth`가 `innerWidth`보다 크지 않은지, 다크 모드에서 글자가 읽히는지
   - 모든 페이지의 링크가 200인지, 없는 주소가 404인지
   - `/terms`, `/privacy`, `/delete-account`가 주소 끝의 `/` 유무와 관계없이 열리는지. 스토어에 등록하는
     주소다.
   - `/delete-account`에 앱 이름과 `mailto:` 링크가 있는지, `SUPPORT_EMAIL=` 로 빌드하면 준비 중이라는
     문구가 나오는지, 적힌 메뉴 순서와 삭제되는 정보가 지금 앱과 같은지
4. 실행한 것과 본 것을 스크린샷과 함께 PR에 적는다. 확인하지 못한 것도 적는다. 빌드나 실행이 안
   되면 오류를 그대로 남긴다.
5. `bunx astro preview stop`으로 끈다. 그러지 않으면 뒤에서 계속 실행된다.
