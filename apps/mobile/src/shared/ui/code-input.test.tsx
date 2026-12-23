import { expect, jest, test } from "@jest/globals";
import { fireEvent, screen } from "@testing-library/react-native";

import { renderWithProviders } from "@/shared/test/render-with-providers";
import { CodeInput } from "./code-input";

test("화면 읽기에는 칸이 아니라 입력창 하나만 나온다", async () => {
  await renderWithProviders(
    <CodeInput
      accessibilityLabel="인증 코드"
      length={6}
      onChangeText={jest.fn()}
      value="04"
    />
  );

  expect(screen.getByLabelText("인증 코드")).toHaveDisplayValue("04");
  expect(screen.queryByText("0")).not.toBeOnTheScreen();
  expect(
    screen.getByText("0", { includeHiddenElements: true })
  ).toBeOnTheScreen();
});

// A length limit on the input would let the system cut a paste before the app
// could look for the code in it.
test("코드보다 긴 글을 붙여 넣어도 자르지 않고 그대로 넘긴다", async () => {
  const onChangeText = jest.fn();
  await renderWithProviders(
    <CodeInput
      accessibilityLabel="인증 코드"
      length={6}
      onChangeText={onChangeText}
      value=""
    />
  );
  const input = screen.getByLabelText("인증 코드");

  expect(input.props.maxLength).toBeUndefined();
  await fireEvent.changeText(input, "인증 코드는 048860입니다");
  expect(onChangeText).toHaveBeenCalledWith("인증 코드는 048860입니다");
});
