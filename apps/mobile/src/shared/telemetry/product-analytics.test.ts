import { afterEach, beforeEach, expect, jest, test } from "@jest/globals";

/**
 * The real PostHog client, because what matters here is what it remembers
 * between two launches. Only the file and the network are replaced.
 */
jest.unmock("posthog-react-native");

const mockFile = new Map<string, string>();

jest.mock("expo-sqlite/kv-store", () => ({
  __esModule: true,
  default: {
    getItem: (key: string) => Promise.resolve(mockFile.get(key) ?? null),
    getItemSync: (key: string) => mockFile.get(key) ?? null,
    removeItemSync: (key: string) => mockFile.delete(key),
    setItemSync: (key: string, value: string) => {
      mockFile.set(key, value);
    },
  },
}));

type ProductAnalytics = typeof import("./product-analytics");

/** A fresh module is a fresh launch; the file is what survives it. */
function launchApp(): ProductAnalytics {
  let launched: ProductAnalytics | undefined;

  jest.isolateModules(() => {
    launched = require("./product-analytics") as ProductAnalytics;
  });

  return launched as ProductAnalytics;
}

/** Long enough for the client's own delayed write to reach the file. */
function closeApp() {
  jest.advanceTimersByTime(1000);
}

beforeEach(() => {
  mockFile.clear();
  jest.useFakeTimers();
  jest
    .spyOn(globalThis, "fetch")
    .mockImplementation(() => Promise.resolve(Response.json({ status: 1 })));
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

test("꺼져 있는 동안 로그인이 풀렸으면 다시 열 때 앞사람과 끊는다", () => {
  const first = launchApp();
  first.setProductAnalyticsUser("user-1");
  expect(first.getProductAnalytics().getDistinctId()).toBe("user-1");
  closeApp();

  const second = launchApp();
  second.setProductAnalyticsUser(null);

  const distinctId = second.getProductAnalytics().getDistinctId();
  expect(distinctId).not.toBe("user-1");
  expect(distinctId).not.toBe("");
});

test("로그인한 적 없는 기기는 다시 열어도 같은 방문자다", () => {
  const first = launchApp();
  first.setProductAnalyticsUser(null);
  const visitor = first.getProductAnalytics().getDistinctId();
  closeApp();

  const second = launchApp();
  second.setProductAnalyticsUser(null);

  expect(second.getProductAnalytics().getDistinctId()).toBe(visitor);
});
