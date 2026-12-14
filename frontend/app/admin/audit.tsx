import React, { useCallback, useEffect, useMemo, useState } from "react";
import { View, Text, FlatList, Pressable, RefreshControl } from "react-native";
import { useTranslation } from "react-i18next";
import { Button, Chip, IconButton, usePalette } from "@/ui";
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
import { AUDIT_ICON, formatRelativeTime } from "@/utils/audit";
import { fetchAdminAuditLogs, AuditLogEntry } from "@/services/api";

type EntityFilter = AuditLogEntry["entityType"] | "all";

export default function AdminAuditScreen() {
  const { t } = useTranslation();
  const p = usePalette();
  const { showToast } = useToast();
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [entityFilter, setEntityFilter] = useState<EntityFilter>("all");

  const load = useCallback(() => {
    setError(null);
    return fetchAdminAuditLogs(200)
      .then(setLogs)
      .catch((err) => setError(getApiErrorMessage(err, t)));
  }, [t]);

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
    return logs.filter((entry) => {
      if (entityFilter !== "all" && entry.entityType !== entityFilter) return false;
      if (!q) return true;
      return (
        entry.summary.toLowerCase().includes(q) ||
        entry.action.toLowerCase().includes(q) ||
        entry.admin?.name.toLowerCase().includes(q) ||
        entry.admin?.email.toLowerCase().includes(q)
      );
    });
  }, [logs, search, entityFilter]);

  const entityOptions: { key: EntityFilter; label: string }[] = [
    { key: "all", label: t("lines.all") },
    { key: "line", label: t("admin.section.lines") },
    { key: "vehicle", label: t("admin.section.vehicles") },
    { key: "report", label: t("admin.section.reports") },
    { key: "user", label: t("admin.section.users") },
    { key: "stop", label: t("lineDetail.stops") },
  ];

  async function handleExport() {
    try {
      await exportCsv(
        "audit_logs",
        ["date", "action", "entity_type", "summary", "admin_name", "admin_email"],
        filtered.map((entry) => [
          new Date(entry.createdAt).toISOString(),
          entry.action,
          entry.entityType,
          entry.summary,
          entry.admin?.name ?? "",
          entry.admin?.email ?? "",
        ])
      );
      showToast(t("admin.exportSuccess"), "success");
    } catch {
      showToast(t("admin.exportError"), "error");
    }
  }

  return (
    <View className="flex-1">
      <AdminHeader
        title={t("admin.audit.title")}
        description={t("admin.pageDescription.audit")}
        onRefresh={onRefresh}
        refreshing={refreshing}
        action={
          <IconButton icon="tray-arrow-down" label={t("admin.exportCsv")} variant="raised" onPress={handleExport} />
        }
      />

      <AdminSearchBar value={search} onChangeText={setSearch} placeholder={t("admin.searchAudit")} />
      <AdminFilterChips options={entityOptions} value={entityFilter} onChange={setEntityFilter} />

      {loading ? (
        <AdminSkeleton rows={8} rowHeight={56} />
      ) : error ? (
        <AdminErrorState message={error} onRetry={() => { setLoading(true); load().finally(() => setLoading(false)); }} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item._id}
          contentContainerStyle={{ paddingBottom: 32, gap: 8 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={p.ink} />}
          ListEmptyComponent={<AdminEmptyState icon="history" title={t("admin.audit.empty")} />}
          renderItem={({ item }) => (
            <View className="flex-row items-start gap-3 bg-stub dark:bg-night-stub border border-rule dark:border-night-rule rounded-stub p-3.5">
              <View className="w-8 h-8 rounded-lg bg-sunk dark:bg-night-stub items-center justify-center mt-0.5">
                <MaterialCommunityIcons name={AUDIT_ICON[item.entityType]} size={15} color={p.ink} />
              </View>
              <View className="flex-1 gap-0.5">
                <Text className="text-ink dark:text-night-ink font-sans-medium text-[0.8125rem] leading-5">
                  {item.summary}
                </Text>
                <Text className="text-ink-3 dark:text-night-ink-3 font-mono text-[0.625rem]">
                  {formatRelativeTime(item.createdAt, t)}
                  {item.admin ? ` · ${t("admin.audit.by", { name: item.admin.name })}` : ""}
                </Text>
              </View>
            </View>
          )}
        />
      )}
    </View>
  );
}
