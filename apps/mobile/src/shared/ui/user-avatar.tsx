import { useCallback, useState } from "react";
import { Image, Text, View } from "react-native";

import { cn } from "./cn";
import { Icon } from "./icon";

/**
 * `sm` is a control in a header. `xl` is the profile screens, where the person
 * is the subject rather than a row's icon.
 */
const SIZE = {
  sm: { box: "size-10", icon: "sm", initial: "text-xs" },
  xl: { box: "size-24", icon: "lg", initial: "text-3xl" },
} as const;
/** The circle does not grow with the text, so past this the letter would not fit. */
const MAX_FONT_SCALE = 1.4;

export interface UserAvatarProps {
  avatarUrl: string | null;
  displayName: string | null;
  size?: keyof typeof SIZE;
  testID?: string;
  /** Removes the app-supplied colour only while the photo is visible. */
  transparentPhotoBackground?: boolean;
}

/**
 * Reads the first letter as a grapheme, so a name that starts with an emoji or
 * a surrogate pair does not come back as half a character.
 */
function toInitial(displayName: string | null): string | undefined {
  const name = displayName?.trim();

  return name ? [...name][0]?.toUpperCase() : undefined;
}

/**
 * A person's picture, the first letter of their name, or a person icon.
 *
 * Presentational only: whoever renders it decides where the values come from
 * and whether it can be pressed. The letter stays until the photo has actually
 * loaded and comes back if it fails, so the circle is never empty.
 */
export function UserAvatar({
  avatarUrl,
  displayName,
  size = "sm",
  testID,
  transparentPhotoBackground = false,
}: UserAvatarProps) {
  const [loadedPhotoUrl, setLoadedPhotoUrl] = useState<string | null>(null);
  const showsPhoto = avatarUrl !== null && loadedPhotoUrl === avatarUrl;
  const initial = toInitial(displayName);
  const sizeClassName = SIZE[size];
  const handlePhotoError = useCallback(() => {
    setLoadedPhotoUrl(null);
  }, []);
  const handlePhotoLoad = useCallback(() => {
    setLoadedPhotoUrl(avatarUrl);
  }, [avatarUrl]);

  return (
    <View
      accessibilityLabel={
        displayName ? `${displayName} 프로필 사진` : "프로필 사진"
      }
      accessibilityRole="image"
      accessible
      className={cn(
        "items-center justify-center overflow-hidden rounded-full bg-accent-soft",
        sizeClassName.box,
        showsPhoto && transparentPhotoBackground && "bg-transparent"
      )}
      testID={testID}
    >
      {showsPhoto ? null : <AvatarFallback initial={initial} size={size} />}
      {avatarUrl === null ? null : (
        <Image
          className="absolute inset-0"
          onError={handlePhotoError}
          onLoad={handlePhotoLoad}
          source={{ uri: avatarUrl }}
          testID="user-avatar-photo"
        />
      )}
    </View>
  );
}

function AvatarFallback({
  initial,
  size,
}: {
  initial: string | undefined;
  size: keyof typeof SIZE;
}) {
  if (initial === undefined) {
    return <Icon name="person" size={SIZE[size].icon} tone="accentSoft" />;
  }

  return (
    <Text
      className={cn(
        "font-medium text-accent-soft-foreground",
        SIZE[size].initial
      )}
      maxFontSizeMultiplier={MAX_FONT_SCALE}
    >
      {initial}
    </Text>
  );
}
