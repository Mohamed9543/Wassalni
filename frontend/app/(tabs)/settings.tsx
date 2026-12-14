import React, { useCallback, useEffect, useState } from "react";
import { Platform, Pressable, ScrollView, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { router, useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLanguage } from "@/context/LanguageContext";
import { SUPPORTED_LANGUAGES, type SupportedLanguage } from "@/i18n";
import { useTheme, type ThemePreference } from "@/context/ThemeContext";
import { useFontScale, type FontScaleLevel } from "@/context/FontScaleContext";
import { useNotificationSettings } from "@/context/NotificationContext";
import { useFavorites } from "@/context/FavoritesContext";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { fetchLines, fetchPricing, fetchReportsByIds, type Line, type PricingEntry, type Report } from "@/services/api";
import { MY_REPORTS_KEY, refFor } from "@/utils/reports";
import {
  Button,
  LineBadge,
  ListRow,
  Panel,
  Section,
  Segmented,
  T,
  cls,
  haptic,
  useLocale,
  usePalette,
} from "@/ui";

const FONT_OPTIONS: FontScaleLevel[] = ["normal", "large", "xlarge"];
const THEME_OPTIONS: ThemePreference[] = ["system", "light", "dark"];

export default function ProfileScreen() {
  const { t } = useTranslation();
  const { name } = useLocale();
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();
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
  }, []);

  useFocusEffect(
    useCallback(() => {
      AsyncStorage.getItem(MY_REPORTS_KEY)
        .then((raw) => {
          const ids: string[] = raw ? JSON.parse(raw) : [];
          return ids.length ? fetchReportsByIds(ids.slice(0, 5)) : [];
        })
        .then(setMyReports)
        .catch(() => setMyReports([]));
    }, []),
  );

  const favoriteLines = lines.filter((l) => favoriteLineIds.includes(l._id));

  async function clearOffline() {
    const keys = await AsyncStorage.getAllKeys();
    await AsyncStorage.multiRemove(keys.filter((k) => k.startsWith("wassalni:cache:") || k === "wassalni:recentSearches"));
    haptic.success();
    showToast(t("profile.cleared"), "success");
  }

  return (
    <ScrollView
      className={`flex-1 ${cls.ground}`}
      contentContainerClassName="px-4 pb-12 gap-7 w-full max-w-[720px] self-center"
      contentContainerStyle={{ paddingTop: insets.top + 16 }}
    >
      <T variant="headline" accessibilityRole="header">
        {t("profile.title")}
      </T>

      {/* Account */}
      {authStatus === "signedIn" && user ? (
        <Panel className="px-4 py-4 gap-4">
          <View className="flex-row items-center gap-3.5">
            <View className="w-12 h-12 rounded-2xl bg-ink dark:bg-night-ink items-center justify-center">
              <T variant="title" className="text-stub dark:text-night">
                {user.name.charAt(0).toUpperCase()}
              </T>
            </View>
            <View className="flex-1">
              <T variant="title" numberOfLines={1}>
                {user.name}
              </T>
              <T variant="caption" tone="ink3" numberOfLines={1}>
                {user.email}
              </T>
            </View>
          </View>
          <View className="flex-row gap-2.5 flex-wrap">
            {user.role === "admin" ? (
              <Button label={t("profile.adminPanel")} icon="shield-account-outline" onPress={() => router.push("/admin")} />
            ) : null}
            <Button
              label={t("auth.logout")}
              icon="logout"
              variant="secondary"
              onPress={async () => {
                await logout();
                router.replace("/auth");
              }}
            />
          </View>
        </Panel>
      ) : (
        <Panel className="overflow-hidden">
          <ListRow icon="account-outline" title={t("profile.guest")} subtitle={t("profile.signInCta")} onPress={() => router.push("/auth")} last />
        </Panel>
      )}

      {/* Favourites */}
      <Section title={t("profile.favourites")}>
        <Panel className="overflow-hidden">
          {favoriteLines.length === 0 ? (
            <ListRow icon="star-outline" title={t("notifications.favorites")} subtitle={t("notifications.noFavorites")} onPress={() => router.push("/explore")} />
          ) : (
            favoriteLines.map((l) => (
              <Pressable key={l._id} onPress={() => router.push(`/line/${l._id}`)} accessibilityRole="button" className="active:bg-sunk dark:active:bg-night-sunk">
                <View className={`flex-row items-center gap-3 px-4 min-h-[56px] py-3 border-b ${cls.rule}`}>
                  <LineBadge number={l.number} type={l.type} />
                  <T variant="bodyStrong" numberOfLines={1} className="flex-1">
                    {name(l.name)}
                  </T>
                </View>
              </Pressable>
            ))
          )}
          {favoriteTrips.length === 0 ? (
            <ListRow icon="map-marker-path" title={t("settings.favoriteTrips")} subtitle={t("settings.noFavoriteTrips")} last />
          ) : (
            favoriteTrips.map((trip, i) => (
              <ListRow
                key={trip.id}
                icon="map-marker-path"
                title={`${trip.fromLabel} → ${trip.toLabel}`}
                onPress={() =>
                  router.push({ pathname: "/directions", params: { from: trip.fromStopId, to: trip.toStopId, fromLabel: trip.fromLabel, toLabel: trip.toLabel } })
                }
                accessory="none"
                last={i === favoriteTrips.length - 1}
                right={
                  <Pressable
                    onPress={() => removeFavoriteTrip(trip.id)}
                    accessibilityRole="button"
                    accessibilityLabel={t("settings.removeTrip")}
                    hitSlop={10}
                    className="w-10 h-10 items-center justify-center"
                  >
                    <MaterialCommunityIcons name="close" size={18} color={p.ink3} />
                  </Pressable>
                }
              />
            ))
          )}
        </Panel>
      </Section>

      {/* Preferences */}
      <Section title={t("profile.preferences")}>
        <Panel className="px-4 py-4 gap-5">
          <View className="gap-2.5">
            <T variant="label" tone="ink2">
              {t("settings.language")}
            </T>
            <View className="flex-row flex-wrap gap-2">
              {SUPPORTED_LANGUAGES.map((lang: SupportedLanguage) => {
                const active = language === lang;
                return (
                  <Pressable
                    key={lang}
                    onPress={() => {
                      haptic.tap();
                      setLanguage(lang);
                    }}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: active }}
                    className={`basis-[47%] grow h-12 rounded-2xl px-4 flex-row items-center justify-between border ${
                      active ? "bg-ink border-ink dark:bg-night-ink dark:border-night-ink" : `${cls.stub} ${cls.rule}`
                    }`}
                  >
                    <T variant="bodyStrong" className={active ? "text-stub dark:text-night" : ""}>
                      {t(`settings.languages.${lang}`)}
                    </T>
                    {active ? <MaterialCommunityIcons name="check" size={18} color={p.scheme === "dark" ? "#0C0E11" : "#FFFFFF"} /> : null}
                  </Pressable>
                );
              })}
            </View>
          </View>
          <View className="gap-2.5">
            <T variant="label" tone="ink2">
              {t("settings.appearance")}
            </T>
            <Segmented value={preference} onChange={setPreference} options={THEME_OPTIONS.map((k) => ({ key: k, label: t(`settings.theme.${k}`) }))} />
          </View>
        </Panel>
      </Section>

      {/* Notifications */}
      {Platform.OS !== "web" ? (
        <Section title={t("profile.notifications")}>
          <Panel className="overflow-hidden">
            <ListRow
              icon={notifStatus === "granted" ? "bell-ring-outline" : "bell-off-outline"}
              title={notifStatus === "granted" ? t("notifications.enabled") : t("notifications.enableCta")}
              subtitle={t("profile.notifBody")}
              onPress={notifStatus === "granted" ? undefined : requestPermission}
              last
            />
          </Panel>
        </Section>
      ) : null}

      {/* Accessibility */}
      <Section title={t("profile.accessibility")}>
        <Panel className="px-4 py-4 gap-3">
          <T variant="label" tone="ink2">
            {t("settings.textSize")}
          </T>
          <Segmented value={level} onChange={setLevel} options={FONT_OPTIONS.map((k) => ({ key: k, label: t(`settings.fontScale.${k}`) }))} />
          <T variant="caption" tone="ink3">
            {t("profile.motionNote")}
          </T>
        </Panel>
      </Section>

      {/* My reports */}
      <Section title={t("settings.myReports")} action={t("alerts.reportCta")} onAction={() => router.push("/report")}>
        <Panel className="overflow-hidden">
          {myReports.length === 0 ? (
            <ListRow icon="file-document-outline" title={t("settings.noReports")} last />
          ) : (
            myReports.map((r, i) => (
              <ListRow
                key={r._id}
                icon="file-document-outline"
                title={t(`report.types.${r.type}`)}
                subtitle={refFor(r._id, r.createdAt)}
                value={t(`settings.reportStatus.${r.status}`)}
                last={i === myReports.length - 1}
              />
            ))
          )}
        </Panel>
      </Section>

      {/* Fares */}
      {pricing.length > 0 ? (
        <Section title={t("profile.about")}>
          <Panel className="overflow-hidden">
            {pricing.map((entry, i) => (
              <View key={entry._id} className={`flex-row items-center gap-3 px-4 min-h-[56px] py-3 ${i === pricing.length - 1 ? "" : `border-b ${cls.rule}`}`}>
                <View className="flex-1 gap-0.5">
                  <T variant="bodyStrong">{name(entry.label)}</T>
                  {!entry.verified ? (
                    <T variant="caption" tone="warn">
                      {t("settings.unverified")}
                    </T>
                  ) : null}
                </View>
                <T variant="bodyStrong" className="font-mono-bold" style={{ fontVariant: ["tabular-nums"] }}>
                  {(entry.priceMillimes / 1000).toFixed(3)} DT
                </T>
              </View>
            ))}
          </Panel>
        </Section>
      ) : null}

      {/* Privacy */}
      <Section title={t("profile.privacy")}>
        <Panel className="px-4 py-4 gap-3">
          <View className="flex-row gap-3">
            <MaterialCommunityIcons name="crosshairs-gps" size={18} color={p.ink2} />
            <T variant="label" tone="ink2" className="flex-1">
              {t("profile.privacyLocation")}
            </T>
          </View>
          <View className="flex-row gap-3">
            <MaterialCommunityIcons name="incognito" size={18} color={p.ink2} />
            <T variant="label" tone="ink2" className="flex-1">
              {t("profile.privacyReports")}
            </T>
          </View>
          <Button label={t("profile.clearCache")} icon="broom" variant="secondary" onPress={clearOffline} className="mt-1" />
        </Panel>
      </Section>
    </ScrollView>
  );
}
