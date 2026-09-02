import React, { useEffect, useState } from "react";
import { View, Text, TextInput, FlatList, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { router } from "expo-router";
import { fetchLines, Line, LineType } from "@/services/api";
import { LineBadge } from "@/components/LineBadge";
import { TrafficPill } from "@/components/TrafficPill";
import { iconForLineType } from "@/constants/colors";

const FILTERS: { key: LineType | "all"; labelKey: string }[] = [
  { key: "all", labelKey: "lines.all" },
  { key: "bus", labelKey: "lines.bus" },
  { key: "metro", labelKey: "lines.metro" },
  { key: "train", labelKey: "lines.train" },
];

export default function LinesScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<LineType | "all">("all");
  const [lines, setLines] = useState<Line[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const timeout = setTimeout(() => {
      fetchLines({ q: query || undefined, type: filter !== "all" ? filter : undefined })
        .then(setLines)
        .catch(() => setLines([]))
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(timeout);
  }, [query, filter]);

  return (
    <View className="flex-1 bg-paper dark:bg-night px-4" style={{ paddingTop: insets.top + 16 }}>
      <Text className="text-[2rem] font-sans-bold text-ink dark:text-paper leading-8 mb-4">{t("lines.title")}</Text>

      <View className="flex-row items-center bg-canvas dark:bg-night-surface rounded-2xl px-3.5 py-3 mb-3.5 min-h-[48px]">
        <MaterialCommunityIcons name="magnify" size={20} color="#7C776F" />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={t("lines.searchPlaceholder")}
          placeholderTextColor="#8A857C"
          accessibilityLabel={t("lines.searchPlaceholder")}
          returnKeyType="search"
          className="flex-1 ml-2 text-ink dark:text-paper font-sans"
        />
      </View>

      <View className="flex-row mb-4">
        {FILTERS.map((f) => {
          const active = filter === f.key;
          return (
            <Pressable
              key={f.key}
              onPress={() => setFilter(f.key)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              className="px-4 py-2 rounded-full mr-2 min-h-[38px] justify-center"
              style={{ backgroundColor: active ? "#D7F25B" : "#F2F0EA" }}
            >
              <Text className={`font-sans-bold text-xs ${active ? "text-ink" : "text-muted"}`}>{t(f.labelKey)}</Text>
            </Pressable>
          );
        })}
      </View>

      <FlatList
        data={lines}
        keyExtractor={(item) => item._id}
        contentContainerStyle={{ paddingBottom: 24, flexGrow: 1 }}
        ListEmptyComponent={
          !loading ? (
            <View className="flex-1 items-center justify-center py-16 gap-2">
              <MaterialCommunityIcons name="magnify-close" size={32} color="#7C776F" />
              <Text className="text-ink font-sans-bold text-base">{t("lines.emptyTitle")}</Text>
              <Text className="text-muted font-sans text-[0.8438rem] text-center max-w-[240px]">
                {t("lines.emptyBody")}
              </Text>
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => router.push(`/line/${item._id}`)}
            accessibilityRole="button"
            accessibilityLabel={`${t(`lines.${item.type}`)} ${item.number}, ${item.name.fr}`}
            className="flex-row items-center border-2 border-hair dark:border-night-line rounded-2xl p-4 mb-3 min-h-[64px]"
          >
            <LineBadge number={item.number} type={item.type} />
            <View className="ml-3 flex-1 gap-1">
              <Text className="font-sans-bold text-ink dark:text-paper">{item.name.fr}</Text>
              <Text className="text-muted text-sm font-sans">{item.name.ar}</Text>
              <TrafficPill status={item.trafficStatus} />
            </View>
            <MaterialCommunityIcons
              name={iconForLineType(item.type) as keyof typeof MaterialCommunityIcons.glyphMap}
              size={22}
              color="#7C776F"
            />
          </Pressable>
        )}
      />
    </View>
  );
}
