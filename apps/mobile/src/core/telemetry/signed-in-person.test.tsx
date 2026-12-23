import { afterEach, beforeEach, expect, jest, test } from "@jest/globals";
import { setUser } from "@sentry/react-native";
import { router } from "expo-router";
import { act, renderRouter, waitFor } from "expo-router/testing-library";
import { OneSignal } from "react-native-onesignal";

import { queryClient } from "@/core/providers/query-provider";
import { getProductAnalytics } from "@/shared/telemetry/product-analytics";
import {
  createFakeSession,
  resetFakeSupabase,
} from "@/shared/test/fake-supabase";

/**
 * Who Sentry, PostHog and OneSignal think is holding the phone. Checked
 * together because getting one of them wrong looks the same to the person: the
 * next user of this device inherits the last one's reports or notifications.
 */

jest.mock("@/shared/supabase/client", () => ({
  getSupabaseClient: () =>
    (
      require("@/shared/test/fake-supabase") as typeof import("@/shared/test/fake-supabase")
    ).getFakeSupabase().client,
}));

jest.mock("@/screens/home/home-screen", () => ({ HomeScreen: () => null }));
jest.mock("@/screens/chat/chat-screen", () => ({ ChatScreen: () => null }));

const analytics = getProductAnalytics();

beforeEach(() => {
  analytics.reset();
  jest.clearAllMocks();
});

afterEach(() => {
  queryClient.clear();
});

test("로그인하면 세 서비스에 계정 ID를 알리고 이메일은 보내지 않는다", async () => {
  resetFakeSupabase({ session: createFakeSession("user-7") });
  await renderRouter("./app", { initialUrl: "/" });

  await waitFor(() => expect(OneSignal.login).toHaveBeenCalledWith("user-7"));
  expect(setUser).toHaveBeenLastCalledWith({ id: "user-7" });
  expect(analytics.identify).toHaveBeenCalledWith("user-7");
  expect(jest.mocked(OneSignal.initialize)).toHaveBeenCalledTimes(1);
});

test("로그아웃하면 세 서비스에서 계정을 지운다", async () => {
  const supabase = resetFakeSupabase({ session: createFakeSession() });
  await renderRouter("./app", { initialUrl: "/" });
  await waitFor(() => expect(analytics.identify).toHaveBeenCalled());

  await act(() => supabase.emit(null));

  await waitFor(() => expect(OneSignal.logout).toHaveBeenCalled());
  expect(setUser).toHaveBeenLastCalledWith(null);
  expect(analytics.reset).toHaveBeenCalledTimes(1);
});

test("로그인하지 않은 채 다시 열어도 새 방문자로 세지 않는다", async () => {
  resetFakeSupabase({ session: null });
  await renderRouter("./app", { initialUrl: "/" });

  await waitFor(() => expect(OneSignal.logout).toHaveBeenCalled());
  expect(analytics.reset).not.toHaveBeenCalled();
});

test("세션과 프로필을 확인하는 동안에는 화면을 기록하지 않는다", async () => {
  const supabase = resetFakeSupabase({
    holdProfile: true,
    session: createFakeSession(),
  });
  await renderRouter("./app", { initialUrl: "/" });
  await waitFor(() => expect(analytics.identify).toHaveBeenCalled());
  expect(analytics.screen).not.toHaveBeenCalled();

  await act(() => supabase.settleProfile());

  await waitFor(() => expect(analytics.screen).toHaveBeenCalledWith("/"));
});

test("로그인 전후로 잠깐 스치는 경로는 기록하지 않는다", async () => {
  const supabase = resetFakeSupabase({ session: null });
  await renderRouter("./app", { initialUrl: "/" });
  await waitFor(() => expect(analytics.screen).toHaveBeenCalled());

  await act(() => supabase.emit(createFakeSession()));
  await waitFor(() => expect(analytics.screen).toHaveBeenLastCalledWith("/"));

  await act(() => supabase.emit(null));
  await waitFor(() =>
    expect(analytics.screen).toHaveBeenLastCalledWith("/sign-in")
  );

  expect(jest.mocked(analytics.screen).mock.calls).toEqual([
    ["/sign-in"],
    ["/"],
    ["/sign-in"],
  ]);
});

test("화면을 옮기면 경로 이름을 한 번 기록한다", async () => {
  resetFakeSupabase({ session: createFakeSession() });
  await renderRouter("./app", { initialUrl: "/" });
  await waitFor(() => expect(analytics.screen).toHaveBeenCalledWith("/"));

  await act(() => router.push("/chat"));

  await waitFor(() => expect(analytics.screen).toHaveBeenCalledTimes(2));
  expect(analytics.screen).toHaveBeenLastCalledWith("/chat");
});
