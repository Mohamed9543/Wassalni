import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { useTranslation } from "react-i18next";
import { getSocket } from "@/services/socket";
import { useFavorites } from "@/context/FavoritesContext";
import type { Line, LineType, LocalizedText } from "@/services/api";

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

/** One entry in the in-app alert centre. Built only from real `report:new`
 *  events on lines the rider follows; nothing is invented. */
export type AlertItem = {
  id: string;
  type: string;
  lineId: string;
  lineNumber: string;
  lineType: LineType;
  lineName: LocalizedText;
  createdAt: string;
  read: boolean;
};

// Alertable event types: not every report type warrants an interruption -
// cleanliness/other stay silent by design.
const ALERTABLE_TYPES = ["delay", "breakdown", "stop_inaccessible", "accident"] as const;
const INBOX_KEY = "wassalni:alerts";
const INBOX_MAX = 100;

type NotificationContextValue = {
  status: "idle" | "granted" | "denied";
  requestPermission: () => Promise<void>;
  alerts: AlertItem[];
  unreadCount: number;
  markAllRead: () => void;
  clearAlerts: () => void;
};

const NotificationContext = createContext<NotificationContextValue | undefined>(undefined);

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const { t, i18n } = useTranslation();
  const { favoriteLineIds } = useFavorites();
  const [status, setStatus] = useState<NotificationContextValue["status"]>("idle");
  const [alerts, setAlerts] = useState<AlertItem[]>([]);

  useEffect(() => {
    if (Platform.OS === "web") return;
    Notifications.getPermissionsAsync()
      .then(({ status: perm }) => setStatus(perm === "granted" ? "granted" : "idle"))
      .catch(() => {});
  }, []);

  useEffect(() => {
    AsyncStorage.getItem(INBOX_KEY)
      .then((raw) => raw && setAlerts(JSON.parse(raw)))
      .catch(() => {});
  }, []);

  const persist = useCallback((next: AlertItem[]) => {
    AsyncStorage.setItem(INBOX_KEY, JSON.stringify(next)).catch(() => {});
    return next;
  }, []);

  async function requestPermission() {
    const { status: perm } = await Notifications.requestPermissionsAsync();
    setStatus(perm === "granted" ? "granted" : "denied");
  }

  useEffect(() => {
    const socket = getSocket();

    const onReport = (report: IncomingReport) => {
      if (!(ALERTABLE_TYPES as readonly string[]).includes(report.type)) return;
      const line = typeof report.line === "object" ? (report.line as Line) : null;
      if (!line || !favoriteLineIds.includes(line._id)) return;

      setAlerts((prev) => {
        if (prev.some((a) => a.id === report._id)) return prev;
        const item: AlertItem = {
          id: report._id,
          type: report.type,
          lineId: line._id,
          lineNumber: line.number,
          lineType: line.type,
          lineName: line.name,
          createdAt: report.createdAt,
          read: false,
        };
        return persist([item, ...prev].slice(0, INBOX_MAX));
      });

      if (status !== "granted") return;
      const lang = i18n.language as keyof LocalizedText;
      Notifications.scheduleNotificationAsync({
        content: {
          title: t(`notifications.alertTitle.${report.type}`, { defaultValue: t("notifications.delayTitle") }),
          body: t("notifications.delayBody", { number: line.number, name: line.name[lang] || line.name.fr }),
        },
        trigger: null,
      }).catch(() => {});
    };

    socket.on("report:new", onReport);
    return () => {
      socket.off("report:new", onReport);
    };
  }, [status, favoriteLineIds, t, i18n.language, persist]);

  const markAllRead = useCallback(() => {
    setAlerts((prev) => persist(prev.map((a) => (a.read ? a : { ...a, read: true }))));
  }, [persist]);

  const clearAlerts = useCallback(() => {
    setAlerts(persist([]));
  }, [persist]);

  const value = useMemo(
    () => ({
      status,
      requestPermission,
      alerts,
      unreadCount: alerts.filter((a) => !a.read).length,
      markAllRead,
      clearAlerts,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [status, alerts, markAllRead, clearAlerts],
  );

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

export function useNotificationSettings() {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error("useNotificationSettings must be used within a NotificationProvider");
  return ctx;
}
