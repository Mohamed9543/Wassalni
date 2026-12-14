import React from "react";
import { View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Panel, T, cls, usePalette } from "@/ui";

/** One real figure from /admin/stats. Numbers set in the mono face so
 *  columns of cards line up digit for digit. */
export function StatCard({
  label,
  value,
  icon,
  tone,
}: {
  label: string;
  value: number | string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  tone?: "alert";
}) {
  const p = usePalette();
  return (
    <Panel className="flex-1 min-w-[45%] md:min-w-[22%] px-4 py-3.5 gap-3">
      <View className="flex-row items-center justify-between">
        <T variant="label" tone="ink2" numberOfLines={1} className="flex-1">
          {label}
        </T>
        <View className={`w-8 h-8 rounded-lg items-center justify-center ${tone === "alert" ? "bg-alert-tint dark:bg-alert-night" : cls.sunk}`}>
          <MaterialCommunityIcons name={icon} size={16} color={tone === "alert" ? "#D23A1E" : p.ink2} />
        </View>
      </View>
      <T className="font-mono-bold text-[1.75rem] leading-[2rem]" style={{ fontVariant: ["tabular-nums"] }}>
        {value}
      </T>
    </Panel>
  );
}
