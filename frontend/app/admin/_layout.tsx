import React from "react";
import { View, Modal, Pressable } from "react-native";
import { Slot } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AdminGuard } from "@/components/AdminGuard";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminShellProvider, useAdminShell } from "@/context/AdminShellContext";

// The persistent chrome for the whole /admin section: a fixed sidebar on
// wide screens, or a hamburger-triggered drawer on narrow ones, wrapping a
// content area that renders whichever /admin/* page is active via <Slot />.
// AdminGuard and the responsive/stat state live here once instead of being
// duplicated in every admin screen.
function AdminShell() {
  const insets = useSafeAreaInsets();
  const { isWide, drawerOpen, closeDrawer } = useAdminShell();

  if (isWide) {
    return (
      <View className="flex-1 flex-row bg-ground dark:bg-night">
        <View style={{ width: 248 }} className="bg-[#0C0E11]">
          <View style={{ flex: 1, paddingTop: insets.top }}>
            <AdminSidebar />
          </View>
        </View>
        <View className="flex-1 px-8" style={{ paddingTop: insets.top + 28, paddingBottom: 20 }}>
          <View className="flex-1 w-full max-w-[1200px] self-center">
            <Slot />
          </View>
        </View>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-ground dark:bg-night">
      <View className="flex-1 px-4" style={{ paddingTop: insets.top + 16, paddingBottom: 16 }}>
        <Slot />
      </View>

      <Modal visible={drawerOpen} transparent animationType="fade" onRequestClose={closeDrawer}>
        <Pressable className="flex-1 flex-row bg-[#0C0E11]/55" onPress={closeDrawer}>
          <Pressable onPress={(e) => e.stopPropagation()} style={{ width: 268, paddingTop: insets.top }}>
            <AdminSidebar onNavigate={closeDrawer} />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

export default function AdminRootLayout() {
  return (
    <AdminGuard>
      <AdminShellProvider>
        <AdminShell />
      </AdminShellProvider>
    </AdminGuard>
  );
}
