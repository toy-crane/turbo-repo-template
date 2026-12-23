import type { ReactNode } from "react";
import { Text, View, type ViewProps } from "react-native";

import { cn } from "./cn";
import { CORNER_STYLE } from "./corner-style";

const TONE_CLASS_NAME = {
  default: "bg-surface",
  secondary: "bg-surface-secondary",
} as const;

export interface CardProps extends ViewProps {
  tone?: keyof typeof TONE_CLASS_NAME;
}

/** One piece of content lifted off the background. */
export function Card({
  className,
  style,
  tone = "default",
  ...props
}: CardProps) {
  return (
    <View
      {...props}
      className={cn(
        "overflow-hidden rounded-3xl p-4 shadow-surface",
        TONE_CLASS_NAME[tone],
        className
      )}
      style={[CORNER_STYLE, style]}
    />
  );
}

export function CardTitle({ children }: { children: ReactNode }) {
  return (
    <Text className="font-medium text-foreground text-lg">{children}</Text>
  );
}

export function CardDescription({ children }: { children: ReactNode }) {
  return <Text className="text-base text-muted">{children}</Text>;
}
