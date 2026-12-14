import React, { useMemo, useState } from "react";
import { Platform, RefreshControl, ScrollView, View, useWindowDimensions } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useUserLocation } from "@/context/LocationContext";
import { useFavorites } from "@/context/FavoritesContext";
import { LiveMap } from "@/components/LiveMap";
import type { LiveMapMarker } from "@/components/LiveMap/types";
import type { Line, LineType } from "@/services/api";
import { network } from "@/design/tokens";
import { toDepartures, useNearby, type Departure } from "@/hooks/useNearby";
import { Sheet } from "@/ui/Sheet";
import { LineName,
  Button,
  Chip,
  DeparturePlate,
  EmptyState,
  ErrorState,
  Eta,
  IconButton,
  OccupancyMeter,
  OfflineNote,
  Press,
  SHADOW,
  Segmented,
  SkeletonList,
  Stub,
  T,
  UpdatedAgo,
  cls,
  useLocale,
  usePalette,
} from "@/ui";

type Mode = "departures" | "vehicles";
type Filter = "all" | LineType;
const PANEL_BREAKPOINT = 900;

export default function MapScreen() {
  const { t } = useTranslation();
  const { coords, status, requestLocation } = useUserLocation();

  if (status === "idle" || status === "locating") {
    return <LocationGate locating={status === "locating"} onEnable={requestLocation} />;
  }
  if (status === "denied" || status === "error" || !coords) {
    return (
      <View className={`flex-1 justify-center ${cls.ground}`}>
        <EmptyState
          icon="map-marker-off-outline"
          title={t("home.locationDenied")}
          action={t("home.retry")}
          onAction={requestLocation}
        />
        <Button
          label={t("map.browseWithout")}
          variant="ghost"
          onPress={() => router.push("/explore")}
          className="self-center"
        />
      </View>
    );
  }
  return <LiveHome coords={coords} />;
}

/* ------------------------------------------------------------------ */

function LocationGate({ locating, onEnable }: { locating: boolean; onEnable: () => void }) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  return (
    <View className={`flex-1 ${cls.ground} px-6 justify-end`} style={{ paddingBottom: 32, paddingTop: insets.top + 24 }}>
      <View className="flex-1 justify-center items-center">
        {/* A single stub as the illustration: the product, not decoration. */}
        <View className="w-full max-w-[360px] gap-3 opacity-95" accessible={false}>
          <Stub type="metro" number="M4" punched>
            <T variant="bodyStrong">Bardo → Tunis Marine</T>
            <T variant="caption" tone="ink3">
              {t("map.nextDeparture")}
            </T>
          </Stub>
          <View className="opacity-60">
            <Stub type="bus" number="28">
              <T variant="bodyStrong">Bab Saadoun</T>
            </Stub>
          </View>
        </View>
      </View>
      <View className="gap-4 max-w-[480px] w-full self-center">
        <T variant="display" accessibilityRole="header">
          {t("home.enableTitle")}
        </T>
        <T tone="ink2">{t("map.enableBody")}</T>
        <Button
          label={locating ? t("home.locating") : t("home.enableCta")}
          icon="crosshairs-gps"
          size="lg"
          block
          loading={locating}
          onPress={onEnable}
          className="mt-2"
        />
        <Button label={t("map.browseWithout")} variant="ghost" block onPress={() => router.push("/explore")} />
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ */

function LiveHome({ coords }: { coords: { latitude: number; longitude: number } }) {
  const { t } = useTranslation();
  const { name } = useLocale();
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { isFavorite } = useFavorites();
  const wide = width >= PANEL_BREAKPOINT;

  const [mode, setMode] = useState<Mode>("departures");
  const [filter, setFilter] = useState<Filter>("all");
  const [expanded, setExpanded] = useState(false);
  const [recenterKey, setRecenterKey] = useState(0);

  const { stops, vehicles, loading, error, updatedAt, cachedAt, reload } = useNearby(coords);

  const departures = useMemo(
    () => toDepartures(stops).filter((d) => filter === "all" || d.line.type === filter),
    [stops, filter],
  );
  const shownVehicles = useMemo(
    () =>
      vehicles
        .filter((v) => filter === "all" || (v.line as Line).type === filter)
        .sort((a, b) => (a.distanceKm ?? 99) - (b.distanceKm ?? 99)),
    [vehicles, filter],
  );
  const next = departures[0];

  const markers: LiveMapMarker[] = useMemo(() => {
    const m: LiveMapMarker[] = stops.map((s) => ({
      id: `s-${s._id}`,
      latitude: s.location.coordinates[1],
      longitude: s.location.coordinates[0],
      title: name(s.name),
      icon: "stop",
    }));
    for (const v of shownVehicles) {
      const line = v.line as Line;
      m.push({
        id: v._id,
        latitude: v.location.coordinates[1],
        longitude: v.location.coordinates[0],
        title: `${line.number} · ${name(line.name)}`,
        color: network[line.type].base,
        labelColor: network[line.type].on,
        label: line.number,
        icon: line.type,
        onPress: () => router.push(`/vehicle/${v._id}`),
      });
    }
    if (Platform.OS === "web") {
      m.push({ id: "me", latitude: coords.latitude, longitude: coords.longitude, title: t("vehicle.you"), icon: "user" });
    }
    return m;
  }, [stops, shownVehicles, coords, name, t]);

  const sheetH = Math.round(height * 0.72);

  /* ---------- top bar: search + assistant + network filter ---------- */
  const topBar = (
    <View
      pointerEvents="box-none"
      className="absolute start-0 end-0 px-4 gap-3"
      style={{ top: insets.top + 12, ...(wide ? { start: 432, maxWidth: 640 } : null) }}
    >
      <View className="flex-row items-center gap-2.5">
        <Press
          onPress={() => router.push("/directions")}
          accessibilityRole="search"
          accessibilityLabel={t("map.whereTo")}
          haptics
          style={SHADOW.float}
          className={`flex-1 flex-row items-center gap-3 h-14 px-4 rounded-2xl ${cls.stub} border ${cls.rule}`}
        >
          <MaterialCommunityIcons name="magnify" size={22} color={p.ink} />
          <T variant="bodyStrong" tone="ink2">
            {t("map.whereTo")}
          </T>
        </Press>
        <IconButton
          icon="chat-question-outline"
          label={t("map.assistant")}
          variant="raised"
          size={56}
          onPress={() => router.push("/assistant")}
        />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2 pe-4">
        <Chip label={t("lines.all")} selected={filter === "all"} onPress={() => setFilter("all")} />
        <Chip label={t("lines.metro")} dot={network.metro.base} selected={filter === "metro"} onPress={() => setFilter("metro")} />
        <Chip label={t("lines.bus")} dot={network.bus.base} selected={filter === "bus"} onPress={() => setFilter("bus")} />
        <Chip label="TGM" dot={network.train.base} selected={filter === "train"} onPress={() => setFilter("train")} />
      </ScrollView>
    </View>
  );

  /* ---------- sheet content ---------- */
  const plate = next ? (
    <DeparturePlate
      heading={t("map.nextDeparture")}
      type={next.line.type}
      number={next.line.number}
      lineName={name(next.line.name)}
      place={t("map.atStop", { stop: name(next.stop.name) })}
      minutes={next.etaMinutes}
      surface="stub"
      onPress={() => router.push(`/line/${next.line._id}`)}
    />
  ) : null;

  // The first viewport on a phone: the plate plus the next two stubs, so the
  // rack of departures is visible without opening the sheet.
  const PEEK_STUBS = 2;
  const peekStubs = !wide && next ? departures.slice(1, 1 + PEEK_STUBS) : [];
  const modeSwitch = (
    <Segmented
      value={mode}
      onChange={setMode}
      options={[
        { key: "departures", label: t("map.departuresTab") },
        { key: "vehicles", label: t("map.vehiclesTab") },
      ]}
    />
  );

  const peek = (
    <View className="px-4 pb-3 gap-2.5">
      {cachedAt ? <OfflineNote savedAt={cachedAt} /> : null}
      {loading && !updatedAt && !cachedAt ? <SkeletonList count={1} height={104} /> : plate}
      {peekStubs.map((d) => (
        <DepartureStub key={d.key} d={d} punched={isFavorite(d.line._id)} />
      ))}
    </View>
  );

  const list = (
    <ScrollView
      className="flex-1"
      contentContainerClassName="px-4 pb-8 gap-2.5"
      refreshControl={<RefreshControl refreshing={loading && !!updatedAt} onRefresh={reload} tintColor={p.ink} />}
    >
      {!wide ? <View className="pt-1">{modeSwitch}</View> : null}
      <View className="flex-row items-center justify-between py-1">
        <T variant="label" tone="ink2">
          {mode === "departures" ? t("map.departuresNear") : t("map.vehiclesNear")}
        </T>
        <UpdatedAgo at={updatedAt} loading={loading && !updatedAt} />
      </View>
      {error && !stops.length ? (
        <ErrorState onRetry={reload} />
      ) : loading && !updatedAt && !cachedAt ? (
        <SkeletonList count={4} />
      ) : mode === "departures" ? (
        departures.length === 0 ? (
          <EmptyState icon="ticket-outline" title={t("map.noDepartures")} body={t("common.etaHint")} />
        ) : (
          departures.slice(next && !wide ? 1 + peekStubs.length : 0).map((d) => <DepartureStub key={d.key} d={d} punched={isFavorite(d.line._id)} />)
        )
      ) : shownVehicles.length === 0 ? (
        <EmptyState icon="bus-clock" title={t("map.noVehicles")} />
      ) : (
        shownVehicles.map((v) => {
          const line = v.line as Line;
          return (
            <Stub
              key={v._id}
              type={line.type}
              number={line.number}
              punched={isFavorite(line._id)}
              surface="stub"
              onPress={() => router.push(`/vehicle/${v._id}`)}
              accessibilityLabel={`${line.number} ${name(line.name)}, ${t("map.vehicleAway", { distance: v.distanceKm })}`}
              trailing={
                <View className="items-end">
                  <T variant="title" className="font-mono-bold" style={{ fontVariant: ["tabular-nums"] }}>
                    {v.distanceKm}
                  </T>
                  <T variant="caption" tone="ink3" className="font-mono">
                    km
                  </T>
                </View>
              }
            >
              <LineName name={name(line.name)} />
              <View className="flex-row items-center gap-3 flex-wrap">
                <T variant="caption" tone="ink3" className="font-mono">
                  {v.code}
                </T>
                <OccupancyMeter level={v.occupancy} compact />
              </View>
            </Stub>
          );
        })
      )}
      <T variant="caption" tone="ink3" className="text-center pt-2">
        {t("common.etaHint")}
      </T>
    </ScrollView>
  );

  return (
    <View className={`flex-1 ${cls.ground}`}>
      <LiveMap
        showsUserLocation
        region={{ latitude: coords.latitude, longitude: coords.longitude, latitudeDelta: 0.025, longitudeDelta: 0.025 }}
        markers={markers}
        recenterKey={recenterKey}
        bottomInset={wide ? 0 : Math.round(height * 0.3)}
      />

      {topBar}

      {wide ? (
        <View
          style={[SHADOW.float, { top: insets.top + 12 }]}
          className={`absolute start-4 bottom-4 w-[400px] rounded-plate overflow-hidden ${cls.stub} border ${cls.rule}`}
        >
          <View className="px-4 pt-4 pb-3 gap-3">
            <T variant="headline" accessibilityRole="header">
              {t("home.title")}
            </T>
            {cachedAt ? <OfflineNote savedAt={cachedAt} /> : null}
            {loading && !updatedAt && !cachedAt ? <SkeletonList count={1} height={104} /> : plate}
            {modeSwitch}
          </View>
          {list}
        </View>
      ) : (
        <Sheet height={sheetH} expanded={expanded} onToggle={setExpanded} peek={peek}>
          {list}
        </Sheet>
      )}

      {!expanded || wide ? (
        <View pointerEvents="box-none" className="absolute end-4" style={{ bottom: wide ? 24 : undefined, top: wide ? undefined : insets.top + 132 }}>
          <IconButton
            icon="crosshairs-gps"
            label={t("map.recenter")}
            variant="raised"
            onPress={() => setRecenterKey((k) => k + 1)}
          />
        </View>
      ) : null}
    </View>
  );
}

function DepartureStub({ d, punched }: { d: Departure; punched: boolean }) {
  const { t } = useTranslation();
  const { name } = useLocale();
  return (
    <Stub
      type={d.line.type}
      number={d.line.number}
      punched={punched}
      surface="stub"
      onPress={() => router.push(`/line/${d.line._id}`)}
      accessibilityLabel={`${d.line.number} ${name(d.line.name)}, ${t("map.atStop", { stop: name(d.stop.name) })}, ${t("common.etaA11y", { minutes: Math.max(1, Math.round(d.etaMinutes)) })}`}
      trailing={<Eta minutes={d.etaMinutes} />}
    >
      <LineName name={name(d.line.name)} />
      <View className="flex-row items-center gap-1.5">
        <MaterialCommunityIcons name="map-marker-outline" size={13} color="#666B74" />
        <T variant="caption" tone="ink3" numberOfLines={1} className="flex-1">
          {name(d.stop.name)} · {t("departures.distance", { distance: d.stop.distanceKm })}
        </T>
      </View>
    </Stub>
  );
}

