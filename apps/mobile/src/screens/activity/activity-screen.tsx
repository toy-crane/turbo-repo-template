import { ScrollView, Text, View } from "react-native";

import { Card, CardDescription, CardTitle } from "@/shared/ui/card";
import { Chip } from "@/shared/ui/chip";

const activityPatterns = [
  {
    category: "Theme",
    description: "Canonical color tokens were resolved for light and dark.",
    title: "Theme tokens synced",
    tone: "accent",
  },
  {
    category: "Shell",
    description: "The native Stack toolbar remained the route owner.",
    title: "Native shell verified",
    tone: "success",
  },
  {
    category: "UI",
    description: "App-owned components rendered inside the screen body.",
    title: "Component previewed",
    tone: "warning",
  },
] as const;

const activityItems = Array.from({ length: 18 }, (_, index) => {
  const pattern = activityPatterns[index % activityPatterns.length];

  if (!pattern) {
    throw new Error("Activity pattern is missing");
  }

  return {
    ...pattern,
    position: index + 1,
    time: `${index + 1}m ago`,
  };
});

export function ActivityScreen() {
  return (
    <ScrollView
      className="bg-background"
      contentContainerClassName="gap-3 px-5 pt-5 pb-6"
      contentInsetAdjustmentBehavior="automatic"
    >
      {activityItems.map((item) => (
        <Card
          accessibilityLabel={`Activity item ${item.position}. ${item.title}. ${item.category}. ${item.description} ${item.time}`}
          accessible
          className="gap-3 p-4"
          key={item.position}
          tone="secondary"
        >
          <View className="flex-row items-center justify-between">
            <Chip tone={item.tone}>{item.category}</Chip>
            <Text className="text-muted text-xs">{item.time}</Text>
          </View>
          <View className="gap-1">
            <CardTitle>
              {`${item.title} ${item.position.toString().padStart(2, "0")}`}
            </CardTitle>
            <CardDescription>{item.description}</CardDescription>
          </View>
        </Card>
      ))}
    </ScrollView>
  );
}
