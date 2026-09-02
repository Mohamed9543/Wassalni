import { useEffect, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import { useFavorites, FavoriteTrip } from "@/context/FavoritesContext";
import { mergeServerFavorites, FavoriteTripRecord } from "@/services/api";

// On sign-in, pushes whatever favorites were saved locally (as a guest) up
// to the account (merged, never overwritten), then pulls the merged result
// back down so this device and the account agree. Runs once per sign-in.
export function FavoritesSync() {
  const { status } = useAuth();
  const { favoriteLineIds, favoriteStopIds, favoriteTrips, replaceAllFavorites } = useFavorites();
  const syncedForSession = useRef(false);

  useEffect(() => {
    if (status !== "signedIn") {
      syncedForSession.current = false;
      return;
    }
    if (syncedForSession.current) return;
    syncedForSession.current = true;

    const tripsPayload: FavoriteTripRecord[] = favoriteTrips.map((t) => ({
      fromStopId: t.fromStopId,
      fromLabel: t.fromLabel,
      toStopId: t.toStopId,
      toLabel: t.toLabel,
    }));

    mergeServerFavorites({
      favoriteLines: favoriteLineIds,
      favoriteStops: favoriteStopIds,
      favoriteTrips: tripsPayload,
    })
      .then((merged) => {
        const trips: FavoriteTrip[] = merged.favoriteTrips.map((t) => ({
          id: t._id ?? `${t.fromStopId}-${t.toStopId}`,
          fromStopId: t.fromStopId ?? "",
          fromLabel: t.fromLabel ?? "",
          toStopId: t.toStopId ?? "",
          toLabel: t.toLabel ?? "",
        }));
        replaceAllFavorites({
          lineIds: merged.favoriteLines.map((l) => l._id),
          stopIds: merged.favoriteStops.map((s) => s._id),
          trips,
        });
      })
      .catch(() => {
        // offline or transient failure: keep local favorites, try again next sign-in
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  return null;
}
