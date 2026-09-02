import React, { createContext, useContext, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

const LINES_KEY = "wassalni:favoriteLines";
const STOPS_KEY = "wassalni:favoriteStops";
const TRIPS_KEY = "wassalni:favoriteTrips";

export type FavoriteTrip = {
  id: string;
  fromStopId: string;
  fromLabel: string;
  toStopId: string;
  toLabel: string;
};

type FavoritesContextValue = {
  favoriteLineIds: string[];
  isFavorite: (lineId: string) => boolean;
  toggleFavorite: (lineId: string) => void;

  favoriteStopIds: string[];
  isFavoriteStop: (stopId: string) => boolean;
  toggleFavoriteStop: (stopId: string) => void;

  favoriteTrips: FavoriteTrip[];
  addFavoriteTrip: (trip: Omit<FavoriteTrip, "id">) => void;
  removeFavoriteTrip: (id: string) => void;

  // Bulk-replaces everything at once - used only by the account sync flow
  // after merging local and server favorites, never by normal UI actions.
  replaceAllFavorites: (data: { lineIds: string[]; stopIds: string[]; trips: FavoriteTrip[] }) => void;
};

const FavoritesContext = createContext<FavoritesContextValue | undefined>(undefined);

async function loadList(key: string): Promise<string[]> {
  const raw = await AsyncStorage.getItem(key);
  if (!raw) return [];
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function FavoritesProvider({ children }: { children: React.ReactNode }) {
  const [favoriteLineIds, setFavoriteLineIds] = useState<string[]>([]);
  const [favoriteStopIds, setFavoriteStopIds] = useState<string[]>([]);
  const [favoriteTrips, setFavoriteTrips] = useState<FavoriteTrip[]>([]);

  useEffect(() => {
    loadList(LINES_KEY).then(setFavoriteLineIds);
    loadList(STOPS_KEY).then(setFavoriteStopIds);
    AsyncStorage.getItem(TRIPS_KEY).then((raw) => {
      if (!raw) return;
      try {
        setFavoriteTrips(JSON.parse(raw));
      } catch {
        // ignore corrupted storage, start fresh
      }
    });
  }, []);

  function toggleFavorite(lineId: string) {
    setFavoriteLineIds((prev) => {
      const next = prev.includes(lineId) ? prev.filter((id) => id !== lineId) : [...prev, lineId];
      AsyncStorage.setItem(LINES_KEY, JSON.stringify(next));
      return next;
    });
  }

  function toggleFavoriteStop(stopId: string) {
    setFavoriteStopIds((prev) => {
      const next = prev.includes(stopId) ? prev.filter((id) => id !== stopId) : [...prev, stopId];
      AsyncStorage.setItem(STOPS_KEY, JSON.stringify(next));
      return next;
    });
  }

  function addFavoriteTrip(trip: Omit<FavoriteTrip, "id">) {
    setFavoriteTrips((prev) => {
      const next = [...prev, { ...trip, id: `${trip.fromStopId}-${trip.toStopId}-${Date.now()}` }];
      AsyncStorage.setItem(TRIPS_KEY, JSON.stringify(next));
      return next;
    });
  }

  function removeFavoriteTrip(id: string) {
    setFavoriteTrips((prev) => {
      const next = prev.filter((t) => t.id !== id);
      AsyncStorage.setItem(TRIPS_KEY, JSON.stringify(next));
      return next;
    });
  }

  function replaceAllFavorites(data: { lineIds: string[]; stopIds: string[]; trips: FavoriteTrip[] }) {
    setFavoriteLineIds(data.lineIds);
    setFavoriteStopIds(data.stopIds);
    setFavoriteTrips(data.trips);
    AsyncStorage.setItem(LINES_KEY, JSON.stringify(data.lineIds));
    AsyncStorage.setItem(STOPS_KEY, JSON.stringify(data.stopIds));
    AsyncStorage.setItem(TRIPS_KEY, JSON.stringify(data.trips));
  }

  function isFavorite(lineId: string) {
    return favoriteLineIds.includes(lineId);
  }

  function isFavoriteStop(stopId: string) {
    return favoriteStopIds.includes(stopId);
  }

  return (
    <FavoritesContext.Provider
      value={{
        favoriteLineIds,
        isFavorite,
        toggleFavorite,
        favoriteStopIds,
        isFavoriteStop,
        toggleFavoriteStop,
        favoriteTrips,
        addFavoriteTrip,
        removeFavoriteTrip,
        replaceAllFavorites,
      }}
    >
      {children}
    </FavoritesContext.Provider>
  );
}

export function useFavorites() {
  const ctx = useContext(FavoritesContext);
  if (!ctx) throw new Error("useFavorites must be used within a FavoritesProvider");
  return ctx;
}
