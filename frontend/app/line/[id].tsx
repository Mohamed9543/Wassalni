import React, { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useTranslation } from "react-i18next";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { fetchLineDetail, fetchLineVehiclesWithEta, type Line, type Stop, type Vehicle } from "@/services/api";
import { useUserLocation } from "@/context/LocationContext";
import { useFavorites } from "@/context/FavoritesContext";
import { getSocket, subscribeToLine, unsubscribeFromLine } from "@/services/socket";
import { readCache, writeCache } from "@/services/offlineCache";
import { haversineDistanceKm } from "@/utils/geo";
import { LiveMap } from "@/components/LiveMap";
import type { LiveMapMarker } from "@/components/LiveMap/types";
import { network } from "@/design/tokens";
import {
  Button,
  EmptyState,
  Eta,
  OccupancyMeter,
  OfflineNote,
  Panel,
  Section,
  SkeletonList,
  StatusPill,
  Stub,
  T,
  cls,
  goBack,
  haptic,
  useLocale,
  usePalette,
} from "@/ui";

type LineDetail = Line & { stops: Stop[] };

const pt = (s: Stop) => ({ latitude: s.location.coordinates[1], longitude: s.location.coordinates[0] });

export default function LineDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const { name, fwd } = useLocale();
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const { coords } = useUserLocation();
  const { isFavorite, toggleFavorite } = useFavorites();

  const [line, setLine] = useState<LineDetail | null>(null);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [state, setState] = useState<"loading" | "ok" | "notFound">("loading");
  const [cachedAt, setCachedAt] = useState<number | null>(null);
  const [reversed, setReversed] = useState(false);

  const lat = coords?.latitude;
  const lng = coords?.longitude;

  useEffect(() => {
    if (!id) return;
    setState("loading");
    fetchLineDetail(id)
      .then((data) => {
        setLine(data);
        setCachedAt(null);
        setState("ok");
        writeCache(`line:${id}`, data);
      })
      .catch(async () => {
        const cached = await readCache<LineDetail>(`line:${id}`);
        if (cached) {
          setLine(cached.data);
          setCachedAt(cached.savedAt);
          setState("ok");
        } else setState("notFound");
      });
  }, [id]);

  useEffect(() => {
    if (!id) return;
    const params = lat !== undefined && lng !== undefined ? { lng, lat } : undefined;
    fetchLineVehiclesWithEta(id, params)
      .then((res) => setVehicles(res.vehicles))
      .catch(() => setVehicles([]));

    subscribeToLine(id);
    const socket = getSocket();
    const onUpdate = (updated: Vehicle) => {
      setVehicles((prev) =>
        prev.some((v) => v._id === updated._id)
          ? prev.map((v) => (v._id === updated._id ? { ...v, ...updated } : v))
          : [...prev, updated],
      );
    };
    socket.on("vehicle:update", onUpdate);
    return () => {
      unsubscribeFromLine(id);
      socket.off("vehicle:update", onUpdate);
    };
  }, [id, lat, lng]);

  const stops = useMemo(() => (line ? (reversed ? [...line.stops].reverse() : line.stops) : []), [line, reversed]);

  // For each stop, the vehicles whose nearest stop it is (shown on the timeline).
  const vehiclesAtStop = useMemo(() => {
    const map = new Map<string, Vehicle[]>();
    if (!line?.stops.length) return map;
    for (const v of vehicles) {
      const vp = { latitude: v.location.coordinates[1], longitude: v.location.coordinates[0] };
      let best = line.stops[0];
      let bestD = Infinity;
      for (const s of line.stops) {
        const d = haversineDistanceKm(vp, pt(s));
        if (d < bestD) {
          bestD = d;
          best = s;
        }
      }
      map.set(best._id, [...(map.get(best._id) ?? []), v]);
    }
    return map;
  }, [vehicles, line]);

  const nearestStopId = useMemo(() => {
    if (!line?.stops.length || lat === undefined || lng === undefined) return null;
    return line.stops.reduce((a, b) =>
      haversineDistanceKm({ latitude: lat, longitude: lng }, pt(a)) <= haversineDistanceKm({ latitude: lat, longitude: lng }, pt(b)) ? a : b,
    )._id;
  }, [line, lat, lng]);

  if (state === "loading" && !line) {
    return (
      <View className={`flex-1 ${cls.ground} px-4 gap-3`} style={{ paddingTop: insets.top + 64 }}>
        <SkeletonList count={1} height={120} />
        <SkeletonList count={4} />
      </View>
    );
  }

  if (state === "notFound" || !line) {
    return (
      <View className={`flex-1 justify-center ${cls.ground}`}>
        <EmptyState icon="map-marker-off-outline" title={t("lineDetail.notFoundTitle")} action={t("vehicle.goBack")} onAction={() => goBack("/explore")} />
      </View>
    );
  }

  const c = network[line.type];
  const followed = isFavorite(line._id);
  const terminus = stops[stops.length - 1];
  const sortedVehicles = [...vehicles].sort((a, b) => (a.etaMinutes ?? 999) - (b.etaMinutes ?? 999));

  const markers: LiveMapMarker[] = [
    ...line.stops.map((s) => ({ id: `s-${s._id}`, ...pt(s), title: name(s.name), icon: "stop" as const })),
    ...vehicles.map((v) => ({
      id: v._id,
      latitude: v.location.coordinates[1],
      longitude: v.location.coordinates[0],
      title: `${line.number} · ${v.code}`,
      color: c.base,
      labelColor: c.on,
      label: line.number,
      icon: line.type,
      onPress: () => router.push(`/vehicle/${v._id}`),
    })),
  ];
  const path = (line.path?.coordinates ?? []).map(([plng, plat]) => ({ latitude: plat, longitude: plng }));
  const center = path.length ? path[Math.floor(path.length / 2)] : line.stops.length ? pt(line.stops[Math.floor(line.stops.length / 2)]) : { latitude: 36.8, longitude: 10.18 };

  return (
    <View className={`flex-1 ${cls.ground}`}>
      <ScrollView contentContainerClassName="pb-12">
        {/* Line header: a full field of the network colour */}
        <View style={{ backgroundColor: c.base, paddingTop: insets.top + 4 }} className="px-4 pb-5">
          <View className="w-full max-w-[760px] self-center gap-4">
            <View className="flex-row items-center justify-between">
              <Pressable
                onPress={() => goBack("/explore")}
                accessibilityRole="button"
                accessibilityLabel={t("common.back")}
                hitSlop={8}
                className="w-12 h-12 -ms-3 items-center justify-center rounded-2xl active:opacity-70"
              >
                <MaterialCommunityIcons name={fwd("chevron-left")} size={26} color={c.on} />
              </Pressable>
              <Pressable
                onPress={() => {
                  haptic.commit();
                  toggleFavorite(line._id);
                }}
                accessibilityRole="switch"
                accessibilityState={{ checked: followed }}
                accessibilityLabel={followed ? t("lineDetail.unfollow") : t("lineDetail.follow")}
                className="flex-row items-center gap-2 h-10 px-4 rounded-full active:opacity-80"
                style={{ backgroundColor: followed ? c.on : "transparent", borderWidth: 1.5, borderColor: c.on }}
              >
                <MaterialCommunityIcons name={followed ? "bell-ring" : "bell-plus-outline"} size={18} color={followed ? c.base : c.on} />
                <Text className="font-sans-semibold text-label" style={{ color: followed ? c.base : c.on }}>
                  {followed ? t("line.following") : t("line.follow")}
                </Text>
              </Pressable>
            </View>
            <View className="flex-row items-end gap-4">
              <View>
                <Text className="font-sans-bold text-[3.5rem] leading-[3.6rem] tracking-tight" style={{ color: c.on }} accessibilityRole="header">
                  {line.number}
                </Text>
                {/* A followed line is "punched", like a validated ticket. */}
                {followed ? (
                  <View
                    accessible={false}
                    className={`absolute -end-3 top-1 w-3.5 h-3.5 rounded-full ${cls.ground}`}
                  />
                ) : null}
              </View>
              <View className="flex-1 pb-1.5 gap-1.5">
                <Text className="font-sans-semibold text-title" style={{ color: c.on }} numberOfLines={2}>
                  {name(line.name)}
                </Text>
                <StatusPill status={line.trafficStatus} />
              </View>
            </View>
          </View>
        </View>

        <View className="px-4 gap-6 pt-5 w-full max-w-[760px] self-center">
          {cachedAt ? <OfflineNote savedAt={cachedAt} /> : null}

          <View className="rounded-stub overflow-hidden border border-rule dark:border-night-rule" style={{ height: 220 }}>
            <LiveMap
              region={{ ...center, latitudeDelta: 0.12, longitudeDelta: 0.12 }}
              markers={markers}
              polyline={path.length > 1 ? { coordinates: path, color: c.base } : undefined}
              height={220}
            />
          </View>

          <Section title={t("line.nextVehicles")}>
            {sortedVehicles.length === 0 ? (
              <Panel className="px-4 py-4">
                <T tone="ink2">{t("lineDetail.noVehicles")}</T>
              </Panel>
            ) : (
              <View className="gap-2.5">
                {sortedVehicles.slice(0, 4).map((v) => (
                  <Stub
                    key={v._id}
                    type={line.type}
                    number={line.number}
                    punched={followed}
                    onPress={() => router.push(`/vehicle/${v._id}`)}
                    accessibilityLabel={`${t("departures.vehicle", { code: v.code })}${v.etaMinutes !== undefined ? `, ${t("common.etaA11y", { minutes: Math.max(1, Math.round(v.etaMinutes)) })}` : ""}`}
                    trailing={v.etaMinutes !== undefined ? <Eta minutes={v.etaMinutes} /> : undefined}
                  >
                    <T variant="bodyStrong" className="font-mono">{v.code}</T>
                    <View className="flex-row items-center gap-3 flex-wrap">
                      {v.distanceKm !== undefined ? (
                        <T variant="caption" tone="ink3">
                          {t("map.vehicleAway", { distance: v.distanceKm })}
                        </T>
                      ) : null}
                      <OccupancyMeter level={v.occupancy} compact />
                    </View>
                  </Stub>
                ))}
                {coords ? null : (
                  <T variant="caption" tone="ink3">
                    {t("vehicle.enableLocationHint")}
                  </T>
                )}
              </View>
            )}
          </Section>

          <Section
            title={t("line.stations")}
            action={stops.length > 1 ? t("line.switchDirection") : undefined}
            onAction={() => {
              haptic.tap();
              setReversed((r) => !r);
            }}
          >
            {terminus ? (
              <View className="flex-row items-center gap-2">
                <MaterialCommunityIcons name={fwd("arrow-right")} size={18} color={p.ink2} />
                <T variant="bodyStrong" tone="ink2">
                  {t("line.towards", { stop: name(terminus.name) })}
                </T>
              </View>
            ) : null}
            <Panel className="px-4 py-3">
              {stops.map((s, i) => {
                const here = vehiclesAtStop.get(s._id) ?? [];
                const end = i === 0 || i === stops.length - 1;
                return (
                  <View key={s._id} className="flex-row gap-3" accessible accessibilityLabel={`${name(s.name)}${here.length ? `, ${t("line.vehicleNear", { code: here[0].code })}` : ""}`}>
                    <View className="w-6 items-center">
                      <View className="w-1.5 flex-1" style={{ backgroundColor: i === 0 ? "transparent" : c.base }} />
                      <View
                        className={`${end ? "w-4 h-4" : "w-3 h-3"} rounded-full border-[3px] ${cls.stub}`}
                        style={{ borderColor: c.base }}
                      />
                      <View className="w-1.5 flex-1" style={{ backgroundColor: i === stops.length - 1 ? "transparent" : c.base }} />
                    </View>
                    <View className="flex-1 flex-row items-center gap-2 py-2.5 min-h-[48px]">
                      <T variant={end ? "bodyStrong" : "body"} className="flex-1" numberOfLines={2}>
                        {name(s.name)}
                      </T>
                      {s._id === nearestStopId ? (
                        <View className={`h-6 px-2 rounded-full justify-center ${cls.sunk}`}>
                          <T variant="caption" tone="ink2">
                            {t("vehicle.you")}
                          </T>
                        </View>
                      ) : null}
                      {here.map((v) => (
                        <Pressable
                          key={v._id}
                          onPress={() => router.push(`/vehicle/${v._id}`)}
                          accessibilityRole="button"
                          accessibilityLabel={t("departures.vehicle", { code: v.code })}
                          hitSlop={8}
                          className="h-7 px-2 rounded-lg flex-row items-center gap-1"
                          style={{ backgroundColor: c.base }}
                        >
                          <MaterialCommunityIcons name={c.icon as any} size={14} color={c.on} />
                        </Pressable>
                      ))}
                    </View>
                  </View>
                );
              })}
            </Panel>
          </Section>

          <View className="gap-2">
            <T variant="caption" tone="ink3">
              {t("line.reportsNote")} {t("common.etaHint")}
            </T>
            <Button
              label={t("lineDetail.reportIssue")}
              icon="alert-octagon-outline"
              variant="secondary"
              block
              onPress={() => router.push({ pathname: "/report", params: { lineId: line._id } })}
            />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
