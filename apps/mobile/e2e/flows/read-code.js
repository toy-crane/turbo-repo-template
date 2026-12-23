// 로컬 Supabase가 Mailpit으로 보낸 로그인 코드를 읽는다. 시드 계정은 같은 주소를 다시 쓰므로
// 코드를 요청한 뒤에 도착한 메일만 본다.
const CODE = /\b\d{6}\b/;
const mailpit = "http://127.0.0.1:54324/api/v1";
const deadline = Date.now() + 20_000;
// Mailpit과 이 컴퓨터의 시계가 조금 달라도 이번 코드를 놓치지 않게 한다.
const requestedAt = output.requestedAt - 2000;

output.code = "";

while (!output.code && Date.now() < deadline) {
  const found = json(
    http.get(`${mailpit}/search?query=${encodeURIComponent(`to:${EMAIL}`)}`)
      .body
  );
  const [newest] = found.messages;

  if (newest && new Date(newest.Created).getTime() >= requestedAt) {
    const mail = json(http.get(`${mailpit}/message/${newest.ID}`).body);
    const match = CODE.exec(mail.Text);

    if (match) {
      output.code = match[0];
    }
  }
}

if (!output.code) {
  throw new Error(`${EMAIL}로 온 로그인 코드가 없습니다.`);
}
