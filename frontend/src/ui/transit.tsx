// Transit-specific pieces of the "ticket stub" world: line identity, the
// stub itself with its perforation, live ETA numerals, the reversed
// next-departure plate, service status and occupancy.
import React from "react";
import { Pressable, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import type { LineType, OccupancyLevel, TrafficStatus } from "@/services/api";
import { network } from "@/design/tokens";
import { cls, haptic, useLocale, usePalette } from "./foundation";
import { SHADOW, T, type IconName } from "./primitives";

/* ------------------------------------------------------------ LineBadge */

const BADGE = {
  sm: { box: "h-6 min-w-[34px] px-1.5 rounded-md", text: "text-caption" },
  md: { box: "h-8 min-w-[44px] px-2 rounded-lg", text: "text-label" },
  lg: { box: "h-12 min-w-[60px] px-2.5 rounded-xl", text: "text-title" },
} as const;

export function LineBadge({
  number,
  type,
  size = "md",
}: {
  number: string;
  type: LineType;
  size?: keyof typeof BADGE;
}) {
  const c = network[type];
  return (
    <View
      className={`${BADGE[size].box} items-center justify-center`}
      style={{ backgroundColor: c.base }}
      accessible={false}
    >
      <Text className={`font-sans-bold ${BADGE[size].text}`} style={{ color: c.on }} numberOfLines={1}>
        {number}
      </Text>
    </View>
  );
}

export function NetworkIcon({ type, size = 16, color }: { type: LineType; size?: number; color?: string }) {
  const p = usePalette();
  return <MaterialCommunityIcons name={network[type].icon as IconName} size={size} color={color ?? p.ink2} />;
}

/* -------------------------------------------------------- Perforation */

/** The tear line between a stub's coloured end and its body: a column of
 *  dashes with a half-moon notch cut at top and bottom. */
export type Surface = "ground" | "stub";

export function Perforation({ surface = "ground", color }: { surface?: Surface; color?: string }) {
  const p = usePalette();
  const notch = surface === "stub" ? cls.stub : cls.ground;
  return (
    <View className="w-[14px] self-stretch items-center justify-evenly py-3" accessible={false}>
      <View className={`absolute -top-[7px] w-[14px] h-[14px] rounded-full ${notch}`} />
      {Array.from({ length: 6 }).map((_, i) => (
        <View key={i} style={{ width: 1.5, height: 5, borderRadius: 1, backgroundColor: color ?? p.perf }} />
      ))}
      <View className={`absolute -bottom-[7px] w-[14px] h-[14px] rounded-full ${notch}`} />
    </View>
  );
}

/* ------------------------------------------------------------------ Eta */

export function Eta({
  minutes,
  size = "md",
  tone = "ink",
}: {
  minutes?: number | null;
  size?: "sm" | "md" | "lg";
  tone?: "ink" | "inverse";
}) {
  const { t } = useTranslation();
  const color = tone === "inverse" ? "text-stub dark:text-night" : cls.ink;
  const sub = tone === "inverse" ? "text-stub/70 dark:text-night/70" : cls.ink3;
  const num = size === "lg" ? "text-[2.75rem] leading-[2.9rem]" : size === "md" ? "text-eta" : "text-title";
  if (minutes === undefined || minutes === null) {
    return <Text className={`font-mono-bold ${num} ${sub}`}>–</Text>;
  }
  // Positions give distance-based estimates, never timetable times: the
  // numeral is always paired with "min · est." and read as "about N minutes".
  const m = Math.max(1, Math.round(minutes));
  return (
    <View className="items-end" accessible accessibilityLabel={t("common.etaA11y", { minutes: m })}>
      <Text className={`font-mono-bold ${num} ${color}`} style={{ fontVariant: ["tabular-nums"] }}>
        {m}
      </Text>
      <Text className={`font-mono text-caption ${sub} -mt-0.5`}>{t("common.minEst")}</Text>
    </View>
  );
}

/* --------------------------------------------------------------- Demo */

const DEMO_SUFFIX = /\s*\((demo|تجريبي)\)\s*$/i;

/** Seeded bus lines carry "(demo)" in their name. Split it out so the
 *  label is rendered as a tag that truncation can never cut off. */
export function splitDemo(name: string): { name: string; demo: boolean } {
  return DEMO_SUFFIX.test(name) ? { name: name.replace(DEMO_SUFFIX, ""), demo: true } : { name, demo: false };
}

export function DemoTag({ tone = "ink" }: { tone?: "ink" | "inverse" }) {
  const { t } = useTranslation();
  return (
    <View
      className={`shrink-0 h-5 px-1.5 rounded-md justify-center border ${
        tone === "inverse" ? "border-stub/40 dark:border-night/40" : "border-rule dark:border-night-rule"
      }`}
    >
      <Text
        className={`font-sans-medium text-caption ${tone === "inverse" ? "text-stub/80 dark:text-night/80" : cls.ink2}`}
      >
        {t("common.demo")}
      </Text>
    </View>
  );
}

/* ----------------------------------------------------------------- Stub */

/** A departure printed as a ticket stub: coloured line end, perforation,
 *  body, trailing slot (usually an Eta). `punched` marks a followed line. */
export function Stub({
  type,
  number,
  children,
  trailing,
  punched,
  onPress,
  accessibilityLabel,
  className = "",
  surface = "ground",
}: {
  type: LineType;
  number: string;
  children: React.ReactNode;
  trailing?: React.ReactNode;
  punched?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
  className?: string;
  /** What the stub sits on, so the perforation notches match it. */
  surface?: Surface;
}) {
  const c = network[type];
  const body = (
    <View
      style={SHADOW.stub}
      className={`flex-row rounded-stub overflow-hidden ${cls.stub} border ${cls.rule} min-h-[76px] ${className}`}
    >
      <View className="w-[64px] items-center justify-center gap-1 py-2" style={{ backgroundColor: c.base }}>
        <MaterialCommunityIcons name={c.icon as IconName} size={15} color={c.on} style={{ opacity: 0.85 }} />
        <Text className="font-sans-bold text-title" style={{ color: c.on }} numberOfLines={1} adjustsFontSizeToFit>
          {number}
        </Text>
        {punched && (
          <View className={`absolute top-2 end-2 w-2.5 h-2.5 rounded-full ${surface === "stub" ? cls.stub : cls.ground}`} />
        )}
      </View>
      <Perforation surface={surface} />
      <View className="flex-1 flex-row items-center gap-3 py-3 pe-4">
        <View className="flex-1 gap-1">{children}</View>
        {trailing}
      </View>
    </View>
  );
  if (!onPress) return body;
  return (
    <Pressable
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      className="active:opacity-85 active:scale-[0.99]"
    >
      {body}
    </Pressable>
  );
}

/* ------------------------------------------------------- DeparturePlate */

/** The one reversed (carbon) plate per screen: the next departure, printed
 *  with the same anatomy as a Stub (coloured end, perforation, body). Being
 *  the only reversed ticket marks it as "next"; `heading` is spoken, not shown. */
export function DeparturePlate({
  heading,
  type,
  number,
  lineName,
  place,
  minutes,
  onPress,
  surface = "ground",
}: {
  heading: string;
  type: LineType;
  number: string;
  lineName: string;
  place?: string;
  minutes?: number;
  onPress?: () => void;
  surface?: Surface;
}) {
  const { t } = useTranslation();
  const c = network[type];
  const { name: label, demo } = splitDemo(lineName);
  const inner = (
    <View className="bg-ink dark:bg-night-ink rounded-plate overflow-hidden flex-row min-h-[104px]" style={SHADOW.float}>
      <View className="w-[76px] items-center justify-center gap-1 py-3" style={{ backgroundColor: c.base }}>
        <MaterialCommunityIcons name={c.icon as IconName} size={16} color={c.on} style={{ opacity: 0.85 }} />
        <Text className="font-sans-bold text-headline" style={{ color: c.on }} numberOfLines={1} adjustsFontSizeToFit>
          {number}
        </Text>
      </View>
      <Perforation surface={surface} color="rgba(255,255,255,0.28)" />
      <View className="flex-1 flex-row items-center gap-3 py-3.5 pe-4">
        <View className="flex-1 gap-1.5">
          <View className="flex-row items-center gap-2">
            <Text className="shrink font-sans-semibold text-title text-stub dark:text-night" numberOfLines={2}>
              {label}
            </Text>
            {demo ? <DemoTag tone="inverse" /> : null}
          </View>
          {place ? (
            <Text className="font-sans text-label text-stub/75 dark:text-night/70" numberOfLines={1}>
              {place}
            </Text>
          ) : null}
        </View>
        <Eta minutes={minutes} size="lg" tone="inverse" />
      </View>
    </View>
  );
  const a11y = `${heading}: ${number} ${label}${demo ? `, ${t("common.demo")}` : ""}${place ? `, ${place}` : ""}${
    minutes !== undefined ? `, ${t("common.etaA11y", { minutes: Math.max(1, Math.round(minutes)) })}` : ""
  }`;
  if (!onPress) {
    return (
      <View accessible accessibilityLabel={a11y}>
        {inner}
      </View>
    );
  }
  return (
    <Pressable
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      className="active:opacity-90"
      style={{ borderRadius: 18 }}
    >
      {inner}
    </Pressable>
  );
}

/* ----------------------------------------------------------- StatusPill */

const STATUS = {
  fluide: { box: "bg-ok-tint dark:bg-ok-night", dot: "#12804A", text: "text-ok dark:text-[#5FD497]" },
  modere: { box: "bg-warn-tint dark:bg-warn-night", dot: "#C77A00", text: "text-warn dark:text-[#F2B45A]" },
  perturbe: { box: "bg-alert-tint dark:bg-alert-night", dot: "#D23A1E", text: "text-alert dark:text-[#FF8A73]" },
} as const;

export function StatusPill({ status, className = "" }: { status?: TrafficStatus; className?: string }) {
  const { t } = useTranslation();
  if (!status) return null;
  const s = STATUS[status];
  return (
    <View className={`self-start flex-row items-center gap-1.5 h-6 px-2.5 rounded-full ${s.box} ${className}`}>
      <View className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: s.dot }} />
      <Text className={`font-sans-medium text-caption ${s.text}`}>{t(`traffic.${status}`)}</Text>
    </View>
  );
}

/* ------------------------------------------------------- OccupancyMeter */

const LEVELS: OccupancyLevel[] = ["empty", "low", "medium", "high", "full"];

export function OccupancyMeter({ level, compact }: { level?: OccupancyLevel; compact?: boolean }) {
  const { t } = useTranslation();
  const p = usePalette();
  if (!level) return null;
  const idx = LEVELS.indexOf(level);
  const color = idx <= 1 ? "#12804A" : idx === 2 ? "#C77A00" : "#D23A1E";
  return (
    <View
      className="flex-row items-center gap-1.5"
      accessible
      accessibilityLabel={`${t("vehicleDetail.occupancy")}: ${t(`occupancy.${level}`)}`}
    >
      <View className="flex-row items-end gap-[2px]">
        {LEVELS.map((_, i) => (
          <View
            key={i}
            style={{
              width: compact ? 3 : 4,
              height: (compact ? 6 : 8) + i * 1.6,
              borderRadius: 1.5,
              backgroundColor: i <= idx ? color : p.rule,
            }}
          />
        ))}
      </View>
      <Text className={`font-sans-medium text-caption ${cls.ink2}`}>{t(`occupancy.${level}`)}</Text>
    </View>
  );
}

/* ---------------------------------------------------------- LiveDot */

export function LiveTag() {
  const { t } = useTranslation();
  return (
    <View className="flex-row items-center gap-1.5 h-6 px-2.5 rounded-full bg-ok-tint dark:bg-ok-night">
      <View className="w-1.5 h-1.5 rounded-full bg-ok" />
      <Text className="font-sans-medium text-caption text-ok dark:text-[#5FD497]">{t("common.live")}</Text>
    </View>
  );
}

export function LineName({ name, className = "" }: { name: string; className?: string }) {
  const { name: label, demo } = splitDemo(name);
  return (
    <View className={`flex-row items-center gap-2 ${className}`}>
      <T variant="bodyStrong" numberOfLines={1} className="shrink">
        {label}
      </T>
      {demo ? <DemoTag /> : null}
    </View>
  );
}

