import React, { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useTranslation } from "react-i18next";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import {
  fetchDirections,
  fetchLineVehiclesWithEta,
  searchStops,
  type DirectionsLeg,
  type DirectionsResult,
  type StopSearchResult,
} from "@/services/api";
import { useUserLocation } from "@/context/LocationContext";
import { useFavorites } from "@/context/FavoritesContext";
import { haversineDistanceKm } from "@/utils/geo";
import { network } from "@/design/tokens";
import {
  Button,
  EmptyState,
  Eta,
  IconButton,
  LineBadge,
  Panel,
  SHADOW,
  ScreenHeader,
  SkeletonList,
  T,
  cls,
  haptic,
  useLocale,
  usePalette,
} from "@/ui";

type Place =
  | { kind: "me"; latitude: number; longitude: number }
  | { kind: "stop"; id: string; label: string; latitude: number; longitude: number };

const WALK_KMH = 4.8;

function fromStop(s: StopSearchResult, label: string): Place {
  return { kind: "stop", id: s._id, label, latitude: s.location.coordinates[1], longitude: s.location.coordinates[0] };
}

export default function JourneyScreen() {
  const { t } = useTranslation();
  const { name } = useLocale();
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const { coords } = useUserLocation();
  const { addFavoriteTrip, favoriteTrips } = useFavorites();
  const params = useLocalSearchParams<{ from?: string; to?: string; fromLabel?: string; toLabel?: string }>();

  const [from, setFrom] = useState<Place | null>(coords ? { kind: "me", ...coords } : null);
  const [to, setTo] = useState<Place | null>(null);
  const [editing, setEditing] = useState<"from" | "to" | null>(params.to ? null : "to");
  const [result, setResult] = useState<DirectionsResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [saved, setSaved] = useState(false);

  // A saved trip arrives as stop ids + labels: resolve them back to stops.
  useEffect(() => {
    async function resolve(id?: string, label?: string) {
      if (!id || !label) return null;
      const hits = await searchStops(label).catch(() => []);
      const hit = hits.find((h) => h._id === id);
      return hit ? fromStop(hit, label) : null;
    }
    if (params.from || params.to) {
      Promise.all([resolve(params.from, params.fromLabel), resolve(params.to, params.toLabel)]).then(([f, d]) => {
        if (f) setFrom(f);
        if (d) setTo(d);
      });
    }
  }, [params.from, params.to, params.fromLabel, params.toLabel]);

  useEffect(() => {
    if (!from && coords) setFrom({ kind: "me", ...coords });
  }, [coords, from]);

  useEffect(() => {
    if (!from || !to) return;
    let cancelled = false;
    setLoading(true);
    setFailed(false);
    setSaved(false);
    fetchDirections({ fromLng: from.longitude, fromLat: from.latitude, toLng: to.longitude, toLat: to.latitude })
      .then((r) => !cancelled && setResult(r))
      .catch(() => !cancelled && setFailed(true))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [from, to]);

  function label(place: Place | null) {
    if (!place) return "";
    return place.kind === "me" ? t("journey.myLocation") : place.label;
  }

  function swap() {
    haptic.tap();
    setFrom(to);
    setTo(from);
  }

  const legs = result && result.type !== "unavailable" ? result.legs : null;
  const walkMin =
    legs && from?.kind === "me"
      ? Math.max(
          1,
          Math.round(
            (haversineDistanceKm(from, {
              latitude: legs[0].boardStop.location.coordinates[1],
              longitude: legs[0].boardStop.location.coordinates[0],
            }) /
              WALK_KMH) *
              60,
          ),
        )
      : null;

  const tripExists =
    legs && favoriteTrips.some((f) => f.fromStopId === legs[0].boardStop._id && f.toStopId === legs[legs.length - 1].alightStop._id);

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} className={`flex-1 ${cls.ground}`}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="px-4 pb-12 gap-5 w-full max-w-[640px] self-center"
        contentContainerStyle={{ paddingTop: insets.top + 8 }}
      >
        <ScreenHeader back title={t("journey.title")} />

        {/* From / to card with a swap control on the seam */}
        <Panel className="overflow-visible">
          <PlaceRow
            icon="circle-outline"
            caption={t("journey.from")}
            value={label(from)}
            active={editing === "from"}
            onPress={() => setEditing(editing === "from" ? null : "from")}
          />
          <View className={`border-t ${cls.rule} ms-12`} />
          <PlaceRow
            icon="map-marker"
            caption={t("journey.to")}
            value={label(to)}
            active={editing === "to"}
            onPress={() => setEditing(editing === "to" ? null : "to")}
          />
          <View className="absolute end-3 top-0 bottom-0 justify-center">
            <IconButton icon="swap-vertical" label={t("journey.swap")} variant="raised" onPress={swap} />
          </View>
        </Panel>

        {editing ? (
          <StopSearch
            key={editing}
            offerMyLocation={editing === "from" && !!coords && from?.kind !== "me"}
            onMyLocation={() => {
              if (coords) setFrom({ kind: "me", ...coords });
              setEditing(null);
            }}
            onPick={(s) => {
              const place = fromStop(s, name(s.name));
              if (editing === "from") setFrom(place);
              else setTo(place);
              setEditing(editing === "from" && !to ? "to" : null);
            }}
          />
        ) : null}

        {!editing && (!from || !to) ? <EmptyState icon="map-marker-path" title={t("journey.pickBoth")} /> : null}

        {!editing && from && to ? (
          loading ? (
            <SkeletonList count={2} height={140} />
          ) : failed ? (
            <EmptyState icon="cloud-alert" title={t("common.loadError")} />
          ) : result?.type === "unavailable" ? (
            <EmptyState
              icon="map-marker-remove-outline"
              title={t("directions.unavailableTitle")}
              body={
                result.reason === "no_nearby_stop"
                  ? t("journey.noNearbyStop")
                  : result.reason === "same_stop"
                    ? t("journey.sameStop")
                    : t("directions.unavailableBody")
              }
            />
          ) : legs ? (
            <>
              <Itinerary legs={legs} walkMin={walkMin} />
              <Button
                label={saved || tripExists ? t("journey.saved") : t("journey.save")}
                icon={saved || tripExists ? "star" : "star-outline"}
                variant="secondary"
                block
                disabled={!!(saved || tripExists)}
                onPress={() => {
                  addFavoriteTrip({
                    fromStopId: legs[0].boardStop._id,
                    fromLabel: name(legs[0].boardStop.name),
                    toStopId: legs[legs.length - 1].alightStop._id,
                    toLabel: name(legs[legs.length - 1].alightStop.name),
                  });
                  haptic.success();
                  setSaved(true);
                }}
              />
              <T variant="caption" tone="ink3">
                {t("journey.note")} {t("common.etaHint")}
              </T>
            </>
          ) : null
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );

  function PlaceRow({
    icon,
    caption,
    value,
    active,
    onPress,
  }: {
    icon: "circle-outline" | "map-marker";
    caption: string;
    value: string;
    active: boolean;
    onPress: () => void;
  }) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${caption}: ${value || "—"}`}
        accessibilityState={{ expanded: active }}
        className="flex-row items-center gap-3 ps-4 pe-20 min-h-[64px] py-2.5"
      >
        <MaterialCommunityIcons name={icon} size={18} color={p.ink} />
        <View className="flex-1">
          <T variant="caption" tone="ink3">
            {caption}
          </T>
          <T variant="bodyStrong" tone={value ? "ink" : "ink3"} numberOfLines={1}>
            {value || "—"}
          </T>
        </View>
      </Pressable>
    );
  }
}

function StopSearch({
  onPick,
  offerMyLocation,
  onMyLocation,
}: {
  onPick: (s: StopSearchResult) => void;
  offerMyLocation: boolean;
  onMyLocation: () => void;
}) {
  const { t } = useTranslation();
  const { name, isRTL } = useLocale();
  const p = usePalette();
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

  return (
    <View className="gap-3">
      <View style={SHADOW.stub} className={`flex-row items-center h-12 rounded-2xl px-3.5 gap-2.5 ${cls.stub} border ${cls.rule}`}>
        <MaterialCommunityIcons name="magnify" size={20} color={p.ink3} />
        <TextInput
          autoFocus
          value={q}
          onChangeText={setQ}
          placeholder={t("departures.searchStop")}
          placeholderTextColor={p.ink3}
          accessibilityLabel={t("departures.searchStop")}
          selectionColor={p.ink}
          style={{ textAlign: isRTL ? "right" : "left", outlineStyle: "none" } as any}
          className={`flex-1 h-full font-sans text-body ${cls.ink}`}
        />
      </View>
      {offerMyLocation ? (
        <Button label={t("journey.myLocation")} icon="crosshairs-gps" variant="secondary" onPress={onMyLocation} />
      ) : null}
      {loading && !hits.length ? <SkeletonList count={3} height={56} /> : null}
      {!loading && term.length >= 2 && !hits.length ? (
        <EmptyState icon="magnify-close" title={t("explore.noResults", { query: term })} />
      ) : null}
      {hits.length > 0 && (
        <Panel className="overflow-hidden">
          {hits.map((h, i) => (
            <Pressable
              key={h._id}
              onPress={() => onPick(h)}
              accessibilityRole="button"
              accessibilityLabel={name(h.name)}
              className="active:bg-sunk dark:active:bg-night-sunk"
            >
              <View className={`px-4 py-3 min-h-[56px] gap-1.5 ${i === hits.length - 1 ? "" : `border-b ${cls.rule}`}`}>
                <T variant="bodyStrong" numberOfLines={1}>
                  {name(h.name)}
                </T>
                <View className="flex-row flex-wrap gap-1">
                  {h.lines.map((l) => (
                    <LineBadge key={l._id} number={l.number} type={l.type} size="sm" />
                  ))}
                </View>
              </View>
            </Pressable>
          ))}
        </Panel>
      )}
    </View>
  );
}

/** One route option drawn as a vertical strip of legs, in the line colours. */
function Itinerary({ legs, walkMin }: { legs: DirectionsLeg[]; walkMin: number | null }) {
  const { t } = useTranslation();
  const { name } = useLocale();
  const p = usePalette();
  const [nextEta, setNextEta] = useState<number | null | undefined>(undefined);
  const first = legs[0];
  const totalStops = legs.reduce((n, l) => n + l.stopCount, 0);

  useEffect(() => {
    let cancelled = false;
    const [lng, lat] = first.boardStop.location.coordinates;
    fetchLineVehiclesWithEta(first.line._id, { lng, lat })
      .then(({ vehicles }) => {
        const etas = vehicles.map((v) => v.etaMinutes).filter((m): m is number => typeof m === "number");
        if (!cancelled) setNextEta(etas.length ? Math.min(...etas) : null);
      })
      .catch(() => !cancelled && setNextEta(null));
    return () => {
      cancelled = true;
    };
  }, [first.line._id, first.boardStop.location.coordinates]);

  return (
    <Panel className="overflow-hidden">
      {/* summary band */}
      <View className={`flex-row items-center gap-3 px-4 py-3.5 border-b ${cls.rule}`}>
        <View className="flex-row items-center gap-1.5 flex-1 flex-wrap">
          {walkMin !== null ? (
            <>
              <MaterialCommunityIcons name="walk" size={18} color={p.ink2} />
              <MaterialCommunityIcons name="chevron-right" size={16} color={p.ink3} />
            </>
          ) : null}
          {legs.map((l, i) => (
            <View key={i} className="flex-row items-center gap-1.5">
              {i > 0 ? <MaterialCommunityIcons name="chevron-right" size={16} color={p.ink3} /> : null}
              <LineBadge number={l.line.number} type={l.line.type} size="sm" />
            </View>
          ))}
        </View>
        <View className="items-end">
          <T variant="label" className="font-sans-semibold">
            {legs.length === 1 ? t("journey.direct") : t("journey.oneChange")}
          </T>
          <T variant="caption" tone="ink3">
            {t("journey.totalStops", { count: totalStops })}
          </T>
        </View>
      </View>

      <View className="px-4 py-4 gap-0">
        {walkMin !== null ? (
          <TimelineRow color={p.perf} dashed icon="walk">
            <T variant="label" tone="ink2">
              {t("journey.walkTo", { minutes: walkMin, stop: name(first.boardStop.name) })}
            </T>
          </TimelineRow>
        ) : null}
        {legs.map((leg, i) => {
          const c = network[leg.line.type];
          return (
            <View key={i}>
              <TimelineRow color={c.base} icon={c.icon as any} dot>
                <T variant="bodyStrong">{i === 0 ? t("journey.board", { stop: name(leg.boardStop.name) }) : t("journey.change", { stop: name(leg.boardStop.name) })}</T>
                <View className="flex-row items-center gap-2 mt-1">
                  <LineBadge number={leg.line.number} type={leg.line.type} size="sm" />
                  <T variant="caption" tone="ink2" numberOfLines={1} className="flex-1">
                    {name(leg.line.name)} · {t("common.stopsCount", { count: leg.stopCount })}
                  </T>
                </View>
                {i === 0 ? (
                  <View className={`flex-row items-center justify-between mt-2.5 rounded-xl px-3 py-2 ${cls.sunk}`}>
                    <T variant="caption" tone="ink2">
                      {nextEta === undefined ? t("common.updating") : nextEta === null ? t("journey.noLive") : t("map.nextDeparture")}
                    </T>
                    {typeof nextEta === "number" ? <Eta minutes={nextEta} size="sm" /> : null}
                  </View>
                ) : null}
              </TimelineRow>
            </View>
          );
        })}
        <TimelineRow color="transparent" icon="flag-checkered" dot last>
          <T variant="bodyStrong">{t("journey.alight", { stop: name(legs[legs.length - 1].alightStop.name) })}</T>
        </TimelineRow>
      </View>
    </Panel>
  );
}

function TimelineRow({
  color,
  icon,
  dashed,
  dot,
  last,
  children,
}: {
  color: string;
  icon: any;
  dashed?: boolean;
  dot?: boolean;
  last?: boolean;
  children: React.ReactNode;
}) {
  const p = usePalette();
  return (
    <View className="flex-row gap-3">
      <View className="w-7 items-center">
        <View
          className={`w-7 h-7 rounded-full items-center justify-center ${dot ? "border-2" : ""} ${cls.stub}`}
          style={{ borderColor: dot ? (color === "transparent" ? p.ink : color) : undefined }}
        >
          <MaterialCommunityIcons name={icon} size={15} color={p.ink} />
        </View>
        {!last ? (
          <View
            className="flex-1 w-1 my-1 rounded-full"
            style={dashed ? { borderStartWidth: 2, borderStyle: "dashed", borderColor: color, width: 0 } : { backgroundColor: color }}
          />
        ) : null}
      </View>
      <View className={`flex-1 ${last ? "" : "pb-5"} pt-1`}>{children}</View>
    </View>
  );
}

