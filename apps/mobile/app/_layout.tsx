import "../global.css";

import { wrap } from "@sentry/react-native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";

import { useProtectedArea } from "@/core/navigation/protected-area";
import { getSettingsSheetOptions } from "@/core/navigation/settings-sheet";
import { usePushAccount } from "@/core/notifications/use-push-account";
import { QueryProvider } from "@/core/providers/query-provider";
import { useTelemetry } from "@/core/telemetry/use-telemetry";
import { AppThemeBridge, useAppTheme } from "@/core/theme/app-theme-bridge";
import { useRequiredUpdate } from "@/features/app-version/state/use-required-update";
import { AuthSessionProvider } from "@/features/auth/state/auth-session";
import { ProfileUnavailableScreen } from "@/screens/session/profile-unavailable-screen";
import { SessionCheckingScreen } from "@/screens/session/session-checking-screen";
import { SetupNeededScreen } from "@/screens/session/setup-needed-screen";
import { UpdateRequiredScreen } from "@/screens/session/update-required-screen";
import { startErrorReporting } from "@/shared/telemetry/error-reporting";

startErrorReporting();

function ThemedRootLayout() {
  const { background } = useAppTheme();
  const { area, isRetryingProfile, problem, retryProfile } = useProtectedArea();
  const requiredUpdate = useRequiredUpdate();

  usePushAccount();
  useTelemetry(requiredUpdate ? null : area);

  // Before everything else: an app too old to run cannot be trusted to read
  // the session or the profile correctly either.
  if (requiredUpdate) {
    return <UpdateRequiredScreen storeUrl={requiredUpdate.storeUrl} />;
  }

  if (area === "checking") {
    return <SessionCheckingScreen />;
  }

  if (area === "misconfigured") {
    return <SetupNeededScreen problem={problem ?? ""} />;
  }

  if (area === "profileUnavailable") {
    return (
      <ProfileUnavailableScreen
        isRetrying={isRetryingProfile}
        onRetry={retryProfile}
      />
    );
  }

  // The guards decide which group exists at all, so there is no screen to
  // navigate away from and no redirect to write. Expo Router also drops the
  // history of a group whose guard turns false, which is what keeps a signed
  // out person from swiping back into a protected screen — and what closes
  // onboarding the moment the profile is finished.
  return (
    <Stack
      screenOptions={{
        contentStyle: { backgroundColor: background },
        headerShown: false,
      }}
    >
      <Stack.Protected guard={area === "app"}>
        <Stack.Screen name="(tabs)" />
        {/*
          A conversation is pushed here rather than inside the tabs so the
          native push covers the tab bar. Hiding the bar from inside the tab
          navigator leaves its strip on screen on Android, where it swallows
          every touch meant for the composer.
        */}
        <Stack.Screen name="chat" options={{ headerShown: true }} />
        <Stack.Screen name="settings" options={getSettingsSheetOptions()} />
      </Stack.Protected>
      <Stack.Protected guard={area === "onboarding"}>
        <Stack.Screen name="(onboarding)" />
      </Stack.Protected>
      <Stack.Protected guard={area === "signedOut"}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
    </Stack>
  );
}

function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      {/*
        Wraps everything below it, including navigation, because the keyboard
        views inside screens read their position from this provider.
      */}
      <KeyboardProvider>
        <QueryProvider>
          <AppThemeBridge>
            <AuthSessionProvider>
              <ThemedRootLayout />
              {/* Beside the layout, so screens shown in its place keep it. */}
              <StatusBar style="auto" />
            </AuthSessionProvider>
          </AppThemeBridge>
        </QueryProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}

export default wrap(RootLayout);
