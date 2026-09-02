import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, Pressable, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Stack } from "expo-router";
import { useTranslation } from "react-i18next";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { AdminGuard } from "@/components/AdminGuard";
import { updateAdminReportStatus, Report, ReportStatus, Line, api } from "@/services/api";

const STATUS_FLOW: ReportStatus[] = ["pending", "reviewed", "resolved"];
const STATUS_COLOR: Record<ReportStatus, string> = {
  pending: "#C97A1B",
  reviewed: "#1F52D6",
  resolved: "#3F8F2F",
};

const FILTERS: { key: ReportStatus | "all"; }[] = [{ key: "all" }, { key: "pending" }, { key: "reviewed" }, { key: "resolved" }];

export default function AdminReportsScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<ReportStatus | "all">("all");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  function load() {
    setLoading(true);
    api
      .get<Report[]>("/reports", { params: filter !== "all" ? { status: filter } : undefined })
      .then((res) => setReports(res.data))
      .catch(() => setReports([]))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  async function advanceStatus(report: Report) {
    const currentIndex = STATUS_FLOW.indexOf(report.status);
    const next = STATUS_FLOW[currentIndex + 1];
    if (!next) return;
    setUpdatingId(report._id);
    try {
      const updated = await updateAdminReportStatus(report._id, next);
      setReports((prev) => prev.map((r) => (r._id === report._id ? updated : r)));
    } catch {
      // keep previous state; a retry via the same button is the recovery path
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <AdminGuard>
      <View className="flex-1 bg-paper dark:bg-night px-4" style={{ paddingTop: insets.top + 16 }}>
        <Stack.Screen options={{ title: t("admin.section.reports") }} />
        <Text className="text-[1.75rem] font-sans-bold text-ink dark:text-paper leading-8 mb-4">
          {t("admin.section.reports")}
        </Text>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-4" style={{ flexGrow: 0 }}>
          {FILTERS.map((f) => {
            const active = filter === f.key;
            return (
              <Pressable
                key={f.key}
                onPress={() => setFilter(f.key)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                className="px-4 py-2 rounded-full mr-2 min-h-[38px] justify-center"
                style={{ backgroundColor: active ? "#D7F25B" : "#F2F0EA" }}
              >
                <Text className={`font-sans-bold text-xs ${active ? "text-ink" : "text-muted"}`}>
                  {f.key === "all" ? t("lines.all") : t(`settings.reportStatus.${f.key}`)}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {loading ? (
          <ActivityIndicator color="#101010" className="my-8" />
        ) : (
          <ScrollView contentContainerStyle={{ paddingBottom: 32, gap: 10 }}>
            {reports.length === 0 && (
              <Text className="text-center text-muted font-sans mt-8">{t("admin.noReportsFound")}</Text>
            )}
            {reports.map((report) => {
              const line = typeof report.line === "object" ? (report.line as Line) : null;
              const next = STATUS_FLOW[STATUS_FLOW.indexOf(report.status) + 1];
              return (
                <View
                  key={report._id}
                  className="border-2 border-hair dark:border-night-line rounded-2xl p-3.5 gap-2.5"
                >
                  <View className="flex-row items-start justify-between gap-2">
                    <View className="flex-1 gap-0.5">
                      <Text className="text-ink dark:text-paper font-sans-bold text-[0.875rem]">
                        {t(`report.types.${report.type}`)}
                      </Text>
                      <Text className="text-muted font-mono text-[0.6563rem]">
                        {line ? `${line.number} · ${line.name.fr}` : t("report.summaryNoLine")}
                      </Text>
                    </View>
                    <View className="rounded-full px-2.5 py-1" style={{ backgroundColor: STATUS_COLOR[report.status] + "22" }}>
                      <Text className="text-[0.6563rem] font-sans-bold" style={{ color: STATUS_COLOR[report.status] }}>
                        {t(`settings.reportStatus.${report.status}`)}
                      </Text>
                    </View>
                  </View>

                  {report.description && (
                    <Text className="text-ink dark:text-paper font-sans text-[0.7813rem] leading-5">
                      {report.description}
                    </Text>
                  )}

                  <Text className="text-muted font-mono text-[0.625rem]">
                    {new Date(report.createdAt).toLocaleString()}
                  </Text>

                  {next && (
                    <Pressable
                      onPress={() => advanceStatus(report)}
                      disabled={updatingId === report._id}
                      accessibilityRole="button"
                      className="self-start bg-ink rounded-full px-4 py-2 min-h-[36px] justify-center"
                      style={{ opacity: updatingId === report._id ? 0.5 : 1 }}
                    >
                      <Text className="text-paper text-xs font-sans-bold">
                        {t("admin.markAs", { status: t(`settings.reportStatus.${next}`) })}
                      </Text>
                    </Pressable>
                  )}
                </View>
              );
            })}
          </ScrollView>
        )}
      </View>
    </AdminGuard>
  );
}
