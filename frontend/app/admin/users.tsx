import React, { useEffect, useState } from "react";
import { View, Text, Pressable, ScrollView, ActivityIndicator, Alert } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Stack } from "expo-router";
import { useTranslation } from "react-i18next";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { AdminGuard } from "@/components/AdminGuard";
import { useAuth } from "@/context/AuthContext";
import { fetchAdminUsers, updateAdminUserRole, deleteAdminUser, AdminUser } from "@/services/api";

export default function AdminUsersScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);

  function load() {
    setLoading(true);
    fetchAdminUsers()
      .then(setUsers)
      .catch(() => setUsers([]))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  async function toggleRole(user: AdminUser) {
    const nextRole = user.role === "admin" ? "user" : "admin";
    try {
      const updated = await updateAdminUserRole(user._id, nextRole);
      setUsers((prev) => prev.map((u) => (u._id === user._id ? updated : u)));
    } catch {
      Alert.alert(t("admin.error"));
    }
  }

  function handleDelete(user: AdminUser) {
    Alert.alert(t("admin.confirmDeleteTitle"), t("admin.confirmDeleteUserBody", { name: user.name }), [
      { text: t("admin.cancel"), style: "cancel" },
      {
        text: t("admin.delete"),
        style: "destructive",
        onPress: async () => {
          try {
            await deleteAdminUser(user._id);
            setUsers((prev) => prev.filter((u) => u._id !== user._id));
          } catch (err: any) {
            Alert.alert(err?.response?.data?.message ?? t("admin.error"));
          }
        },
      },
    ]);
  }

  return (
    <AdminGuard>
      <View className="flex-1 bg-paper dark:bg-night px-4" style={{ paddingTop: insets.top + 16 }}>
        <Stack.Screen options={{ title: t("admin.section.users") }} />
        <Text className="text-[1.75rem] font-sans-bold text-ink dark:text-paper leading-8 mb-4">
          {t("admin.section.users")}
        </Text>

        {loading ? (
          <ActivityIndicator color="#101010" className="my-8" />
        ) : (
          <ScrollView contentContainerStyle={{ paddingBottom: 32, gap: 10 }}>
            {users.map((user) => (
              <View
                key={user._id}
                className="flex-row items-center gap-3 border-2 border-hair dark:border-night-line rounded-2xl p-3.5"
              >
                <View className="w-9 h-9 rounded-full bg-canvas dark:bg-night-surface items-center justify-center">
                  <Text className="text-ink dark:text-paper font-sans-bold text-[0.8125rem]">
                    {user.name.charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View className="flex-1 gap-0.5">
                  <Text className="text-ink dark:text-paper font-sans-medium text-[0.8438rem]" numberOfLines={1}>
                    {user.name}
                  </Text>
                  <Text className="text-muted text-[0.6875rem] font-sans" numberOfLines={1}>
                    {user.email}
                  </Text>
                </View>
                <Pressable
                  onPress={() => toggleRole(user)}
                  disabled={user._id === currentUser?.id}
                  accessibilityRole="button"
                  className="rounded-full px-2.5 py-1"
                  style={{
                    backgroundColor: user.role === "admin" ? "#D7F25B" : "#F2F0EA",
                    opacity: user._id === currentUser?.id ? 0.5 : 1,
                  }}
                >
                  <Text className="text-[0.6563rem] font-sans-bold text-ink">
                    {t(`admin.role.${user.role}`)}
                  </Text>
                </Pressable>
                {user._id !== currentUser?.id && (
                  <Pressable onPress={() => handleDelete(user)} accessibilityRole="button" hitSlop={6}>
                    <MaterialCommunityIcons name="trash-can-outline" size={20} color="#E14A2C" />
                  </Pressable>
                )}
              </View>
            ))}
          </ScrollView>
        )}
      </View>
    </AdminGuard>
  );
}
