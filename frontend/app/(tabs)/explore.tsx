import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Pressable, RefreshControl, ScrollView, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { fetchLines, fetchNearbyStops, searchStops, type Line, type LineType, type StopSearchResult, type StopWithPassages } from "@/services/api";
import { readCache, writeCache } from "@/services/offlineCache";
import { useFavorites } from "@/context/FavoritesContext";
import { useUserLocation } from "@/context/LocationContext";
import { network } from "@/design/tokens";
import {
  Chip,
  EmptyState,
  ErrorState,
  LineBadge,
  ListRow,
  Panel,
  SearchField,
  Section,
  SkeletonList,
  StatusPill,
  T,
  cls,
  useLocale,
  usePalette,
} from "@/ui";

const RECENT_KEY = "wassalni:recentSearches";
type Filter = "all" | LineType;

export default function ExploreScreen() {
  const { t } = useTranslation();
  const { name } = useLocale();
  const insets = useSafeAreaInsets();
  const { favoriteLineIds, favoriteTrips } = useFavorites();
  const { coords } = useUserLocation();

  const [lines, setLines] = useState<Line[]>([]);
  const [linesState, setLinesState] = useState<"loading" | "ok" | "error">("loading");
  const [query, setQuery] = useState("");
  const [stopHits, setStopHits] = useState<StopSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [recent, setRecent] = useState<string[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [nearby, setNearby] = useState<StopWithPassages[]>([]);

  const loadLines = useCallback(async () => {
    setLinesState("loading");
    try {
      const data = await fetchLines();
      setLines(data);
      setLinesState("ok");
      writeCache("lines", data);
    } catch {
      const cached = await readCache<Line[]>("lines");
      if (cached) {
        setLines(cached.data);
        setLinesState("ok");
      } else setLinesState("error");
    }
  }, []);

  useEffect(() => {
    loadLines();
    AsyncStorage.getItem(RECENT_KEY)
      .then((raw) => raw && setRecent(JSON.parse(raw)))
      .catch(() => {});
  }, [loadLines]);

  useEffect(() => {
    if (!coords) return;
    fetchNearbyStops({ lng: coords.longitude, lat: coords.latitude, radius: 800 })
      .then((s) => setNearby(s.slice(0, 4)))
      .catch(() => {});
  }, [coords]);

  // Debounced stop search; line search is local (all lines are already loaded).
  const q = query.trim();
  useEffect(() => {
    if (q.length < 2) {
      setStopHits([]);
      return;
    }
    setSearching(true);
    const id = setTimeout(() => {
      searchStops(q)
        .then(setStopHits)
        .catch(() => setStopHits([]))
        .finally(() => setSearching(false));
    }, 250);
    return () => clearTimeout(id);
  }, [q]);

  const lineHits = useMemo(() => {
    if (!q) return [];
    const needle = q.toLowerCase();
    return lines.filter(
      (l) =>
        l.number.toLowerCase().includes(needle) ||
        Object.values(l.name).some((n) => n && n.toLowerCase().includes(needle)),
    );
  }, [lines, q]);

  function remember(term: string) {
    const next = [term, ...recent.filter((r) => r !== term)].slice(0, 6);
    setRecent(next);
    AsyncStorage.setItem(RECENT_KEY, JSON.stringify(next)).catch(() => {});
  }

  function openLine(line: Line) {
    if (q) remember(q);
    router.push(`/line/${line._id}`);
  }

  function openStop(stop: { _id: string; location: StopSearchResult["location"] }) {
    if (q) remember(q);
    const [lng, lat] = stop.location.coordinates;
    router.push({ pathname: "/departures", params: { stopId: stop._id, lat: String(lat), lng: String(lng) } });
  }

  const favLines = lines.filter((l) => favoriteLineIds.includes(l._id));
  const grouped = (["metro", "train", "bus"] as LineType[])
    .filter((type) => filter === "all" || filter === type)
    .map((type) => ({ type, items: lines.filter((l) => l.type === type) }))
    .filter((g) => g.items.length);

  return (
    <View className={`flex-1 ${cls.ground}`}>
      <View className="px-4 pb-3 gap-3 w-full max-w-[760px] self-center" style={{ paddingTop: insets.top + 16 }}>
        <T variant="headline" accessibilityRole="header">
          {t("explore.title")}
        </T>
        <SearchField
          value={query}
          onChangeText={setQuery}
          placeholder={t("explore.searchPlaceholder")}
          onSubmitEditing={() => q && remember(q)}
        />
      </View>

      <ScrollView
        className="flex-1"
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="px-4 pb-10 gap-7 w-full max-w-[760px] self-center"
        refreshControl={<RefreshControl refreshing={false} onRefresh={loadLines} />}
      >
        {q ? (
          <SearchResults
            query={q}
            lineHits={lineHits}
            stopHits={stopHits}
            searching={searching}
            onLine={openLine}
            onStop={openStop}
          />
        ) : (
          <>
            {recent.length > 0 && (
              <Section title={t("explore.recent")} action={t("common.clear")} onAction={() => {
                setRecent([]);
                AsyncStorage.removeItem(RECENT_KEY).catch(() => {});
              }}>
                <View className="flex-row flex-wrap gap-2">
                  {recent.map((r) => (
                    <Chip key={r} label={r} icon="history" onPress={() => setQuery(r)} />
                  ))}
                </View>
              </Section>
            )}

            <Panel className="overflow-hidden">
              <ListRow
                icon="directions"
                title={t("explore.planTrip")}
                subtitle={t("journey.note")}
                onPress={() => router.push("/directions")}
                last={favoriteTrips.length === 0}
              />
              {favoriteTrips.map((trip, i) => (
                <ListRow
                  key={trip.id}
                  icon="star-outline"
                  title={`${trip.fromLabel} → ${trip.toLabel}`}
                  onPress={() =>
                    router.push({ pathname: "/directions", params: { from: trip.fromStopId, to: trip.toStopId, fromLabel: trip.fromLabel, toLabel: trip.toLabel } })
                  }
                  last={i === favoriteTrips.length - 1}
                />
              ))}
            </Panel>

            {favLines.length > 0 && (
              <Section title={t("explore.yourLines")}>
                <Panel className="overflow-hidden">
                  {favLines.map((l, i) => (
                    <LineRow key={l._id} line={l} onPress={() => openLine(l)} last={i === favLines.length - 1} />
                  ))}
                </Panel>
              </Section>
            )}

            {nearby.length > 0 && (
              <Section title={t("explore.nearbyStops")}>
                <Panel className="overflow-hidden">
                  {nearby.map((s, i) => (
                    <ListRow
                      key={s._id}
                      icon="map-marker-outline"
                      title={name(s.name)}
                      subtitle={t("departures.distance", { distance: s.distanceKm })}
                      onPress={() => openStop(s)}
                      last={i === nearby.length - 1}
                    />
                  ))}
                </Panel>
              </Section>
            )}

            <Section title={t("explore.allLines")}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
                <Chip label={t("lines.all")} selected={filter === "all"} onPress={() => setFilter("all")} />
                <Chip label={t("lines.metro")} dot={network.metro.base} selected={filter === "metro"} onPress={() => setFilter("metro")} />
                <Chip label="TGM" dot={network.train.base} selected={filter === "train"} onPress={() => setFilter("train")} />
                <Chip label={t("lines.bus")} dot={network.bus.base} selected={filter === "bus"} onPress={() => setFilter("bus")} />
              </ScrollView>
              {linesState === "loading" ? (
                <SkeletonList count={5} height={64} />
              ) : linesState === "error" ? (
                <ErrorState onRetry={loadLines} />
              ) : (
                grouped.map((g) => (
                  <Panel key={g.type} className="overflow-hidden">
                    {g.items.map((l, i) => (
                      <LineRow key={l._id} line={l} onPress={() => openLine(l)} last={i === g.items.length - 1} />
                    ))}
                  </Panel>
                ))
              )}
            </Section>
          </>
        )}
      </ScrollView>
    </View>
  );
}

function LineRow({ line, onPress, last }: { line: Line; onPress: () => void; last?: boolean }) {
  const { t } = useTranslation();
  const { name, fwd } = useLocale();
  const p = usePalette();
  // Bus lines are seeded demo data until real TRANSTU feeds are connected.
  const isDemo = line.type === "bus";
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${line.number} ${name(line.name)}`}
      className="active:bg-sunk dark:active:bg-night-sunk"
    >
      <View className={`flex-row items-center gap-3 px-4 min-h-[60px] py-3 ${last ? "" : `border-b ${cls.rule}`}`}>
        <LineBadge number={line.number} type={line.type} />
        <T variant="bodyStrong" numberOfLines={1} className="flex-1">
          {name(line.name)}
        </T>
        {line.trafficStatus && line.trafficStatus !== "fluide" ? <StatusPill status={line.trafficStatus} /> : null}
        {isDemo ? (
          <T variant="caption" tone="ink3">
            {t("common.demo")}
          </T>
        ) : null}
        <MaterialCommunityIcons name={fwd("chevron-right")} size={20} color={p.ink3} />
      </View>
    </Pressable>
  );
}

function SearchResults({
  query,
  lineHits,
  stopHits,
  searching,
  onLine,
  onStop,
}: {
  query: string;
  lineHits: Line[];
  stopHits: StopSearchResult[];
  searching: boolean;
  onLine: (l: Line) => void;
  onStop: (s: StopSearchResult) => void;
}) {
  const { t } = useTranslation();
  const { name } = useLocale();
  if (!lineHits.length && !stopHits.length) {
    return searching ? <SkeletonList count={3} height={60} /> : <EmptyState icon="magnify-close" title={t("explore.noResults", { query })} body={t("lines.emptyBody")} />;
  }
  return (
    <>
      {lineHits.length > 0 && (
        <Section title={t("explore.lines")}>
          <Panel className="overflow-hidden">
            {lineHits.map((l, i) => (
              <LineRow key={l._id} line={l} onPress={() => onLine(l)} last={i === lineHits.length - 1} />
            ))}
          </Panel>
        </Section>
      )}
      {stopHits.length > 0 && (
        <Section title={t("explore.stops")}>
          <Panel className="overflow-hidden">
            {stopHits.map((s, i) => (
              <Pressable
                key={s._id}
                onPress={() => onStop(s)}
                accessibilityRole="button"
                accessibilityLabel={name(s.name)}
                className="active:bg-sunk dark:active:bg-night-sunk"
              >
                <View className={`flex-row items-center gap-3 px-4 min-h-[60px] py-3 ${i === stopHits.length - 1 ? "" : `border-b ${cls.rule}`}`}>
                  <View className={`w-9 h-9 rounded-xl items-center justify-center ${cls.sunk}`}>
                    <MaterialCommunityIcons name="map-marker-outline" size={19} color="#666B74" />
                  </View>
                  <View className="flex-1 gap-1">
                    <T variant="bodyStrong" numberOfLines={1}>
                      {name(s.name)}
                    </T>
                    <View className="flex-row flex-wrap gap-1">
                      {s.lines.map((l) => (
                        <LineBadge key={l._id} number={l.number} type={l.type} size="sm" />
                      ))}
                    </View>
                  </View>
                </View>
              </Pressable>
            ))}
          </Panel>
        </Section>
      )}
    </>
  );
}
