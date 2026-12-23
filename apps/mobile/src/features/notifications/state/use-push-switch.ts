import { useCallback, useEffect, useState } from "react";
import { Alert, AppState, Linking } from "react-native";

import {
  onPushChange,
  readPushEnabled,
  turnPushOff,
  turnPushOn,
} from "@/features/notifications/api/push";
import { pushLabels } from "@/features/notifications/ui/push-labels";

export interface PushSwitch {
  isEnabled: boolean;
  setEnabled: (isEnabled: boolean) => void;
}

function offerDeviceSettings() {
  Alert.alert(pushLabels.blockedTitle, pushLabels.blockedBody, [
    { style: "cancel", text: pushLabels.cancel },
    { onPress: () => Linking.openSettings(), text: pushLabels.openSettings },
  ]);
}

/**
 * The 알림 switch. It moves with the press and then settles on what the device
 * answers, so refusing the permission prompt puts it back to off.
 *
 * The answer is read again when the app returns to the front: the permission
 * may have changed in the device settings meanwhile.
 */
export function usePushSwitch(): PushSwitch {
  const [isEnabled, setIsEnabled] = useState(false);

  const refresh = useCallback(() => {
    readPushEnabled().then(setIsEnabled, () => setIsEnabled(false));
  }, []);

  useEffect(() => {
    refresh();

    const stopListening = onPushChange(refresh);
    const appState = AppState.addEventListener("change", (status) => {
      if (status === "active") {
        refresh();
      }
    });

    return () => {
      stopListening();
      appState.remove();
    };
  }, [refresh]);

  const setEnabled = useCallback(
    (next: boolean) => {
      setIsEnabled(next);

      if (next) {
        turnPushOn()
          .then((result) => {
            if (result === "blocked") {
              offerDeviceSettings();
            }
          })
          .finally(refresh);
      } else {
        turnPushOff();
        refresh();
      }
    },
    [refresh]
  );

  return { isEnabled, setEnabled };
}
