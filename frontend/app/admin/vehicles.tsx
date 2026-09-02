import React, { useEffect, useState } from "react";
import { View, Text, TextInput, Pressable, ScrollView, ActivityIndicator, Alert } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Stack } from "expo-router";
import { useTranslation } from "react-i18next";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { AdminGuard } from "@/components/AdminGuard";
import {
  fetchAdminVehicles,
  fetchLines,
  createAdminVehicle,
  updateAdminVehicle,
  deleteAdminVehicle,
  Vehicle,
  Line,
} from "@/services/api";
import { colorForLineType } from "@/constants/colors";

const STATUS_OPTIONS: Vehicle["status"][] = ["in_service", "delayed", "out_of_service"];

export default function AdminVehiclesScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [lines, setLines] = useState<Line[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [code, setCode] = useState("");
  const [selectedLine, setSelectedLine] = useState<Line | null>(null);
  const [lng, setLng] = useState("");
  const [lat, setLat] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function load() {
    setLoading(true);
    Promise.all([fetchAdminVehicles(), fetchLines()])
      .then(([v, l]) => {
        setVehicles(v);
        setLines(l);
      })
      .catch(() => {
        setVehicles([]);
      })
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  async function handleCreate() {
    const lngNum = Number(lng);
    const latNum = Number(lat);
    if (!code.trim() || !selectedLine || Number.isNaN(lngNum) || Number.isNaN(latNum)) return;
    setSubmitting(true);
    try {
      await createAdminVehicle({ code: code.trim(), line: selectedLine._id, lng: lngNum, lat: latNum });
      setCode("");
      setLng("");
      setLat("");
      setShowForm(false);
      load();
    } catch {
      Alert.alert(t("admin.error"));
    } finally {
      setSubmitting(false);
    }
  }

  async function cycleStatus(vehicle: Vehicle) {
    const currentIndex = STATUS_OPTIONS.indexOf(vehicle.status);
    const next = STATUS_OPTIONS[(currentIndex + 1) % STATUS_OPTIONS.length];
    try {
      const updated = await updateAdminVehicle(vehicle._id, { status: next });
      setVehicles((prev) => prev.map((v) => (v._id === vehicle._id ? updated : v)));
    } catch {
      Alert.alert(t("admin.error"));
    }
  }

  function handleDelete(vehicle: Vehicle) {
    Alert.alert(t("admin.confirmDeleteTitle"), t("admin.confirmDeleteVehicleBody", { code: vehicle.code }), [
      { text: t("admin.cancel"), style: "cancel" },
      {
        text: t("admin.delete"),
        style: "destructive",
        onPress: async () => {
          try {
            await deleteAdminVehicle(vehicle._id);
            setVehicles((prev) => prev.filter((v) => v._id !== vehicle._id));
          } catch {
            Alert.alert(t("admin.error"));
          }
        },
      },
    ]);
  }

  return (
    <AdminGuard>
      <View className="flex-1 bg-paper dark:bg-night px-4" style={{ paddingTop: insets.top + 16 }}>
        <Stack.Screen options={{ title: t("admin.section.vehicles") }} />

        <View className="flex-row items-center justify-between mb-4">
          <Text className="text-[1.75rem] font-sans-bold text-ink dark:text-paper leading-8">
            {t("admin.section.vehicles")}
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
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {lines.map((line) => {
                const active = selectedLine?._id === line._id;
                return (
                  <Pressable
                    key={line._id}
                    onPress={() => setSelectedLine(line)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    className="mr-2 rounded-full px-3.5 py-2"
                    style={{ backgroundColor: active ? colorForLineType(line.type) : "#F2F0EA" }}
                  >
                    <Text className="text-xs font-sans-bold text-ink">{line.number}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
            <TextInput
              value={code}
              onChangeText={setCode}
              placeholder={t("admin.vehicleCodePlaceholder")}
              placeholderTextColor="#8A857C"
              className="border-2 border-hair dark:border-night-line rounded-xl px-3.5 py-3 text-ink dark:text-paper font-sans"
            />
            <View className="flex-row gap-3">
              <TextInput
                value={lng}
                onChangeText={setLng}
                placeholder="lng"
                placeholderTextColor="#8A857C"
                keyboardType="numeric"
                className="flex-1 border-2 border-hair dark:border-night-line rounded-xl px-3.5 py-3 text-ink dark:text-paper font-sans"
              />
              <TextInput
                value={lat}
                onChangeText={setLat}
                placeholder="lat"
                placeholderTextColor="#8A857C"
                keyboardType="numeric"
                className="flex-1 border-2 border-hair dark:border-night-line rounded-xl px-3.5 py-3 text-ink dark:text-paper font-sans"
              />
            </View>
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
            {vehicles.map((vehicle) => {
              const line = vehicle.line as Line;
              return (
                <View
                  key={vehicle._id}
                  className="flex-row items-center gap-3 border-2 border-hair dark:border-night-line rounded-2xl p-3.5"
                >
                  <View className="flex-1 gap-0.5">
                    <Text className="text-ink dark:text-paper font-sans-bold text-[0.8438rem]">{vehicle.code}</Text>
                    <Text className="text-muted text-[0.6875rem] font-sans">
                      {line ? `${line.number} · ${line.name.fr}` : "—"}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => cycleStatus(vehicle)}
                    accessibilityRole="button"
                    className="rounded-full px-2.5 py-1"
                    style={{
                      backgroundColor: vehicle.status === "in_service" ? "#3F8F2F22" : "#E14A2C22",
                    }}
                  >
                    <Text
                      className="text-[0.6563rem] font-sans-bold"
                      style={{ color: vehicle.status === "in_service" ? "#3F8F2F" : "#E14A2C" }}
                    >
                      {t(`admin.vehicleStatus.${vehicle.status}`)}
                    </Text>
                  </Pressable>
                  <Pressable onPress={() => handleDelete(vehicle)} accessibilityRole="button" hitSlop={6}>
                    <MaterialCommunityIcons name="trash-can-outline" size={20} color="#E14A2C" />
                  </Pressable>
                </View>
              );
            })}
          </ScrollView>
        )}
      </View>
    </AdminGuard>
  );
}
