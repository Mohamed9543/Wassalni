import { MaterialCommunityIcons } from "@expo/vector-icons";
import type { AuditLogEntry } from "@/services/api";

export const AUDIT_ICON: Record<AuditLogEntry["entityType"], keyof typeof MaterialCommunityIcons.glyphMap> = {
  line: "routes",
  stop: "map-marker-outline",
  vehicle: "bus",
  user: "account-outline",
  report: "flag-outline",
};

export function formatRelativeTime(iso: string, t: (key: string, opts?: Record<string, unknown>) => string) {
  const diffMs = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return t("admin.audit.justNow");
  if (minutes < 60) return t("admin.audit.minutesAgo", { count: minutes });
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return t("admin.audit.hoursAgo", { count: hours });
  const days = Math.floor(hours / 24);
  return t("admin.audit.daysAgo", { count: days });
}
