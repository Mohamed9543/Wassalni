import React, { createContext, useContext, useEffect, useState } from "react";
import * as Location from "expo-location";

type Coords = { latitude: number; longitude: number };

type LocationContextValue = {
  coords: Coords | null;
  status: "idle" | "locating" | "granted" | "denied" | "error";
  requestLocation: () => Promise<void>;
};

const LocationContext = createContext<LocationContextValue | undefined>(undefined);

export function LocationProvider({ children }: { children: React.ReactNode }) {
  const [coords, setCoords] = useState<Coords | null>(null);
  const [status, setStatus] = useState<LocationContextValue["status"]>("idle");

  async function requestLocation() {
    setStatus("locating");
    try {
      const { status: permission } = await Location.requestForegroundPermissionsAsync();
      if (permission !== "granted") {
        setStatus("denied");
        return;
      }
      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      setCoords({ latitude: position.coords.latitude, longitude: position.coords.longitude });
      setStatus("granted");
    } catch {
      setStatus("error");
    }
  }

  useEffect(() => {
    // Only auto-fetch silently if permission was already granted in a
    // previous session. Otherwise wait for an explicit user tap: a location
    // prompt fired without a user gesture can be blocked outright on web,
    // and is confusing UX on native too.
    Location.getForegroundPermissionsAsync().then(({ status: permission }) => {
      if (permission === "granted") requestLocation();
    });
  }, []);

  return (
    <LocationContext.Provider value={{ coords, status, requestLocation }}>
      {children}
    </LocationContext.Provider>
  );
}

export function useUserLocation() {
  const ctx = useContext(LocationContext);
  if (!ctx) throw new Error("useUserLocation must be used within a LocationProvider");
  return ctx;
}
