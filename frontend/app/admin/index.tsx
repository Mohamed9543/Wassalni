import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, Pressable, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Stack, router } from "expo-router";
import { useTranslation } from "react-i18next";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { AdminGuard } from "@/components/AdminGuard";
import { fetchAdminStats, AdminStats } from "@/services/api";

const SECTIONS: { key: string; icon: keyof typeof MaterialCommunityIcons.glyphMap; path: string }[] = [
  { key: "reports", icon: "flag-outline", path: "/admin/reports" },
  { key: "lines", icon: "routes", path: "/admin/lines" },
  { key: "vehicles", icon: "bus", path: "/admin/vehicles" },
  { key: "users", icon: "account-group-outline", path: "/admin/users" },
];

function StatCard({ label, value }: { label: string; value: number | string }) {
  return (
    <View className="flex-1 min-w-[45%] bg-canvas dark:bg-night-surface rounded-2xl p-3.5 gap-0.5">
      <Text className="text-[1.625rem] font-mono-bold text-ink dark:text-paper leading-7">{value}</Text>
      <Text className="text-[0.6875rem] text-muted font-sans">{label}</Text>
    </View>
  );
}

export default function AdminDashboard() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAdminStats()
      .then(setStats)
      .catch(() => setStats(null))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AdminGuard>
      <ScrollView
        className="flex-1 bg-paper dark:bg-night px-4"
        contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: 40 }}
      >
        <Stack.Screen options={{ title: t("admin.dashboard") }} />
        <Text className="text-[2rem] font-sans-bold text-ink dark:text-paper leading-8 mb-6">
          {t("admin.dashboard")}
        </Text>

        {loading ? (
          <ActivityIndicator color="#101010" className="my-8" />
        ) : stats ? (
          <>
            <Text className="text-[0.625rem] font-mono tracking-widest uppercase text-muted mb-2.5">
              {t("admin.overview")}
            </Text>
            <View className="flex-row flex-wrap gap-2.5 mb-7">
              <StatCard label={t("admin.statUsers")} value={stats.totals.users} />
              <StatCard label={t("admin.statLines")} value={stats.totals.lines} />
              <StatCard
                label={t("admin.statVehicles")}
                value={`${stats.totals.activeVehicles}/${stats.totals.vehicles}`}
              />
              <StatCard label={t("admin.statStops")} value={stats.totals.stops} />
            </View>

            <Text className="text-[0.625rem] font-mono tracking-widest uppercase text-muted mb-2.5">
              {t("admin.reportsOverview")}
            </Text>
            <View className="flex-row flex-wrap gap-2.5 mb-7">
              <StatCard label={t("admin.statReports24h")} value={stats.reports.last24h} />
              <StatCard label={t("admin.statReports7d")} value={stats.reports.last7d} />
              <StatCard label={t("admin.statReportsPending")} value={stats.reports.byStatus.pending ?? 0} />
              <StatCard label={t("admin.statReportsTotal")} value={stats.reports.total} />
            </View>

            {stats.reports.byLine.length > 0 && (
              <>
                <Text className="text-[0.625rem] font-mono tracking-widest uppercase text-muted mb-2.5">
                  {t("admin.mostReportedLines")}
                </Text>
                <View className="gap-2 mb-7">
                  {stats.reports.byLine.slice(0, 5).map((entry, i) => (
                    <View
                      key={i}
                      className="flex-row items-center justify-between border-2 border-hair dark:border-night-line rounded-2xl px-3.5 py-2.5"
                    >
                      <Text className="text-ink dark:text-paper font-sans-medium text-[0.8125rem]">
                        {entry.line ? `${entry.line.number} · ${entry.line.name.fr}` : t("admin.unknownLine")}
                      </Text>
                      <Text className="text-muted font-mono-bold text-[0.8125rem]">{entry.count}</Text>
                    </View>
                  ))}
                </View>
              </>
            )}
          </>
        ) : (
          <Text className="text-muted font-sans text-center my-8">{t("admin.statsError")}</Text>
        )}

        <Text className="text-[0.625rem] font-mono tracking-widest uppercase text-muted mb-2.5">
          {t("admin.manage")}
        </Text>
        <View className="gap-2.5">
          {SECTIONS.map((section) => (
            <Pressable
              key={section.key}
              onPress={() => router.push(section.path as any)}
              accessibilityRole="button"
              className="flex-row items-center gap-3 border-2 border-hair dark:border-night-line rounded-2xl p-4 min-h-[56px]"
            >
              <View className="w-10 h-10 rounded-xl bg-canvas dark:bg-night-surface items-center justify-center">
                <MaterialCommunityIcons name={section.icon} size={20} color="#101010" />
              </View>
              <Text className="flex-1 text-ink dark:text-paper font-sans-bold text-[0.875rem]">
                {t(`admin.section.${section.key}`)}
              </Text>
              <MaterialCommunityIcons name="chevron-right" size={20} color="#7C776F" />
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </AdminGuard>
  );
}
