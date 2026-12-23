import { type ReactNode, useCallback, useRef } from "react";
import {
  ActivityIndicator,
  type LayoutChangeEvent,
  Pressable,
  type PressableProps,
  type PressableStateCallbackType,
  Text,
  View,
} from "react-native";

import { cn } from "./cn";

type ButtonSize = "lg" | "md" | "sm";

type ButtonVariant =
  | "danger"
  | "danger-soft"
  | "ghost"
  | "outline"
  | "primary"
  | "secondary"
  | "tertiary";

export interface ButtonProps
  extends Omit<PressableProps, "children" | "disabled"> {
  children: ReactNode;
  className?: string;
  isDisabled?: boolean;
  isPending?: boolean;
  size?: ButtonSize;
  startContent?: ReactNode;
  variant?: ButtonVariant;
}

const VARIANT_CLASS_NAME: Record<
  ButtonVariant,
  { label: string; root: string; spinner: string }
> = {
  danger: {
    label: "text-danger-foreground",
    root: "bg-danger active:bg-danger-hover",
    spinner: "accent-danger-foreground",
  },
  "danger-soft": {
    label: "text-danger-soft-foreground",
    root: "bg-danger-soft active:bg-danger-soft-hover",
    spinner: "accent-danger-soft-foreground",
  },
  ghost: {
    label: "text-default-foreground",
    root: "bg-transparent active:bg-default-soft",
    spinner: "accent-default-foreground",
  },
  outline: {
    label: "text-default-foreground",
    root: "border border-border bg-transparent active:bg-default-soft",
    spinner: "accent-default-foreground",
  },
  primary: {
    label: "text-accent-foreground",
    root: "bg-accent active:bg-accent-hover",
    spinner: "accent-accent-foreground",
  },
  secondary: {
    label: "text-accent-soft-foreground",
    root: "bg-default active:bg-default-hover",
    spinner: "accent-accent-soft-foreground",
  },
  tertiary: {
    label: "text-default-foreground",
    root: "bg-default active:bg-default-hover",
    spinner: "accent-default-foreground",
  },
};

/**
 * Heights are minimums and the label is never capped, so the box grows with
 * the system text size instead of clipping it. The side padding leaves room
 * for the leading slot, which hangs outside the centred label.
 */
const SIZE_CLASS_NAME: Record<
  ButtonSize,
  { label: string; leading: string; root: string }
> = {
  lg: {
    label: "text-lg",
    leading: "-translate-x-2.5",
    root: "min-h-14 rounded-4xl px-9 py-3.5",
  },
  md: {
    label: "text-base",
    leading: "-translate-x-2",
    root: "min-h-12 rounded-3xl px-8 py-3",
  },
  sm: {
    label: "text-sm",
    leading: "-translate-x-1.5",
    root: "min-h-10 rounded-3xl px-[30px] py-2.5",
  },
};

/** iOS's own corner shape. Tailwind has no utility for it. */
const CORNER_STYLE = { borderCurve: "continuous" } as const;

/**
 * The app's general React Native button.
 *
 * Pending is a state of the same action: the label and box stay in place while
 * the leading content becomes a spinner. Width remains a layout decision for
 * the parent or call site.
 */
export function Button({
  accessibilityState,
  children,
  className,
  isDisabled = false,
  isPending = false,
  onLayout,
  size = "md",
  startContent,
  style,
  variant = "primary",
  ...props
}: ButtonProps) {
  const variantClassName = VARIANT_CLASS_NAME[variant];
  const sizeClassName = SIZE_CLASS_NAME[size];
  const effectiveDisabled = isDisabled || isPending;
  const idleSize = useRef<{ height: number; width: number } | undefined>(
    undefined
  );
  const handleLayout = useCallback(
    (event: LayoutChangeEvent) => {
      if (!isPending) {
        const { height, width } = event.nativeEvent.layout;
        idleSize.current = { height, width };
      }
      onLayout?.(event);
    },
    [isPending, onLayout]
  );
  const pendingSize = isPending ? idleSize.current : undefined;
  const resolvedStyle =
    typeof style === "function"
      ? (state: PressableStateCallbackType) => [
          CORNER_STYLE,
          style(state),
          pendingSize,
        ]
      : [CORNER_STYLE, style, pendingSize];

  return (
    <Pressable
      accessibilityRole="button"
      {...props}
      accessibilityState={{
        ...accessibilityState,
        busy: isPending,
        disabled: effectiveDisabled,
      }}
      className={cn(
        // A row, because in a column the leading slot's `right-full` resolves
        // against the button's width and lands outside the screen.
        "flex-row items-center justify-center active:scale-[0.985] disabled:opacity-50",
        variantClassName.root,
        sizeClassName.root,
        className
      )}
      disabled={effectiveDisabled}
      onLayout={handleLayout}
      style={resolvedStyle}
    >
      <View className="relative shrink items-center justify-center">
        <View
          accessibilityElementsHidden
          className={cn(
            "absolute top-1/2 right-full size-4 -translate-y-2",
            sizeClassName.leading
          )}
          importantForAccessibility="no-hide-descendants"
          pointerEvents="none"
          testID="button-leading-content"
        >
          {isPending ? (
            <ActivityIndicator
              colorClassName={variantClassName.spinner}
              size="small"
            />
          ) : (
            startContent
          )}
        </View>
        <Text
          className={cn(
            "shrink text-center",
            sizeClassName.label,
            variantClassName.label
          )}
        >
          {children}
        </Text>
      </View>
    </Pressable>
  );
}
