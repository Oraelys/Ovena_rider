// screens/PendingApprovalScreen.tsx
// Shown to drivers whose account isn't approved yet (new sign-ups, or any
// login where GET /api/driver/status/ answers `user_inactive`).

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity,
  ActivityIndicator, Alert, AppState, StatusBar,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Feather } from "@expo/vector-icons";
import { useTheme } from "../context/ThemeContext";
import { useAppData } from "../context/appDataContext";
import { getDriverStatus } from "../services/driverStatusApi";
import { fetchMyPenalties, fetchMyAppeals } from "../services/appDataApi";

type RootStackParamList = {
  Login_SignUp: undefined;
  SignIn: undefined;
  HomeScreen: undefined;
  PendingApproval: undefined;
};

type NavProp = NativeStackNavigationProp<RootStackParamList, "PendingApproval">;

const SESSION_KEYS = [
  "accessToken",
  "refreshToken",
  "@ovena_onboarding_access_token",
  "@ovena_onboarding_refresh_token",
];

export default function PendingApprovalScreen() {
  const navigation = useNavigation<NavProp>();
  const { colors } = useTheme();
  const { refresh, clearCache } = useAppData();

  const [checking, setChecking] = useState(false);
  const [stillPending, setStillPending] = useState(false);
  // false = arrived from a rejected sign-in (server issued no tokens), so there
  // is nothing to check status with; the driver has to sign in again later.
  const [hasSession, setHasSession] = useState<boolean | null>(null);
  const busy = useRef(false);

  const goHome = useCallback(() => {
    // Data fetched while the account was inactive failed, so reload it.
    refresh();
    navigation.reset({ index: 0, routes: [{ name: "HomeScreen" }] });
  }, [navigation, refresh]);

  const signOut = useCallback(async () => {
    await AsyncStorage.multiRemove(SESSION_KEYS);
    clearCache?.();
    navigation.reset({ index: 0, routes: [{ name: "Login_SignUp" }] });
  }, [navigation, clearCache]);

  const backToSignIn = useCallback(() => {
    navigation.reset({
      index: 1,
      routes: [{ name: "Login_SignUp" }, { name: "SignIn" }],
    });
  }, [navigation]);

  // `silent` = background re-check (no spinner, no error alert).
  const checkStatus = useCallback(async (silent = false) => {
    if (busy.current) return;
    busy.current = true;
    if (!silent) { setChecking(true); setStillPending(false); }

    try {
      const token = await AsyncStorage.getItem("accessToken");
      setHasSession(!!token);
      if (!token) return;

      const status = await getDriverStatus(token);
      if (status.state === "approved") { goHome(); return; }
      if (status.state === "unauthenticated") { await signOut(); return; }
      if (!silent) setStillPending(true);
    } catch (err: any) {
      if (!silent) {
        Alert.alert(
          "Couldn't check your status",
          err?.message || "Check your connection and try again."
        );
      }
    } finally {
      busy.current = false;
      if (!silent) setChecking(false);
    }
  }, [goHome, signOut]);

  // Fetch the account's penalty / appeal state and log it. Both helpers log the
  // full raw response themselves (success or error), so this only needs to
  // trigger them and make sure a failure can't crash the screen.
  useEffect(() => {
    (async () => {
      const token = await AsyncStorage.getItem("accessToken");
      if (!token) {
        console.log("[Pending] No session token — skipping penalties/appeals fetch.");
        return;
      }
      const [penalties, appeals] = await Promise.allSettled([
        fetchMyPenalties(token),
        fetchMyAppeals(token),
      ]);
      if (penalties.status === "rejected") console.log("[Pending] penalties/me failed:", penalties.reason?.message);
      if (appeals.status === "rejected")   console.log("[Pending] appeals/me failed:", appeals.reason?.message);
    })();
  }, []);

  // Check once on arrival (covers a fresh sign-up that was approved quickly)…
  useEffect(() => { checkStatus(true); }, [checkStatus]);

  // …and again whenever the driver comes back to the app.
  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") checkStatus(true);
    });
    return () => sub.remove();
  }, [checkStatus]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={colors.statusBarStyle}  />

      <View style={styles.body}>
        <View style={[styles.iconWrap, { backgroundColor: colors.inputBg }]}>
          <Feather name="clock" size={34} color={colors.accentOrange} />
        </View>

        <Text style={[styles.title, { color: colors.textPrimary }]}>
          Your account isn't active yet
        </Text>

        {hasSession === false && (
          <Text style={[styles.feedback, { color: colors.textPrimary }]}>
            Sign in again once your account has been approved.
          </Text>
        )}

        {stillPending && (
          <Text style={[styles.feedback, { color: colors.textPrimary }]}>
            Still under review. Check back soon.
          </Text>
        )}
      </View>

      <View style={styles.actions}>
        {hasSession === false ? (
          <TouchableOpacity
            style={[styles.primaryButton, { backgroundColor: colors.accentOrange }]}
            onPress={backToSignIn}
            activeOpacity={0.85}
          >
            <Text style={styles.primaryText}>Try signing in again</Text>
          </TouchableOpacity>
        ) : (
          <>
            <TouchableOpacity
              style={[
                styles.primaryButton,
                { backgroundColor: colors.accentOrange },
                checking && { opacity: 0.6 },
              ]}
              onPress={() => checkStatus(false)}
              disabled={checking}
              activeOpacity={0.85}
            >
              {checking
                ? <ActivityIndicator color="#fff" />
                : <Text style={styles.primaryText}>Check approval status</Text>}
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.secondaryButton, { borderColor: colors.separatorColor }]}
              onPress={signOut}
              disabled={checking}
              activeOpacity={0.7}
            >
              <Text style={[styles.secondaryText, { color: colors.textPrimary }]}>Sign out</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 24, paddingTop: 60, paddingBottom: 36 },
  body: { flex: 1, alignItems: "center", justifyContent: "center" },
  iconWrap: {
    width: 84, height: 84, borderRadius: 42,
    alignItems: "center", justifyContent: "center", marginBottom: 24,
  },
  title: { fontSize: 24, fontWeight: "700", textAlign: "center" },
  feedback: { marginTop: 20, fontSize: 14, fontWeight: "600", textAlign: "center" },
  actions: { gap: 12 },
  primaryButton: {
    paddingVertical: 16, borderRadius: 50,
    alignItems: "center", justifyContent: "center",
  },
  primaryText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  secondaryButton: {
    paddingVertical: 15, borderRadius: 50, borderWidth: 1.5,
    alignItems: "center", justifyContent: "center",
  },
  secondaryText: { fontSize: 16, fontWeight: "600" },
});