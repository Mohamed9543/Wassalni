// Shared building blocks for the Wassalni UI kit: class recipes, theme-aware
// colours, motion curves, haptics, direction and localisation helpers.
import { Platform } from "react-native";
import { Easing, useReducedMotion } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { useTranslation } from "react-i18next";
import { useTheme } from "@/context/ThemeContext";
import { palette, network } from "@/design/tokens";
import type { LineType, LocalizedText } from "@/services/api";

/** Class recipes so light/dark pairs are written once. */
export const cls = {
  ground: "bg-ground dark:bg-night",
  stub: "bg-stub dark:bg-night-stub",
  sunk: "bg-sunk dark:bg-night-sunk",
  ink: "text-ink dark:text-night-ink",
  ink2: "text-ink-2 dark:text-night-ink-2",
  ink3: "text-ink-3 dark:text-night-ink-3",
  rule: "border-rule dark:border-night-rule",
} as const;

export const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
export const EASE_IN_OUT = Easing.bezier(0.77, 0, 0.175, 1);

export function usePalette() {
  const { activeScheme } = useTheme();
  return { scheme: activeScheme, ...palette[activeScheme] };
}

export function useMotionOK() {
  return !useReducedMotion();
}

const native = Platform.OS !== "web";
export const haptic = {
  tap: () => native && Haptics.selectionAsync().catch(() => {}),
  commit: () => native && Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}),
  success: () => native && Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}),
  error: () => native && Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {}),
};

const RTL = ["ar", "tn"];

/** Language-aware helpers: localized names, RTL flag, mirrored icons. */
export function useLocale() {
  const { i18n } = useTranslation();
  const lang = (i18n.language || "fr") as keyof LocalizedText;
  const isRTL = RTL.includes(lang);
  return {
    lang,
    isRTL,
    name: (text?: LocalizedText | null) => (text ? text[lang] || text.fr || text.ar || "" : ""),
    /** Forward-pointing icon names flip in RTL. */
    fwd: <T extends string>(icon: T) =>
      (isRTL ? icon.replace("right", "§").replace("left", "right").replace("§", "left") : icon) as T,
  };
}

export function lineColors(type: LineType) {
  return network[type];
}

export const NETWORK_ORDER: LineType[] = ["metro", "bus", "train"];
