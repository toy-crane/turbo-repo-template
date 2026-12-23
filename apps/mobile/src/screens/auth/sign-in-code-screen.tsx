import { type ReactNode, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Text,
  type TextInputInstance,
  View,
} from "react-native";

import { OTP_LENGTH } from "@/features/auth/config/email-otp";
import {
  describeCodeSent,
  formatResendLabel,
} from "@/features/auth/state/email-code";
import { useCodeVerify } from "@/features/auth/state/use-code-verify";
import {
  AuthError,
  AuthLayout,
  AuthSubtitle,
} from "@/features/auth/ui/auth-layout";
import { signInLabels } from "@/features/auth/ui/sign-in-labels";
import { useFocusOnArrival } from "@/shared/navigation/use-screen-arrival";
import { Button } from "@/shared/ui/button";
import { CodeInput } from "@/shared/ui/code-input";

const VERIFY_PROGRESS_DELAY_MS = 1000;

function CodeInputTarget({
  attempt,
  children,
  isVerifying,
}: {
  attempt: number;
  children: ReactNode;
  isVerifying: boolean;
}) {
  const [visibleAttempt, setVisibleAttempt] = useState<number>();

  useEffect(() => {
    if (!isVerifying) {
      return;
    }

    const timer = setTimeout(() => {
      setVisibleAttempt(attempt);
    }, VERIFY_PROGRESS_DELAY_MS);

    return () => {
      clearTimeout(timer);
    };
  }, [attempt, isVerifying]);

  const showsProgress = isVerifying && visibleAttempt === attempt;

  return (
    <View className="min-h-14 justify-center">
      {showsProgress ? (
        <View
          accessibilityLabel={signInLabels.verifying}
          accessibilityRole="progressbar"
          accessibilityState={{ busy: true }}
          accessible
          className="min-h-14 flex-row items-center justify-center gap-2 px-2"
          testID="sign-in-code-checking"
        >
          <ActivityIndicator
            accessibilityElementsHidden
            colorClassName="accent-accent"
            importantForAccessibility="no-hide-descendants"
            size="small"
          />
          <Text className="flex-shrink text-center font-medium text-muted">
            {signInLabels.verifying}
          </Text>
        </View>
      ) : (
        children
      )}
    </View>
  );
}

export function SignInCodeScreen({ email }: { email: string }) {
  const form = useCodeVerify(email);
  const isWaiting = form.secondsLeft > 0;
  const codeRef = useFocusOnArrival<TextInputInstance>();

  return (
    <AuthLayout
      footer={
        <Button
          // The countdown is the whole message, so the accessible name has to
          // carry it too; a fixed name would read the same for all 60 seconds.
          accessibilityLabel={formatResendLabel(form.secondsLeft)}
          isDisabled={form.isBusy || isWaiting}
          isPending={form.pending === "resend"}
          onPress={form.resend}
          variant="tertiary"
        >
          {formatResendLabel(form.secondsLeft)}
        </Button>
      }
      subtitle={<AuthSubtitle>{describeCodeSent(email)}</AuthSubtitle>}
      title="코드를 입력해 주세요"
    >
      <View className="gap-2">
        <CodeInputTarget
          attempt={form.resetCount}
          isVerifying={form.pending === "verify"}
        >
          <CodeInput
            accessibilityLabel={signInLabels.code}
            isDisabled={form.isBusy}
            isInvalid={form.failure !== undefined}
            // Remounting clears the wrong code. The ref focuses the new input.
            key={form.resetCount}
            length={OTP_LENGTH}
            onChangeText={form.changeCode}
            ref={codeRef}
            testID="sign-in-code"
            value={form.code}
          />
        </CodeInputTarget>

        {form.failure ? (
          <AuthError testID="sign-in-error-code">
            {form.failure.message}
          </AuthError>
        ) : null}
      </View>
    </AuthLayout>
  );
}
