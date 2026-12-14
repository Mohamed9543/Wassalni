import React, { useCallback, useEffect, useMemo, useState } from "react";
import { View, Text, Pressable, FlatList, RefreshControl } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useTranslation } from "react-i18next";
import { Button, Chip, IconButton, Panel, T, lineColors, useLocale, usePalette } from "@/ui";
import { refFor } from "@/utils/reports";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminSkeleton } from "@/components/admin/AdminSkeleton";
import { AdminEmptyState } from "@/components/admin/AdminEmptyState";
import { AdminErrorState } from "@/components/admin/AdminErrorState";
import { AdminSearchBar } from "@/components/admin/AdminSearchBar";
import { AdminFilterChips } from "@/components/admin/AdminFilterChips";
import { useToast } from "@/context/ToastContext";
import { getApiErrorMessage } from "@/utils/apiError";
import { exportCsv } from "@/utils/csv";
import { fetchAdminReports, updateAdminReportStatus, Report, ReportStatus, Line } from "@/services/api";

const STATUS_FLOW: ReportStatus[] = ["pending", "reviewed", "resolved"];
const STATUS_COLOR: Record<ReportStatus, string> = {
  pending: "#D23A1E",
  reviewed: "#C77A00",
  resolved: "#12804A",
};

const FILTERS: (ReportStatus | "all")[] = ["all", "pending", "reviewed", "resolved"];

export default function AdminReportsScreen() {
  const { t } = useTranslation();
  const p = usePalette();
  const { name } = useLocale();
  const { showToast } = useToast();
  const { status: initialStatus, line: initialLine } = useLocalSearchParams<{ status?: ReportStatus; line?: string }>();
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<ReportStatus | "all">(
    initialStatus && STATUS_FLOW.includes(initialStatus) ? initialStatus : "all"
  );
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const load = useCallback(() => {
    setError(null);
    return fetchAdminReports({
      status: filter !== "all" ? filter : undefined,
      line: initialLine,
    })
      .then(setReports)
      .catch((err) => setError(getApiErrorMessage(err, t)));
    // initialLine only applies once from the deep link, not re-read on every filter change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter, t]);

  useEffect(() => {
    setLoading(true);
    load().finally(() => setLoading(false));
  }, [load]);

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return reports;
    return reports.filter((r) => {
      const line = typeof r.line === "object" ? (r.line as Line) : null;
      return (
        r.type.toLowerCase().includes(q) ||
        r.description?.toLowerCase().includes(q) ||
        line?.number?.toLowerCase().includes(q) ||
        line?.name?.fr?.toLowerCase().includes(q)
      );
    });
  }, [reports, search]);

  async function advanceStatus(report: Report) {
    const currentIndex = STATUS_FLOW.indexOf(report.status);
    const next = STATUS_FLOW[currentIndex + 1];
    if (!next) return;
    setUpdatingId(report._id);
    try {
      const updated = await updateAdminReportStatus(report._id, next);
      setReports((prev) => prev.map((r) => (r._id === report._id ? updated : r)));
      showToast(t("admin.success.reportUpdated"), "success");
    } catch (err) {
      showToast(getApiErrorMessage(err, t), "error");
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleExport() {
    try {
      await exportCsv(
        "reports",
        ["date", "type", "status", "line", "description"],
        filtered.map((r) => {
          const line = typeof r.line === "object" ? (r.line as Line) : null;
          return [
            new Date(r.createdAt).toISOString(),
            r.type,
            r.status,
            line ? `${line.number} - ${line.name.fr}` : "",
            r.description ?? "",
          ];
        })
      );
      showToast(t("admin.exportSuccess"), "success");
    } catch {
      showToast(t("admin.exportError"), "error");
    }
  }

  return (
    <View className="flex-1">
      <AdminHeader
        title={t("admin.section.reports")}
        description={t("admin.pageDescription.reports")}
        onRefresh={onRefresh}
        refreshing={refreshing}
        action={
          <IconButton icon="tray-arrow-down" label={t("admin.exportCsv")} variant="raised" onPress={handleExport} />
        }
      />

      <AdminSearchBar value={search} onChangeText={setSearch} placeholder={t("admin.searchReports")} />

      <AdminFilterChips
        options={FILTERS.map((f) => ({
          key: f,
          label: f === "all" ? t("lines.all") : t(`settings.reportStatus.${f}`),
        }))}
        value={filter}
        onChange={setFilter}
      />

      {loading ? (
        <AdminSkeleton rows={4} rowHeight={110} />
      ) : error ? (
        <AdminErrorState message={error} onRetry={() => { setLoading(true); load().finally(() => setLoading(false)); }} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item._id}
          contentContainerStyle={{ paddingBottom: 32, gap: 10 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={p.ink} />}
          ListEmptyComponent={
            <AdminEmptyState icon="flag-outline" title={search ? t("admin.noResults") : t("admin.noReportsFound")} />
          }
          renderItem={({ item: report }) => {
            const line = typeof report.line === "object" ? (report.line as Line) : null;
            const next = STATUS_FLOW[STATUS_FLOW.indexOf(report.status) + 1];
            return (
              <Panel className="flex-row overflow-hidden">
                <View className="w-[72px] items-center justify-center py-3" style={{ backgroundColor: line ? lineColors(line.type).base : p.sunk }}>
                  {line ? (
                    <T className="font-sans-bold text-title" style={{ color: lineColors(line.type).on }}>
                      {line.number}
                    </T>
                  ) : (
                    <MaterialCommunityIcons name="help" size={18} color={p.ink3} />
                  )}
                </View>
                <View className="flex-1 p-4 gap-2">
                  <View className="flex-row items-start justify-between gap-3">
                    <View className="flex-1 gap-0.5">
                      <T variant="bodyStrong">{t(`report.types.${report.type}`)}</T>
                      <T variant="caption" tone="ink2" numberOfLines={1}>
                        {line ? name(line.name) : t("report.summaryNoLine")}
                      </T>
                    </View>
                    <View className="flex-row items-center gap-1.5 rounded-full px-2.5 h-7" style={{ backgroundColor: STATUS_COLOR[report.status] + "1F" }}>
                      <View className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: STATUS_COLOR[report.status] }} />
                      <T variant="caption" className="font-sans-semibold" style={{ color: STATUS_COLOR[report.status] }}>
                        {t(`settings.reportStatus.${report.status}`)}
                      </T>
                    </View>
                  </View>
                  {report.description ? <T>{report.description}</T> : null}
                  <View className="flex-row items-center justify-between gap-3 flex-wrap">
                    <T variant="caption" tone="ink3" className="font-mono" style={{ fontVariant: ["tabular-nums"] }}>
                      {refFor(report._id, report.createdAt)} · {new Date(report.createdAt).toLocaleString()}
                    </T>
                    {next ? (
                      <Button
                        label={t("admin.markAs", { status: t(`settings.reportStatus.${next}`) })}
                        variant={next === "resolved" ? "primary" : "secondary"}
                        loading={updatingId === report._id}
                        onPress={() => advanceStatus(report)}
                      />
                    ) : null}
                  </View>
                </View>
              </Panel>
            );
          }}
        />
      )}
    </View>
  );
}
