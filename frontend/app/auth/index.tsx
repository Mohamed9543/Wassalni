import React, { useEffect, useState } from "react";
import { View, Pressable, KeyboardAvoidingView, Platform, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Stack, router } from "expo-router";
import { useTranslation } from "react-i18next";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as WebBrowser from "expo-web-browser";
import * as Google from "expo-auth-session/providers/google";
import Constants from "expo-constants";
import { useAuth } from "@/context/AuthContext";
import { Button, Field, Segmented, T, cls, usePalette } from "@/ui";

WebBrowser.maybeCompleteAuthSession();

type Mode = "login" | "register";

// router.back() is a silent no-op when /auth is the initial route (mandatory
// login on a signed-out launch has no history to pop) - fall back to
// replacing with the right landing screen instead of leaving the user
// stranded on the login form after a successful sign-in.
function goAfterAuth(isAdmin: boolean) {
  if (isAdmin) {
    router.replace("/admin");
  } else if (router.canGoBack()) {
    router.back();
  } else {
    router.replace("/(tabs)");
  }
}

const googleClientId = Constants.expoConfig?.extra?.googleClientId as string | undefined;

export default function AuthScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { login, register, loginWithGoogle } = useAuth();
  const p = usePalette();

  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);

  const [googleRequest, googleResponse, promptGoogleAsync] = Google.useIdTokenAuthRequest({
    webClientId: googleClientId,
    scopes: ["openid", "profile", "email"],
  });

  useEffect(() => {
    if (googleResponse?.type !== "success") return;
    const idToken = googleResponse.params.id_token;
    if (!idToken) return;

    setGoogleSubmitting(true);
    setError(null);
    loginWithGoogle(idToken)
      .then((loggedInUser) => goAfterAuth(loggedInUser.role === "admin"))
      .catch((err: any) => {
        setError((err?.response?.data?.message as string | undefined) ?? t("auth.errorGeneric"));
      })
      .finally(() => setGoogleSubmitting(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [googleResponse]);

  async function handleSubmit() {
    setError(null);
    if (!email || !password || (mode === "register" && !name)) {
      setError(t("auth.errorRequired"));
      return;
    }
    setSubmitting(true);
    try {
      const loggedInUser =
        mode === "login" ? await login(email, password) : await register(name, email, password);
      goAfterAuth(loggedInUser.role === "admin");
    } catch (err: any) {
      const serverMessage = err?.response?.data?.message as string | undefined;
      setError(serverMessage ?? t("auth.errorGeneric"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <KeyboardAvoidingView className={`flex-1 ${cls.ground}`} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: insets.top + 32, paddingBottom: 32, flexGrow: 1 }}
        contentContainerClassName="px-6 w-full max-w-[460px] self-center gap-7"
      >
        <View className="flex-row items-center gap-3">
          <View className="w-12 h-12 rounded-2xl bg-ink dark:bg-night-ink items-center justify-center">
            <T variant="title" className="font-sans-bold text-stub dark:text-night">
              و
            </T>
          </View>
          <T variant="title">{t("appName")}</T>
        </View>

        <View className="gap-2">
          <T variant="display" accessibilityRole="header">
            {mode === "login" ? t("auth.loginTitle") : t("auth.registerTitle")}
          </T>
          <T tone="ink2">{mode === "login" ? t("auth.loginSubtitle") : t("auth.registerSubtitle")}</T>
        </View>

        <Segmented
          value={mode}
          onChange={(m) => {
            setMode(m);
            setError(null);
          }}
          options={[
            { key: "login", label: t("auth.loginCta") },
            { key: "register", label: t("auth.registerCta") },
          ]}
        />

        <View className="gap-4">
          {mode === "register" ? (
            <Field
              label={t("auth.name")}
              value={name}
              onChangeText={setName}
              placeholder={t("auth.namePlaceholder")}
              autoComplete="name"
              textContentType="name"
            />
          ) : null}
          <Field
            label={t("auth.email")}
            value={email}
            onChangeText={setEmail}
            placeholder="nom@exemple.tn"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            textContentType="emailAddress"
          />
          <View>
            <Field
              label={t("auth.password")}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              textContentType={mode === "login" ? "password" : "newPassword"}
              onSubmitEditing={handleSubmit}
              style={{ paddingEnd: 52 }}
            />
            <Pressable
              onPress={() => setShowPassword((v) => !v)}
              accessibilityRole="button"
              accessibilityLabel={showPassword ? t("auth.hidePassword") : t("auth.showPassword")}
              className="absolute end-1 bottom-0 w-12 h-12 items-center justify-center"
            >
              <MaterialCommunityIcons name={showPassword ? "eye-off-outline" : "eye-outline"} size={20} color={p.ink2} />
            </Pressable>
          </View>

          {error ? (
            <View accessibilityRole="alert" className="rounded-2xl px-4 py-3 bg-alert-tint dark:bg-alert-night">
              <T variant="label" tone="alert">
                {error}
              </T>
            </View>
          ) : null}

          <Button
            label={submitting ? t("auth.submitting") : mode === "login" ? t("auth.loginCta") : t("auth.registerCta")}
            size="lg"
            block
            loading={submitting}
            onPress={handleSubmit}
          />
        </View>

        {googleClientId ? (
          <View className="gap-4">
            <View className="flex-row items-center gap-3">
              <View className={`flex-1 border-t ${cls.rule}`} />
              <T variant="caption" tone="ink3">
                {t("auth.orDivider")}
              </T>
              <View className={`flex-1 border-t ${cls.rule}`} />
            </View>
            <Button
              label={t("auth.continueWithGoogle")}
              icon="google"
              variant="secondary"
              size="lg"
              block
              loading={googleSubmitting}
              disabled={!googleRequest}
              onPress={() => promptGoogleAsync()}
            />
          </View>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
