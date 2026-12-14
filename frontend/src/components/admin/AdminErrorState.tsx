import React from "react";
import { useTranslation } from "react-i18next";
import { EmptyState } from "@/ui";

export function AdminErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  const { t } = useTranslation();
  return <EmptyState icon="cloud-alert" title={message} action={t("common.retry")} onAction={onRetry} />;
}
