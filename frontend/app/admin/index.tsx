import React, { useCallback, useEffect, useState } from "react";
import { View, ScrollView, Pressable, RefreshControl } from "react-native";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminSkeleton } from "@/components/admin/AdminSkeleton";
import { AdminErrorState } from "@/components/admin/AdminErrorState";
import { StatCard } from "@/components/admin/StatCard";
import { useAdminShell } from "@/context/AdminShellContext";
import { getApiErrorMessage } from "@/utils/apiError";
import { AUDIT_ICON, formatRelativeTime } from "@/utils/audit";
import { fetchAdminAuditLogs, type AuditLogEntry } from "@/services/api";
import { Button, LineBadge, Panel, T, cls, useLocale, usePalette } from "@/ui";

const STATUS_ORDER = ["pending", "reviewed", "resolved"] as const;
const STATUS_COLOR: Record<string, string> = { pending: "#D23A1E", reviewed: "#C77A00", resolved: "#12804A" };

/**
 * Operator overview. Every figure comes from /admin/stats and
 * /admin/audit-logs: no invented trends or placeholder numbers.
 */
export default function AdminDashboard() {
  const { t } = useTranslation();
  const { name, fwd } = useLocale();
  const p = usePalette();
  const { isWide, stats, statsLoading, statsError, refreshStats } = useAdminShell();
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [auditError, setAuditError] = useState<string | null>(null);
  const [auditLoading, setAuditLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadAudit = useCallback(() => {
    setAuditError(null);
    return fetchAdminAuditLogs(8)
      .then(setAuditLogs)
      .catch((err) => setAuditError(getApiErrorMessage(err, t)));
  }, [t]);

  useEffect(() => {
    setAuditLoading(true);
    loadAudit().finally(() => setAuditLoading(false));
  }, [loadAudit]);

  async function onRefresh() {
    setRefreshing(true);
    await Promise.all([refreshStats(), loadAudit()]);
    setRefreshing(false);
  }

  const pending = stats?.reports.byStatus.pending ?? 0;
  const byType = stats ? Object.entries(stats.reports.byType).sort((a, b) => b[1] - a[1]) : [];
  const typeMax = Math.max(1, ...byType.map(([, n]) => n));
  const statusTotal = stats ? STATUS_ORDER.reduce((n, k) => n + (stats.reports.byStatus[k] ?? 0), 0) : 0;
  const topLines = stats?.reports.byLine.slice(0, 5) ?? [];
  const lineMax = Math.max(1, ...topLines.map((l) => l.count));

  return (
    <ScrollView
      className="flex-1"
      contentContainerClassName="pb-10 gap-6"
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={p.ink} />}
    >
      <AdminHeader
        title={t("admin.section.dashboard")}
        description={t("admin.pageDescription.dashboard")}
        onRefresh={onRefresh}
        refreshing={refreshing}
        action={
          pending > 0 ? (
            <Button
              label={`${t("admin.pendingReportsCta")} · ${pending}`}
              icon="flag-outline"
              onPress={() => router.push("/admin/reports?status=pending" as any)}
            />
          ) : null
        }
      />

      {statsLoading && !stats ? (
        <AdminSkeleton rows={2} rowHeight={96} />
      ) : statsError && !stats ? (
        <AdminErrorState message={t("admin.statsError")} onRetry={refreshStats} />
      ) : stats ? (
        <>
          <View className="flex-row flex-wrap gap-3">
            <StatCard label={t("admin2.fleet")} value={`${stats.totals.activeVehicles}/${stats.totals.vehicles}`} icon="bus" />
            <StatCard label={t("admin.statLines")} value={stats.totals.lines} icon="routes" />
            <StatCard label={t("admin.statStops")} value={stats.totals.stops} icon="map-marker-outline" />
            <StatCard label={t("admin.statUsers")} value={stats.totals.users} icon="account-group-outline" />
            <StatCard label={t("admin2.last24h")} value={stats.reports.last24h} icon="flag-outline" />
            <StatCard label={t("admin2.last7d")} value={stats.reports.last7d} icon="calendar-week" />
            <StatCard label={t("admin.statReportsPending")} value={pending} icon="clock-alert-outline" tone={pending ? "alert" : undefined} />
            <StatCard label={t("admin.statReportsTotal")} value={stats.reports.total} icon="file-document-multiple-outline" />
          </View>

          <View className={isWide ? "flex-row gap-4 items-start" : "gap-4"}>
            {/* Reports by status: one stacked bar, labelled with counts */}
            <Panel className="flex-1 p-5 gap-4">
              <T variant="title">{t("admin2.byStatus")}</T>
              {statusTotal === 0 ? (
                <T tone="ink3">{t("admin2.noData")}</T>
              ) : (
                <>
                  <View
                    className="flex-row h-3 rounded-full overflow-hidden gap-[2px]"
                    accessible
                    accessibilityLabel={STATUS_ORDER.map((k) => `${t(`settings.reportStatus.${k}`)} ${stats.reports.byStatus[k] ?? 0}`).join(", ")}
                  >
                    {STATUS_ORDER.map((k) =>
                      (stats.reports.byStatus[k] ?? 0) > 0 ? (
                        <View key={k} style={{ flex: stats.reports.byStatus[k], backgroundColor: STATUS_COLOR[k] }} />
                      ) : null,
                    )}
                  </View>
                  <View className="gap-2.5">
                    {STATUS_ORDER.map((k) => (
                      <Pressable
                        key={k}
                        onPress={() => router.push(`/admin/reports?status=${k}` as any)}
                        accessibilityRole="button"
                        className="flex-row items-center gap-2.5 min-h-[36px] active:opacity-70"
                      >
                        <View className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: STATUS_COLOR[k] }} />
                        <T variant="label" className="flex-1">
                          {t(`settings.reportStatus.${k}`)}
                        </T>
                        <T variant="label" className="font-mono-bold" style={{ fontVariant: ["tabular-nums"] }}>
                          {stats.reports.byStatus[k] ?? 0}
                        </T>
                      </Pressable>
                    ))}
                  </View>
                </>
              )}
            </Panel>

            {/* Reports by type: horizontal bars, sorted */}
            <Panel className="flex-[1.4] p-5 gap-4">
              <T variant="title">{t("admin2.byType")}</T>
              {byType.length === 0 ? (
                <T tone="ink3">{t("admin2.noData")}</T>
              ) : (
                <View className="gap-3">
                  {byType.map(([type, n]) => (
                    <View key={type} className="gap-1.5" accessible accessibilityLabel={`${t(`report.types.${type}`)}: ${n}`}>
                      <View className="flex-row justify-between">
                        <T variant="label">{t(`report.types.${type}`, { defaultValue: type })}</T>
                        <T variant="label" className="font-mono-bold" style={{ fontVariant: ["tabular-nums"] }}>
                          {n}
                        </T>
                      </View>
                      <View className={`h-2 rounded-full ${cls.sunk}`}>
                        <View className="h-2 rounded-full bg-ink dark:bg-night-ink" style={{ width: `${(n / typeMax) * 100}%` }} />
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </Panel>
          </View>

          <View className={isWide ? "flex-row gap-4 items-start" : "gap-4"}>
            <Panel className="flex-1 p-5 gap-4">
              <T variant="title">{t("admin.mostReportedLines")}</T>
              {topLines.length === 0 ? (
                <T tone="ink3">{t("admin2.noData")}</T>
              ) : (
                <View className="gap-3">
                  {topLines.map((entry, i) => (
                    <View key={entry.line?._id ?? `none-${i}`} className="flex-row items-center gap-3">
                      {entry.line ? <LineBadge number={entry.line.number} type={entry.line.type} size="sm" /> : <View className="w-[34px]" />}
                      <View className="flex-1 gap-1.5">
                        <T variant="label" numberOfLines={1}>
                          {entry.line ? name(entry.line.name) : t("admin.unknownLine")}
                        </T>
                        <View className={`h-1.5 rounded-full ${cls.sunk}`}>
                          <View className="h-1.5 rounded-full bg-alert" style={{ width: `${(entry.count / lineMax) * 100}%` }} />
                        </View>
                      </View>
                      <T variant="label" className="font-mono-bold w-8 text-right" style={{ fontVariant: ["tabular-nums"] }}>
                        {entry.count}
                      </T>
                    </View>
                  ))}
                </View>
              )}
            </Panel>

            <Panel className="flex-1 overflow-hidden">
              <View className={`flex-row items-center justify-between px-5 pt-5 pb-3`}>
                <T variant="title">{t("admin.audit.title")}</T>
                <Pressable onPress={() => router.push("/admin/audit")} accessibilityRole="button" hitSlop={8} className="flex-row items-center gap-1">
                  <T variant="label" tone="ink2">
                    {t("admin.audit.seeAll")}
                  </T>
                  <MaterialCommunityIcons name={fwd("chevron-right")} size={16} color={p.ink2} />
                </Pressable>
              </View>
              {auditLoading ? (
                <View className="px-5 pb-5">
                  <AdminSkeleton rows={3} rowHeight={44} />
                </View>
              ) : auditError ? (
                <AdminErrorState message={auditError} onRetry={loadAudit} />
              ) : auditLogs.length === 0 ? (
                <T tone="ink3" className="px-5 pb-5">
                  {t("admin.audit.empty")}
                </T>
              ) : (
                auditLogs.map((entry, i) => (
                  <View key={entry._id} className={`flex-row items-start gap-3 px-5 py-3 ${i ? `border-t ${cls.rule}` : ""}`}>
                    <View className={`w-8 h-8 rounded-lg items-center justify-center ${cls.sunk}`}>
                      <MaterialCommunityIcons name={AUDIT_ICON[entry.entityType]} size={15} color={p.ink2} />
                    </View>
                    <View className="flex-1 gap-0.5">
                      <T variant="label" numberOfLines={2}>
                        {entry.summary}
                      </T>
                      <T variant="caption" tone="ink3">
                        {entry.admin ? t("admin.audit.by", { name: entry.admin.name }) : ""} · {formatRelativeTime(entry.createdAt, t)}
                      </T>
                    </View>
                  </View>
                ))
              )}
            </Panel>
          </View>
        </>
      ) : null}
    </ScrollView>
  );
}
