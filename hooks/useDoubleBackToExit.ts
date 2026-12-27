// hooks/useDoubleBackToExit.ts
//
// Android only: the first back press / back swipe shows a toast, a second one
// within `windowMs` exits the app. Use it on screens that sit at the root of
// the stack (HomeScreen, PendingApproval, Login_SignUp), where "back" would
// otherwise leave the app immediately.
//
// `intercept` runs first on every back press. Return true if it handled the
// press (e.g. it closed a drawer) and the exit logic should be skipped.

import { useCallback, useRef } from "react";
import { BackHandler, Platform, ToastAndroid } from "react-native";
import { useFocusEffect } from "@react-navigation/native";

export function useDoubleBackToExit(intercept?: () => boolean, windowMs = 2000) {
  const lastPress = useRef(0);

  // Keep the latest callback in a ref so the listener never goes stale
  // and doesn't need to be re-registered on every render.
  const interceptRef = useRef(intercept);
  interceptRef.current = intercept;

  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== "android") return undefined;

      const onBackPress = () => {
        if (interceptRef.current?.()) return true;

        const now = Date.now();
        if (now - lastPress.current < windowMs) {
          BackHandler.exitApp();
          return true;
        }

        lastPress.current = now;
        ToastAndroid.show("Swipe back again to exit", ToastAndroid.SHORT);
        return true; // we handled it, so the app doesn't close yet
      };

      const sub = BackHandler.addEventListener("hardwareBackPress", onBackPress);
      return () => sub.remove();
    }, [windowMs])
  );
}