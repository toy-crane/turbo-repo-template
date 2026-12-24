import type { LegendListRef } from "@legendapp/list/react-native";
import { type RefObject, useEffect, useEffectEvent, useState } from "react";
import { useKeyboardState } from "react-native-keyboard-controller";

/** Long enough for the native list to take on a new end space. */
const SETTLE_DELAY_MS = 100;

/**
 * The open space the list keeps below the last question, and whether the
 * answer still fits in it.
 *
 * As long as it fits, the space gives up exactly what the answer takes, so the
 * end of the list stays where it is and there is nothing to follow. Following
 * anyway goes wrong on Android: the answer grows a frame before the space
 * shrinks, the list scrolls to an end that is about to disappear, and nothing
 * brings it back. The question is left under the header.
 *
 * So the list follows only an answer that has outgrown the space. Whenever the
 * space changes, one unanimated scroll puts the list at its real end once the
 * native side has caught up. Most of the time it is already there.
 */
export function useEndSpace({
  bottomInset,
  composerHeight,
  isFollowingLatest,
  isPositioningQuestion,
  listRef,
  userScrollStart,
}: {
  bottomInset: number;
  composerHeight: number;
  isFollowingLatest: boolean;
  isPositioningQuestion: boolean;
  listRef: RefObject<LegendListRef | null>;
  /** Set while a finger or its momentum moves the list. */
  userScrollStart: RefObject<number | undefined>;
}) {
  const [endSpace, setEndSpace] = useState<number>();
  const keyboardHeight = useKeyboardState(({ height, isVisible }) =>
    isVisible ? height : 0
  );
  const coveredHeight =
    composerHeight + Math.max(0, keyboardHeight - bottomInset);

  const settle = useEffectEvent(() => {
    const list = listRef.current;

    if (list && isFollowingLatest && userScrollStart.current === undefined) {
      list.scrollToEnd({ animated: false }).catch(() => undefined);
    }
  });

  useEffect(() => {
    if (endSpace === undefined || isPositioningQuestion) {
      return;
    }

    const timer = setTimeout(settle, SETTLE_DELAY_MS);

    return () => clearTimeout(timer);
  }, [endSpace, isPositioningQuestion]);

  return {
    answerFitsEndSpace: endSpace !== undefined && endSpace > coveredHeight,
    onEndSpaceChanged: setEndSpace,
  };
}
