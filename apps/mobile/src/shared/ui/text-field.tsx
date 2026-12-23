import type { ReactNode, Ref } from "react";
import {
  Text,
  TextInput,
  type TextInputInstance,
  type TextInputProps,
  View,
} from "react-native";

import { cn } from "./cn";
import { CORNER_STYLE } from "./corner-style";

/**
 * The ring says which field has the caret and which one was refused. iOS draws
 * it outside the box as an outline; Android draws outlines unevenly around
 * rounded corners, so there it is a border that is always present and only
 * changes colour.
 */
const RING_CLASS_NAME = {
  invalid:
    "ios:outline ios:outline-danger android:border-[1.5px] android:border-danger",
  valid:
    "ios:outline ios:outline-transparent ios:focus:outline-accent android:border-[1.5px] android:border-transparent android:focus:border-accent",
} as const;

export interface TextFieldProps extends TextInputProps {
  isInvalid?: boolean;
  /** Shown above the field. The accessible name is set separately. */
  label?: string;
  ref?: Ref<TextInputInstance>;
  /** A small mark at the trailing edge, such as whether the value is free. */
  trailing?: ReactNode;
}

/**
 * One line of text to type, with what it is called above it.
 *
 * What went wrong is not drawn here: the screen owns the message, since it is
 * also what decides whether the message can be acted on.
 */
export function TextField({
  className,
  isInvalid = false,
  label,
  ref,
  style,
  trailing,
  ...props
}: TextFieldProps) {
  return (
    <View className="gap-1.5">
      {label ? (
        <Text
          className={cn(
            "px-1.5 font-medium text-base",
            isInvalid ? "text-danger" : "text-foreground"
          )}
        >
          {label}
        </Text>
      ) : null}
      <View>
        <TextInput
          {...props}
          className={cn(
            "min-h-12 rounded-field bg-field px-3 text-foreground ios:shadow-surface android:[elevation:1]",
            RING_CLASS_NAME[isInvalid ? "invalid" : "valid"],
            // Room for the mark, so a long value stops before it.
            trailing === undefined ? undefined : "pe-11",
            className
          )}
          placeholderTextColorClassName="accent-field-placeholder"
          ref={ref}
          selectionColorClassName={
            isInvalid ? "accent-danger" : "accent-accent"
          }
          style={[CORNER_STYLE, style]}
        />
        {trailing === undefined ? null : (
          <View className="absolute inset-y-0 end-0 items-center justify-center px-3">
            {trailing}
          </View>
        )}
      </View>
    </View>
  );
}
