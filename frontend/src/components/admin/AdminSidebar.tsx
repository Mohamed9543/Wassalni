import React from "react";
import { View, Text, Pressable, ScrollView } from "react-native";
import { router, usePathname } from "expo-router";
import { useTranslation } from "react-i18next";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useAuth } from "@/context/AuthContext";
import { useAdminShell } from "@/context/AdminShellContext";

const NAV_ITEMS: { key: string; icon: keyof typeof MaterialCommunityIcons.glyphMap; path: string; labelKey: string }[] = [
  { key: "dashboard", icon: "view-dashboard-outline", path: "/admin", labelKey: "admin.section.dashboard" },
  { key: "reports", icon: "flag-outline", path: "/admin/reports", labelKey: "admin.section.reports" },
  { key: "lines", icon: "routes", path: "/admin/lines", labelKey: "admin.section.lines" },
  { key: "stops", icon: "map-marker-multiple-outline", path: "/admin/stops", labelKey: "admin2.stops" },
  { key: "vehicles", icon: "bus", path: "/admin/vehicles", labelKey: "admin.section.vehicles" },
  { key: "users", icon: "account-group-outline", path: "/admin/users", labelKey: "admin.section.users" },
  { key: "audit", icon: "history", path: "/admin/audit", labelKey: "admin.audit.title" },
];

// Carbon side navigation for the whole /admin section. The same content is
// the fixed desktop sidebar and the mobile drawer, so navigation is defined
// once. Always dark: it frames the operator's console in both themes.
export function AdminSidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { t } = useTranslation();
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const { stats } = useAdminShell();
  const pendingCount = stats?.reports.byStatus.pending ?? 0;

  function go(path: string) {
    router.push(path as any);
    onNavigate?.();
  }

  return (
    <View className="flex-1 bg-[#0C0E11] justify-between border-e border-[#1F232A]">
      <ScrollView showsVerticalScrollIndicator={false}>
        <View className="flex-row items-center gap-3 px-5 pt-6 pb-6">
          <View className="w-9 h-9 rounded-xl bg-[#EDEFF2] items-center justify-center">
            <Text className="font-sans-bold text-title text-[#0C0E11]">w</Text>
          </View>
          <View>
            <Text className="text-[#EDEFF2] font-sans-semibold text-body">{t("appName")}</Text>
            <Text className="text-[#8A919B] font-sans text-caption">{t("admin.dashboard")}</Text>
          </View>
        </View>

        <View className="gap-0.5 px-3" accessibilityRole="menu">
          {NAV_ITEMS.map((item) => {
            const active = item.path === "/admin" ? pathname === "/admin" : pathname.startsWith(item.path);
            const badge = item.key === "reports" ? pendingCount : 0;
            return (
              <Pressable
                key={item.key}
                onPress={() => go(item.path)}
                accessibilityRole="menuitem"
                accessibilityLabel={badge ? `${t(item.labelKey)}, ${badge}` : t(item.labelKey)}
                accessibilityState={{ selected: active }}
                className={`flex-row items-center gap-3 rounded-xl px-3 min-h-[44px] ${active ? "bg-[#1F232A]" : "active:bg-[#16191E]"}`}
              >
                <MaterialCommunityIcons name={item.icon} size={19} color={active ? "#EDEFF2" : "#8A919B"} />
                <Text
                  className={`flex-1 text-label ${active ? "font-sans-semibold text-[#EDEFF2]" : "font-sans-medium text-[#AEB4BD]"}`}
                  numberOfLines={1}
                >
                  {t(item.labelKey)}
                </Text>
                {badge > 0 && (
                  <View className="bg-alert rounded-full min-w-[22px] h-[22px] items-center justify-center px-1.5">
                    <Text className="text-caption font-mono-bold text-white">{badge}</Text>
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      <View className="border-t border-[#1F232A] px-3 py-3 gap-0.5">
        <Pressable
          onPress={() => go("/")}
          accessibilityRole="button"
          className="flex-row items-center gap-3 rounded-xl px-3 min-h-[44px] active:bg-[#16191E]"
        >
          <MaterialCommunityIcons name="map-outline" size={19} color="#8A919B" />
          <Text className="text-label font-sans-medium text-[#AEB4BD]">{t("admin2.backToApp")}</Text>
        </Pressable>
        <View className="flex-row items-center gap-3 px-3 py-2.5">
          <View className="w-8 h-8 rounded-lg bg-[#1F232A] items-center justify-center">
            <Text className="text-[#EDEFF2] font-sans-semibold text-label">{(user?.name ?? "?").charAt(0).toUpperCase()}</Text>
          </View>
          <View className="flex-1">
            <Text className="text-[#EDEFF2] font-sans-medium text-label" numberOfLines={1}>
              {user?.name}
            </Text>
            <Text className="text-[#8A919B] font-sans text-caption" numberOfLines={1}>
              {user?.email}
            </Text>
          </View>
          <Pressable
            onPress={async () => {
              await logout();
              router.replace("/auth");
            }}
            accessibilityRole="button"
            accessibilityLabel={t("auth.logout")}
            hitSlop={8}
            className="w-10 h-10 rounded-lg items-center justify-center active:bg-[#16191E]"
          >
            <MaterialCommunityIcons name="logout" size={18} color="#FF8A73" />
          </Pressable>
        </View>
      </View>
    </View>
  );
}
