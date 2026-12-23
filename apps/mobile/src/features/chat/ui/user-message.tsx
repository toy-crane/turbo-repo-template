import ContentCopy from "@expo/material-symbols/content_copy.xml";
import Edit from "@expo/material-symbols/edit.xml";
import { type MenuAction, MenuView } from "@expo/ui/community/menu";
import { useCallback } from "react";
import { Text, View } from "react-native";

import { chatLabels } from "./chat-labels";

const COPY = "copy";
const EDIT = "edit";

/**
 * The operating system draws this menu, so each item names its icon the way
 * that system does: an SF Symbol on iOS and a Material drawable on Android.
 */
const MENU_ACTIONS: MenuAction[] = [
  {
    id: COPY,
    image: process.env.EXPO_OS === "ios" ? "doc.on.doc" : ContentCopy,
    title: chatLabels.copyMessage,
  },
  {
    id: EDIT,
    image: process.env.EXPO_OS === "ios" ? "pencil" : Edit,
    title: chatLabels.editMessage,
  },
];

/**
 * A question, and the menu a long press opens on it.
 *
 * The gesture, the placement and the way a screen reader reaches the items all
 * belong to the system's own menu. What stays here is the bubble and what the
 * two items do.
 */
export function UserMessage({
  canOpenMenu,
  onCopy,
  onEdit,
  text,
}: {
  canOpenMenu: boolean;
  onCopy: () => void;
  onEdit: () => void;
  text: string;
}) {
  const runAction = useCallback(
    ({ nativeEvent }: { nativeEvent: { event: string } }) => {
      if (nativeEvent.event === COPY) {
        onCopy();
      } else {
        onEdit();
      }
    },
    [onCopy, onEdit]
  );

  return (
    // The menu stays mounted while it cannot open: swapping it for a bare
    // bubble makes Android drop the bubble for a frame every time an answer
    // finishes. Taking the touch away is what keeps the menu closed.
    <View
      className="max-w-[85%] self-end"
      pointerEvents={canOpenMenu ? "auto" : "none"}
    >
      <MenuView
        actions={MENU_ACTIONS}
        onPressAction={runAction}
        shouldOpenOnLongPress
      >
        <View className="rounded-2xl bg-accent px-4 py-3">
          <Text
            className="text-accent-foreground text-base leading-6"
            // Selecting a message would take the long press the menu needs.
            // The menu's own copy is how a question gets taken away.
            selectable={false}
            testID="chat-message-user"
          >
            {text}
          </Text>
        </View>
      </MenuView>
    </View>
  );
}
