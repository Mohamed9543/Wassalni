import React, { useEffect, useRef, useState } from "react";
import { ScrollView, View, useWindowDimensions } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useTranslation } from "react-i18next";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { fetchVehicle, type Line, type Vehicle } from "@/services/api";
import { useUserLocation } from "@/context/LocationContext";
import { getSocket, subscribeToLine, unsubscribeFromLine } from "@/services/socket";
import { bearingDeg, estimateEtaMinutes, haversineDistanceKm, midpoint } from "@/utils/geo";
import { LiveMap } from "@/components/LiveMap";
import type { LiveMapMarker } from "@/components/LiveMap/types";
import { network } from "@/design/tokens";
import {
  Button,
  EmptyState,
  Eta,
  IconButton,
  LineBadge,
  OccupancyMeter,
  Panel,
  SkeletonList,
  T,
  cls,
  goBack,
  useLocale,
  usePalette,
} from "@/ui";

type FullVehicle = Vehicle & { line: Line };

const STATUS_TONE = {
  in_service: { box: "bg-ok-tint dark:bg-ok-night", dot: "#12804A" },
  delayed: { box: "bg-warn-tint dark:bg-warn-night", dot: "#C77A00" },
  out_of_service: { box: "bg-sunk dark:bg-night-sunk", dot: "#666B74" },
} as const;

export default function VehicleDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, i18n } = useTranslation();
  const { name, fwd } = useLocale();
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { coords, status: locationStatus, requestLocation } = useUserLocation();

  const [vehicle, setVehicle] = useState<FullVehicle | null>(null);
  const [state, setState] = useState<"loading" | "ok" | "notFound">("loading");
  const subscribedLine = useRef<string | null>(null);

  useEffect(() => {
    if (!id) return;
    setState("loading");
    fetchVehicle(id)
      .then((v) => {
        setVehicle(v);
        setState("ok");
        subscribedLine.current = v.line._id;
        subscribeToLine(v.line._id);
      })
      .catch(() => setState("notFound"));

    const socket = getSocket();
    const onUpdate = (updated: FullVehicle) => {
      if (updated._id === id) setVehicle((prev) => (prev ? { ...prev, ...updated, line: prev.line } : prev));
    };
    socket.on("vehicle:update", onUpdate);
    return () => {
      if (subscribedLine.current) unsubscribeFromLine(subscribedLine.current);
      subscribedLine.current = null;
      socket.off("vehicle:update", onUpdate);
    };
  }, [id]);

  if (state === "loading") {
    return (
      <View className={`flex-1 ${cls.ground} px-4 gap-3`} style={{ paddingTop: insets.top + 16 }}>
        <SkeletonList count={1} height={260} />
        <SkeletonList count={2} height={96} />
      </View>
    );
  }

  if (state === "notFound" || !vehicle) {
    return (
      <View className={`flex-1 justify-center ${cls.ground}`}>
        <EmptyState
          icon="bus-alert"
          title={t("vehicle.notFoundTitle")}
          body={t("vehicle.notFoundBody")}
          action={t("vehicle.goBack")}
          onAction={() => goBack("/")}
        />
      </View>
    );
  }

  const line = vehicle.line;
  const c = network[line.type];
  const vp = { latitude: vehicle.location.coordinates[1], longitude: vehicle.location.coordinates[0] };
  const hasUser = locationStatus === "granted" && !!coords;
  const distanceKm = hasUser ? haversineDistanceKm(coords!, vp) : undefined;
  const eta = hasUser ? estimateEtaMinutes(vp, coords!, vehicle.speedKmh) : undefined;
  const st = STATUS_TONE[vehicle.status];
  const updated = vehicle.lastUpdated ? new Date(vehicle.lastUpdated) : null;

  const markers: LiveMapMarker[] = [
    {
      id: vehicle._id,
      ...vp,
      title: `${line.number} · ${vehicle.code}`,
      color: c.base,
      labelColor: c.on,
      label: line.number,
      icon: line.type,
    },
  ];
  if (hasUser) markers.push({ id: "me", ...coords!, title: t("vehicle.you"), icon: "user" });

  const mapH = Math.round(Math.min(height * 0.42, 380));
  const region = hasUser
    ? {
        ...midpoint(coords!, vp),
        latitudeDelta: Math.max(0.01, Math.abs(coords!.latitude - vp.latitude) * 2),
        longitudeDelta: Math.max(0.01, Math.abs(coords!.longitude - vp.longitude) * 2),
      }
    : { ...vp, latitudeDelta: 0.015, longitudeDelta: 0.015 };

  return (
    <View className={`flex-1 ${cls.ground}`}>
      <ScrollView contentContainerClassName="pb-12">
        <View style={{ height: mapH }}>
          <LiveMap
            region={region}
            markers={markers}
            height={mapH}
            arrow={hasUser ? { ...midpoint(coords!, vp), bearingDeg: bearingDeg(vp, coords!), color: c.base === "#F5B800" ? "#15171C" : c.base } : undefined}
            polyline={hasUser ? { coordinates: [vp, coords!], color: p.ink2, dashed: true } : undefined}
          />
          <View className="absolute start-4" style={{ top: insets.top + 8 }}>
            <IconButton icon={fwd("chevron-left")} label={t("common.back")} variant="raised" onPress={() => goBack("/")} />
          </View>
        </View>

        <View className="px-4 -mt-6 gap-4 w-full max-w-[640px] self-center">
          {/* Ticket: line end · perforation · the vehicle */}
          <Panel className="overflow-hidden">
            <View className="flex-row items-center gap-3 px-4 py-4">
              <LineBadge number={line.number} type={line.type} size="lg" />
              <View className="flex-1 gap-0.5">
                <T variant="title" numberOfLines={2} accessibilityRole="header">
                  {name(line.name)}
                </T>
                <T variant="caption" tone="ink3" className="font-mono">
                  {t("departures.vehicle", { code: vehicle.code })}
                </T>
              </View>
            </View>
            <View className={`border-t border-dashed ${cls.rule} mx-4`} />
            {hasUser ? (
              <View className="flex-row items-center px-4 py-4 gap-4">
                <View className="flex-1 gap-1">
                  <T variant="label" tone="ink2">
                    {t("vehicle.etaLabel")}
                  </T>
                  <T variant="caption" tone="ink3">
                    {t("map.vehicleAway", { distance: distanceKm!.toFixed(1) })}
                  </T>
                </View>
                <Eta minutes={eta} size="lg" />
              </View>
            ) : (
              <View className="px-4 py-4 gap-3">
                <T variant="label" tone="ink2">
                  {t("vehicle.enableLocationHint")}
                </T>
                <Button label={t("home.enableCta")} icon="crosshairs-gps" variant="secondary" onPress={requestLocation} />
              </View>
            )}
          </Panel>

          <View className="flex-row flex-wrap gap-2.5">
            <Fact label={t("vehicleDetail.status")}>
              <View className={`self-start flex-row items-center gap-1.5 h-7 px-2.5 rounded-full ${st.box}`}>
                <View className="w-2 h-2 rounded-full" style={{ backgroundColor: st.dot }} />
                <T variant="label">{t(`vehicleStatus.${vehicle.status}`)}</T>
              </View>
            </Fact>
            <Fact label={t("vehicleDetail.speed")}>
              <T variant="title" className="font-mono-bold" style={{ fontVariant: ["tabular-nums"] }}>
                {Math.round(vehicle.speedKmh ?? 0)}
                <T variant="caption" tone="ink3" className="font-mono">
                  {" "}km/h
                </T>
              </T>
            </Fact>
            <Fact label={t("vehicleDetail.occupancy")} wide>
              {vehicle.occupancy ? <OccupancyMeter level={vehicle.occupancy} /> : <T tone="ink3">—</T>}
              <T variant="caption" tone="ink3" className="mt-1.5">
                {t("vehicleDetail.occupancyDemo")}
              </T>
            </Fact>
          </View>

          {updated ? (
            <View className="flex-row items-center gap-2">
              <MaterialCommunityIcons name="access-point" size={16} color={p.ink3} />
              <T variant="caption" tone="ink3">
                {t("vehicleDetail.updated", {
                  time: updated.toLocaleTimeString(i18n.language, { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
                })}
              </T>
            </View>
          ) : null}

          <View className="gap-2.5">
            <Button label={t("vehicleDetail.openLine")} icon="map-marker-path" block onPress={() => router.push(`/line/${line._id}`)} />
            <Button
              label={t("lineDetail.reportIssue")}
              icon="alert-octagon-outline"
              variant="secondary"
              block
              onPress={() => router.push({ pathname: "/report", params: { lineId: line._id } })}
            />
          </View>
          <T variant="caption" tone="ink3">
            {t("common.etaHint")}
          </T>
        </View>
      </ScrollView>
    </View>
  );
}

function Fact({ label, children, wide }: { label: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <Panel className={`px-4 py-3.5 gap-2 ${wide ? "basis-full" : "basis-[47%] grow"}`}>
      <T variant="caption" tone="ink3">
        {label}
      </T>
      {children}
    </Panel>
  );
}
