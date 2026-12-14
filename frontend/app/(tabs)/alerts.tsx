import React, { useCallback, useEffect, useState } from "react";
import { Platform, Pressable, RefreshControl, ScrollView, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { useTranslation } from "react-i18next";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { fetchLines, type Line } from "@/services/api";
import { useNotificationSettings, type AlertItem } from "@/context/NotificationContext";
import {
  Button,
  EmptyState,
  LineBadge,
  Panel,
  Section,
  SkeletonList,
  StatusPill,
  T,
  cls,
  useLocale,
  usePalette,
} from "@/ui";

/**
 * Alert centre. Two honest sources only:
 *  - service status right now: each line's trafficStatus, which the backend
 *    derives from riders' reports in the last hour;
 *  - alerts received while the app was running: `report:new` events on the
 *    lines the rider follows (stored on the device).
 */
export default function AlertsScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const p = usePalette();
  const { alerts, unreadCount, markAllRead, status, requestPermission } = useNotificationSettings();
  const [lines, setLines] = useState<Line[]>([]);
  const [state, setState] = useState<"loading" | "ok" | "error">("loading");

  const load = useCallback(async () => {
    try {
      setLines(await fetchLines());
      setState("ok");
    } catch {
      setState((s) => (s === "ok" ? s : "error"));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Opening the centre reads what's there, after a beat so the unread dots register.
  useFocusEffect(
    useCallback(() => {
      if (!unreadCount) return;
      const id = setTimeout(markAllRead, 2500);
      return () => clearTimeout(id);
    }, [unreadCount, markAllRead]),
  );

  const disrupted = lines
    .filter((l) => l.trafficStatus && l.trafficStatus !== "fluide")
    .sort((a, b) => (a.trafficStatus === "perturbe" ? -1 : 1) - (b.trafficStatus === "perturbe" ? -1 : 1));

  return (
    <View className={`flex-1 ${cls.ground}`}>
      <ScrollView
        contentContainerClassName="px-4 pb-10 gap-7 w-full max-w-[760px] self-center"
        contentContainerStyle={{ paddingTop: insets.top + 16 }}
        refreshControl={<RefreshControl refreshing={false} onRefresh={load} tintColor={p.ink} />}
      >
        <View className="flex-row items-center justify-between gap-3">
          <T variant="headline" accessibilityRole="header">
            {t("alerts.title")}
          </T>
          <Button label={t("alerts.reportCta")} icon="alert-octagon-outline" variant="secondary" onPress={() => router.push("/report")} />
        </View>

        {Platform.OS !== "web" && status !== "granted" ? (
          <View className={`flex-row items-center gap-3 rounded-stub px-4 py-3 ${cls.sunk}`}>
            <MaterialCommunityIcons name="bell-off-outline" size={20} color={p.ink2} />
            <T variant="label" tone="ink2" className="flex-1">
              {t("alerts.pushOff")}
            </T>
            {status !== "denied" ? (
              <Pressable onPress={requestPermission} accessibilityRole="button" hitSlop={10} className="py-2">
                <T variant="label" className="font-sans-semibold underline">
                  {t("alerts.turnOn")}
                </T>
              </Pressable>
            ) : null}
          </View>
        ) : null}

        <Section title={t("alerts.serviceNow")}>
          {state === "loading" ? (
            <SkeletonList count={2} height={60} />
          ) : state === "error" ? (
            <T tone="ink2">{t("common.loadError")}</T>
          ) : disrupted.length === 0 ? (
            <Panel className="flex-row items-center gap-3 px-4 py-4">
              <View className="w-9 h-9 rounded-xl items-center justify-center bg-ok-tint dark:bg-ok-night">
                <MaterialCommunityIcons name="check" size={20} color="#12804A" />
              </View>
              <T variant="bodyStrong" className="flex-1">
                {t("alerts.allClear")}
              </T>
            </Panel>
          ) : (
            <Panel className="overflow-hidden">
              {disrupted.map((l, i) => (
                <LineStatusRow key={l._id} line={l} last={i === disrupted.length - 1} />
              ))}
            </Panel>
          )}
          <T variant="caption" tone="ink3">
            {t("line.reportsNote")}
          </T>
        </Section>

        <Section
          title={t("alerts.onYourLines")}
          action={unreadCount ? t("alerts.markAllRead") : undefined}
          onAction={markAllRead}
        >
          {alerts.length === 0 ? (
            <EmptyState
              icon="bell-ring-outline"
              title={t("alerts.empty")}
              body={t("alerts.emptyBody")}
              action={t("explore.allLines")}
              onAction={() => router.push("/explore")}
            />
          ) : (
            <Panel className="overflow-hidden">
              {alerts.map((a, i) => (
                <AlertRow key={a.id} a={a} last={i === alerts.length - 1} />
              ))}
            </Panel>
          )}
        </Section>
      </ScrollView>
    </View>
  );
}

function LineStatusRow({ line, last }: { line: Line; last: boolean }) {
  const { name, fwd } = useLocale();
  const p = usePalette();
  return (
    <Pressable
      onPress={() => router.push(`/line/${line._id}`)}
      accessibilityRole="button"
      accessibilityLabel={`${line.number} ${name(line.name)}`}
      className="active:bg-sunk dark:active:bg-night-sunk"
    >
      <View className={`flex-row items-center gap-3 px-4 py-3 min-h-[60px] ${last ? "" : `border-b ${cls.rule}`}`}>
        <LineBadge number={line.number} type={line.type} />
        <T variant="bodyStrong" numberOfLines={1} className="flex-1">
          {name(line.name)}
        </T>
        <StatusPill status={line.trafficStatus} />
        <MaterialCommunityIcons name={fwd("chevron-right")} size={20} color={p.ink3} />
      </View>
    </Pressable>
  );
}

function AlertRow({ a, last }: { a: AlertItem; last: boolean }) {
  const { t, i18n } = useTranslation();
  const { name } = useLocale();
  const when = new Date(a.createdAt);
  const sameDay = when.toDateString() === new Date().toDateString();
  const time = when.toLocaleString(i18n.language, sameDay ? { hour: "2-digit", minute: "2-digit" } : { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  return (
    <Pressable
      onPress={() => router.push(`/line/${a.lineId}`)}
      accessibilityRole="button"
      accessibilityLabel={`${a.read ? "" : "• "}${t("alerts.reportedOn", { type: t(`report.types.${a.type}`), line: a.lineNumber })}, ${time}`}
      className="active:bg-sunk dark:active:bg-night-sunk"
    >
      <View className={`flex-row items-start gap-3 px-4 py-3.5 ${last ? "" : `border-b ${cls.rule}`}`}>
        <LineBadge number={a.lineNumber} type={a.lineType} />
        <View className="flex-1 gap-0.5">
          <T variant="bodyStrong">{t(`notifications.alertTitle.${a.type}`, { defaultValue: t(`report.types.${a.type}`) })}</T>
          <T variant="caption" tone="ink2" numberOfLines={1}>
            {name(a.lineName)}
          </T>
        </View>
        <View className="items-end gap-1.5">
          <T variant="caption" tone="ink3" className="font-mono">
            {time}
          </T>
          {!a.read ? <View className="w-2.5 h-2.5 rounded-full bg-alert" accessible={false} /> : null}
        </View>
      </View>
    </Pressable>
  );
}
