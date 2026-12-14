import React, { useCallback, useEffect, useMemo, useState } from "react";
import { View, Text, Pressable, FlatList, RefreshControl } from "react-native";
import { useTranslation } from "react-i18next";
import { Button, Chip, Field, IconButton, useConfirm, usePalette } from "@/ui";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminSkeleton } from "@/components/admin/AdminSkeleton";
import { AdminEmptyState } from "@/components/admin/AdminEmptyState";
import { AdminErrorState } from "@/components/admin/AdminErrorState";
import { AdminSearchBar } from "@/components/admin/AdminSearchBar";
import { AdminFilterChips } from "@/components/admin/AdminFilterChips";
import { useAuth } from "@/context/AuthContext";
import { useAdminShell } from "@/context/AdminShellContext";
import { useToast } from "@/context/ToastContext";
import { getApiErrorMessage } from "@/utils/apiError";
import { exportCsv } from "@/utils/csv";
import { fetchAdminUsers, updateAdminUserRole, deleteAdminUser, AdminUser } from "@/services/api";

type RoleFilter = "all" | "admin" | "user";

export default function AdminUsersScreen() {
  const { t } = useTranslation();
  const p = usePalette();
  const [confirmUI, confirm] = useConfirm();
  const { isWide } = useAdminShell();
  const { showToast } = useToast();
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");

  const load = useCallback(() => {
    setError(null);
    return fetchAdminUsers()
      .then(setUsers)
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
    return users.filter((u) => {
      if (roleFilter !== "all" && u.role !== roleFilter) return false;
      if (!q) return true;
      return u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
    });
  }, [users, search, roleFilter]);

  const adminCount = users.filter((u) => u.role === "admin").length;

  async function toggleRole(user: AdminUser) {
    const nextRole = user.role === "admin" ? "user" : "admin";
    try {
      const updated = await updateAdminUserRole(user._id, nextRole);
      setUsers((prev) => prev.map((u) => (u._id === user._id ? updated : u)));
      showToast(t("admin.success.roleUpdated"), "success");
    } catch (err) {
      showToast(getApiErrorMessage(err, t), "error");
    }
  }

  async function handleDelete(user: AdminUser) {
    const ok = await confirm({ title: t("admin.confirmDeleteTitle"), body: t("admin.confirmDeleteUserBody", { name: user.name }), destructive: true });
    if (!ok) return;
      try {
        await deleteAdminUser(user._id);
        setUsers((prev) => prev.filter((u) => u._id !== user._id));
        showToast(t("admin.success.userDeleted"), "success");
      } catch (err) {
        showToast(getApiErrorMessage(err, t), "error");
      }
  }

  async function handleExport() {
    try {
      await exportCsv(
        "users",
        ["name", "email", "role", "created_at"],
        filtered.map((u) => [u.name, u.email, u.role, u.createdAt])
      );
      showToast(t("admin.exportSuccess"), "success");
    } catch {
      showToast(t("admin.exportError"), "error");
    }
  }

  const roleOptions: { key: RoleFilter; label: string }[] = [
    { key: "all", label: t("lines.all") },
    { key: "admin", label: t("admin.role.admin") },
    { key: "user", label: t("admin.role.user") },
  ];

  return (
    <View className="flex-1">
      {confirmUI}
      <AdminHeader
        title={t("admin.section.users")}
        description={t("admin.userCounts", { total: users.length, admins: adminCount })}
        onRefresh={onRefresh}
        refreshing={refreshing}
        action={
          <IconButton icon="tray-arrow-down" label={t("admin.exportCsv")} variant="raised" onPress={handleExport} />
        }
      />

      <AdminSearchBar value={search} onChangeText={setSearch} placeholder={t("admin.searchUsers")} />
      <AdminFilterChips options={roleOptions} value={roleFilter} onChange={setRoleFilter} />

      {loading ? (
        <AdminSkeleton rows={5} />
      ) : error ? (
        <AdminErrorState message={error} onRetry={() => { setLoading(true); load().finally(() => setLoading(false)); }} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item._id}
          contentContainerStyle={{ paddingBottom: 32, gap: 10 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={p.ink} />}
          ListEmptyComponent={
            <AdminEmptyState
              icon="account-group-outline"
              title={search || roleFilter !== "all" ? t("admin.noResults") : t("admin.empty.users")}
            />
          }
          renderItem={({ item: user }) => (
            <View className="flex-row items-center gap-3 bg-stub dark:bg-night-stub border border-rule dark:border-night-rule rounded-stub p-3.5">
              <View className="w-9 h-9 rounded-full bg-sunk dark:bg-night-stub items-center justify-center">
                <Text className="text-ink dark:text-night-ink font-sans-bold text-[0.8125rem]">
                  {user.name.charAt(0).toUpperCase()}
                </Text>
              </View>
              <View className="flex-1 gap-0.5">
                <Text className="text-ink dark:text-night-ink font-sans-medium text-[0.8438rem]" numberOfLines={1}>
                  {user.name}
                </Text>
                <Text className="text-ink-3 dark:text-night-ink-3 text-[0.6875rem] font-sans" numberOfLines={1}>
                  {user.email}
                </Text>
              </View>
              {isWide && (
                <Text className="w-28 text-ink-3 dark:text-night-ink-3 text-[0.6875rem] font-mono">
                  {new Date(user.createdAt).toLocaleDateString()}
                </Text>
              )}
              <Pressable
                onPress={() => toggleRole(user)}
                disabled={user._id === currentUser?.id}
                accessibilityRole="button"
                accessibilityLabel={t(`admin.role.${user.role}`)}
                className={`rounded-full px-2.5 h-7 justify-center ${user.role === "admin" ? "bg-ink dark:bg-night-ink" : "bg-sunk dark:bg-night-sunk"}`}
                style={{ opacity: user._id === currentUser?.id ? 0.5 : 1 }}
              >
                <Text className={`text-caption font-sans-semibold ${user.role === "admin" ? "text-stub dark:text-night" : "text-ink dark:text-night-ink"}`}>
                  {t(`admin.role.${user.role}`)}
                </Text>
              </Pressable>
              {user._id !== currentUser?.id && (
                <Pressable
                  onPress={() => handleDelete(user)}
                  accessibilityRole="button"
                  accessibilityLabel={t("admin.delete")}
                  hitSlop={8}
                >
                  <MaterialCommunityIcons name="trash-can-outline" size={20} color="#D23A1E" />
                </Pressable>
              )}
            </View>
          )}
        />
      )}
    </View>
  );
}
