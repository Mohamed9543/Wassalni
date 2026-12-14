import React from "react";
import { View, Text, ActivityIndicator, Pressable } from "react-native";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useAuth } from "@/context/AuthContext";

// Gate for every screen under app/admin/*: only signed-in users with
// role "admin" get through. Anyone else sees a clear explanation instead of
// a blank/broken screen (the backend enforces this independently too).
export function AdminGuard({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  const { status, user } = useAuth();

  if (status === "loading") {
    return (
      <View className="flex-1 items-center justify-center bg-ground dark:bg-night">
        <ActivityIndicator size="large" color="#666B74" />
      </View>
    );
  }

  if (status !== "signedIn" || user?.role !== "admin") {
    return (
      <View className="flex-1 items-center justify-center bg-ground dark:bg-night px-8 gap-4">
        <MaterialCommunityIcons name="shield-lock-outline" size={40} color="#666B74" />
        <Text className="text-ink dark:text-night-ink font-sans-bold text-base text-center">
          {t("admin.accessDeniedTitle")}
        </Text>
        <Text className="text-ink-3 dark:text-night-ink-3 font-sans text-[0.8125rem] text-center">{t("admin.accessDeniedBody")}</Text>
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          className="bg-ink dark:bg-night-ink rounded-full px-5 py-3 min-h-[44px] justify-center"
        >
          <Text className="text-stub dark:text-night font-sans-bold text-[0.8438rem]">{t("vehicle.goBack")}</Text>
        </Pressable>
      </View>
    );
  }

  return <>{children}</>;
}
