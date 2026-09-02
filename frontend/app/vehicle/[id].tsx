import React, { useEffect, useState } from "react";
import { View, Text, ActivityIndicator, Pressable } from "react-native";
import { useLocalSearchParams, Stack, router } from "expo-router";
import { useTranslation } from "react-i18next";
import { fetchVehicle, Line, Vehicle } from "@/services/api";
import { useUserLocation } from "@/context/LocationContext";
import { getSocket, subscribeToLine, unsubscribeFromLine } from "@/services/socket";
import { colorForLineType, iconForLineType } from "@/constants/colors";
import { LiveMap } from "@/components/LiveMap";
import { bearingDeg, estimateEtaMinutes, haversineDistanceKm, midpoint } from "@/utils/geo";
import { MaterialCommunityIcons } from "@expo/vector-icons";

export default function VehicleDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const { coords, status: locationStatus, requestLocation } = useUserLocation();

  const [vehicle, setVehicle] = useState<(Vehicle & { line: Line }) | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setNotFound(false);
    fetchVehicle(id)
      .then((v) => {
        setVehicle(v);
        subscribeToLine(v.line._id);
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));

    const socket = getSocket();
    const onUpdate = (updated: Vehicle & { line: Line }) => {
      if (updated._id === id) setVehicle((prev) => (prev ? { ...prev, ...updated } : prev));
    };
    socket.on("vehicle:update", onUpdate);

    return () => {
      if (vehicle) unsubscribeFromLine(vehicle.line._id);
      socket.off("vehicle:update", onUpdate);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-paper dark:bg-night">
        <ActivityIndicator size="large" color="#101010" />
      </View>
    );
  }

  if (notFound || !vehicle) {
    return (
      <View className="flex-1 items-center justify-center bg-paper dark:bg-night px-8 gap-4">
        <MaterialCommunityIcons name="bus-alert" size={40} color="#7C776F" />
        <Text className="text-ink dark:text-paper font-sans-bold text-base text-center">{t("vehicle.notFoundTitle")}</Text>
        <Text className="text-muted font-sans text-[0.8438rem] text-center">{t("vehicle.notFoundBody")}</Text>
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

  const accent = colorForLineType(vehicle.line.type);
  const vehicleCoords = { latitude: vehicle.location.coordinates[1], longitude: vehicle.location.coordinates[0] };
  const hasUser = locationStatus === "granted" && !!coords;

  const distanceKm = hasUser ? haversineDistanceKm(coords!, vehicleCoords) : undefined;
  const etaMinutes = hasUser ? estimateEtaMinutes(coords!, vehicleCoords, vehicle.speedKmh) : undefined;
  const arrowPoint = hasUser ? midpoint(coords!, vehicleCoords) : null;
  const arrowBearing = hasUser ? bearingDeg(coords!, vehicleCoords) : 0;

  const region = hasUser
    ? {
        latitude: (coords!.latitude + vehicleCoords.latitude) / 2,
        longitude: (coords!.longitude + vehicleCoords.longitude) / 2,
        latitudeDelta: Math.max(0.02, Math.abs(coords!.latitude - vehicleCoords.latitude) * 2.2),
        longitudeDelta: Math.max(0.02, Math.abs(coords!.longitude - vehicleCoords.longitude) * 2.2),
      }
    : { ...vehicleCoords, latitudeDelta: 0.03, longitudeDelta: 0.03 };

  return (
    <View className="flex-1 bg-paper dark:bg-night">
      <Stack.Screen options={{ title: `${vehicle.line.number} · ${vehicle.code}` }} />

      <View className="flex-1">
        <LiveMap
          showsUserLocation={hasUser}
          region={region}
          markers={[
            {
              id: vehicle._id,
              latitude: vehicleCoords.latitude,
              longitude: vehicleCoords.longitude,
              title: vehicle.code,
              color: accent,
              icon: vehicle.line.type,
            },
            ...(hasUser
              ? [
                  {
                    id: "me",
                    latitude: coords!.latitude,
                    longitude: coords!.longitude,
                    title: t("vehicle.you"),
                    color: "#101010",
                    icon: "user" as const,
                  },
                ]
              : []),
          ]}
          polyline={
            hasUser
              ? { coordinates: [coords!, vehicleCoords], color: "#2D6BFF", dashed: true }
              : undefined
          }
          arrow={
            arrowPoint
              ? { latitude: arrowPoint.latitude, longitude: arrowPoint.longitude, bearingDeg: arrowBearing, color: "#2D6BFF" }
              : undefined
          }
        />

        {!hasUser && (
          <View className="absolute left-3 right-3 top-3 bg-ink rounded-2xl px-4 py-3.5 flex-row items-center gap-3">
            <MaterialCommunityIcons name="crosshairs-gps" size={18} color="#D7F25B" />
            <Text className="flex-1 text-paper text-xs font-sans">{t("vehicle.enableLocationHint")}</Text>
            <Pressable onPress={requestLocation} className="bg-lime rounded-full px-3 py-1.5">
              <Text className="text-ink text-xs font-sans-bold">{t("home.enableCta")}</Text>
            </Pressable>
          </View>
        )}

        <View className="absolute left-0 right-0 bottom-0 bg-paper dark:bg-night-surface rounded-t-[28px] border-t-2 border-ink dark:border-night-line px-4 pt-4 pb-6 gap-4">
          <View className="flex-row items-center gap-3.5">
            <View
              className="w-[60px] h-12 rounded-2xl items-center justify-center border-b-[3px]"
              style={{ backgroundColor: "#101010", borderBottomColor: accent }}
            >
              <MaterialCommunityIcons
                name={iconForLineType(vehicle.line.type) as keyof typeof MaterialCommunityIcons.glyphMap}
                size={22}
                color="#FBFAF7"
              />
            </View>
            <View className="flex-1 gap-0.5">
              <Text className="text-lg font-sans-bold text-ink dark:text-paper" numberOfLines={1}>
                {vehicle.line.number} · {vehicle.line.name.fr}
              </Text>
              <Text className="text-[0.6875rem] font-mono text-muted">{vehicle.code}</Text>
            </View>
          </View>

          <View className="flex-row gap-2.5">
            <View className="flex-1 bg-canvas dark:bg-night-line rounded-2xl p-3.5 gap-0.5">
              <Text className="text-[1.625rem] font-mono-bold text-ink dark:text-paper leading-7">
                {etaMinutes !== undefined ? etaMinutes : "–"}
              </Text>
              <Text className="text-[0.6875rem] text-muted font-sans">{t("vehicle.etaLabel")}</Text>
            </View>
            <View className="flex-1 bg-canvas dark:bg-night-line rounded-2xl p-3.5 gap-0.5">
              <Text className="text-[1.625rem] font-mono-bold text-ink dark:text-paper leading-7">
                {distanceKm !== undefined ? distanceKm.toFixed(1) : "–"}
              </Text>
              <Text className="text-[0.6875rem] text-muted font-sans">{t("vehicle.distanceLabel")}</Text>
            </View>
          </View>

          <Pressable
            onPress={() => router.push({ pathname: "/report", params: { lineId: vehicle.line._id } })}
            className="bg-orange rounded-[18px] py-4 items-center min-h-[52px] justify-center"
          >
            <Text className="text-paper font-sans-bold text-[0.9375rem]">{t("lineDetail.reportIssue")}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}
