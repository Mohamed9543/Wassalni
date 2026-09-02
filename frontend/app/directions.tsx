import React, { useState } from "react";
import { View, Text, TextInput, Pressable, ScrollView, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Stack, router } from "expo-router";
import { useTranslation } from "react-i18next";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { fetchLines, fetchLineDetail, fetchDirections, DirectionsResult, Line, Stop } from "@/services/api";
import { colorForLineType } from "@/constants/colors";
import { LineBadge } from "@/components/LineBadge";
import { useFavorites } from "@/context/FavoritesContext";

type StopOption = { stop: Stop; line: Line };

export default function DirectionsScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { addFavoriteTrip } = useFavorites();
  const [tripSaved, setTripSaved] = useState(false);

  const [fromQuery, setFromQuery] = useState("");
  const [toQuery, setToQuery] = useState("");
  const [fromStop, setFromStop] = useState<StopOption | null>(null);
  const [toStop, setToStop] = useState<StopOption | null>(null);
  const [activeField, setActiveField] = useState<"from" | "to" | null>(null);
  const [suggestions, setSuggestions] = useState<StopOption[]>([]);
  const [searching, setSearching] = useState(false);
  const [result, setResult] = useState<DirectionsResult | null>(null);
  const [loadingRoute, setLoadingRoute] = useState(false);

  async function searchStops(query: string) {
    if (query.length < 2) {
      setSuggestions([]);
      return;
    }
    setSearching(true);
    try {
      const lines = await fetchLines({ q: query });
      const details = await Promise.all(lines.slice(0, 5).map((l) => fetchLineDetail(l._id)));
      const options: StopOption[] = [];
      details.forEach((line) => {
        line.stops.forEach((stop) => {
          if (stop.name.fr.toLowerCase().includes(query.toLowerCase())) {
            options.push({ stop, line });
          }
        });
      });
      setSuggestions(options.slice(0, 8));
    } catch {
      setSuggestions([]);
    } finally {
      setSearching(false);
    }
  }

  function pickSuggestion(option: StopOption) {
    if (activeField === "from") {
      setFromStop(option);
      setFromQuery(option.stop.name.fr);
    } else if (activeField === "to") {
      setToStop(option);
      setToQuery(option.stop.name.fr);
    }
    setSuggestions([]);
    setActiveField(null);
  }

  async function handleSearchRoute() {
    if (!fromStop || !toStop) return;
    setLoadingRoute(true);
    setResult(null);
    try {
      const res = await fetchDirections({
        fromLng: fromStop.stop.location.coordinates[0],
        fromLat: fromStop.stop.location.coordinates[1],
        toLng: toStop.stop.location.coordinates[0],
        toLat: toStop.stop.location.coordinates[1],
      });
      setResult(res);
      setTripSaved(false);
    } catch {
      setResult({ type: "unavailable", reason: "no_route_found" });
    } finally {
      setLoadingRoute(false);
    }
  }

  return (
    <View className="flex-1 bg-paper dark:bg-night" style={{ paddingTop: insets.top + 12 }}>
      <Stack.Screen options={{ title: t("directions.title") }} />

      <View className="px-4 gap-2.5">
        <View className="flex-row items-center gap-3 border-2 border-hair dark:border-night-line rounded-2xl px-3.5 py-3 min-h-[48px]">
          <MaterialCommunityIcons name="circle-outline" size={16} color="#7C776F" />
          <TextInput
            value={fromQuery}
            onChangeText={(v) => {
              setFromQuery(v);
              setFromStop(null);
              setActiveField("from");
              searchStops(v);
            }}
            onFocus={() => setActiveField("from")}
            placeholder={t("directions.fromPlaceholder")}
            placeholderTextColor="#8A857C"
            accessibilityLabel={t("directions.fromPlaceholder")}
            className="flex-1 text-ink dark:text-paper font-sans"
          />
        </View>
        <View className="flex-row items-center gap-3 border-2 border-hair dark:border-night-line rounded-2xl px-3.5 py-3 min-h-[48px]">
          <MaterialCommunityIcons name="map-marker" size={16} color="#7C776F" />
          <TextInput
            value={toQuery}
            onChangeText={(v) => {
              setToQuery(v);
              setToStop(null);
              setActiveField("to");
              searchStops(v);
            }}
            onFocus={() => setActiveField("to")}
            placeholder={t("directions.toPlaceholder")}
            placeholderTextColor="#8A857C"
            accessibilityLabel={t("directions.toPlaceholder")}
            className="flex-1 text-ink dark:text-paper font-sans"
          />
        </View>

        {activeField && (searching || suggestions.length > 0) && (
          <View className="border-2 border-hair dark:border-night-line rounded-2xl overflow-hidden">
            {searching && (
              <View className="p-3">
                <ActivityIndicator color="#101010" />
              </View>
            )}
            {suggestions.map((opt, i) => (
              <Pressable
                key={`${opt.stop._id}-${i}`}
                onPress={() => pickSuggestion(opt)}
                accessibilityRole="button"
                className="flex-row items-center gap-2.5 px-3.5 py-3 border-b border-hair dark:border-night-line"
              >
                <View
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: colorForLineType(opt.line.type) }}
                />
                <Text className="text-ink dark:text-paper font-sans-medium flex-1" numberOfLines={1}>
                  {opt.stop.name.fr}
                </Text>
                <Text className="text-muted font-mono text-[0.6875rem]">{opt.line.number}</Text>
              </Pressable>
            ))}
          </View>
        )}

        <Pressable
          disabled={!fromStop || !toStop || loadingRoute}
          onPress={handleSearchRoute}
          accessibilityRole="button"
          className="bg-ink rounded-[18px] py-4 items-center min-h-[52px] justify-center"
          style={{ opacity: !fromStop || !toStop ? 0.5 : 1 }}
        >
          <Text className="text-paper font-sans-bold text-[0.9375rem]">
            {loadingRoute ? t("directions.searching") : t("directions.search")}
          </Text>
        </Pressable>
      </View>

      <ScrollView className="flex-1 px-4 mt-4" contentContainerStyle={{ paddingBottom: 32 }}>
        {result && result.type === "unavailable" && (
          <View className="items-center gap-2.5 py-10">
            <MaterialCommunityIcons name="routes" size={32} color="#7C776F" />
            <Text className="text-ink dark:text-paper font-sans-bold text-center">
              {t("directions.unavailableTitle")}
            </Text>
            <Text className="text-muted font-sans text-[0.8125rem] text-center max-w-[260px]">
              {t("directions.unavailableBody")}
            </Text>
          </View>
        )}

        {result && result.type !== "unavailable" && (
          <View className="gap-3">
            <View className="flex-row items-center justify-between">
              <Text className="text-[0.625rem] font-mono tracking-widest uppercase text-muted">
                {result.type === "direct" ? t("directions.direct") : t("directions.transfer")}
              </Text>
              <Pressable
                onPress={() => {
                  if (!fromStop || !toStop || tripSaved) return;
                  addFavoriteTrip({
                    fromStopId: fromStop.stop._id,
                    fromLabel: fromStop.stop.name.fr,
                    toStopId: toStop.stop._id,
                    toLabel: toStop.stop.name.fr,
                  });
                  setTripSaved(true);
                }}
                accessibilityRole="button"
                accessibilityLabel={t("directions.saveTrip")}
                hitSlop={8}
              >
                <MaterialCommunityIcons
                  name={tripSaved ? "star" : "star-outline"}
                  size={20}
                  color={tripSaved ? "#D7B600" : "#7C776F"}
                />
              </Pressable>
            </View>
            {result.legs.map((leg, i) => (
              <Pressable
                key={i}
                onPress={() => router.push(`/line/${leg.line._id}`)}
                accessibilityRole="button"
                className="flex-row items-center gap-3 border-2 border-hair dark:border-night-line rounded-2xl p-3.5"
              >
                <LineBadge number={leg.line.number} type={leg.line.type} />
                <View className="flex-1 gap-0.5">
                  <Text className="text-ink dark:text-paper font-sans-medium" numberOfLines={1}>
                    {leg.boardStop.name.fr} → {leg.alightStop.name.fr}
                  </Text>
                  <Text className="text-muted font-mono text-[0.6875rem]">
                    {t("directions.stopCount", { count: leg.stopCount })}
                  </Text>
                </View>
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}
