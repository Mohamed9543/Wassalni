import React, { useEffect, useState } from "react";
import { View, Text, Pressable, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { router } from "expo-router";
import { useLanguage } from "@/context/LanguageContext";
import { SUPPORTED_LANGUAGES, SupportedLanguage } from "@/i18n";
import { useTheme, ThemePreference } from "@/context/ThemeContext";
import { useFontScale, FontScaleLevel } from "@/context/FontScaleContext";
import { useNotificationSettings } from "@/context/NotificationContext";
import { useFavorites } from "@/context/FavoritesContext";
import { useAuth } from "@/context/AuthContext";
import { fetchLines, fetchPricing, fetchReportsByIds, Line, PricingEntry, Report } from "@/services/api";
import { LineBadge } from "@/components/LineBadge";

const MY_REPORTS_KEY = "wassalni:myReports";

const THEME_OPTIONS: { key: ThemePreference; icon: keyof typeof MaterialCommunityIcons.glyphMap }[] = [
  { key: "light", icon: "white-balance-sunny" },
  { key: "dark", icon: "weather-night" },
  { key: "system", icon: "theme-light-dark" },
];

const FONT_OPTIONS: FontScaleLevel[] = ["normal", "large", "xlarge"];

const STATUS_COLOR: Record<Report["status"], string> = {
  pending: "#C97A1B",
  reviewed: "#1F52D6",
  resolved: "#3F8F2F",
};

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <Text className="text-[0.625rem] font-mono tracking-widest uppercase text-muted mb-2.5">{children}</Text>
  );
}

export default function SettingsScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { language, setLanguage } = useLanguage();
  const { preference, setPreference } = useTheme();
  const { level, setLevel } = useFontScale();
  const { status: notifStatus, requestPermission } = useNotificationSettings();
  const { favoriteLineIds, favoriteTrips, removeFavoriteTrip } = useFavorites();
  const { status: authStatus, user, logout } = useAuth();

  const [lines, setLines] = useState<Line[]>([]);
  const [pricing, setPricing] = useState<PricingEntry[]>([]);
  const [myReports, setMyReports] = useState<Report[]>([]);

  useEffect(() => {
    fetchLines().then(setLines).catch(() => setLines([]));
    fetchPricing().then(setPricing).catch(() => setPricing([]));
    AsyncStorage.getItem(MY_REPORTS_KEY).then((raw) => {
      const ids: string[] = raw ? JSON.parse(raw) : [];
      fetchReportsByIds(ids).then(setMyReports).catch(() => setMyReports([]));
    });
  }, []);

  const favoriteLines = lines.filter((l) => favoriteLineIds.includes(l._id));

  return (
    <ScrollView
      className="flex-1 bg-paper dark:bg-night px-4"
      contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: 40 }}
    >
      <Text className="text-[2rem] font-sans-bold text-ink dark:text-paper leading-8 mb-6">
        {t("settings.title")}
      </Text>

      <SectionLabel>{t("auth.signIn")}</SectionLabel>
      {authStatus === "signedIn" && user ? (
        <View className="rounded-2xl border-2 border-hair dark:border-night-line p-4 mb-7 gap-3">
          <View className="flex-row items-center gap-3">
            <View className="w-10 h-10 rounded-full bg-lime items-center justify-center">
              <Text className="text-ink font-sans-bold">{user.name.charAt(0).toUpperCase()}</Text>
            </View>
            <View className="flex-1">
              <Text className="text-ink dark:text-paper font-sans-bold text-[0.875rem]">{user.name}</Text>
              <Text className="text-muted font-sans text-[0.75rem]">{user.email}</Text>
            </View>
          </View>
          <View className="flex-row gap-2.5">
            {user.role === "admin" && (
              <Pressable
                onPress={() => router.push("/admin")}
                accessibilityRole="button"
                className="bg-lime rounded-full px-4 py-2.5 min-h-[40px] justify-center flex-row items-center gap-1.5"
              >
                <MaterialCommunityIcons name="shield-crown-outline" size={14} color="#101010" />
                <Text className="text-ink text-xs font-sans-bold">{t("admin.dashboard")}</Text>
              </Pressable>
            )}
            <Pressable
              onPress={logout}
              accessibilityRole="button"
              className="self-start bg-ink rounded-full px-4 py-2.5 min-h-[40px] justify-center"
            >
              <Text className="text-paper text-xs font-sans-bold">{t("auth.logout")}</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <Pressable
          onPress={() => router.push("/auth")}
          accessibilityRole="button"
          className="rounded-2xl border-2 border-hair dark:border-night-line p-4 mb-7 flex-row items-center gap-3"
        >
          <View className="w-10 h-10 rounded-xl bg-canvas dark:bg-night-surface items-center justify-center">
            <MaterialCommunityIcons name="account-outline" size={20} color="#101010" />
          </View>
          <View className="flex-1">
            <Text className="text-ink dark:text-paper font-sans-bold text-[0.875rem]">{t("auth.signIn")}</Text>
            <Text className="text-muted font-sans text-[0.75rem]">{t("auth.guestNotice")}</Text>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={20} color="#7C776F" />
        </Pressable>
      )}

      <SectionLabel>{t("settings.appearance")}</SectionLabel>
      <View className="flex-row bg-canvas dark:bg-night-surface rounded-2xl p-1 gap-1 mb-3">
        {THEME_OPTIONS.map((opt) => (
          <Pressable
            key={opt.key}
            onPress={() => setPreference(opt.key)}
            accessibilityRole="button"
            accessibilityState={{ selected: preference === opt.key }}
            accessibilityLabel={t(`settings.theme.${opt.key}`)}
            className="flex-1 items-center py-2.5 rounded-xl gap-1 min-h-[52px] justify-center"
            style={{ backgroundColor: preference === opt.key ? "#D7F25B" : "transparent" }}
          >
            <MaterialCommunityIcons
              name={opt.icon}
              size={18}
              color={preference === opt.key ? "#101010" : "#7C776F"}
            />
            <Text
              className="text-[0.6563rem] font-sans-bold"
              style={{ color: preference === opt.key ? "#101010" : "#7C776F" }}
            >
              {t(`settings.theme.${opt.key}`)}
            </Text>
          </Pressable>
        ))}
      </View>

      <SectionLabel>{t("settings.textSize")}</SectionLabel>
      <View className="flex-row bg-canvas dark:bg-night-surface rounded-2xl p-1 gap-1 mb-7">
        {FONT_OPTIONS.map((opt) => (
          <Pressable
            key={opt}
            onPress={() => setLevel(opt)}
            accessibilityRole="button"
            accessibilityState={{ selected: level === opt }}
            accessibilityLabel={t(`settings.fontScale.${opt}`)}
            className="flex-1 items-center py-2.5 rounded-xl min-h-[44px] justify-center"
            style={{ backgroundColor: level === opt ? "#D7F25B" : "transparent" }}
          >
            <Text
              className="font-sans-bold"
              style={{
                fontSize: opt === "normal" ? 13 : opt === "large" ? 15 : 17,
                color: level === opt ? "#101010" : "#7C776F",
              }}
            >
              {t(`settings.fontScale.${opt}`)}
            </Text>
          </Pressable>
        ))}
      </View>

      <SectionLabel>{t("settings.language")}</SectionLabel>
      <View className="rounded-2xl overflow-hidden border-2 border-hair dark:border-night-line mb-7">
        {SUPPORTED_LANGUAGES.map((lang: SupportedLanguage, index) => (
          <Pressable
            key={lang}
            onPress={() => setLanguage(lang)}
            accessibilityRole="radio"
            accessibilityState={{ selected: language === lang }}
            className="flex-row items-center justify-between px-4 py-4 min-h-[52px]"
            style={{
              borderBottomWidth: index < SUPPORTED_LANGUAGES.length - 1 ? 2 : 0,
              borderBottomColor: "#E4E0D8",
            }}
          >
            <Text className="text-ink dark:text-paper text-base font-sans-medium">
              {t(`settings.languages.${lang}`)}
            </Text>
            {language === lang && <MaterialCommunityIcons name="check-circle" size={22} color="#101010" />}
          </Pressable>
        ))}
      </View>

      <SectionLabel>{t("notifications.title")}</SectionLabel>
      <View className="rounded-2xl border-2 border-hair dark:border-night-line p-4 mb-7 gap-3">
        <View className="flex-row items-center gap-3">
          <View className="w-10 h-10 rounded-xl bg-canvas dark:bg-night-surface items-center justify-center">
            <MaterialCommunityIcons name="bell-outline" size={20} color="#101010" />
          </View>
          <Text className="flex-1 text-[0.8125rem] text-muted font-sans leading-5">{t("notifications.body")}</Text>
        </View>
        {notifStatus === "granted" ? (
          <View className="flex-row items-center gap-2 self-start bg-lime rounded-full px-3 py-1.5">
            <MaterialCommunityIcons name="check" size={14} color="#101010" />
            <Text className="text-ink text-xs font-sans-bold">{t("notifications.enabled")}</Text>
          </View>
        ) : (
          <Pressable
            onPress={requestPermission}
            accessibilityRole="button"
            className="bg-ink rounded-full px-4 py-3 self-start min-h-[44px] justify-center"
          >
            <Text className="text-paper text-xs font-sans-bold">{t("notifications.enableCta")}</Text>
          </Pressable>
        )}
      </View>

      <SectionLabel>{t("notifications.favorites")}</SectionLabel>
      {favoriteLines.length === 0 ? (
        <Text className="text-[0.8438rem] text-muted font-sans leading-5 mb-7">{t("notifications.noFavorites")}</Text>
      ) : (
        <View className="gap-2.5 mb-7">
          {favoriteLines.map((line) => (
            <Pressable
              key={line._id}
              onPress={() => router.push(`/line/${line._id}`)}
              accessibilityRole="button"
              className="flex-row items-center gap-3 border-2 border-hair dark:border-night-line rounded-2xl p-3 min-h-[56px]"
            >
              <LineBadge number={line.number} type={line.type} />
              <Text className="flex-1 text-ink dark:text-paper font-sans-medium" numberOfLines={1}>
                {line.name.fr}
              </Text>
              <MaterialCommunityIcons name="star" size={18} color="#D7B600" />
            </Pressable>
          ))}
        </View>
      )}

      <SectionLabel>{t("settings.favoriteTrips")}</SectionLabel>
      {favoriteTrips.length === 0 ? (
        <Text className="text-[0.8438rem] text-muted font-sans leading-5 mb-7">{t("settings.noFavoriteTrips")}</Text>
      ) : (
        <View className="gap-2.5 mb-7">
          {favoriteTrips.map((trip) => (
            <View
              key={trip.id}
              className="flex-row items-center gap-3 border-2 border-hair dark:border-night-line rounded-2xl p-3 min-h-[56px]"
            >
              <MaterialCommunityIcons name="routes" size={20} color="#7C776F" />
              <Text className="flex-1 text-ink dark:text-paper font-sans-medium" numberOfLines={1}>
                {trip.fromLabel} → {trip.toLabel}
              </Text>
              <Pressable
                onPress={() => removeFavoriteTrip(trip.id)}
                accessibilityRole="button"
                accessibilityLabel={t("settings.removeTrip")}
                hitSlop={8}
              >
                <MaterialCommunityIcons name="close" size={18} color="#7C776F" />
              </Pressable>
            </View>
          ))}
        </View>
      )}

      <SectionLabel>{t("settings.myReports")}</SectionLabel>
      {myReports.length === 0 ? (
        <Text className="text-[0.8438rem] text-muted font-sans leading-5 mb-7">{t("settings.noReports")}</Text>
      ) : (
        <View className="gap-2.5 mb-7">
          {myReports.map((report) => (
            <View
              key={report._id}
              className="flex-row items-center gap-3 border-2 border-hair dark:border-night-line rounded-2xl p-3 min-h-[56px]"
            >
              <MaterialCommunityIcons name="flag-outline" size={20} color="#7C776F" />
              <View className="flex-1 gap-0.5">
                <Text className="text-ink dark:text-paper font-sans-medium text-[0.8438rem]">
                  {t(`report.types.${report.type}`)}
                </Text>
                <Text className="text-muted font-mono text-[0.6563rem]">WSL-{report._id.slice(-5).toUpperCase()}</Text>
              </View>
              <View
                className="rounded-full px-2.5 py-1"
                style={{ backgroundColor: STATUS_COLOR[report.status] + "22" }}
              >
                <Text className="text-[0.6563rem] font-sans-bold" style={{ color: STATUS_COLOR[report.status] }}>
                  {t(`settings.reportStatus.${report.status}`)}
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}

      <SectionLabel>{t("settings.pricing")}</SectionLabel>
      <View className="gap-2.5">
        {pricing.map((entry) => (
          <View
            key={entry._id}
            className="flex-row items-center gap-3 border-2 border-hair dark:border-night-line rounded-2xl p-3.5"
          >
            <View className="flex-1 gap-0.5">
              <Text className="text-ink dark:text-paper font-sans-medium">{entry.label.fr}</Text>
              <Text className="text-muted text-[0.6875rem] font-sans uppercase">{entry.network}</Text>
            </View>
            <Text className="text-ink dark:text-paper font-mono-bold text-base">
              {(entry.priceMillimes / 1000).toFixed(3)} DT
            </Text>
            {!entry.verified && (
              <View className="bg-orange/20 rounded-full px-2 py-1">
                <Text className="text-[0.5938rem] font-sans-bold text-orange">{t("settings.unverified")}</Text>
              </View>
            )}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}
