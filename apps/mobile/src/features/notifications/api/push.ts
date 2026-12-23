import { getMobileEnv } from "@env";
import { OneSignal } from "react-native-onesignal";

/**
 * Starts OneSignal without asking for anything. The permission prompt waits
 * for the 알림 switch, because iOS shows it once and a person who has not yet
 * seen what the app does tends to refuse it.
 */
export function startPush(): void {
  OneSignal.initialize(getMobileEnv().EXPO_PUBLIC_ONESIGNAL_APP_ID);
}

/**
 * Points this device's notifications at an account, or at nobody. Without the
 * second half the next person on this device would get the last one's.
 */
export function setPushUser(userId: string | null): void {
  if (userId) {
    OneSignal.login(userId);
  } else {
    OneSignal.logout();
  }
}

/** Both allowed by the device and not turned off in the app. */
export function readPushEnabled(): Promise<boolean> {
  return OneSignal.User.pushSubscription.getOptedInAsync();
}

export function turnPushOff(): void {
  OneSignal.User.pushSubscription.optOut();
}

/**
 * Turns push on, asking for the device permission when it is missing. Resolves
 * once the person has answered.
 *
 * `blocked` means they refused earlier and the system would not ask again, so
 * only the device settings can change it. Refusing just now is not that: they
 * have already said what they want. OneSignal can show its own way to the
 * settings, but on iOS only in English.
 */
export async function turnPushOn(): Promise<"answered" | "blocked"> {
  const isFirstTime = await OneSignal.Notifications.canRequestPermission();

  if (await OneSignal.Notifications.requestPermission(false)) {
    OneSignal.User.pushSubscription.optIn();

    return "answered";
  }

  return isFirstTime ? "answered" : "blocked";
}

export function onPushChange(listener: () => void): () => void {
  OneSignal.User.pushSubscription.addEventListener("change", listener);

  return () => {
    OneSignal.User.pushSubscription.removeEventListener("change", listener);
  };
}
