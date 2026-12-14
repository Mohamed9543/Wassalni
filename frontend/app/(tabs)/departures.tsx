import React, { useEffect, useMemo, useState } from "react";
import { Pressable, RefreshControl, ScrollView, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useTranslation } from "react-i18next";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { searchStops, type StopSearchResult, type StopWithPassages } from "@/services/api";
import { useUserLocation } from "@/context/LocationContext";
import { useFavorites } from "@/context/FavoritesContext";
import { useNearby } from "@/hooks/useNearby";
import { LineName,
  Button,
  DeparturePlate,
  EmptyState,
  ErrorState,
  Eta,
  LineBadge,
  OfflineNote,
  Panel,
  SearchField,
  SkeletonList,
  Stub,
  T,
  UpdatedAgo,
  cls,
  haptic,
  useLocale,
  usePalette,
} from "@/ui";

type Picked = { id: string; latitude: number; longitude: number };

/**
 * Departure board for one stop. The stop comes from the route params
 * (Explore, search) or defaults to the nearest stop to the rider.
 * Data is the backend's live next-passage estimate per line, refreshed
 * every 30 s; there are no timetables behind it.
 */
export default function DeparturesScreen() {
  const { t } = useTranslation();
  const { name } = useLocale();
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ stopId?: string; lat?: string; lng?: string }>();
  const { coords, status, requestLocation } = useUserLocation();
  const { isFavorite, isFavoriteStop, toggleFavoriteStop } = useFavorites();

  const [picked, setPicked] = useState<Picked | null>(null);
  const [picking, setPicking] = useState(false);

  useEffect(() => {
    if (params.stopId && params.lat && params.lng) {
      setPicked({ id: params.stopId, latitude: Number(params.lat), longitude: Number(params.lng) });
      setPicking(false);
    }
  }, [params.stopId, params.lat, params.lng]);

  // Stops around the rider, for the picker and the default board.
  const around = useNearby(coords, { vehicles: false, cacheKey: "board-around" });
  // When a stop is picked, query a tight radius around it so the board is that stop.
  const pickedCoords = picked ? { latitude: picked.latitude, longitude: picked.longitude } : null;
  const board = useNearby(pickedCoords, { vehicles: false, radius: 40, cacheKey: "board-stop" });

  const source = picked ? board : around;
  const stop: StopWithPassages | undefined = picked
    ? board.stops.find((s) => s._id === picked.id) ?? board.stops[0]
    : around.stops[0];

  const passages = stop?.nextPassages ?? [];
  const [first, ...rest] = passages;

  const header = (
    <View className="px-4 pb-3 gap-3 w-full max-w-[760px] self-center" style={{ paddingTop: insets.top + 16 }}>
      <View className="flex-row items-center justify-between gap-3">
        <T variant="headline" accessibilityRole="header" className="flex-1">
          {t("departures.title")}
        </T>
        <UpdatedAgo at={source.updatedAt} loading={source.loading && !source.updatedAt} />
      </View>
      <View className={`flex-row items-center min-h-[56px] rounded-stub ${cls.stub} border ${cls.rule}`}>
        <Pressable
          onPress={() => {
            haptic.tap();
            setPicking((v) => !v);
          }}
          accessibilityRole="button"
          accessibilityLabel={`${t("departures.searchStop")}: ${stop ? name(stop.name) : ""}`}
          accessibilityState={{ expanded: picking }}
          className="flex-1 flex-row items-center gap-3 min-h-[56px] ps-4 pe-2 active:opacity-80"
        >
          <MaterialCommunityIcons name="map-marker" size={20} color={p.ink} />
          <View className="flex-1">
            <T variant="bodyStrong" numberOfLines={1}>
              {stop ? name(stop.name) : t("departures.pickStop")}
            </T>
            {stop && !picked ? (
              <T variant="caption" tone="ink3">
                {t("departures.nearby")} · {t("departures.distance", { distance: stop.distanceKm })}
              </T>
            ) : null}
          </View>
          <MaterialCommunityIcons name={picking ? "chevron-up" : "chevron-down"} size={22} color={p.ink2} />
        </Pressable>
        {stop ? (
          <Pressable
            onPress={() => {
              haptic.tap();
              toggleFavoriteStop(stop._id);
            }}
            accessibilityRole="button"
            accessibilityLabel={isFavoriteStop(stop._id) ? t("lineDetail.unfollow") : t("lineDetail.follow")}
            accessibilityState={{ selected: isFavoriteStop(stop._id) }}
            className={`w-12 h-12 me-1.5 items-center justify-center border-s ${cls.rule}`}
          >
            <MaterialCommunityIcons name={isFavoriteStop(stop._id) ? "star" : "star-outline"} size={22} color={p.ink} />
          </Pressable>
        ) : null}
      </View>
    </View>
  );

  return (
    <View className={`flex-1 ${cls.ground}`}>
      {header}
      {picking ? (
        <StopPicker
          nearby={around.stops}
          onPick={(s) => {
            const [lng, lat] = s.location.coordinates;
            setPicked({ id: s._id, latitude: lat, longitude: lng });
            setPicking(false);
          }}
          onNearest={() => {
            setPicked(null);
            setPicking(false);
          }}
        />
      ) : (
        <ScrollView
          className="flex-1"
          contentContainerClassName="px-4 pb-10 gap-2.5 w-full max-w-[760px] self-center"
          refreshControl={<RefreshControl refreshing={source.loading && !!source.updatedAt} onRefresh={source.reload} tintColor={p.ink} />}
        >
          {source.cachedAt ? <OfflineNote savedAt={source.cachedAt} /> : null}
          {!coords && !picked ? (
            <EmptyState
              icon="map-marker-question-outline"
              title={t("departures.needLocation")}
              action={status === "denied" ? undefined : t("home.enableCta")}
              onAction={requestLocation}
            />
          ) : source.error ? (
            <ErrorState onRetry={source.reload} />
          ) : source.loading && !source.updatedAt && !source.cachedAt ? (
            <SkeletonList count={4} />
          ) : !stop ? (
            <EmptyState icon="map-marker-off-outline" title={t("home.noStops")} action={t("departures.searchStop")} onAction={() => setPicking(true)} />
          ) : passages.length === 0 ? (
            <EmptyState icon="ticket-outline" title={t("departures.emptyBoard")} body={t("common.etaHint")} />
          ) : (
            <>
              <DeparturePlate
                heading={t("map.nextDeparture")}
                type={first.line.type}
                number={first.line.number}
                lineName={name(first.line.name)}
                place={t("departures.vehicle", { code: first.vehicleCode })}
                minutes={first.etaMinutes}
                onPress={() => router.push(`/line/${first.line._id}`)}
              />
              {rest.map((d) => (
                <Stub
                  key={d.line._id}
                  type={d.line.type}
                  number={d.line.number}
                  punched={isFavorite(d.line._id)}
                  onPress={() => router.push(`/line/${d.line._id}`)}
                  accessibilityLabel={`${d.line.number} ${name(d.line.name)}, ${t("common.etaA11y", { minutes: Math.max(1, Math.round(d.etaMinutes)) })}`}
                  trailing={<Eta minutes={d.etaMinutes} />}
                >
                  <LineName name={name(d.line.name)} />
                  <T variant="caption" tone="ink3" className="font-mono">
                    {d.vehicleCode}
                  </T>
                </Stub>
              ))}
              <T variant="caption" tone="ink3" className="text-center pt-3">
                {t("common.etaHint")}
              </T>
            </>
          )}
        </ScrollView>
      )}
    </View>
  );
}

function StopPicker({
  nearby,
  onPick,
  onNearest,
}: {
  nearby: StopWithPassages[];
  onPick: (s: { _id: string; location: StopSearchResult["location"] }) => void;
  onNearest: () => void;
}) {
  const { t } = useTranslation();
  const { name } = useLocale();
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<StopSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const term = q.trim();

  useEffect(() => {
    if (term.length < 2) {
      setHits([]);
      return;
    }
    setLoading(true);
    const id = setTimeout(() => {
      searchStops(term)
        .then(setHits)
        .catch(() => setHits([]))
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(id);
  }, [term]);

  const rows = useMemo(
    () =>
      term
        ? hits.map((h) => ({ stop: h, sub: null as string | null, lines: h.lines }))
        : nearby.map((s) => ({
            stop: s,
            sub: t("departures.distance", { distance: s.distanceKm }),
            lines: s.nextPassages.map((p) => p.line),
          })),
    [term, hits, nearby, t],
  );

  return (
    <ScrollView keyboardShouldPersistTaps="handled" className="flex-1" contentContainerClassName="px-4 pb-10 gap-3 w-full max-w-[760px] self-center">
      <SearchField value={q} onChangeText={setQ} placeholder={t("departures.searchStop")} autoFocus />
      {!term && <Button label={t("departures.nearby")} icon="crosshairs-gps" variant="secondary" onPress={onNearest} />}
      {term && loading && !hits.length ? (
        <SkeletonList count={3} height={60} />
      ) : rows.length === 0 ? (
        term ? <EmptyState icon="magnify-close" title={t("explore.noResults", { query: term })} /> : null
      ) : (
        <Panel className="overflow-hidden">
          {rows.map((r, i) => (
            <Pressable
              key={r.stop._id}
              onPress={() => onPick(r.stop)}
              accessibilityRole="button"
              accessibilityLabel={name(r.stop.name)}
              className="active:bg-sunk dark:active:bg-night-sunk"
            >
              <View className={`px-4 py-3 min-h-[60px] gap-1.5 ${i === rows.length - 1 ? "" : `border-b ${cls.rule}`}`}>
                <View className="flex-row items-center justify-between gap-2">
                  <T variant="bodyStrong" numberOfLines={1} className="flex-1">
                    {name(r.stop.name)}
                  </T>
                  {r.sub ? (
                    <T variant="caption" tone="ink3">
                      {r.sub}
                    </T>
                  ) : null}
                </View>
                {r.lines.length > 0 && (
                  <View className="flex-row flex-wrap gap-1">
                    {r.lines.map((l) => (
                      <LineBadge key={l._id} number={l.number} type={l.type} size="sm" />
                    ))}
                  </View>
                )}
              </View>
            </Pressable>
          ))}
        </Panel>
      )}
    </ScrollView>
  );
}
