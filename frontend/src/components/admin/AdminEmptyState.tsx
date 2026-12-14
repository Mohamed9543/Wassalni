import React from "react";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { EmptyState } from "@/ui";

export function AdminEmptyState({
  icon,
  title,
  actionLabel,
  onAction,
}: {
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  title: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return <EmptyState icon={icon} title={title} action={actionLabel} onAction={onAction} />;
}
