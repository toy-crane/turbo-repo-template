import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import {
  type ImagePickerResult,
  launchCameraAsync,
  launchImageLibraryAsync,
  type MediaType,
  requestCameraPermissionsAsync,
} from "expo-image-picker";
import { useCallback, useState } from "react";

import type { ChosenPhoto } from "@/features/auth/api/avatar";
import {
  CAMERA_DENIED_MESSAGE,
  PHOTO_FAILED_MESSAGE,
} from "@/features/auth/ui/profile-labels";

/**
 * What both pickers ask the operating system for.
 *
 * `allowsEditing` with a square aspect is the picker's own crop step, not an
 * editor this app built: it is how the OS asks which part of a photo the person
 * means.
 */
const PICKER_OPTIONS = {
  allowsEditing: true,
  aspect: [1, 1] as [number, number],
  mediaTypes: ["images"] as MediaType[],
};

/** Sharp at the largest size the app draws, on the densest screens. */
const AVATAR_PIXELS = 512;

/**
 * Makes the picture small enough to store. The crop keeps the full resolution,
 * so a square out of a 48 megapixel photo can be larger than the bucket takes.
 */
async function toChosenPhoto(
  result: ImagePickerResult
): Promise<ChosenPhoto | undefined> {
  const asset = result.assets?.[0];

  if (!asset) {
    return;
  }

  const image = await ImageManipulator.manipulate(asset.uri, {
    maxHeight: AVATAR_PIXELS,
    maxWidth: AVATAR_PIXELS,
  }).renderAsync();
  const { base64, uri } = await image.saveAsync({
    base64: true,
    compress: 0.8,
    format: SaveFormat.JPEG,
  });

  return base64 ? { base64, uri } : undefined;
}

export interface PhotoSource {
  /** Why there is no new photo, until the person tries another way. */
  notice: string | undefined;
  pickFromLibrary: () => Promise<ChosenPhoto | undefined>;
  takePhoto: () => Promise<ChosenPhoto | undefined>;
}

/**
 * The two ways to get a new profile picture.
 *
 * Neither a refused camera nor an unreadable photo is an error state for the
 * screen: the person can still choose another way, and trying one clears the
 * notice.
 */
export function usePhotoSource(): PhotoSource {
  const [notice, setNotice] = useState<string | undefined>();

  const choose = useCallback(
    async (openPicker: () => Promise<ImagePickerResult>) => {
      setNotice(undefined);

      try {
        return await toChosenPhoto(await openPicker());
      } catch {
        setNotice(PHOTO_FAILED_MESSAGE);
      }
    },
    []
  );

  const takePhoto = useCallback(async () => {
    const permission = await requestCameraPermissionsAsync();

    if (!permission.granted) {
      setNotice(CAMERA_DENIED_MESSAGE);

      return;
    }

    return choose(() => launchCameraAsync(PICKER_OPTIONS));
  }, [choose]);

  const pickFromLibrary = useCallback(
    () => choose(() => launchImageLibraryAsync(PICKER_OPTIONS)),
    [choose]
  );

  return { notice, pickFromLibrary, takePhoto };
}
