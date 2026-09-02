import React from "react";
import { View, Text } from "react-native";
import { useTranslation } from "react-i18next";
import type { TrafficStatus } from "@/services/api";

const CONFIG: Record<TrafficStatus, { bg: string; dot: string }> = {
  fluide: { bg: "#E4F2D9", dot: "#3F8F2F" },
  modere: { bg: "#FBEAD1", dot: "#C97A1B" },
  perturbe: { bg: "#FBDCD6", dot: "#C1361E" },
};

export function TrafficPill({ status }: { status?: TrafficStatus }) {
  const { t } = useTranslation();
  if (!status) return null;
  const cfg = CONFIG[status];

  return (
    <View
      className="flex-row items-center gap-1.5 rounded-full px-2.5 py-1 self-start"
      style={{ backgroundColor: cfg.bg }}
    >
      <View className="w-2 h-2 rounded-full" style={{ backgroundColor: cfg.dot }} />
      <Text className="text-[0.6563rem] font-sans-bold" style={{ color: cfg.dot }}>
        {t(`traffic.${status}`)}
      </Text>
    </View>
  );
}
