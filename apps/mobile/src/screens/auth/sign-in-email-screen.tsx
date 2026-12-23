import type { TextInputInstance } from "react-native";
import { View } from "react-native";

import { useEmailRequest } from "@/features/auth/state/use-email-request";
import { AuthError, AuthLayout } from "@/features/auth/ui/auth-layout";
import { signInLabels } from "@/features/auth/ui/sign-in-labels";
import { useFocusOnArrival } from "@/shared/navigation/use-screen-arrival";
import { Button } from "@/shared/ui/button";
import { TextField } from "@/shared/ui/text-field";

/**
 * The address step.
 *
 * No visible label above the field: the placeholder says what goes in it and
 * the accessibility name carries the same word, so a label would only repeat
 * itself and push the field down.
 */
export function SignInEmailScreen({
  onSent,
}: {
  onSent: (email: string) => void;
}) {
  const form = useEmailRequest(onSent);
  const inputRef = useFocusOnArrival<TextInputInstance>();

  return (
    <AuthLayout
      footer={
        <Button
          accessibilityLabel={signInLabels.submitEmail}
          isDisabled={form.isBusy || !form.isSendable}
          isPending={form.isBusy}
          onPress={form.submit}
        >
          {signInLabels.submitEmail}
        </Button>
      }
      title="이메일 주소를 입력해 주세요"
    >
      <View className="gap-2">
        <TextField
          accessibilityLabel={signInLabels.email}
          autoCapitalize="none"
          autoComplete="email"
          inputMode="email"
          isInvalid={form.failure !== undefined}
          onChangeText={form.changeEmail}
          // Guarded like the button below it: the return key is the same
          // action, so it must not reach states the button declares closed.
          onSubmitEditing={
            form.isBusy || !form.isSendable ? undefined : form.submit
          }
          placeholder="you@example.com"
          ref={inputRef}
          returnKeyType="send"
          testID="sign-in-email"
          value={form.email}
        />

        {form.failure ? (
          <AuthError testID="sign-in-error-email">
            {form.failure.message}
          </AuthError>
        ) : null}
      </View>
    </AuthLayout>
  );
}
