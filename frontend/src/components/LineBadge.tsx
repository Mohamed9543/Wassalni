import React from "react";
import { View, Text } from "react-native";
import { colorForLineType } from "@/constants/colors";
import type { LineType } from "@/services/api";

export function LineBadge({ number, type }: { number: string; type: LineType }) {
  return (
    <View
      className="w-[50px] h-10 rounded-xl items-center justify-center bg-ink border-b-[3px]"
      style={{ borderBottomColor: colorForLineType(type) }}
    >
      <Text className="font-sans-bold text-paper text-base">{number}</Text>
    </View>
  );
}
