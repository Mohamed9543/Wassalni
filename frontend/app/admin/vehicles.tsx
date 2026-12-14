import React, { useCallback, useEffect, useMemo, useState } from "react";
import { View, Text, TextInput, Pressable, FlatList, RefreshControl } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useTranslation } from "react-i18next";
import { Button, Chip, Field, IconButton, OccupancyMeter, useConfirm, usePalette } from "@/ui";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminFormModal } from "@/components/admin/AdminFormModal";
import { AdminSkeleton } from "@/components/admin/AdminSkeleton";
import { AdminEmptyState } from "@/components/admin/AdminEmptyState";
import { AdminErrorState } from "@/components/admin/AdminErrorState";
import { AdminSearchBar } from "@/components/admin/AdminSearchBar";
import { AdminFilterChips } from "@/components/admin/AdminFilterChips";
import { colorForLineType } from "@/constants/colors";
import { useAdminShell } from "@/context/AdminShellContext";
import { useToast } from "@/context/ToastContext";
import { getApiErrorMessage } from "@/utils/apiError";
import { exportCsv } from "@/utils/csv";
import {
  fetchAdminVehicles,
  fetchLines,
  createAdminVehicle,
  updateAdminVehicle,
  deleteAdminVehicle,
  Vehicle,
  Line,
  OccupancyLevel,
} from "@/services/api";

const STATUS_OPTIONS: Vehicle["status"][] = ["in_service", "delayed", "out_of_service"];
const OCCUPANCY_OPTIONS: OccupancyLevel[] = ["empty", "low", "medium", "high", "full"];
type StatusFilter = Vehicle["status"] | "all";
type OccupancyFilter = OccupancyLevel | "all";

export default function AdminVehiclesScreen() {
  const { t } = useTranslation();
  const p = usePalette();
  const [confirmUI, confirm] = useConfirm();
  const { isWide } = useAdminShell();
  const { showToast } = useToast();
  const { new: openNew } = useLocalSearchParams<{ new?: string }>();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [lines, setLines] = useState<Line[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(openNew === "1");
  const [code, setCode] = useState("");
  const [selectedLine, setSelectedLine] = useState<Line | null>(null);
  const [lng, setLng] = useState("");
  const [lat, setLat] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [occupancyFilter, setOccupancyFilter] = useState<OccupancyFilter>("all");

  const load = useCallback(() => {
    setError(null);
    return Promise.all([fetchAdminVehicles(), fetchLines()])
      .then(([v, l]) => {
        setVehicles(v);
        setLines(l);
      })
      .catch((err) => setError(getApiErrorMessage(err, t)));
  }, [t]);

  useEffect(() => {
    setLoading(true);
    load().finally(() => setLoading(false));
  }, [load]);

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vehicles.filter((v) => {
      if (statusFilter !== "all" && v.status !== statusFilter) return false;
      if (occupancyFilter !== "all" && (v.occupancy ?? "low") !== occupancyFilter) return false;
      if (!q) return true;
      const line = v.line as Line;
      return (
        v.code.toLowerCase().includes(q) ||
        line?.number?.toLowerCase().includes(q) ||
        line?.name?.fr?.toLowerCase().includes(q)
      );
    });
  }, [vehicles, search, statusFilter, occupancyFilter]);

  function resetForm() {
    setCode("");
    setLng("");
    setLat("");
    setFormError(null);
  }

  async function handleCreate() {
    const trimmedCode = code.trim();
    const lngNum = Number(lng);
    const latNum = Number(lat);
    setFormError(null);

    if (!trimmedCode || !selectedLine) {
      setFormError(t("admin.formErrors.required"));
      return;
    }
    if (Number.isNaN(lngNum) || Number.isNaN(latNum)) {
      setFormError(t("admin.formErrors.invalidCoords"));
      return;
    }
    if (latNum < -90 || latNum > 90 || lngNum < -180 || lngNum > 180) {
      setFormError(t("admin.formErrors.coordsRange"));
      return;
    }

    setSubmitting(true);
    try {
      await createAdminVehicle({ code: trimmedCode, line: selectedLine._id, lng: lngNum, lat: latNum });
      setShowForm(false);
      resetForm();
      showToast(t("admin.success.vehicleCreated"), "success");
      load();
    } catch (err) {
      setFormError(getApiErrorMessage(err, t));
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
      showToast(t("admin.success.statusUpdated"), "success");
    } catch (err) {
      showToast(getApiErrorMessage(err, t), "error");
    }
  }

  async function cycleOccupancy(vehicle: Vehicle) {
    const currentIndex = OCCUPANCY_OPTIONS.indexOf(vehicle.occupancy ?? "low");
    const next = OCCUPANCY_OPTIONS[(currentIndex + 1) % OCCUPANCY_OPTIONS.length];
    try {
      const updated = await updateAdminVehicle(vehicle._id, { occupancy: next });
      setVehicles((prev) => prev.map((v) => (v._id === vehicle._id ? updated : v)));
      showToast(t("admin.success.occupancyUpdated"), "success");
    } catch (err) {
      showToast(getApiErrorMessage(err, t), "error");
    }
  }

  async function handleDelete(vehicle: Vehicle) {
    const ok = await confirm({ title: t("admin.confirmDeleteTitle"), body: t("admin.confirmDeleteVehicleBody", { code: vehicle.code }), destructive: true });
    if (!ok) return;
      try {
        await deleteAdminVehicle(vehicle._id);
        setVehicles((prev) => prev.filter((v) => v._id !== vehicle._id));
        showToast(t("admin.success.vehicleDeleted"), "success");
      } catch (err) {
        showToast(getApiErrorMessage(err, t), "error");
      }
  }

  async function handleExport() {
    try {
      await exportCsv(
        "vehicles",
        ["code", "line", "status", "occupancy", "lng", "lat"],
        filtered.map((v) => {
          const line = v.line as Line;
          return [
            v.code,
            line ? `${line.number} - ${line.name.fr}` : "",
            v.status,
            v.occupancy ?? "low",
            v.location.coordinates[0],
            v.location.coordinates[1],
          ];
        })
      );
      showToast(t("admin.exportSuccess"), "success");
    } catch {
      showToast(t("admin.exportError"), "error");
    }
  }

  const statusOptions: { key: StatusFilter; label: string }[] = [
    { key: "all", label: t("lines.all") },
    ...STATUS_OPTIONS.map((s) => ({ key: s, label: t(`admin.vehicleStatus.${s}`) })),
  ];
  const occupancyOptions: { key: OccupancyFilter; label: string }[] = [
    { key: "all", label: t("lines.all") },
    ...OCCUPANCY_OPTIONS.map((o) => ({ key: o, label: t(`occupancy.${o}`) })),
  ];

  return (
    <View className="flex-1">
      {confirmUI}
      <AdminHeader
        title={t("admin.section.vehicles")}
        description={t("admin.pageDescription.vehicles")}
        onRefresh={onRefresh}
        refreshing={refreshing}
        action={
          <View className="flex-row gap-2">
            <IconButton icon="tray-arrow-down" label={t("admin.exportCsv")} variant="raised" onPress={handleExport} />
            <Button label={t("admin.newVehicle")} icon="plus" onPress={() => setShowForm(true)} />
          </View>
        }
      />

      <AdminFormModal visible={showForm} onClose={() => setShowForm(false)} title={t("admin.newVehicle")}>
        <FlatList
          data={lines}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyExtractor={(l) => l._id}
          renderItem={({ item: line }) => {
            const active = selectedLine?._id === line._id;
            return (
              <Pressable
                onPress={() => setSelectedLine(line)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                className="mr-2 rounded-full px-3.5 py-2"
                style={{ backgroundColor: active ? colorForLineType(line.type) : "#E7E9E3" }}
              >
                <Text className="text-xs font-sans-bold text-ink">{line.number}</Text>
              </Pressable>
            );
          }}
        />
        <TextInput
          value={code}
          onChangeText={setCode}
          placeholder={t("admin.vehicleCodePlaceholder")}
          placeholderTextColor="#666B74"
          accessibilityLabel={t("admin.vehicleCodePlaceholder")}
          className="min-h-[48px] bg-stub dark:bg-night-stub border border-rule dark:border-night-rule rounded-2xl px-3.5 py-3 text-ink dark:text-night-ink font-sans text-body"
        />
        <View className="flex-row gap-3">
          <TextInput
            value={lng}
            onChangeText={setLng}
            placeholder="lng"
            placeholderTextColor="#666B74"
            keyboardType="numeric"
            accessibilityLabel="Longitude"
            className="flex-1 min-h-[48px] bg-stub dark:bg-night-stub border border-rule dark:border-night-rule rounded-2xl px-3.5 py-3 text-ink dark:text-night-ink font-sans text-body"
          />
          <TextInput
            value={lat}
            onChangeText={setLat}
            placeholder="lat"
            placeholderTextColor="#666B74"
            keyboardType="numeric"
            accessibilityLabel="Latitude"
            className="flex-1 min-h-[48px] bg-stub dark:bg-night-stub border border-rule dark:border-night-rule rounded-2xl px-3.5 py-3 text-ink dark:text-night-ink font-sans text-body"
          />
        </View>
        {formError && (
          <Text className="text-alert font-sans text-[0.75rem]" accessibilityRole="alert">
            {formError}
          </Text>
        )}
        <Pressable
          onPress={handleCreate}
          disabled={submitting}
          accessibilityRole="button"
          accessibilityLabel={t("admin.create")}
          accessibilityState={{ disabled: submitting, busy: submitting }}
          className="bg-ink dark:bg-night-ink rounded-xl py-3 items-center min-h-[44px] justify-center"
          style={{ opacity: submitting ? 0.6 : 1 }}
        >
          <Text className="text-stub dark:text-night font-sans-bold text-[0.8438rem]">
            {submitting ? t("admin.creating") : t("admin.create")}
          </Text>
        </Pressable>
      </AdminFormModal>

      <AdminSearchBar value={search} onChangeText={setSearch} placeholder={t("admin.searchVehicles")} />
      <View className={isWide ? "flex-row gap-5 items-center" : undefined}>
        <AdminFilterChips options={statusOptions} value={statusFilter} onChange={setStatusFilter} label={t("admin.table.status")} />
        <AdminFilterChips options={occupancyOptions} value={occupancyFilter} onChange={setOccupancyFilter} label={t("admin2.occupancy")} />
      </View>

      {loading ? (
        <AdminSkeleton rows={5} />
      ) : error ? (
        <AdminErrorState message={error} onRetry={() => { setLoading(true); load().finally(() => setLoading(false)); }} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item._id}
          contentContainerStyle={{ paddingBottom: 32, gap: 10 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={p.ink} />}
          ListEmptyComponent={
            <AdminEmptyState
              icon="bus"
              title={
                search || statusFilter !== "all" || occupancyFilter !== "all"
                  ? t("admin.noResults")
                  : t("admin.empty.vehicles")
              }
              actionLabel={!showForm ? t("admin.newVehicle") : undefined}
              onAction={!showForm ? () => setShowForm(true) : undefined}
            />
          }
          renderItem={({ item: vehicle }) => {
            const line = vehicle.line as Line;
            return (
              <View
                className={
                  isWide
                    ? "flex-row items-center gap-3 bg-stub dark:bg-night-stub border border-rule dark:border-night-rule rounded-stub p-3.5"
                    : "gap-2.5 bg-stub dark:bg-night-stub border border-rule dark:border-night-rule rounded-stub p-3.5"
                }
              >
                <View className={isWide ? "w-28 gap-0.5" : "flex-row items-center justify-between"}>
                  <Text className="text-ink dark:text-night-ink font-sans-bold text-[0.8438rem]">{vehicle.code}</Text>
                  {!isWide && (
                    <Pressable
                      onPress={() => handleDelete(vehicle)}
                      accessibilityRole="button"
                      accessibilityLabel={t("admin.delete")}
                      hitSlop={8}
                    >
                      <MaterialCommunityIcons name="trash-can-outline" size={20} color="#D23A1E" />
                    </Pressable>
                  )}
                </View>
                <Text className={isWide ? "flex-1 text-ink-3 dark:text-night-ink-3 text-[0.75rem] font-sans" : "text-ink-3 dark:text-night-ink-3 text-[0.6875rem] font-sans"}>
                  {line ? `${line.number} · ${line.name.fr}` : "—"}
                </Text>
                <View className={isWide ? "flex-row items-center gap-2" : "flex-row items-center gap-2"}>
                  <Pressable
                    onPress={() => cycleStatus(vehicle)}
                    accessibilityRole="button"
                    accessibilityLabel={t("admin.vehicleStatus." + vehicle.status)}
                    className="rounded-full px-2.5 py-1"
                    style={{
                      backgroundColor: vehicle.status === "in_service" ? "#12804A22" : "#D23A1E22",
                    }}
                  >
                    <Text
                      className="text-[0.6563rem] font-sans-bold"
                      style={{ color: vehicle.status === "in_service" ? "#12804A" : "#D23A1E" }}
                    >
                      {t(`admin.vehicleStatus.${vehicle.status}`)}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => cycleOccupancy(vehicle)}
                    accessibilityRole="button"
                    accessibilityLabel={t(`occupancy.${vehicle.occupancy ?? "low"}`)}
                  >
                    <OccupancyMeter level={vehicle.occupancy ?? "low"} compact />
                  </Pressable>
                </View>
                {isWide && (
                  <Pressable
                    onPress={() => handleDelete(vehicle)}
                    accessibilityRole="button"
                    accessibilityLabel={t("admin.delete")}
                    hitSlop={8}
                  >
                    <MaterialCommunityIcons name="trash-can-outline" size={20} color="#D23A1E" />
                  </Pressable>
                )}
              </View>
            );
          }}
        />
      )}
    </View>
  );
}
