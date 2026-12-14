import React from "react";
import {
  ActivityIndicator,
  Pressable,
  PressableProps,
  Text,
  TextInput,
  TextInputProps,
  TextProps,
  View,
  ViewProps,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { cls, haptic, useLocale, usePalette } from "./foundation";

export type IconName = keyof typeof MaterialCommunityIcons.glyphMap;

/* ---------------------------------------------------------------- Text */

const VARIANT = {
  display: "font-sans-bold text-display tracking-tight",
  headline: "font-sans-semibold text-headline tracking-tight",
  title: "font-sans-semibold text-title",
  body: "font-sans text-body",
  bodyStrong: "font-sans-medium text-body",
  label: "font-sans-medium text-label",
  caption: "font-sans-medium text-caption",
} as const;

const TONE = {
  ink: cls.ink,
  ink2: cls.ink2,
  ink3: cls.ink3,
  inverse: "text-stub dark:text-night",
  alert: "text-alert",
  warn: "text-warn",
  ok: "text-ok",
} as const;

export function T({
  variant = "body",
  tone = "ink",
  className = "",
  ...rest
}: TextProps & { variant?: keyof typeof VARIANT; tone?: keyof typeof TONE; className?: string }) {
  return <Text {...rest} className={`${VARIANT[variant]} ${TONE[tone]} ${className}`} />;
}

/* ------------------------------------------------------------ Pressable */

/** Pressable with immediate press-in feedback (slight dip + fade). */
export function Press({
  className = "",
  haptics = false,
  onPressIn,
  ...rest
}: PressableProps & { className?: string; haptics?: boolean }) {
  return (
    <Pressable
      {...rest}
      onPressIn={(e) => {
        if (haptics) haptic.tap();
        onPressIn?.(e);
      }}
      pressRetentionOffset={{ top: 12, bottom: 12, left: 12, right: 12 }}
      className={`active:opacity-80 active:scale-[0.98] ${className}`}
    />
  );
}

/* --------------------------------------------------------------- Button */

const BUTTON = {
  primary: { box: "bg-ink dark:bg-night-ink", text: "text-stub dark:text-night" },
  secondary: { box: `${cls.stub} border ${cls.rule}`, text: cls.ink },
  ghost: { box: "bg-transparent", text: cls.ink },
  danger: { box: "bg-alert", text: "text-white" },
} as const;

export function Button({
  label,
  icon,
  variant = "primary",
  size = "md",
  loading,
  disabled,
  block,
  className = "",
  ...rest
}: PressableProps & {
  label: string;
  icon?: IconName;
  variant?: keyof typeof BUTTON;
  size?: "md" | "lg";
  loading?: boolean;
  block?: boolean;
  className?: string;
}) {
  const p = usePalette();
  const v = BUTTON[variant];
  const iconColor =
    variant === "primary" ? (p.scheme === "dark" ? "#0C0E11" : "#FFFFFF") : variant === "danger" ? "#FFFFFF" : p.ink;
  return (
    <Press
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled || !!loading, busy: !!loading }}
      disabled={disabled || loading}
      haptics
      {...rest}
      className={`${v.box} ${size === "lg" ? "h-14 px-6" : "h-12 px-5"} rounded-2xl flex-row items-center justify-center gap-2 ${
        block ? "self-stretch" : "self-start"
      } ${disabled ? "opacity-40" : ""} ${className}`}
    >
      {loading ? (
        <ActivityIndicator color={iconColor} />
      ) : (
        icon && <MaterialCommunityIcons name={icon} size={20} color={iconColor} />
      )}
      <Text className={`font-sans-semibold ${size === "lg" ? "text-body" : "text-label"} ${v.text}`}>{label}</Text>
    </Press>
  );
}

/* ----------------------------------------------------------- IconButton */

export function IconButton({
  icon,
  label,
  variant = "plain",
  size = 48,
  color,
  className = "",
  ...rest
}: PressableProps & {
  icon: IconName;
  label: string;
  variant?: "plain" | "raised" | "ink";
  size?: number;
  color?: string;
  className?: string;
}) {
  const p = usePalette();
  const box =
    variant === "ink"
      ? "bg-ink dark:bg-night-ink"
      : variant === "raised"
        ? `${cls.stub} border ${cls.rule}`
        : "bg-transparent";
  const fg = color ?? (variant === "ink" ? (p.scheme === "dark" ? "#0C0E11" : "#FFFFFF") : p.ink);
  return (
    <Press
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      {...rest}
      style={[{ width: size, height: size }, variant === "raised" ? SHADOW.stub : null]}
      className={`items-center justify-center rounded-2xl ${box} ${className}`}
    >
      <MaterialCommunityIcons name={icon} size={22} color={fg} />
    </Press>
  );
}

/* ----------------------------------------------------------------- Chip */

export function Chip({
  label,
  selected,
  dot,
  icon,
  onPress,
  className = "",
}: {
  label: string;
  selected?: boolean;
  dot?: string;
  icon?: IconName;
  onPress?: () => void;
  className?: string;
}) {
  const p = usePalette();
  return (
    <Press
      onPress={() => {
        haptic.tap();
        onPress?.();
      }}
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      accessibilityLabel={label}
      hitSlop={{ top: 6, bottom: 6 }}
      className={`h-10 px-4 rounded-full flex-row items-center gap-2 border ${
        selected ? "bg-ink border-ink dark:bg-night-ink dark:border-night-ink" : `${cls.stub} ${cls.rule}`
      } ${className}`}
    >
      {dot && <View className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: dot }} />}
      {icon && (
        <MaterialCommunityIcons
          name={icon}
          size={16}
          color={selected ? (p.scheme === "dark" ? "#0C0E11" : "#FFFFFF") : p.ink2}
        />
      )}
      <Text
        className={`font-sans-medium text-label ${selected ? "text-stub dark:text-night" : cls.ink}`}
        numberOfLines={1}
      >
        {label}
      </Text>
    </Press>
  );
}

/* ------------------------------------------------------------ Segmented */

export function Segmented<K extends string>({
  options,
  value,
  onChange,
  className = "",
}: {
  options: { key: K; label: string }[];
  value: K;
  onChange: (key: K) => void;
  className?: string;
}) {
  return (
    <View accessibilityRole="tablist" className={`flex-row ${cls.sunk} rounded-2xl p-1 gap-1 ${className}`}>
      {options.map((o) => {
        const active = o.key === value;
        return (
          <Pressable
            key={o.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => {
              if (!active) haptic.tap();
              onChange(o.key);
            }}
            style={active ? SHADOW.stub : undefined}
            className={`flex-1 h-10 rounded-xl items-center justify-center ${active ? cls.stub : ""}`}
          >
            <Text className={`font-sans-medium text-label ${active ? cls.ink : cls.ink2}`}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/* ---------------------------------------------------------- SearchField */

export function SearchField({
  value,
  onChangeText,
  placeholder,
  autoFocus,
  className = "",
  leading = "magnify",
  ...rest
}: TextInputProps & { className?: string; leading?: IconName }) {
  const p = usePalette();
  const { t } = useTranslation();
  const { isRTL } = useLocale();
  return (
    <View
      style={SHADOW.stub}
      className={`flex-row items-center h-12 rounded-2xl px-3.5 gap-2.5 ${cls.stub} border ${cls.rule} ${className}`}
    >
      <MaterialCommunityIcons name={leading} size={20} color={p.ink3} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={p.ink3}
        accessibilityLabel={placeholder}
        autoFocus={autoFocus}
        returnKeyType="search"
        selectionColor={p.ink}
        cursorColor={p.ink}
        {...rest}
        style={{ textAlign: isRTL ? "right" : "left", outlineStyle: "none" } as any}
        className={`flex-1 h-full font-sans text-body ${cls.ink}`}
      />
      {!!value && (
        <Pressable
          onPress={() => onChangeText?.("")}
          accessibilityRole="button"
          accessibilityLabel={t("common.clear")}
          hitSlop={12}
          className="w-7 h-7 rounded-full items-center justify-center bg-sunk dark:bg-night-sunk"
        >
          <MaterialCommunityIcons name="close" size={15} color={p.ink2} />
        </Pressable>
      )}
    </View>
  );
}

/* ----------------------------------------------------------- TextField */

export function Field({
  label,
  className = "",
  ...rest
}: TextInputProps & { label: string; className?: string }) {
  const p = usePalette();
  const { isRTL } = useLocale();
  return (
    <View className={`gap-1.5 ${className}`}>
      <T variant="label" tone="ink2">
        {label}
      </T>
      <TextInput
        placeholderTextColor={p.ink3}
        accessibilityLabel={label}
        selectionColor={p.ink}
        cursorColor={p.ink}
        {...rest}
        style={[{ textAlign: isRTL ? "right" : "left", outlineStyle: "none" } as any, rest.style]}
        className={`min-h-[48px] rounded-2xl px-3.5 py-3 font-sans text-body ${cls.ink} ${cls.stub} border ${cls.rule}`}
      />
    </View>
  );
}

/* --------------------------------------------------------- ScreenHeader */

export function goBack(fallback: string = "/") {
  if (router.canGoBack()) router.back();
  else router.replace(fallback as any);
}

export function ScreenHeader({
  title,
  subtitle,
  back,
  right,
  className = "",
}: {
  title: string;
  subtitle?: string;
  back?: boolean | string;
  right?: React.ReactNode;
  className?: string;
}) {
  const { t } = useTranslation();
  const { fwd } = useLocale();
  return (
    <View className={`gap-1 ${className}`}>
      {back && (
        <IconButton
          icon={fwd("chevron-left")}
          label={t("common.back")}
          onPress={() => goBack(typeof back === "string" ? back : "/")}
          className="-ms-3 mb-1"
        />
      )}
      <View className="flex-row items-end justify-between gap-3">
        <View className="flex-1 gap-1">
          <T variant="headline" accessibilityRole="header">
            {title}
          </T>
          {subtitle ? (
            <T variant="label" tone="ink2">
              {subtitle}
            </T>
          ) : null}
        </View>
        {right}
      </View>
    </View>
  );
}

/* -------------------------------------------------------------- Section */

export function Section({
  title,
  action,
  onAction,
  children,
  className = "",
}: {
  title: string;
  action?: string;
  onAction?: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <View className={`gap-3 ${className}`}>
      <View className="flex-row items-center justify-between min-h-[28px]">
        <T variant="title" accessibilityRole="header">
          {title}
        </T>
        {action && onAction && (
          <Pressable onPress={onAction} accessibilityRole="button" hitSlop={10} className="py-1">
            <T variant="label" tone="ink2" className="underline">
              {action}
            </T>
          </Pressable>
        )}
      </View>
      {children}
    </View>
  );
}

/* ---------------------------------------------------------------- Panel */

export function Panel({ className = "", style, ...rest }: ViewProps & { className?: string }) {
  return (
    <View {...rest} style={[SHADOW.stub, style]} className={`${cls.stub} rounded-stub border ${cls.rule} ${className}`} />
  );
}

/* -------------------------------------------------------------- ListRow */

export function ListRow({
  icon,
  iconColor,
  title,
  subtitle,
  value,
  onPress,
  accessory = onPress ? "chevron" : "none",
  right,
  last,
  destructive,
}: {
  icon?: IconName;
  iconColor?: string;
  title: string;
  subtitle?: string;
  value?: string;
  onPress?: () => void;
  accessory?: "chevron" | "check" | "none";
  right?: React.ReactNode;
  last?: boolean;
  destructive?: boolean;
}) {
  const p = usePalette();
  const { fwd } = useLocale();
  const Inner = (
    <View className={`flex-row items-center gap-3 px-4 min-h-[56px] py-3 ${last ? "" : `border-b ${cls.rule}`}`}>
      {icon && (
        <View className={`w-9 h-9 rounded-xl items-center justify-center ${cls.sunk}`}>
          <MaterialCommunityIcons name={icon} size={19} color={destructive ? "#D23A1E" : iconColor ?? p.ink} />
        </View>
      )}
      <View className="flex-1 gap-0.5">
        <T variant="bodyStrong" tone={destructive ? "alert" : "ink"}>
          {title}
        </T>
        {subtitle ? (
          <T variant="caption" tone="ink2">
            {subtitle}
          </T>
        ) : null}
      </View>
      {value ? (
        <T variant="label" tone="ink2">
          {value}
        </T>
      ) : null}
      {right}
      {accessory === "chevron" && <MaterialCommunityIcons name={fwd("chevron-right")} size={20} color={p.ink3} />}
      {accessory === "check" && <MaterialCommunityIcons name="check-circle" size={22} color={p.ink} />}
    </View>
  );
  if (!onPress) return Inner;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
      className="active:bg-sunk dark:active:bg-night-sunk"
    >
      {Inner}
    </Pressable>
  );
}

/* --------------------------------------------------------------- Shadow */

export const SHADOW = {
  stub: {
    shadowColor: "#15171C",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 1,
  },
  float: {
    shadowColor: "#15171C",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 6,
  },
} as const;
