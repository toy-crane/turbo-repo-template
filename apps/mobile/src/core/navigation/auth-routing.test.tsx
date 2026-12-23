import { afterEach, beforeEach, expect, jest, test } from "@jest/globals";
import { AuthRetryableFetchError } from "@supabase/supabase-js";
import { fireEvent } from "@testing-library/react-native";
import {
  act,
  renderRouter,
  screen,
  waitFor,
} from "expo-router/testing-library";

import { queryClient } from "@/core/providers/query-provider";
import {
  createFakeSession,
  resetFakeSupabase,
} from "@/shared/test/fake-supabase";

jest.mock("@/shared/supabase/client", () => ({
  getSupabaseClient: () =>
    (
      require("@/shared/test/fake-supabase") as typeof import("@/shared/test/fake-supabase")
    ).getFakeSupabase().client,
}));

// The tab screens pull in native UI this test does not need; the route names
// are what it checks.
jest.mock("@/screens/home/home-screen", () => {
  const React = require("react") as typeof import("react");
  const { View } = require("react-native") as typeof import("react-native");

  return {
    HomeScreen: () =>
      React.createElement(View, { accessibilityLabel: "Home placeholder" }),
  };
});

beforeEach(() => {
  queryClient.clear();
  resetFakeSupabase();
});

afterEach(async () => {
  await queryClient.cancelQueries();
  queryClient.clear();
});

test("저장된 세션을 읽는 동안에는 로그인 화면도 앱 화면도 보여주지 않는다", async () => {
  const fake = resetFakeSupabase({
    holdSession: true,
    session: createFakeSession(),
  });

  await renderRouter("./app", { initialUrl: "/" });

  expect(screen.getByLabelText("로그인 상태 확인 중")).toBeOnTheScreen();
  expect(screen.queryByLabelText("Google로 계속하기")).toBeNull();
  expect(screen.queryByLabelText("Home placeholder")).toBeNull();

  await act(() => {
    fake.settleSession();
  });

  await waitFor(() => {
    expect(screen.getByLabelText("Home placeholder")).toBeOnTheScreen();
  });
});

test("유효한 세션이 있으면 로그인 화면 없이 앱 화면을 연다", async () => {
  const fake = resetFakeSupabase({ session: createFakeSession() });
  const router = await renderRouter("./app", { initialUrl: "/" });

  await waitFor(() => {
    expect(screen.getByLabelText("Home placeholder")).toBeOnTheScreen();
  });

  expect(router.getPathname()).toBe("/");
  // Restoring a session must not reopen a provider's account UI.
  expect(fake.auth.signInWithIdToken).not.toHaveBeenCalled();
});

test("세션이 없으면 로그인 화면을 연다", async () => {
  const router = await renderRouter("./app", { initialUrl: "/" });

  await waitFor(() => {
    expect(screen.getByLabelText("Google로 계속하기")).toBeOnTheScreen();
  });

  expect(router.getPathname()).toBe("/sign-in");
  expect(screen.queryByLabelText("Home placeholder")).toBeNull();
});

test("더 쓸 수 없는 세션이면 로그인 화면을 연다", async () => {
  resetFakeSupabase({ sessionError: new Error("Invalid Refresh Token") });

  await renderRouter("./app", { initialUrl: "/" });

  await waitFor(() => {
    expect(screen.getByLabelText("Google로 계속하기")).toBeOnTheScreen();
  });
});

test("연결이 끊겨 확인하지 못한 세션은 로그아웃으로 다루지 않는다", async () => {
  const fake = resetFakeSupabase({
    sessionError: new AuthRetryableFetchError("Failed to fetch", 0),
  });

  await renderRouter("./app", { initialUrl: "/" });

  await waitFor(() => {
    expect(screen.getByTestId("profile-unavailable")).toBeOnTheScreen();
  });

  // The refresh token is still good, so an offline launch must not cost the
  // person a new sign-in.
  expect(screen.queryByLabelText("Google로 계속하기")).toBeNull();
  expect(fake.auth.signOut).not.toHaveBeenCalled();

  // Supabase announces a refresh that worked before it answers the caller.
  fake.auth.getSession.mockImplementationOnce(() => {
    const session = createFakeSession();

    fake.emit(session);

    return Promise.resolve({ data: { session }, error: null });
  });

  await act(() => {
    fireEvent.press(
      screen.getByRole("button", { name: "프로필 다시 불러오기" })
    );
  });

  await waitFor(() => {
    expect(screen.getByLabelText("Home placeholder")).toBeOnTheScreen();
  });
});

test("다른 곳에서 삭제한 계정이면 로그인 화면으로 돌아간다", async () => {
  resetFakeSupabase({ accountIsGone: true, session: createFakeSession() });

  await renderRouter("./app", { initialUrl: "/" });

  await waitFor(() => {
    expect(screen.getByLabelText("Google로 계속하기")).toBeOnTheScreen();
  });
});

test("세션이 끝나면 캐시를 비우고 로그인 화면으로 보낸다", async () => {
  const fake = resetFakeSupabase({ session: createFakeSession() });
  const router = await renderRouter("./app", { initialUrl: "/" });

  await waitFor(() => {
    expect(screen.getByLabelText("Home placeholder")).toBeOnTheScreen();
  });

  queryClient.setQueryData(["notes"], ["이전 사용자의 데이터"]);

  await act(() => {
    fake.emit(null);
  });

  await waitFor(() => {
    expect(router.getPathname()).toBe("/sign-in");
  });

  expect(screen.queryByLabelText("Home placeholder")).toBeNull();
  // Nothing of theirs is left for whoever signs in on this device next.
  expect(queryClient.getQueryData(["notes"])).toBeUndefined();
});
