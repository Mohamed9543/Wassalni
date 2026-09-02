import React, { useEffect, useState } from "react";
import { View, Text, TextInput, Pressable, ScrollView, KeyboardAvoidingView, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams } from "expo-router";
import { useTranslation } from "react-i18next";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { fetchLines, submitReport, Line } from "@/services/api";
import { useUserLocation } from "@/context/LocationContext";
import { useTheme } from "@/context/ThemeContext";
import { colorForLineType } from "@/constants/colors";

const MY_REPORTS_KEY = "wassalni:myReports";

const REPORT_TYPES = [
  { key: "delay", code: "R1" },
  { key: "breakdown", code: "R2" },
  { key: "overcrowding", code: "R3" },
  { key: "cleanliness", code: "R4" },
  { key: "driver_behavior", code: "R5" },
  { key: "stop_inaccessible", code: "R6" },
  { key: "accident", code: "R7" },
  { key: "other", code: "R8" },
] as const;

export default function ReportScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { activeScheme } = useTheme();
  const { coords } = useUserLocation();
  const { lineId } = useLocalSearchParams<{ lineId?: string }>();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [lines, setLines] = useState<Line[]>([]);
  const [selectedLine, setSelectedLine] = useState<Line | null>(null);
  const [type, setType] = useState<(typeof REPORT_TYPES)[number] | null>(null);
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(false);
  const [refCode, setRefCode] = useState("");

  useEffect(() => {
    fetchLines().then((data) => {
      setLines(data);
      if (lineId) {
        const match = data.find((l) => l._id === lineId);
        if (match) setSelectedLine(match);
      }
    }).catch(() => setLines([]));
  }, [lineId]);

  function reset() {
    setStep(1);
    setSelectedLine(null);
    setType(null);
    setDescription("");
    setSubmitError(false);
  }

  async function handleSend() {
    if (!type) return;
    setSubmitting(true);
    setSubmitError(false);
    try {
      const report = await submitReport({
        line: selectedLine?._id,
        type: type.key,
        description: description || undefined,
        lng: coords?.longitude,
        lat: coords?.latitude,
      });
      const year = new Date().getFullYear();
      setRefCode(`WSL-${year}-${String(report._id).slice(-5).toUpperCase()}`);
      setStep(3);

      AsyncStorage.getItem(MY_REPORTS_KEY).then((raw) => {
        const ids: string[] = raw ? JSON.parse(raw) : [];
        AsyncStorage.setItem(MY_REPORTS_KEY, JSON.stringify([report._id, ...ids].slice(0, 50)));
      });
    } catch {
      setSubmitError(true);
    } finally {
      setSubmitting(false);
    }
  }

  if (step === 3) {
    return (
      <View className="flex-1 bg-lime px-6 justify-center gap-5" style={{ paddingBottom: insets.bottom + 24 }}>
        <View className="w-[76px] h-[76px] rounded-full bg-ink items-center justify-center">
          <MaterialCommunityIcons name="check" size={34} color="#D7F25B" />
        </View>
        <View className="gap-2.5">
          <Text className="text-[2.125rem] font-sans-bold text-ink leading-9">{t("report.sentTitle")}</Text>
          <Text className="text-[0.9063rem] text-ink font-sans leading-6">{t("report.sentBody")}</Text>
        </View>
        <View className="bg-ink rounded-[18px] px-4 py-4 flex-row items-center justify-between">
          <Text className="text-paper text-[0.8125rem] font-sans">{t("report.reference")}</Text>
          <Text className="text-paper text-sm font-mono-bold">{refCode}</Text>
        </View>
        <Pressable
          onPress={reset}
          accessibilityRole="button"
          className="border-2 border-ink rounded-[18px] py-4 items-center min-h-[52px] justify-center"
        >
          <Text className="text-ink font-sans-bold text-[0.9375rem]">{t("report.backToMap")}</Text>
        </Pressable>
      </View>
    );
  }

  if (step === 2 && type) {
    return (
      <KeyboardAvoidingView
        className="flex-1 bg-paper dark:bg-night"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={insets.top}
      >
        <ScrollView
          className="flex-1 px-4"
          contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: 40 }}
          keyboardShouldPersistTaps="handled"
        >
          <Pressable
            onPress={() => setStep(1)}
            accessibilityRole="button"
            accessibilityLabel={t("report.backToReasons")}
            className="py-1.5 mb-4 self-start"
          >
            <Text className="text-[0.8438rem] font-sans-medium text-ink dark:text-paper">‹ {t("report.backToReasons")}</Text>
          </Pressable>

          <Text className="text-[0.625rem] font-mono tracking-widest uppercase text-muted mb-1">
            {t("report.title")}
          </Text>
          <Text className="text-[1.875rem] font-sans-bold text-ink dark:text-paper leading-8 mb-5">
            {t(`report.types.${type.key}`)}
          </Text>

          <View className="bg-canvas dark:bg-night-surface rounded-[18px] p-4 gap-3 mb-5">
            <View className="flex-row justify-between">
              <Text className="text-[0.8438rem] text-muted font-sans">{t("report.summaryLine")}</Text>
              <Text className="text-[0.8438rem] font-sans-medium text-ink dark:text-paper">
                {selectedLine ? `${selectedLine.number} · ${selectedLine.name.fr}` : t("report.summaryNoLine")}
              </Text>
            </View>
            <View className="flex-row justify-between">
              <Text className="text-[0.8438rem] text-muted font-sans">{t("report.summaryLocation")}</Text>
              <Text className="text-[0.8438rem] font-sans-medium text-ink dark:text-paper">
                {coords ? t("report.summaryLocationKnown") : t("report.summaryLocationUnknown")}
              </Text>
            </View>
          </View>

          <Text className="text-[0.8125rem] font-sans-medium text-muted mb-2">{t("report.description")}</Text>
          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder={t("report.descriptionPlaceholder")}
            placeholderTextColor="#8A857C"
            accessibilityLabel={t("report.description")}
            multiline
            numberOfLines={4}
            className="border-2 border-hair dark:border-night-line rounded-[18px] px-4 py-4 text-ink dark:text-paper font-sans mb-4"
            style={{ textAlignVertical: "top", minHeight: 86 }}
          />

          {submitError && (
            <View
              className="flex-row items-start gap-2.5 bg-orange/10 border-2 border-orange rounded-[16px] p-3.5 mb-5"
              accessibilityRole="alert"
            >
              <MaterialCommunityIcons name="alert-circle-outline" size={18} color="#E14A2C" />
              <Text className="flex-1 text-[0.8125rem] font-sans text-ink dark:text-paper leading-5">
                {t("report.sendError")}
              </Text>
            </View>
          )}

          <Pressable
            disabled={submitting}
            onPress={handleSend}
            accessibilityRole="button"
            accessibilityState={{ disabled: submitting, busy: submitting }}
            className="bg-ink rounded-[18px] py-[18px] items-center min-h-[54px] justify-center"
            style={{ opacity: submitting ? 0.6 : 1 }}
          >
            <Text className="text-paper font-sans-bold text-base">
              {submitting ? t("report.sending") : t("report.submit")}
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  return (
    <ScrollView
      className="flex-1 bg-paper dark:bg-night px-4"
      contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: 40 }}
    >
      <Text className="text-[2rem] font-sans-bold text-ink dark:text-paper leading-8 mb-1">
        {t("report.step1Title")}
      </Text>
      <Text className="text-[0.6875rem] font-mono text-muted mb-5">{t("report.step1Sub")}</Text>

      <Text className="text-[0.8125rem] font-sans-medium text-muted mb-2">{t("report.selectLine")}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-5">
        {lines.map((line) => {
          const active = selectedLine?._id === line._id;
          return (
            <Pressable
              key={line._id}
              onPress={() => setSelectedLine(active ? null : line)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={`${t(`lines.${line.type}`)} ${line.number}`}
              className="mr-2 rounded-full px-3.5 py-2 border-2 min-h-[38px] justify-center"
              style={{
                backgroundColor: active ? colorForLineType(line.type) : "transparent",
                borderColor: active
                  ? colorForLineType(line.type)
                  : activeScheme === "dark"
                    ? "#2C2C2A"
                    : "#E4E0D8",
              }}
            >
              <Text
                className="font-sans-bold text-xs"
                style={{ color: active ? "#101010" : activeScheme === "dark" ? "#F4F2ED" : "#101010" }}
              >
                {line.number}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View className="flex-row flex-wrap gap-2.5">
        {REPORT_TYPES.map((rt) => (
          <Pressable
            key={rt.key}
            onPress={() => {
              setType(rt);
              setStep(2);
            }}
            accessibilityRole="button"
            accessibilityLabel={t(`report.types.${rt.key}`)}
            className="border-2 border-hair dark:border-night-line rounded-[18px] p-3.5 justify-between gap-2"
            style={{ width: "47.5%", minHeight: 82 }}
          >
            <Text className="text-[0.625rem] font-mono text-muted">{rt.code}</Text>
            <Text className="text-[0.9375rem] font-sans-medium text-ink dark:text-paper leading-5">
              {t(`report.types.${rt.key}`)}
            </Text>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}
