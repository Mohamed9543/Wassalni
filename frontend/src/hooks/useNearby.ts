import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { useFocusEffect } from "expo-router";
import {
  fetchNearbyStops,
  fetchNearbyVehicles,
  type Line,
  type StopWithPassages,
  type Vehicle,
} from "@/services/api";
import { readCache, writeCache } from "@/services/offlineCache";

type Coords = { latitude: number; longitude: number };

export type Departure = {
  key: string;
  stop: StopWithPassages;
  line: Pick<Line, "_id" | "number" | "type" | "name" | "color">;
  etaMinutes: number;
  vehicleCode: string;
};

/** Flattens each stop's next passages into one departure board, soonest first.
 *  A line is listed once, at the stop where it arrives soonest. */
export function toDepartures(stops: StopWithPassages[]): Departure[] {
  const best = new Map<string, Departure>();
  for (const stop of stops) {
    for (const p of stop.nextPassages) {
      const prev = best.get(p.line._id);
      if (!prev || p.etaMinutes < prev.etaMinutes) {
        best.set(p.line._id, { key: `${stop._id}:${p.line._id}`, stop, line: p.line, etaMinutes: p.etaMinutes, vehicleCode: p.vehicleCode });
      }
    }
  }
  return [...best.values()].sort((a, b) => a.etaMinutes - b.etaMinutes);
}

const REFRESH_MS = 30_000;

/** Nearby stops (with live next passages) and vehicles around a point,
 *  refreshed every 30 s while the screen is focused and the app is active.
 *  Falls back to the last saved copy when offline. */
export function useNearby(coords: Coords | null, opts: { vehicles?: boolean; radius?: number; cacheKey?: string } = {}) {
  const { vehicles: withVehicles = true, radius, cacheKey = "nearby" } = opts;
  const [stops, setStops] = useState<StopWithPassages[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const [cachedAt, setCachedAt] = useState<number | null>(null);
  const inflight = useRef(false);

  const lat = coords?.latitude;
  const lng = coords?.longitude;

  const load = useCallback(async () => {
    if (lat === undefined || lng === undefined || inflight.current) return;
    inflight.current = true;
    setLoading(true);
    try {
      const [s, v] = await Promise.all([
        fetchNearbyStops({ lng, lat, radius }),
        withVehicles ? fetchNearbyVehicles({ lng, lat }) : Promise.resolve([] as Vehicle[]),
      ]);
      setStops(s);
      setVehicles(v);
      setError(false);
      setCachedAt(null);
      setUpdatedAt(Date.now());
      writeCache(`${cacheKey}:stops`, s);
      if (withVehicles) writeCache(`${cacheKey}:vehicles`, v);
    } catch {
      const [cs, cv] = await Promise.all([
        readCache<StopWithPassages[]>(`${cacheKey}:stops`),
        withVehicles ? readCache<Vehicle[]>(`${cacheKey}:vehicles`) : Promise.resolve(null),
      ]);
      if (cs) {
        setStops(cs.data);
        setVehicles(cv?.data ?? []);
        setCachedAt(cs.savedAt);
        setError(false);
      } else {
        setError(true);
      }
    } finally {
      inflight.current = false;
      setLoading(false);
    }
  }, [lat, lng, radius, withVehicles, cacheKey]);

  useEffect(() => {
    setStops([]);
    setVehicles([]);
    setUpdatedAt(null);
    load();
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      const id = setInterval(() => {
        if (AppState.currentState === "active") load();
      }, REFRESH_MS);
      return () => clearInterval(id);
    }, [load]),
  );

  return { stops, vehicles, loading, error, updatedAt, cachedAt, reload: load };
}
