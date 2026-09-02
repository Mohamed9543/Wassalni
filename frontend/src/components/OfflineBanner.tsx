import React from "react";
import { View, Text } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";

function formatTime(timestamp: number) {
  const d = new Date(timestamp);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function OfflineBanner({ savedAt }: { savedAt: number }) {
  const { t } = useTranslation();

  return (
    <View
      className="flex-row items-center gap-2.5 bg-orange/15 border-2 border-orange rounded-2xl px-3.5 py-3 mb-3"
      accessibilityRole="alert"
    >
      <MaterialCommunityIcons name="cloud-off-outline" size={18} color="#E14A2C" />
      <Text className="flex-1 text-[0.7813rem] font-sans text-ink dark:text-paper leading-4">
        {t("offline.banner", { time: formatTime(savedAt) })}
      </Text>
    </View>
  );
}
