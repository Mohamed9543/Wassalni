import React, { useEffect, useState } from "react";
import { View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  cancelAnimation,
} from "react-native-reanimated";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { EASE_IN_OUT, cls, useMotionOK, usePalette } from "./foundation";
import { Button, T, type IconName } from "./primitives";

/** Loading placeholder. A slow opacity breath; static under reduce-motion. */
export function Skeleton({ height = 76, className = "", radius = 14 }: { height?: number; className?: string; radius?: number }) {
  const motionOK = useMotionOK();
  const o = useSharedValue(1);
  useEffect(() => {
    if (!motionOK) return;
    o.value = withRepeat(withTiming(0.55, { duration: 900, easing: EASE_IN_OUT }), -1, true);
    return () => cancelAnimation(o);
  }, [motionOK, o]);
  const style = useAnimatedStyle(() => ({ opacity: o.value }));
  return (
    <Animated.View style={[{ height, borderRadius: radius }, style]}>
      <View className={`flex-1 bg-sunk dark:bg-night-sunk ${className}`} style={{ borderRadius: radius }} />
    </Animated.View>
  );
}

export function SkeletonList({ count = 3, height = 76 }: { count?: number; height?: number }) {
  return (
    <View className="gap-2.5" accessibilityLabel="Loading" accessibilityRole="progressbar">
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton key={i} height={height} />
      ))}
    </View>
  );
}

export function EmptyState({
  icon,
  title,
  body,
  action,
  onAction,
  className = "",
}: {
  icon: IconName;
  title: string;
  body?: string;
  action?: string;
  onAction?: () => void;
  className?: string;
}) {
  const p = usePalette();
  return (
    <View className={`items-center px-6 py-10 gap-3 ${className}`}>
      <View className={`w-14 h-14 rounded-2xl items-center justify-center ${cls.sunk}`}>
        <MaterialCommunityIcons name={icon} size={26} color={p.ink2} />
      </View>
      <T variant="title" className="text-center">
        {title}
      </T>
      {body ? (
        <T variant="label" tone="ink2" className="text-center max-w-[300px]">
          {body}
        </T>
      ) : null}
      {action && onAction ? <Button label={action} variant="secondary" onPress={onAction} className="mt-2 self-center" /> : null}
    </View>
  );
}

export function ErrorState({ onRetry, message }: { onRetry?: () => void; message?: string }) {
  const { t } = useTranslation();
  return (
    <EmptyState
      icon="cloud-alert"
      title={message ?? t("common.loadError")}
      action={onRetry ? t("common.retry") : undefined}
      onAction={onRetry}
    />
  );
}

/** Ticks once a second: "Updated 12 s ago". */
export function UpdatedAgo({ at, loading }: { at: number | null; loading?: boolean }) {
  const { t } = useTranslation();
  const [, force] = useState(0);
  useEffect(() => {
    const id = setInterval(() => force((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, []);
  if (loading) return <T variant="caption" tone="ink3">{t("common.updating")}</T>;
  if (!at) return null;
  const seconds = Math.max(0, Math.round((Date.now() - at) / 1000));
  return (
    <T variant="caption" tone="ink3" style={{ fontVariant: ["tabular-nums"] }}>
      {t("common.updatedAgo", { seconds })}
    </T>
  );
}

export function OfflineNote({ savedAt }: { savedAt: number }) {
  const { t } = useTranslation();
  const time = new Date(savedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  return (
    <View
      accessibilityRole="alert"
      className="flex-row items-center gap-2.5 rounded-2xl px-3.5 py-3 bg-warn-tint dark:bg-warn-night"
    >
      <MaterialCommunityIcons name="cloud-off-outline" size={18} color="#A86400" />
      <T variant="label" tone="warn" className="flex-1 dark:text-[#F2B45A]">
        {t("offline.banner", { time })}
      </T>
    </View>
  );
}
