import React, { useEffect, useState } from "react";
import { View, Text, TextInput, Pressable, KeyboardAvoidingView, Platform, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Stack, router } from "expo-router";
import { useTranslation } from "react-i18next";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as WebBrowser from "expo-web-browser";
import * as Google from "expo-auth-session/providers/google";
import Constants from "expo-constants";
import { useAuth } from "@/context/AuthContext";

WebBrowser.maybeCompleteAuthSession();

type Mode = "login" | "register";

const googleClientId = Constants.expoConfig?.extra?.googleClientId as string | undefined;

export default function AuthScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { login, register, loginWithGoogle } = useAuth();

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
      .then(() => router.back())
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
      if (mode === "login") await login(email, password);
      else await register(name, email, password);
      router.back();
    } catch (err: any) {
      const serverMessage = err?.response?.data?.message as string | undefined;
      setError(serverMessage ?? t("auth.errorGeneric"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-ink"
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={insets.top}
    >
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + 40, paddingBottom: 32, flexGrow: 1 }}
        className="px-6"
        keyboardShouldPersistTaps="handled"
      >
        <Pressable onPress={() => router.back()} accessibilityRole="button" className="mb-8 self-start">
          <MaterialCommunityIcons name="close" size={24} color="#FBFAF7" />
        </Pressable>

        <Text className="text-[2.125rem] font-sans-bold text-paper leading-9 mb-2">
          {mode === "login" ? t("auth.loginTitle") : t("auth.registerTitle")}
        </Text>
        <Text className="text-paper/70 font-sans text-[0.875rem] mb-8">
          {mode === "login" ? t("auth.loginSubtitle") : t("auth.registerSubtitle")}
        </Text>

        <View className="gap-4 mb-6">
          {mode === "register" && (
            <View className="gap-1.5">
              <Text className="text-paper/70 text-xs font-sans-medium">{t("auth.name")}</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder={t("auth.namePlaceholder")}
                placeholderTextColor="#6B655C"
                accessibilityLabel={t("auth.name")}
                autoComplete="off"
                className="bg-paper/10 border-2 border-paper/20 rounded-2xl px-4 py-3.5 text-paper font-sans min-h-[48px]"
              />
            </View>
          )}

          <View className="gap-1.5">
            <Text className="text-paper/70 text-xs font-sans-medium">{t("auth.email")}</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="vous@exemple.com"
              placeholderTextColor="#6B655C"
              accessibilityLabel={t("auth.email")}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
              className="bg-paper/10 border-2 border-paper/20 rounded-2xl px-4 py-3.5 text-paper font-sans min-h-[48px]"
            />
          </View>

          <View className="gap-1.5">
            <Text className="text-paper/70 text-xs font-sans-medium">{t("auth.password")}</Text>
            <View className="flex-row items-center bg-paper/10 border-2 border-paper/20 rounded-2xl px-4 min-h-[48px]">
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="••••••••"
                placeholderTextColor="#6B655C"
                accessibilityLabel={t("auth.password")}
                secureTextEntry={!showPassword}
                autoComplete="password"
                textContentType="password"
                className="flex-1 text-paper font-sans py-3.5"
              />
              <Pressable
                onPress={() => setShowPassword((v) => !v)}
                accessibilityRole="button"
                accessibilityLabel={showPassword ? t("auth.hidePassword") : t("auth.showPassword")}
                hitSlop={8}
              >
                <MaterialCommunityIcons
                  name={showPassword ? "eye-off-outline" : "eye-outline"}
                  size={18}
                  color="#A29C90"
                />
              </Pressable>
            </View>
          </View>
        </View>

        {error && (
          <View
            className="flex-row items-start gap-2.5 bg-orange/15 border-2 border-orange rounded-2xl p-3.5 mb-5"
            accessibilityRole="alert"
          >
            <MaterialCommunityIcons name="alert-circle-outline" size={18} color="#FF7A57" />
            <Text className="flex-1 text-[0.8125rem] font-sans text-paper leading-5">{error}</Text>
          </View>
        )}

        <Pressable
          disabled={submitting}
          onPress={handleSubmit}
          accessibilityRole="button"
          accessibilityState={{ disabled: submitting, busy: submitting }}
          className="bg-lime rounded-[18px] py-4 items-center min-h-[52px] justify-center mb-4"
          style={{ opacity: submitting ? 0.6 : 1 }}
        >
          <Text className="text-ink font-sans-bold text-[0.9375rem]">
            {submitting ? t("auth.submitting") : mode === "login" ? t("auth.loginCta") : t("auth.registerCta")}
          </Text>
        </Pressable>

        <View className="flex-row items-center gap-3 mb-4">
          <View className="flex-1 h-[1px] bg-paper/15" />
          <Text className="text-paper/50 font-sans text-xs">{t("auth.orDivider")}</Text>
          <View className="flex-1 h-[1px] bg-paper/15" />
        </View>

        <Pressable
          disabled={!googleRequest || googleSubmitting}
          onPress={() => promptGoogleAsync()}
          accessibilityRole="button"
          accessibilityLabel={t("auth.continueWithGoogle")}
          accessibilityState={{ disabled: !googleRequest || googleSubmitting, busy: googleSubmitting }}
          className="flex-row items-center justify-center gap-2.5 bg-paper rounded-[18px] py-4 min-h-[52px] mb-5"
          style={{ opacity: !googleRequest || googleSubmitting ? 0.6 : 1 }}
        >
          <MaterialCommunityIcons name="google" size={18} color="#101010" />
          <Text className="text-ink font-sans-bold text-[0.9375rem]">
            {googleSubmitting ? t("auth.submitting") : t("auth.continueWithGoogle")}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => {
            setMode(mode === "login" ? "register" : "login");
            setError(null);
          }}
          accessibilityRole="button"
          className="items-center py-2"
        >
          <Text className="text-paper/80 font-sans text-[0.8438rem]">
            {mode === "login" ? t("auth.switchToRegister") : t("auth.switchToLogin")}
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
