import { Text, View } from "react-native";

import { cn } from "./cn";
import { CORNER_STYLE } from "./corner-style";

const TONE_CLASS_NAME = {
  accent: { label: "text-accent-soft-foreground", root: "bg-accent-soft" },
  success: { label: "text-success-soft-foreground", root: "bg-success-soft" },
  warning: { label: "text-warning-soft-foreground", root: "bg-warning-soft" },
} as const;

export type ChipTone = keyof typeof TONE_CLASS_NAME;

/** A short label for what kind of thing it sits on. It is not a control. */
export function Chip({ children, tone }: { children: string; tone: ChipTone }) {
  const toneClassName = TONE_CLASS_NAME[tone];

  return (
    <View
      className={cn("self-start rounded-xl px-2 py-0.5", toneClassName.root)}
      style={CORNER_STYLE}
    >
      <Text className={cn("font-medium text-xs", toneClassName.label)}>
        {children}
      </Text>
    </View>
  );
}
