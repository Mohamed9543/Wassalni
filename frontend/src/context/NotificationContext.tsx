import React, { createContext, useContext, useEffect, useState } from "react";
import * as Notifications from "expo-notifications";
import { useTranslation } from "react-i18next";
import { getSocket } from "@/services/socket";
import { useFavorites } from "@/context/FavoritesContext";
import type { Line } from "@/services/api";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

type IncomingReport = {
  _id: string;
  type: string;
  line?: Line | string | null;
  createdAt: string;
};

// Alertable event types (§6 "alertes intelligentes"): not every report type
// warrants an interruption - cleanliness/other stay silent by design.
const ALERTABLE_TYPES = ["delay", "breakdown", "stop_inaccessible", "accident"] as const;

type NotificationContextValue = {
  status: "idle" | "granted" | "denied";
  requestPermission: () => Promise<void>;
};

const NotificationContext = createContext<NotificationContextValue | undefined>(undefined);

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  const { favoriteLineIds } = useFavorites();
  const [status, setStatus] = useState<NotificationContextValue["status"]>("idle");

  useEffect(() => {
    Notifications.getPermissionsAsync().then(({ status: perm }) => {
      setStatus(perm === "granted" ? "granted" : "idle");
    });
  }, []);

  async function requestPermission() {
    const { status: perm } = await Notifications.requestPermissionsAsync();
    setStatus(perm === "granted" ? "granted" : "denied");
  }

  useEffect(() => {
    const socket = getSocket();

    const onReport = (report: IncomingReport) => {
      if (status !== "granted") return;
      if (!(ALERTABLE_TYPES as readonly string[]).includes(report.type)) return;

      const line = typeof report.line === "object" ? (report.line as Line) : null;
      if (!line || !favoriteLineIds.includes(line._id)) return;

      Notifications.scheduleNotificationAsync({
        content: {
          title: t(`notifications.alertTitle.${report.type}`, { defaultValue: t("notifications.delayTitle") }),
          body: t("notifications.delayBody", { number: line.number, name: line.name.fr }),
        },
        trigger: null,
      });
    };

    socket.on("report:new", onReport);
    return () => {
      socket.off("report:new", onReport);
    };
  }, [status, favoriteLineIds, t]);

  return (
    <NotificationContext.Provider value={{ status, requestPermission }}>{children}</NotificationContext.Provider>
  );
}

export function useNotificationSettings() {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error("useNotificationSettings must be used within a NotificationProvider");
  return ctx;
}
