import { type Ref, useCallback, useEffect, useState } from "react";
import { Text, TextInput, type TextInputInstance, View } from "react-native";
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";

import { cn } from "./cn";
import { CORNER_STYLE } from "./corner-style";

/** The box has a fixed height, so past this the digit would be cut. */
const MAX_FONT_SCALE = 1.6;
const CARET_FADE_MS = 120;
const CARET_HOLD_MS = 420;

function Caret() {
  const isReducedMotion = useReducedMotion();
  const opacity = useSharedValue(1);

  useEffect(() => {
    if (isReducedMotion) {
      return;
    }

    opacity.value = withRepeat(
      withSequence(
        withDelay(CARET_HOLD_MS, withTiming(0, { duration: CARET_FADE_MS })),
        withDelay(CARET_HOLD_MS, withTiming(1, { duration: CARET_FADE_MS }))
      ),
      -1
    );

    return () => cancelAnimation(opacity);
  }, [isReducedMotion, opacity]);

  const caretStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View
      className="h-5 w-0.5 rounded-full bg-accent"
      style={caretStyle}
    />
  );
}

function ringClassName(isActive: boolean, isInvalid: boolean) {
  if (isInvalid) {
    return "border-danger";
  }

  return isActive ? "border-accent" : "border-transparent";
}

function CodeBox({
  character,
  isActive,
  isInvalid,
}: {
  character: string | undefined;
  isActive: boolean;
  isInvalid: boolean;
}) {
  return (
    <View
      className={cn(
        // Always bordered, so a box that takes the caret does not move.
        "h-14 flex-1 items-center justify-center rounded-field border-2 bg-field shadow-surface",
        ringClassName(isActive, isInvalid)
      )}
      style={CORNER_STYLE}
    >
      {character === undefined ? null : (
        <Text
          className="font-semibold text-foreground text-lg"
          maxFontSizeMultiplier={MAX_FONT_SCALE}
        >
          {character}
        </Text>
      )}
      {isActive ? <Caret /> : null}
    </View>
  );
}

/**
 * A one-time code, one box per digit.
 *
 * The boxes are only a drawing. A single real text input lies invisibly over
 * all of them, so the keyboard, paste, the code the system offers from a
 * message, and what a screen reader says are the platform's own. A screen
 * reader never meets the boxes.
 *
 * The input has no `maxLength`. The system would cut a paste to that many
 * characters before the app sees it, and a code copied together with other
 * text would lose its digits. `onChangeText` gets everything, and the caller
 * decides what in it is the code.
 */
export function CodeInput({
  accessibilityLabel,
  isDisabled = false,
  isInvalid = false,
  length,
  onChangeText,
  ref,
  testID,
  value,
}: {
  accessibilityLabel: string;
  isDisabled?: boolean;
  isInvalid?: boolean;
  length: number;
  onChangeText: (value: string) => void;
  ref?: Ref<TextInputInstance>;
  testID?: string;
  value: string;
}) {
  const [isFocused, setIsFocused] = useState(false);
  const focus = useCallback(() => setIsFocused(true), []);
  const blur = useCallback(() => setIsFocused(false), []);

  return (
    <View className={isDisabled ? "opacity-50" : undefined}>
      <View
        accessibilityElementsHidden
        className="flex-row gap-2"
        importantForAccessibility="no-hide-descendants"
      >
        {Array.from({ length }, (_unused, index) => (
          <CodeBox
            character={value[index]}
            isActive={isFocused && index === value.length}
            isInvalid={isInvalid}
            // biome-ignore lint/suspicious/noArrayIndexKey: a box is its position
            key={index}
          />
        ))}
      </View>
      <TextInput
        accessibilityLabel={accessibilityLabel}
        autoComplete="one-time-code"
        autoCorrect={false}
        // Just enough opacity to count as visible. At zero, iOS offers no paste
        // menu and Android hides the input from TalkBack.
        className="absolute inset-0 text-transparent opacity-2"
        editable={!isDisabled}
        inputMode="numeric"
        onBlur={blur}
        onChangeText={onChangeText}
        onFocus={focus}
        ref={ref}
        testID={testID}
        value={value}
      />
    </View>
  );
}
