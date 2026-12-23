import { expect, jest, test } from "@jest/globals";
import { screen, userEvent } from "@testing-library/react-native";

import { renderWithProviders } from "@/shared/test/render-with-providers";
import { ProfileUnavailableScreen } from "./profile-unavailable-screen";

test("다시 불러오는 동안 버튼에서 진행 상태를 알리고 중복 실행을 막는다", async () => {
  const onRetry = jest.fn();

  await renderWithProviders(
    <ProfileUnavailableScreen isRetrying onRetry={onRetry} />
  );

  const button = screen.getByRole("button", {
    name: "프로필 다시 불러오기",
  });

  expect(button).toBeBusy();
  expect(button).toBeDisabled();

  await userEvent.setup().press(button);

  expect(onRetry).not.toHaveBeenCalled();
});
