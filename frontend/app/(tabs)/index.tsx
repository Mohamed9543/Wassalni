import React, { useCallback, useEffect, useState } from "react";
import { View, Text, ScrollView, ActivityIndicator, Pressable, RefreshControl } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { router } from "expo-router";
import { useUserLocation } from "@/context/LocationContext";
import { fetchNearbyVehicles, fetchNearbyStops, Vehicle, Line, StopWithPassages } from "@/services/api";
import { readCache, writeCache } from "@/services/offlineCache";
import { OfflineBanner } from "@/components/OfflineBanner";
import { LiveMap } from "@/components/LiveMap";
import { colorForLineType, iconForLineType } from "@/constants/colors";

const QUICK_CHIPS = ["home.chipHome", "home.chipWork", "home.chipRecent"];
type Mode = "vehicles" | "stops";

export default function HomeScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { coords, status, requestLocation } = useUserLocation();
  const [mode, setMode] = useState<Mode>("vehicles");
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [stops, setStops] = useState<StopWithPassages[]>([]);
  const [loading, setLoading] = useState(false);
  const [cachedAt, setCachedAt] = useState<number | null>(null);

  const loadVehicles = useCallback(async () => {
    if (!coords) return;
    setLoading(true);
    try {
      const data = await fetchNearbyVehicles({ lng: coords.longitude, lat: coords.latitude });
      setVehicles(data);
      setCachedAt(null);
      writeCache("nearbyVehicles", data);
    } catch {
      const cached = await readCache<Vehicle[]>("nearbyVehicles");
      if (cached) {
        setVehicles(cached.data);
        setCachedAt(cached.savedAt);
      } else {
        setVehicles([]);
      }
    } finally {
      setLoading(false);
    }
  }, [coords]);

  const loadStops = useCallback(async () => {
    if (!coords) return;
    setLoading(true);
    try {
      const data = await fetchNearbyStops({ lng: coords.longitude, lat: coords.latitude });
      setStops(data);
      setCachedAt(null);
      writeCache("nearbyStops", data);
    } catch {
      const cached = await readCache<StopWithPassages[]>("nearbyStops");
      if (cached) {
        setStops(cached.data);
        setCachedAt(cached.savedAt);
      } else {
        setStops([]);
      }
    } finally {
      setLoading(false);
    }
  }, [coords]);

  useEffect(() => {
    if (mode === "vehicles") loadVehicles();
    else loadStops();
  }, [mode, loadVehicles, loadStops]);

  if (status === "idle") {
    return (
      <View className="flex-1 items-center justify-center bg-ink px-8 gap-5">
        <View className="w-20 h-20 rounded-full bg-lime items-center justify-center">
          <MaterialCommunityIcons name="crosshairs-gps" size={36} color="#101010" />
        </View>
        <View className="gap-2 items-center">
          <Text className="text-2xl font-sans-bold text-paper text-center">{t("home.enableTitle")}</Text>
          <Text className="text-[0.8438rem] text-paper/70 font-sans text-center leading-5">
            {t("home.enableBody")}
          </Text>
        </View>
        <Pressable
          onPress={requestLocation}
          className="bg-lime px-6 py-4 rounded-full min-h-[52px] justify-center w-full items-center"
        >
          <Text className="font-sans-bold text-ink text-[0.9375rem]">{t("home.enableCta")}</Text>
        </Pressable>
      </View>
    );
  }

  if (status === "locating") {
    return (
      <View className="flex-1 items-center justify-center bg-paper dark:bg-night">
        <ActivityIndicator size="large" color="#101010" />
        <Text className="mt-3 text-muted font-sans">{t("home.locating")}</Text>
      </View>
    );
  }

  if (status === "denied" || status === "error" || !coords) {
    return (
      <View className="flex-1 items-center justify-center bg-paper dark:bg-night px-8">
        <MaterialCommunityIcons name="map-marker-off-outline" size={48} color="#7C776F" />
        <Text className="mt-3 text-center text-muted font-sans">{t("home.locationDenied")}</Text>
        <Pressable onPress={requestLocation} className="mt-4 bg-lime px-5 py-3 rounded-full min-h-[44px] justify-center">
          <Text className="font-sans-bold text-ink">{t("home.retry")}</Text>
        </Pressable>
      </View>
    );
  }

  const mapMarkers =
    mode === "vehicles"
      ? vehicles.map((v) => {
          const line = v.line as Line;
          return {
            id: v._id,
            latitude: v.location.coordinates[1],
            longitude: v.location.coordinates[0],
            title: `${line.number} · ${line.name.fr}`,
            color: colorForLineType(line.type),
            icon: line.type,
            onPress: () => router.push(`/vehicle/${v._id}`),
          };
        })
      : stops.map((s) => ({
          id: s._id,
          latitude: s.location.coordinates[1],
          longitude: s.location.coordinates[0],
          title: s.name.fr,
          color: "#101010",
          icon: "stop" as const,
        }));

  return (
    <View className="flex-1 bg-paper dark:bg-night">
      <View className="flex-1">
        <LiveMap
          showsUserLocation
          region={{
            latitude: coords.latitude,
            longitude: coords.longitude,
            latitudeDelta: 0.03,
            longitudeDelta: 0.03,
          }}
          markers={mapMarkers}
        />

        {/* Barre de recherche flottante */}
        <View className="absolute left-3 right-3 gap-2.5" style={{ top: insets.top + 12 }}>
          <View className="flex-row items-center gap-2.5">
            <Pressable
              onPress={() => router.push("/directions")}
              accessibilityRole="button"
              accessibilityLabel={t("home.searchPrompt")}
              className="flex-1 flex-row items-center gap-3 bg-ink rounded-[20px] px-4 py-4 min-h-[52px]"
            >
              <View className="w-4 h-4 rounded-full border-2 border-lime" />
              <Text className="text-base font-sans-medium text-paper">{t("home.searchPrompt")}</Text>
            </Pressable>
            <Pressable
              onPress={() => router.push("/assistant")}
              accessibilityRole="button"
              accessibilityLabel={t("assistant.title")}
              className="bg-lime rounded-[20px] w-[52px] h-[52px] items-center justify-center"
            >
              <MaterialCommunityIcons name="chat-question-outline" size={22} color="#101010" />
            </Pressable>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {QUICK_CHIPS.map((chipKey) => (
              <Pressable
                key={chipKey}
                onPress={() => router.push("/lines")}
                accessibilityRole="button"
                accessibilityLabel={t(chipKey)}
                className="bg-paper border-2 border-ink rounded-full px-3.5 py-2 mr-2 min-h-[36px] justify-center"
              >
                <Text className="text-xs font-sans-bold text-ink">{t(chipKey)}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        {/* Fiche du bas : arrivées à proximité */}
        <View
          className="absolute left-0 right-0 bottom-0 bg-paper dark:bg-night-surface rounded-t-[28px] border-t-2 border-ink dark:border-night-line px-4 pt-3 pb-5 gap-3.5 max-h-[58%]"
        >
          <View className="w-11 h-1.5 rounded-full bg-hair self-center" />

          <View className="flex-row items-start justify-between gap-3">
            <View className="gap-0.5">
              <Text className="text-xl font-sans-bold text-ink dark:text-paper leading-6">{t("home.title")}</Text>
              <Text className="text-xs font-mono text-muted">{t("home.subtitle")}</Text>
            </View>
            <View className="bg-lime rounded-full px-2.5 py-1.5">
              <Text className="text-[0.625rem] font-mono-bold tracking-widest text-ink">LIVE</Text>
            </View>
          </View>

          <View className="flex-row bg-canvas dark:bg-night-line rounded-full p-1 gap-1">
            {(["vehicles", "stops"] as Mode[]).map((m) => (
              <Pressable
                key={m}
                onPress={() => setMode(m)}
                accessibilityRole="button"
                accessibilityState={{ selected: mode === m }}
                className="flex-1 items-center py-2 rounded-full min-h-[38px] justify-center"
                style={{ backgroundColor: mode === m ? "#D7F25B" : "transparent" }}
              >
                <Text className="text-xs font-sans-bold text-ink">
                  {m === "vehicles" ? t("home.modeVehicles") : t("home.modeStops")}
                </Text>
              </Pressable>
            ))}
          </View>

          {cachedAt && <OfflineBanner savedAt={cachedAt} />}

          <ScrollView
            className="gap-2.5"
            refreshControl={
              <RefreshControl refreshing={loading} onRefresh={mode === "vehicles" ? loadVehicles : loadStops} />
            }
          >
            {mode === "vehicles" ? (
              <>
                {vehicles.length === 0 && !loading && (
                  <Text className="text-center text-muted font-sans mt-2 mb-2">{t("home.noVehicles")}</Text>
                )}
                {vehicles.map((v) => {
                  const line = v.line as Line;
                  return (
                    <Pressable
                      key={v._id}
                      onPress={() => router.push(`/vehicle/${v._id}`)}
                      accessibilityRole="button"
                      accessibilityLabel={`${line.number} ${line.name.fr}`}
                      className="flex-row items-center gap-3 p-3 border-2 border-hair dark:border-night-line rounded-[18px] min-h-[60px] mb-2.5"
                    >
                      <View
                        className="w-[50px] h-10 rounded-xl items-center justify-center border-b-[3px]"
                        style={{ backgroundColor: "#101010", borderBottomColor: colorForLineType(line.type) }}
                      >
                        <Text className="text-base font-sans-bold text-paper">{line.number}</Text>
                      </View>
                      <View className="flex-1 gap-0.5">
                        <Text className="text-[0.9375rem] font-sans-medium text-ink dark:text-paper" numberOfLines={1}>
                          {line.name.fr}
                        </Text>
                        <View className="flex-row items-center gap-1">
                          <MaterialCommunityIcons
                            name={iconForLineType(line.type) as keyof typeof MaterialCommunityIcons.glyphMap}
                            size={12}
                            color="#7C776F"
                          />
                          <Text className="text-[0.7188rem] text-muted font-sans">
                            {v.distanceKm !== undefined ? t("home.away", { distance: v.distanceKm }) : v.code}
                          </Text>
                        </View>
                      </View>
                      {v.etaMinutes !== undefined && (
                        <View className="items-end">
                          <Text className="text-2xl font-mono-bold text-ink dark:text-paper leading-6">
                            {v.etaMinutes}
                          </Text>
                          <Text className="text-[0.5938rem] font-mono text-muted tracking-wide">MIN</Text>
                        </View>
                      )}
                    </Pressable>
                  );
                })}
              </>
            ) : (
              <>
                {stops.length === 0 && !loading && (
                  <Text className="text-center text-muted font-sans mt-2 mb-2">{t("home.noStops")}</Text>
                )}
                {stops.map((s) => (
                  <View
                    key={s._id}
                    className="p-3 border-2 border-hair dark:border-night-line rounded-[18px] mb-2.5 gap-2"
                  >
                    <View className="flex-row items-center justify-between">
                      <Text className="text-[0.9375rem] font-sans-medium text-ink dark:text-paper flex-1" numberOfLines={1}>
                        {s.name.fr}
                      </Text>
                      <Text className="text-[0.7188rem] text-muted font-mono ml-2">
                        {t("home.away", { distance: s.distanceKm })}
                      </Text>
                    </View>
                    {s.nextPassages.length === 0 ? (
                      <Text className="text-[0.75rem] text-muted font-sans">{t("home.noPassages")}</Text>
                    ) : (
                      <View className="flex-row flex-wrap gap-1.5">
                        {s.nextPassages.map((p) => (
                          <View
                            key={p.line._id}
                            className="flex-row items-center gap-1.5 bg-canvas dark:bg-night-line rounded-full pl-1 pr-2.5 py-1"
                          >
                            <View
                              className="w-6 h-6 rounded-full items-center justify-center"
                              style={{ backgroundColor: colorForLineType(p.line.type) }}
                            >
                              <Text className="text-[0.625rem] font-sans-bold text-ink">{p.line.number}</Text>
                            </View>
                            <Text className="text-[0.7188rem] font-mono-bold text-ink dark:text-paper">
                              {p.etaMinutes} min
                            </Text>
                          </View>
                        ))}
                      </View>
                    )}
                  </View>
                ))}
              </>
            )}
          </ScrollView>

          <Pressable onPress={() => router.push("/lines")} className="items-center py-1.5">
            <Text className="text-sm font-sans-bold text-ink dark:text-paper underline">
              {t("home.allSchedules")}
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}
