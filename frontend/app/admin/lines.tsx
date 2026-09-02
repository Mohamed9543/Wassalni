import React, { useEffect, useState } from "react";
import { View, Text, TextInput, Pressable, ScrollView, ActivityIndicator, Alert } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Stack } from "expo-router";
import { useTranslation } from "react-i18next";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { AdminGuard } from "@/components/AdminGuard";
import { LineBadge } from "@/components/LineBadge";
import {
  fetchLines,
  createAdminLine,
  deleteAdminLine,
  updateAdminLine,
  Line,
  LineType,
} from "@/services/api";

const TYPES: LineType[] = ["bus", "metro", "train"];

export default function AdminLinesScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [lines, setLines] = useState<Line[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [number, setNumber] = useState("");
  const [nameFr, setNameFr] = useState("");
  const [nameAr, setNameAr] = useState("");
  const [type, setType] = useState<LineType>("bus");
  const [submitting, setSubmitting] = useState(false);

  function load() {
    setLoading(true);
    fetchLines()
      .then(setLines)
      .catch(() => setLines([]))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  async function handleCreate() {
    if (!number.trim() || !nameFr.trim() || !nameAr.trim()) return;
    setSubmitting(true);
    try {
      await createAdminLine({ number: number.trim(), type, name: { fr: nameFr.trim(), ar: nameAr.trim() } });
      setNumber("");
      setNameFr("");
      setNameAr("");
      setShowForm(false);
      load();
    } catch {
      Alert.alert(t("admin.error"));
    } finally {
      setSubmitting(false);
    }
  }

  function handleDelete(line: Line) {
    Alert.alert(t("admin.confirmDeleteTitle"), t("admin.confirmDeleteLineBody", { name: line.name.fr }), [
      { text: t("admin.cancel"), style: "cancel" },
      {
        text: t("admin.delete"),
        style: "destructive",
        onPress: async () => {
          try {
            await deleteAdminLine(line._id);
            setLines((prev) => prev.filter((l) => l._id !== line._id));
          } catch {
            Alert.alert(t("admin.error"));
          }
        },
      },
    ]);
  }

  async function toggleActive(line: Line) {
    try {
      const updated = await updateAdminLine(line._id, { active: !line.active });
      setLines((prev) => prev.map((l) => (l._id === line._id ? { ...l, ...updated } : l)));
    } catch {
      Alert.alert(t("admin.error"));
    }
  }

  return (
    <AdminGuard>
      <View className="flex-1 bg-paper dark:bg-night px-4" style={{ paddingTop: insets.top + 16 }}>
        <Stack.Screen options={{ title: t("admin.section.lines") }} />

        <View className="flex-row items-center justify-between mb-4">
          <Text className="text-[1.75rem] font-sans-bold text-ink dark:text-paper leading-8">
            {t("admin.section.lines")}
          </Text>
          <Pressable
            onPress={() => setShowForm((v) => !v)}
            accessibilityRole="button"
            className="bg-lime rounded-full w-10 h-10 items-center justify-center"
          >
            <MaterialCommunityIcons name={showForm ? "close" : "plus"} size={20} color="#101010" />
          </Pressable>
        </View>

        {showForm && (
          <View className="border-2 border-hair dark:border-night-line rounded-2xl p-4 gap-3 mb-4">
            <View className="flex-row gap-2">
              {TYPES.map((tOpt) => (
                <Pressable
                  key={tOpt}
                  onPress={() => setType(tOpt)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: type === tOpt }}
                  className="px-3.5 py-2 rounded-full"
                  style={{ backgroundColor: type === tOpt ? "#D7F25B" : "#F2F0EA" }}
                >
                  <Text className="text-xs font-sans-bold text-ink">{t(`lines.${tOpt}`)}</Text>
                </Pressable>
              ))}
            </View>
            <TextInput
              value={number}
              onChangeText={setNumber}
              placeholder={t("admin.lineNumberPlaceholder")}
              placeholderTextColor="#8A857C"
              className="border-2 border-hair dark:border-night-line rounded-xl px-3.5 py-3 text-ink dark:text-paper font-sans"
            />
            <TextInput
              value={nameFr}
              onChangeText={setNameFr}
              placeholder={t("admin.lineNameFrPlaceholder")}
              placeholderTextColor="#8A857C"
              className="border-2 border-hair dark:border-night-line rounded-xl px-3.5 py-3 text-ink dark:text-paper font-sans"
            />
            <TextInput
              value={nameAr}
              onChangeText={setNameAr}
              placeholder={t("admin.lineNameArPlaceholder")}
              placeholderTextColor="#8A857C"
              className="border-2 border-hair dark:border-night-line rounded-xl px-3.5 py-3 text-ink dark:text-paper font-sans"
            />
            <Pressable
              onPress={handleCreate}
              disabled={submitting}
              accessibilityRole="button"
              className="bg-ink rounded-xl py-3 items-center min-h-[44px] justify-center"
              style={{ opacity: submitting ? 0.6 : 1 }}
            >
              <Text className="text-paper font-sans-bold text-[0.8438rem]">{t("admin.create")}</Text>
            </Pressable>
          </View>
        )}

        {loading ? (
          <ActivityIndicator color="#101010" className="my-8" />
        ) : (
          <ScrollView contentContainerStyle={{ paddingBottom: 32, gap: 10 }}>
            {lines.map((line) => (
              <View
                key={line._id}
                className="flex-row items-center gap-3 border-2 border-hair dark:border-night-line rounded-2xl p-3.5"
              >
                <LineBadge number={line.number} type={line.type} />
                <View className="flex-1 gap-0.5">
                  <Text className="text-ink dark:text-paper font-sans-medium" numberOfLines={1}>
                    {line.name.fr}
                  </Text>
                  <Text className="text-muted text-[0.6875rem] font-sans">
                    {line.active ? t("admin.active") : t("admin.inactive")}
                  </Text>
                </View>
                <Pressable onPress={() => toggleActive(line)} accessibilityRole="button" hitSlop={6}>
                  <MaterialCommunityIcons
                    name={line.active ? "eye-outline" : "eye-off-outline"}
                    size={20}
                    color="#7C776F"
                  />
                </Pressable>
                <Pressable onPress={() => handleDelete(line)} accessibilityRole="button" hitSlop={6}>
                  <MaterialCommunityIcons name="trash-can-outline" size={20} color="#E14A2C" />
                </Pressable>
              </View>
            ))}
          </ScrollView>
        )}
      </View>
    </AdminGuard>
  );
}
