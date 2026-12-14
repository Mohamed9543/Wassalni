import React, { useCallback, useEffect, useMemo, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Switch, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useTranslation } from "react-i18next";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { fetchLines, fetchReportsByIds, submitReport, type Line, type Report } from "@/services/api";
import { useUserLocation } from "@/context/LocationContext";
import { useAuth } from "@/context/AuthContext";
import { network } from "@/design/tokens";
import { MY_REPORTS_KEY, refFor } from "@/utils/reports";
import {
  Button,
  Chip,
  Field,
  LineBadge,
  Panel,
  Perforation,
  ScreenHeader,
  Section,
  T,
  cls,
  haptic,
  useLocale,
  usePalette,
  type IconName,
} from "@/ui";

const REPORT_TYPES: { key: string; icon: IconName }[] = [
  { key: "delay", icon: "clock-alert-outline" },
  { key: "breakdown", icon: "car-wrench" },
  { key: "overcrowding", icon: "account-group-outline" },
  { key: "accident", icon: "alert-octagon-outline" },
  { key: "stop_inaccessible", icon: "sign-caution" },
  { key: "cleanliness", icon: "broom" },
  { key: "driver_behavior", icon: "steering" },
  { key: "other", icon: "dots-horizontal-circle-outline" },
];

export default function ReportScreen() {
  const { t } = useTranslation();
  const { name } = useLocale();
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const { coords } = useUserLocation();
  const { status: authStatus } = useAuth();
  const { lineId } = useLocalSearchParams<{ lineId?: string }>();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [lines, setLines] = useState<Line[]>([]);
  const [lineQuery, setLineQuery] = useState("");
  const [selectedLine, setSelectedLine] = useState<Line | null>(null);
  const [type, setType] = useState<string | null>(null);
  const [description, setDescription] = useState("");
  const [shareLocation, setShareLocation] = useState(!!coords);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(false);
  const [sent, setSent] = useState<Report | null>(null);
  const [history, setHistory] = useState<Report[]>([]);

  useEffect(() => {
    fetchLines()
      .then((data) => {
        setLines(data);
        if (lineId) setSelectedLine(data.find((l) => l._id === lineId) ?? null);
      })
      .catch(() => setLines([]));
  }, [lineId]);

  useEffect(() => setShareLocation(!!coords), [coords]);

  const loadHistory = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem(MY_REPORTS_KEY);
      const ids: string[] = raw ? JSON.parse(raw) : [];
      setHistory(ids.length ? await fetchReportsByIds(ids.slice(0, 10)) : []);
    } catch {
      setHistory([]);
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const lineOptions = useMemo(() => {
    const needle = lineQuery.trim().toLowerCase();
    const list = needle
      ? lines.filter((l) => l.number.toLowerCase().includes(needle) || Object.values(l.name).some((n) => n?.toLowerCase().includes(needle)))
      : lines;
    return list.slice(0, 24);
  }, [lines, lineQuery]);

  function reset() {
    setStep(1);
    setSelectedLine(lineId ? lines.find((l) => l._id === lineId) ?? null : null);
    setType(null);
    setDescription("");
    setSubmitError(false);
    setSent(null);
  }

  async function handleSend() {
    if (!type) return;
    setSubmitting(true);
    setSubmitError(false);
    try {
      const report = await submitReport({
        line: selectedLine?._id,
        type,
        description: description.trim() || undefined,
        lng: shareLocation ? coords?.longitude : undefined,
        lat: shareLocation ? coords?.latitude : undefined,
      });
      haptic.success();
      setSent(report);
      setStep(3);
      const raw = await AsyncStorage.getItem(MY_REPORTS_KEY);
      const ids: string[] = raw ? JSON.parse(raw) : [];
      await AsyncStorage.setItem(MY_REPORTS_KEY, JSON.stringify([report._id, ...ids].slice(0, 50)));
      loadHistory();
    } catch {
      haptic.error();
      setSubmitError(true);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} className={`flex-1 ${cls.ground}`}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="px-4 pb-12 gap-6 w-full max-w-[640px] self-center"
        contentContainerStyle={{ paddingTop: insets.top + 8 }}
      >
        <ScreenHeader
          back="/alerts"
          title={t("alerts.reportCta")}
          subtitle={step < 3 ? t("report2.stepOf", { step }) : undefined}
        />

        {step === 1 && (
          <>
            <Section title={t("report2.what")}>
              <View className="flex-row flex-wrap gap-2.5">
                {REPORT_TYPES.map((r) => {
                  const active = type === r.key;
                  return (
                    <Pressable
                      key={r.key}
                      onPress={() => {
                        haptic.tap();
                        setType(r.key);
                      }}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: active }}
                      accessibilityLabel={t(`report.types.${r.key}`)}
                      className={`basis-[47%] grow min-h-[64px] flex-row items-center gap-3 px-3.5 py-3 rounded-stub border ${
                        active ? "bg-ink border-ink dark:bg-night-ink dark:border-night-ink" : `${cls.stub} ${cls.rule}`
                      } active:opacity-85`}
                    >
                      <MaterialCommunityIcons name={r.icon} size={22} color={active ? (p.scheme === "dark" ? "#0C0E11" : "#FFFFFF") : p.ink} />
                      <T variant="label" className={`flex-1 ${active ? "text-stub dark:text-night" : ""}`}>
                        {t(`report.types.${r.key}`)}
                      </T>
                    </Pressable>
                  );
                })}
              </View>
            </Section>

            <Section title={t("report2.whichLine")}>
              <Field label={t("explore.searchPlaceholder")} value={lineQuery} onChangeText={setLineQuery} placeholder="M4, TGM, 28…" />
              <View className="flex-row flex-wrap gap-2">
                <Chip label={t("report2.noLine")} selected={!selectedLine} onPress={() => setSelectedLine(null)} />
                {lineOptions.map((l) => (
                  <Chip
                    key={l._id}
                    label={l.number}
                    dot={network[l.type].base}
                    selected={selectedLine?._id === l._id}
                    onPress={() => setSelectedLine(l)}
                  />
                ))}
              </View>
            </Section>

            <Button label={t("report2.continue")} size="lg" block disabled={!type} onPress={() => setStep(2)} />
          </>
        )}

        {step === 2 && type && (
          <>
            <Panel className="overflow-hidden">
              <View className={`flex-row items-center gap-3 px-4 py-3.5 border-b ${cls.rule}`}>
                <MaterialCommunityIcons name={REPORT_TYPES.find((r) => r.key === type)?.icon ?? "alert"} size={22} color={p.ink} />
                <T variant="bodyStrong" className="flex-1">
                  {t(`report.types.${type}`)}
                </T>
                <Pressable onPress={() => setStep(1)} hitSlop={12} accessibilityRole="button" accessibilityLabel={`${t("report.backToReasons")}: ${t(`report.types.${type}`)}`} className="min-h-[44px] justify-center">
                  <T variant="label" tone="ink2" className="underline">
                    {t("report.backToReasons")}
                  </T>
                </Pressable>
              </View>
              <View className="flex-row items-center gap-3 px-4 py-3.5">
                {selectedLine ? <LineBadge number={selectedLine.number} type={selectedLine.type} /> : null}
                <T variant="label" tone="ink2" className="flex-1">
                  {selectedLine ? name(selectedLine.name) : t("report2.noLine")}
                </T>
              </View>
            </Panel>

            <Field
              label={t("report2.details")}
              value={description}
              onChangeText={setDescription}
              placeholder={t("report.descriptionPlaceholder")}
              multiline
              maxLength={500}
              style={{ minHeight: 120, textAlignVertical: "top" }}
            />

            <Panel className="flex-row items-center gap-3 px-4 py-3.5">
              <MaterialCommunityIcons name="crosshairs-gps" size={20} color={coords ? p.ink : p.ink3} />
              <View className="flex-1 gap-0.5">
                <T variant="bodyStrong">{t("report2.shareLocation")}</T>
                <T variant="caption" tone="ink3">
                  {coords ? t("report2.locationHelp") : t("report.summaryLocationUnknown")}
                </T>
              </View>
              <Switch
                value={shareLocation && !!coords}
                disabled={!coords}
                onValueChange={setShareLocation}
                accessibilityLabel={t("report2.shareLocation")}
                trackColor={{ true: "#15171C", false: p.rule }}
                thumbColor="#FFFFFF"
              />
            </Panel>

            {authStatus !== "signedIn" ? (
              <T variant="caption" tone="ink3">
                {t("report2.anonymous")} · {t("profile.privacyReports")}
              </T>
            ) : null}

            {submitError ? (
              <View accessibilityRole="alert" className="rounded-stub px-4 py-3 bg-alert-tint dark:bg-alert-night">
                <T variant="label" tone="alert">
                  {t("report.sendError")}
                </T>
              </View>
            ) : null}

            <Button label={submitting ? t("report.sending") : t("report.submit")} icon="send" size="lg" block loading={submitting} onPress={handleSend} />
          </>
        )}

        {step === 3 && sent && (
          <>
            <Receipt report={sent} line={selectedLine} />
            <View className="gap-2.5">
              <Button label={t("report.backToMap")} size="lg" block onPress={() => router.replace("/")} />
              <Button label={t("report2.another")} variant="secondary" block onPress={reset} />
            </View>
          </>
        )}

        {history.length > 0 && step !== 2 ? (
          <Section title={t("report2.history")}>
            <Panel className="overflow-hidden">
              {history.map((r, i) => (
                <HistoryRow key={r._id} r={r} last={i === history.length - 1} />
              ))}
            </Panel>
          </Section>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** The sent report printed as a ticket: line end, perforation, serial. */
function Receipt({ report, line }: { report: Report; line: Line | null }) {
  const { t, i18n } = useTranslation();
  const { name } = useLocale();
  const c = line ? network[line.type] : null;
  return (
    <View accessibilityRole="summary" className={`flex-row rounded-stub overflow-hidden border ${cls.rule} ${cls.stub}`}>
      <View className="w-[64px] items-center justify-center gap-1 py-4" style={{ backgroundColor: c ? c.base : "#15171C" }}>
        <MaterialCommunityIcons name="check-bold" size={22} color={c ? c.on : "#FFFFFF"} />
        {line ? (
          <T variant="label" className="font-sans-bold" style={{ color: c!.on }}>
            {line.number}
          </T>
        ) : null}
      </View>
      <Perforation />
      <View className="flex-1 py-4 pe-4 gap-2">
        <T variant="title">{t("report.sentTitle")}</T>
        <T variant="label" tone="ink2">
          {t(`report.types.${report.type}`)}
          {line ? ` · ${name(line.name)}` : ""}
        </T>
        <T variant="caption" tone="ink3">
          {t("report2.receiptBody")}
        </T>
        <View className={`flex-row items-center justify-between pt-2 mt-1 border-t border-dashed ${cls.rule}`}>
          <T variant="caption" tone="ink3">
            {t("report.reference")}
          </T>
          <T variant="label" className="font-mono-bold tracking-wider" selectable>
            {refFor(report._id, report.createdAt)}
          </T>
        </View>
        <T variant="caption" tone="ink3" className="font-mono">
          {new Date(report.createdAt).toLocaleString(i18n.language, { dateStyle: "medium", timeStyle: "short" })}
        </T>
      </View>
    </View>
  );
}

const STATUS_TONE = {
  pending: "bg-sunk dark:bg-night-sunk",
  reviewed: "bg-warn-tint dark:bg-warn-night",
  resolved: "bg-ok-tint dark:bg-ok-night",
} as const;

function HistoryRow({ r, last }: { r: Report; last: boolean }) {
  const { t, i18n } = useTranslation();
  const line = typeof r.line === "object" ? (r.line as Line) : null;
  return (
    <View className={`flex-row items-center gap-3 px-4 py-3 min-h-[60px] ${last ? "" : `border-b ${cls.rule}`}`}>
      {line ? <LineBadge number={line.number} type={line.type} size="sm" /> : <View className="w-[34px]" />}
      <View className="flex-1 gap-0.5">
        <T variant="bodyStrong">{t(`report.types.${r.type}`)}</T>
        <T variant="caption" tone="ink3" className="font-mono">
          {refFor(r._id, r.createdAt)} · {new Date(r.createdAt).toLocaleDateString(i18n.language, { day: "numeric", month: "short" })}
        </T>
      </View>
      <View className={`h-6 px-2.5 rounded-full justify-center ${STATUS_TONE[r.status]}`}>
        <T variant="caption">{t(`settings.reportStatus.${r.status}`)}</T>
      </View>
    </View>
  );
}
