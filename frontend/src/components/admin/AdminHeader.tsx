import React from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { useAdminShell } from "@/context/AdminShellContext";
import { IconButton, T } from "@/ui";

// Page header used by every /admin screen: title + description, an optional
// primary action and a refresh control. A menu button opens the nav drawer
// on narrow screens, where the fixed sidebar is hidden.
export function AdminHeader({
  title,
  description,
  onRefresh,
  refreshing,
  action,
}: {
  title: string;
  description?: string;
  onRefresh?: () => void;
  refreshing?: boolean;
  action?: React.ReactNode;
}) {
  const { t } = useTranslation();
  const { isWide, openDrawer } = useAdminShell();
  return (
    <View className="flex-row items-center gap-3 mb-5 flex-wrap">
      {!isWide && <IconButton icon="menu" label={t("admin.openMenu")} variant="raised" onPress={openDrawer} />}
      <View className="flex-1 gap-0.5 min-w-[180px]">
        <T variant="headline" accessibilityRole="header">
          {title}
        </T>
        {description ? (
          <T variant="label" tone="ink2">
            {description}
          </T>
        ) : null}
      </View>
      <View className="flex-row items-center gap-2">
        {action}
        {onRefresh && (
          <IconButton
            icon="refresh"
            label={t("admin.refresh")}
            variant="raised"
            onPress={onRefresh}
            disabled={refreshing}
            className={refreshing ? "opacity-50" : ""}
          />
        )}
      </View>
    </View>
  );
}
