// screens/SignInScreen.tsx
import React, { useState, useEffect, useMemo } from "react";
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform,
  Alert, ActivityIndicator,
} from "react-native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useNavigation } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { IconSymbol } from "../components/ui/icon-symbol";
import { PhoneInput } from "../components/FormInput";
import { driverLogin } from "../services/signupApi";
import { useAppData } from "../context/appDataContext";
import { useTheme, ThemeColors } from "../context/ThemeContext";
import { resolveEntryRoute } from "../services/driverStatusApi";

// ── DEV TOGGLE ───────────────────────────────────────────────────────────────
// true  → skip API, jump straight to HomeScreen
// false → real sign-in flow
const DEV_BYPASS_AUTH = false;

type RootStackParamList = {
  Login_SignUp: undefined;
  SignIn:       undefined;
  HomeScreen:   undefined;
  ForgotPassword: undefined;
  PendingApproval: undefined;
};

type SignInNavProp = NativeStackNavigationProp<RootStackParamList, "SignIn">;

const SignIn = () => {
  const navigation      = useNavigation<SignInNavProp>();
  const { refresh }     = useAppData();
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => getStyles(colors), [colors]);

  const [fullPhone, setFullPhone]       = useState("");
  const [password, setPassword]         = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading]           = useState(false);
const [nextRoute, setNextRoute] = useState<"HomeScreen" | "PendingApproval" | null>(null);
useEffect(() => {
  if (nextRoute) navigation.reset({ index: 0, routes: [{ name: nextRoute }] });
}, [nextRoute]);

  const handleSignIn = async () => {
    if (DEV_BYPASS_AUTH) {
      console.log("⚠️  DEV_BYPASS_AUTH is ON — skipping real sign-in");
      // Still trigger a data refresh so screens get real data if a token exists
      refresh();
      
      return;
    }

    if (!fullPhone.trim()) {
      Alert.alert("Missing Phone Number", "Please enter your phone number.");
      return;
    }
    if (!password) {
      Alert.alert("Missing Password", "Please enter your password.");
      return;
    }

    setLoading(true);
    try {
      const { access, refresh: refreshToken } = await driverLogin(fullPhone.trim(), password);
      console.log("🔑 Tokens received:", access);

      // Persist tokens first
      await AsyncStorage.setItem("accessToken", access);
      await AsyncStorage.setItem("refreshToken", refreshToken);
      const route = await resolveEntryRoute(access);
if (route === "HomeScreen") refresh();
setNextRoute(route === "PendingApproval" ? "PendingApproval" : "HomeScreen");

      // Kick off data fetch in background — don't await so navigation isn't blocked
      refresh();

      
    } catch (err: any) {
  setLoading(false);

  const inactive =
    err?.code === "user_inactive" ||
    /user is inactive/i.test(err?.message ?? "");

  if (inactive) {
    // No tokens were issued, so clear anything stale and show the pending screen.
    await AsyncStorage.multiRemove(["accessToken", "refreshToken"]);
    navigation.reset({ index: 0, routes: [{ name: "PendingApproval" }] });
    return;
  }

  Alert.alert("Sign-in Failed", err.message ?? "Something went wrong. Please try again.");
}
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <TouchableOpacity
        style={styles.backBtn}
        onPress={() => navigation.goBack()}
        disabled={loading}
      >
        <IconSymbol name="ArrowLeft" size={24} color={colors.iconColor} />
      </TouchableOpacity>

      <Text style={styles.title}>Sign In</Text>

      {DEV_BYPASS_AUTH && (
        <View style={styles.devBadge}>
          <Text style={styles.devBadgeText}>⚠️ DEV — auth bypassed</Text>
        </View>
      )}

      <View style={styles.inputContainer}>
        <View style={styles.phoneWrapper}>
          <Text style={styles.phoneLabel}>Phone Number</Text>
          <PhoneInput
            value=""
            onChange={(full) => setFullPhone(full)}
            placeholder="Phone number"
          />
        </View>

        <View style={styles.passwordWrapper}>
          <TextInput
            style={[styles.input, { flex: 1, marginBottom: 0 }]}
            placeholder="Password"
            placeholderTextColor={colors.textMuted}
            secureTextEntry={!showPassword}
            value={password}
            onChangeText={setPassword}
            editable={!loading}
          />
          <TouchableOpacity
            style={styles.eyeButton}
            onPress={() => setShowPassword(!showPassword)}
            disabled={loading}
          >
            {showPassword
              ? <IconSymbol name="EyeInvisibleIcon" size={24} color={colors.iconColor} />
              : <IconSymbol name="EyeIcon"          size={24} color={colors.iconColor} />
            }
          </TouchableOpacity>
        </View>
      </View>

      <TouchableOpacity
         style={styles.forgotButton}
         disabled={loading}
         onPress={() => navigation.navigate("ForgotPassword")}
      >
      <Text style={styles.forgotText}>Forgot Password?</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.button, loading && styles.buttonDisabled]}
        onPress={handleSignIn}
        disabled={loading}
      >
        {loading
          ? <ActivityIndicator color={colors.textPrimary} />
          : <Text style={styles.buttonText}>
              {DEV_BYPASS_AUTH ? "Skip to Home (dev)" : "Sign In"}
            </Text>
        }
      </TouchableOpacity>
    </KeyboardAvoidingView>
  );
};

export default SignIn;

const getStyles = (colors: ThemeColors) => StyleSheet.create({
  container: {
    flex: 1, backgroundColor: colors.background, padding: 24, justifyContent: "center",
  },
  backBtn: { marginBottom: 16 },
  title: { fontSize: 32, fontWeight: "700", color: colors.textPrimary, marginBottom: 8 },
  devBadge: {
    alignSelf: "flex-start", backgroundColor: "#FFF3CD",
    borderWidth: 1, borderColor: "#FFCA28", borderRadius: 8,
    paddingHorizontal: 10, paddingVertical: 4, marginBottom: 16,
  },
  devBadgeText: { fontSize: 12, fontWeight: "600", color: "#7A5800" },
  inputContainer: { marginBottom: 24 },
  phoneWrapper: { marginBottom: 16 },
  phoneLabel: { fontSize: 16, fontWeight: "600", color: colors.textPrimary, marginBottom: 8 },
  input: {
    backgroundColor: colors.card, paddingHorizontal: 16, paddingVertical: 14,
    borderRadius: 12, fontSize: 16, marginBottom: 16,
    shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
    color: colors.textPrimary,
  },
  passwordWrapper: {
    flexDirection: "row", alignItems: "center", backgroundColor: colors.card,
    borderRadius: 12, paddingRight: 8,
    shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
  },
  eyeButton: { paddingHorizontal: 8 },
  button: {
    backgroundColor: colors.actionBtnBg, paddingVertical: 16,
    borderRadius: 50, alignItems: "center", marginBottom: 12,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: colors.textPrimary, fontSize: 16, fontWeight: "600" },
  forgotButton: { alignSelf: "flex-start", marginBottom: 24 },
  forgotText: { color: colors.accentOrange, fontSize: 14 },
});