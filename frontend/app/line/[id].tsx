import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, ActivityIndicator, Pressable } from "react-native";
import { useLocalSearchParams, Stack, router } from "expo-router";
import { useTranslation } from "react-i18next";
import { fetchLineDetail, fetchLineVehiclesWithEta, Line, Stop, Vehicle } from "@/services/api";
import { useUserLocation } from "@/context/LocationContext";
import { getSocket, subscribeToLine, unsubscribeFromLine } from "@/services/socket";
import { colorForLineType } from "@/constants/colors";
import { LiveMap } from "@/components/LiveMap";
import { TrafficPill } from "@/components/TrafficPill";
import { OfflineBanner } from "@/components/OfflineBanner";
import { readCache, writeCache } from "@/services/offlineCache";
import { useFavorites } from "@/context/FavoritesContext";
import { MaterialCommunityIcons } from "@expo/vector-icons";

type LineDetail = Line & { stops: Stop[] };

export default function LineDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const { coords } = useUserLocation();
  const { isFavorite, toggleFavorite } = useFavorites();

  const [line, setLine] = useState<LineDetail | null>(null);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [cachedAt, setCachedAt] = useState<number | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setNotFound(false);

    fetchLineDetail(id)
      .then((data) => {
        setLine(data);
        setCachedAt(null);
        writeCache(`line:${id}`, data);
      })
      .catch(async () => {
        const cached = await readCache<LineDetail>(`line:${id}`);
        if (cached) {
          setLine(cached.data);
          setCachedAt(cached.savedAt);
        } else {
          setNotFound(true);
        }
      });

    const params = coords ? { lng: coords.longitude, lat: coords.latitude } : undefined;
    fetchLineVehiclesWithEta(id, params)
      .then((res) => setVehicles(res.vehicles))
      .catch(() => setVehicles([]))
      .finally(() => setLoading(false));

    subscribeToLine(id);
    const socket = getSocket();
    const onUpdate = (updated: Vehicle) => {
      setVehicles((prev) => {
        const exists = prev.some((v) => v._id === updated._id);
        return exists ? prev.map((v) => (v._id === updated._id ? { ...v, ...updated } : v)) : [...prev, updated];
      });
    };
    socket.on("vehicle:update", onUpdate);

    return () => {
      unsubscribeFromLine(id);
      socket.off("vehicle:update", onUpdate);
    };
  }, [id, coords]);

  if (loading && !line) {
    return (
      <View className="flex-1 items-center justify-center bg-paper dark:bg-night">
        <ActivityIndicator size="large" color="#101010" />
      </View>
    );
  }

  if (notFound || !line) {
    return (
      <View className="flex-1 items-center justify-center bg-paper dark:bg-night px-8 gap-4">
        <MaterialCommunityIcons name="alert-circle-outline" size={40} color="#7C776F" />
        <Text className="text-ink dark:text-paper font-sans-bold text-base text-center">
          {t("lineDetail.notFoundTitle")}
        </Text>
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          className="bg-ink rounded-full px-5 py-3 min-h-[44px] justify-center"
        >
          <Text className="text-paper font-sans-bold text-[0.8438rem]">{t("vehicle.goBack")}</Text>
        </Pressable>
      </View>
    );
  }

  const accent = colorForLineType(line.type);
  const pathCoords = (line.path?.coordinates ?? []).map(([lng, lat]: [number, number]) => ({
    latitude: lat,
    longitude: lng,
  }));
  const nextVehicle = vehicles[0];

  return (
    <View className="flex-1 bg-paper dark:bg-night">
      <Stack.Screen options={{ title: `${line.number} · ${line.name.fr}` }} />

      <View className="bg-ink px-4 pt-2 pb-5 gap-4">
        <View className="flex-row items-center gap-3.5">
          <View
            className="w-[60px] h-12 rounded-2xl items-center justify-center border-b-[3px]"
            style={{ backgroundColor: "#D7F25B", borderBottomColor: accent }}
          >
            <Text className="text-ink text-[1.375rem] font-sans-bold">{line.number}</Text>
          </View>
          <View className="gap-1 flex-1">
            <Text className="text-paper text-xl font-sans-bold" numberOfLines={1}>
              {line.name.fr}
            </Text>
            <TrafficPill status={line.trafficStatus} />
          </View>
          <Pressable
            onPress={() => toggleFavorite(line._id)}
            accessibilityRole="button"
            accessibilityLabel={
              isFavorite(line._id) ? t("lineDetail.unfollow") : t("lineDetail.follow")
            }
            accessibilityState={{ selected: isFavorite(line._id) }}
            hitSlop={8}
            className="w-10 h-10 rounded-full items-center justify-center border-2 border-paper/25"
          >
            <MaterialCommunityIcons
              name={isFavorite(line._id) ? "star" : "star-outline"}
              size={20}
              color={isFavorite(line._id) ? "#D7F25B" : "#FBFAF7"}
            />
          </Pressable>
        </View>

        {nextVehicle && (
          <View className="flex-row gap-2.5">
            <View className="flex-1 bg-paper/10 rounded-2xl p-3.5 gap-0.5">
              <Text className="text-paper text-[1.625rem] font-mono-bold leading-7">
                {nextVehicle.etaMinutes ?? "–"}
              </Text>
              <Text className="text-paper/70 text-[0.6875rem] font-sans">{t("lineDetail.etaTileLabel")}</Text>
            </View>
            <View className="flex-1 bg-paper/10 rounded-2xl p-3.5 gap-0.5">
              <Text className="text-paper text-[0.9375rem] font-sans-bold leading-5">{nextVehicle.code}</Text>
              <Text className="text-paper/70 text-[0.6875rem] font-sans">{t("lineDetail.vehicleTileLabel")}</Text>
            </View>
          </View>
        )}
      </View>

      <LiveMap
        height={200}
        region={{
          latitude: pathCoords[0]?.latitude ?? 36.8,
          longitude: pathCoords[0]?.longitude ?? 10.18,
          latitudeDelta: 0.08,
          longitudeDelta: 0.08,
        }}
        polyline={{ coordinates: pathCoords, color: "#2D6BFF" }}
        markers={[
          ...line.stops.map((stop) => ({
            id: stop._id,
            latitude: stop.location.coordinates[1],
            longitude: stop.location.coordinates[0],
            title: stop.name.fr,
            color: "#101010",
          })),
          ...vehicles.map((v) => ({
            id: v._id,
            latitude: v.location.coordinates[1],
            longitude: v.location.coordinates[0],
            title: v.code,
            color: accent,
          })),
        ]}
      />

      <ScrollView className="flex-1 px-4 pt-4" contentContainerStyle={{ paddingBottom: 24 }}>
        {cachedAt && <OfflineBanner savedAt={cachedAt} />}

        <Text className="text-[0.625rem] font-mono tracking-widest uppercase text-muted mb-3">
          {t("lineDetail.stops")}
        </Text>
        <View>
          {line.stops.map((stop, index) => (
            <View key={stop._id} className="flex-row gap-3.5">
              <View className="w-3.5 items-center">
                <View
                  className="w-3 h-3 rounded-full mt-1"
                  style={{ backgroundColor: index === 0 ? "#D7F25B" : "#101010" }}
                />
                {index < line.stops.length - 1 && <View className="flex-1 w-[3px] bg-hair dark:bg-night-line" />}
              </View>
              <View className="flex-1 pb-4">
                <Text className="text-[0.9063rem] font-sans-medium text-ink dark:text-paper">{stop.name.fr}</Text>
              </View>
            </View>
          ))}
        </View>

        {vehicles.length === 0 && (
          <Text className="text-center text-muted font-sans mt-2">{t("lineDetail.noVehicles")}</Text>
        )}
      </ScrollView>

      <View className="px-4 pb-6 pt-2 bg-paper dark:bg-night">
        <Pressable
          onPress={() => router.push({ pathname: "/report", params: { lineId: line._id } })}
          className="bg-orange rounded-[18px] py-[17px] items-center min-h-[54px] justify-center"
        >
          <Text className="text-paper font-sans-bold text-[0.9688rem]">{t("lineDetail.reportIssue")}</Text>
        </Pressable>
      </View>
    </View>
  );
}
