import { ScrollView, Text, View } from "react-native";

import { Card, CardDescription, CardTitle } from "@/shared/ui/card";
import { Chip } from "@/shared/ui/chip";
import { Icon } from "@/shared/ui/icon";

const savedItems = [
  {
    category: "Theme",
    description:
      "background, foreground, surface 같은 역할 이름으로 색을 고릅니다.",
    title: "디자인 시스템 결정",
    tone: "accent",
  },
  {
    category: "Navigation",
    description:
      "Stack 헤더와 formSheet는 Expo Router의 네이티브 셸이 계속 소유합니다.",
    title: "네이티브 셸 경계",
    tone: "success",
  },
  {
    category: "UI",
    description: "Card, Chip, TextField와 Button은 앱이 직접 소유합니다.",
    title: "컴포넌트 소유 기준",
    tone: "warning",
  },
] as const;

export function SavedScreen() {
  return (
    <ScrollView
      className="bg-background"
      contentContainerClassName="gap-3 px-5 pt-5 pb-6"
      contentInsetAdjustmentBehavior="automatic"
    >
      <View className="mb-1 flex-row items-center gap-2">
        <Icon name="bookmark" testID="saved-bookmark-icon" tone="accent" />
        <Text className="font-semibold text-base text-foreground">
          저장한 결정
        </Text>
      </View>
      {savedItems.map((item) => (
        <Card
          accessibilityLabel={`Saved item ${item.title}. ${item.category}. ${item.description}`}
          accessible
          className="gap-3 p-5"
          key={item.title}
        >
          <Chip tone={item.tone}>{item.category}</Chip>
          <View className="gap-1.5">
            <CardTitle>{item.title}</CardTitle>
            <CardDescription>{item.description}</CardDescription>
          </View>
        </Card>
      ))}
    </ScrollView>
  );
}
