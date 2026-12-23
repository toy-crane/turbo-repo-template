import { openURL } from "expo-linking";
import { useCallback, useState } from "react";
import { ScrollView, Text, View } from "react-native";

import { Button } from "@/shared/ui/button";

/** Takes the place of the whole app until a supported version is installed. */
export function UpdateRequiredScreen({ storeUrl }: { storeUrl: string }) {
  const [hasFailed, setHasFailed] = useState(false);

  const openStore = useCallback(() => {
    setHasFailed(false);
    openURL(storeUrl).catch(() => setHasFailed(true));
  }, [storeUrl]);

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="flex-1 justify-center gap-6 px-6"
      testID="update-required"
    >
      <View className="gap-3">
        <Text
          accessibilityRole="header"
          className="font-bold text-2xl text-foreground"
        >
          업데이트가 필요해요
        </Text>
        <Text className="text-base text-muted leading-6">
          앱을 계속 사용하려면 최신 버전으로 업데이트해 주세요.
        </Text>
      </View>

      <View className="gap-3">
        <Button accessibilityLabel="업데이트하기" onPress={openStore}>
          업데이트하기
        </Button>
        {hasFailed ? (
          <Text
            accessibilityLiveRegion="polite"
            className="text-center text-danger text-sm"
          >
            스토어에서 앱을 검색해 업데이트해 주세요.
          </Text>
        ) : null}
      </View>
    </ScrollView>
  );
}
