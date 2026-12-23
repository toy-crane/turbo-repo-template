import {
  afterEach,
  beforeEach,
  describe,
  expect,
  jest,
  test,
} from "@jest/globals";
import { fireEvent } from "@testing-library/react-native";
import { openURL } from "expo-linking";
import {
  act,
  renderRouter,
  screen,
  waitFor,
} from "expo-router/testing-library";
import { AppState } from "react-native";

import { queryClient } from "@/core/providers/query-provider";
import {
  createFakeSession,
  type FakeSupabaseOptions,
  resetFakeSupabase,
} from "@/shared/test/fake-supabase";

/**
 * The installed version is 1.9.0 in every test, from jest.setup.ts. The gate is
 * driven through the router because what it promises is about the whole app:
 * nothing else is left on screen.
 */

jest.mock("@/shared/supabase/client", () => ({
  getSupabaseClient: () =>
    (
      require("@/shared/test/fake-supabase") as typeof import("@/shared/test/fake-supabase")
    ).getFakeSupabase().client,
}));

jest.mock("@/screens/home/home-screen", () => {
  const React = require("react") as typeof import("react");
  const { View } = require("react-native") as typeof import("react-native");

  return {
    HomeScreen: () =>
      React.createElement(View, { accessibilityLabel: "Home placeholder" }),
  };
});

jest.mock("expo-linking", () => ({
  ...(jest.requireActual("expo-linking") as object),
  openURL: jest.fn(() => Promise.resolve(true)),
}));

const STORE_URL = "https://apps.apple.com/app/id1";
const TITLE = "업데이트가 필요해요";

let appStateListeners: ((status: "active") => void)[];

async function openApp(options: FakeSupabaseOptions = {}) {
  const supabase = resetFakeSupabase({
    session: createFakeSession(),
    ...options,
  });

  await renderRouter("./app", { initialUrl: "/" });

  return supabase;
}

/** Coming back from the store, or from any other app. */
async function returnToApp() {
  await act(async () => {
    for (const listener of appStateListeners) {
      listener("active");
    }

    await Promise.resolve();
  });
}

beforeEach(() => {
  appStateListeners = [];
  jest
    .spyOn(AppState, "addEventListener")
    .mockImplementation((_type, listener) => {
      appStateListeners.push(listener as (status: "active") => void);

      return { remove: () => undefined } as never;
    });
});

afterEach(() => {
  queryClient.clear();
  jest.restoreAllMocks();
});

describe("최소 버전보다 오래된 앱", () => {
  test("로그인했어도 업데이트 화면만 보이고 스토어를 연다", async () => {
    await openApp({
      minimumVersion: { store_url: STORE_URL, version: "1.10.0" },
    });

    await waitFor(() => expect(screen.getByText(TITLE)).toBeOnTheScreen());
    expect(screen.queryByLabelText("Home placeholder")).toBeNull();

    await act(() => {
      fireEvent.press(screen.getByLabelText("업데이트하기"));
    });

    expect(openURL).toHaveBeenCalledWith(STORE_URL);
  });

  test("로그인하기 전에도 막는다", async () => {
    await openApp({
      minimumVersion: { store_url: STORE_URL, version: "1.10.0" },
      session: null,
    });

    await waitFor(() => expect(screen.getByText(TITLE)).toBeOnTheScreen());
  });

  test("스토어를 열지 못하면 직접 찾는 방법을 알려 준다", async () => {
    jest.mocked(openURL).mockRejectedValueOnce(new Error("no handler"));
    await openApp({
      minimumVersion: { store_url: STORE_URL, version: "1.10.0" },
    });
    await waitFor(() => expect(screen.getByText(TITLE)).toBeOnTheScreen());

    await act(() => {
      fireEvent.press(screen.getByLabelText("업데이트하기"));
    });

    expect(
      await screen.findByText("스토어에서 앱을 검색해 업데이트해 주세요.")
    ).toBeOnTheScreen();
  });

  test("다시 확인하지 못해도 풀리지 않는다", async () => {
    const supabase = await openApp({
      minimumVersion: { store_url: STORE_URL, version: "1.10.0" },
    });
    await waitFor(() => expect(screen.getByText(TITLE)).toBeOnTheScreen());

    supabase.failMinimumVersion(new Error("offline"));
    await returnToApp();
    expect(screen.getByText(TITLE)).toBeOnTheScreen();
  });

  test("최소 버전을 지우고 앱으로 돌아오면 다시 쓸 수 있다", async () => {
    const supabase = await openApp({
      minimumVersion: { store_url: STORE_URL, version: "1.10.0" },
    });
    await waitFor(() => expect(screen.getByText(TITLE)).toBeOnTheScreen());

    supabase.setMinimumVersion(null);
    await returnToApp();

    await waitFor(() =>
      expect(screen.getByLabelText("Home placeholder")).toBeOnTheScreen()
    );
  });
});

describe("계속 쓸 수 있는 앱", () => {
  test("최소 버전과 같으면 막지 않는다", async () => {
    await openApp({
      minimumVersion: { store_url: STORE_URL, version: "1.9.0" },
    });

    await waitFor(() =>
      expect(screen.getByLabelText("Home placeholder")).toBeOnTheScreen()
    );
  });

  test("쓰는 도중에 최소 버전이 올라가면 앱으로 돌아올 때 막는다", async () => {
    const supabase = await openApp();
    await waitFor(() =>
      expect(screen.getByLabelText("Home placeholder")).toBeOnTheScreen()
    );

    supabase.setMinimumVersion({ store_url: STORE_URL, version: "1.10.0" });
    await returnToApp();

    await waitFor(() => expect(screen.getByText(TITLE)).toBeOnTheScreen());
  });
});
