import React, { useCallback, useEffect, useMemo, useState } from "react";
import { View, Text, TextInput, Pressable, FlatList, RefreshControl } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useTranslation } from "react-i18next";
import { Button, Chip, Field, IconButton, LineBadge, useConfirm, usePalette } from "@/ui";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminFormModal } from "@/components/admin/AdminFormModal";
import { AdminSkeleton } from "@/components/admin/AdminSkeleton";
import { AdminEmptyState } from "@/components/admin/AdminEmptyState";
import { AdminErrorState } from "@/components/admin/AdminErrorState";
import { AdminSearchBar } from "@/components/admin/AdminSearchBar";
import { AdminFilterChips } from "@/components/admin/AdminFilterChips";
import { useAdminShell } from "@/context/AdminShellContext";
import { useToast } from "@/context/ToastContext";
import { getApiErrorMessage } from "@/utils/apiError";
import { exportCsv } from "@/utils/csv";
import {
  fetchAdminLines,
  createAdminLine,
  deleteAdminLine,
  updateAdminLine,
  Line,
  LineType,
} from "@/services/api";

const TYPES: LineType[] = ["bus", "metro", "train"];
type ActiveFilter = "all" | "active" | "inactive";

export default function AdminLinesScreen() {
  const { t } = useTranslation();
  const p = usePalette();
  const [confirmUI, confirm] = useConfirm();
  const { isWide } = useAdminShell();
  const { showToast } = useToast();
  const { new: openNew } = useLocalSearchParams<{ new?: string }>();
  const [lines, setLines] = useState<Line[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(openNew === "1");
  const [number, setNumber] = useState("");
  const [nameFr, setNameFr] = useState("");
  const [nameAr, setNameAr] = useState("");
  const [type, setType] = useState<LineType>("bus");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<LineType | "all">("all");
  const [activeFilter, setActiveFilter] = useState<ActiveFilter>("all");

  const load = useCallback(() => {
    setError(null);
    return fetchAdminLines()
      .then(setLines)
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
    return lines.filter((l) => {
      if (typeFilter !== "all" && l.type !== typeFilter) return false;
      if (activeFilter === "active" && !l.active) return false;
      if (activeFilter === "inactive" && l.active) return false;
      if (!q) return true;
      return l.number.toLowerCase().includes(q) || l.name.fr.toLowerCase().includes(q) || l.name.ar?.includes(q);
    });
  }, [lines, search, typeFilter, activeFilter]);

  function resetForm() {
    setNumber("");
    setNameFr("");
    setNameAr("");
    setType("bus");
    setFormError(null);
  }

  async function handleCreate() {
    const trimmedNumber = number.trim();
    const trimmedFr = nameFr.trim();
    const trimmedAr = nameAr.trim();
    setFormError(null);

    if (!trimmedNumber || !trimmedFr || !trimmedAr) {
      setFormError(t("admin.formErrors.required"));
      return;
    }
    if (lines.some((l) => l.type === type && l.number.toLowerCase() === trimmedNumber.toLowerCase())) {
      setFormError(t("admin.formErrors.duplicateLine"));
      return;
    }

    setSubmitting(true);
    try {
      await createAdminLine({ number: trimmedNumber, type, name: { fr: trimmedFr, ar: trimmedAr } });
      setShowForm(false);
      resetForm();
      showToast(t("admin.success.lineCreated"), "success");
      load();
    } catch (err) {
      setFormError(getApiErrorMessage(err, t));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(line: Line) {
    const ok = await confirm({ title: t("admin.confirmDeleteTitle"), body: t("admin.confirmDeleteLineBody", { name: line.name.fr }), destructive: true });
    if (!ok) return;
      try {
        await deleteAdminLine(line._id);
        setLines((prev) => prev.filter((l) => l._id !== line._id));
        showToast(t("admin.success.lineDeleted"), "success");
      } catch (err) {
        showToast(getApiErrorMessage(err, t), "error");
      }
  }

  async function toggleActive(line: Line) {
    try {
      const updated = await updateAdminLine(line._id, { active: !line.active });
      setLines((prev) => prev.map((l) => (l._id === line._id ? { ...l, ...updated } : l)));
      showToast(t("admin.success.statusUpdated"), "success");
    } catch (err) {
      showToast(getApiErrorMessage(err, t), "error");
    }
  }

  async function handleExport() {
    try {
      await exportCsv(
        "lines",
        ["number", "type", "name_fr", "name_ar", "active"],
        filtered.map((l) => [l.number, l.type, l.name.fr, l.name.ar, l.active ? "yes" : "no"])
      );
      showToast(t("admin.exportSuccess"), "success");
    } catch {
      showToast(t("admin.exportError"), "error");
    }
  }

  const typeOptions: { key: LineType | "all"; label: string }[] = [
    { key: "all", label: t("lines.all") },
    { key: "bus", label: t("lines.bus") },
    { key: "metro", label: t("lines.metro") },
    { key: "train", label: t("lines.train") },
  ];
  const activeOptions: { key: ActiveFilter; label: string }[] = [
    { key: "all", label: t("lines.all") },
    { key: "active", label: t("admin.active") },
    { key: "inactive", label: t("admin.inactive") },
  ];

  return (
    <View className="flex-1">
      {confirmUI}
      <AdminHeader
        title={t("admin.section.lines")}
        description={t("admin.pageDescription.lines")}
        onRefresh={onRefresh}
        refreshing={refreshing}
        action={
          <View className="flex-row gap-2">
            <IconButton icon="tray-arrow-down" label={t("admin.exportCsv")} variant="raised" onPress={handleExport} />
            <Button label={t("admin.newLine")} icon="plus" onPress={() => setShowForm(true)} />
          </View>
        }
      />

      <AdminFormModal visible={showForm} onClose={() => setShowForm(false)} title={t("admin.newLine")}>
        <View className="flex-row gap-2">
          {TYPES.map((tOpt) => (
            <Chip key={tOpt} label={t(`lines.${tOpt}`)} selected={type === tOpt} onPress={() => setType(tOpt)} />
          ))}
        </View>
        <TextInput
          value={number}
          onChangeText={setNumber}
          placeholder={t("admin.lineNumberPlaceholder")}
          placeholderTextColor="#666B74"
          accessibilityLabel={t("admin.lineNumberPlaceholder")}
          className="min-h-[48px] bg-stub dark:bg-night-stub border border-rule dark:border-night-rule rounded-2xl px-3.5 py-3 text-ink dark:text-night-ink font-sans text-body"
        />
        <TextInput
          value={nameFr}
          onChangeText={setNameFr}
          placeholder={t("admin.lineNameFrPlaceholder")}
          placeholderTextColor="#666B74"
          accessibilityLabel={t("admin.lineNameFrPlaceholder")}
          className="min-h-[48px] bg-stub dark:bg-night-stub border border-rule dark:border-night-rule rounded-2xl px-3.5 py-3 text-ink dark:text-night-ink font-sans text-body"
        />
        <TextInput
          value={nameAr}
          onChangeText={setNameAr}
          placeholder={t("admin.lineNameArPlaceholder")}
          placeholderTextColor="#666B74"
          accessibilityLabel={t("admin.lineNameArPlaceholder")}
          className="min-h-[48px] bg-stub dark:bg-night-stub border border-rule dark:border-night-rule rounded-2xl px-3.5 py-3 text-ink dark:text-night-ink font-sans text-body"
        />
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

      <AdminSearchBar value={search} onChangeText={setSearch} placeholder={t("admin.searchLines")} />
      <View className={isWide ? "flex-row gap-5 items-center" : undefined}>
        <AdminFilterChips options={typeOptions} value={typeFilter} onChange={setTypeFilter} label={t("admin.table.type")} />
        <AdminFilterChips options={activeOptions} value={activeFilter} onChange={setActiveFilter} label={t("admin.table.status")} />
      </View>

      {loading ? (
        <AdminSkeleton rows={5} />
      ) : error ? (
        <AdminErrorState message={error} onRetry={() => { setLoading(true); load().finally(() => setLoading(false)); }} />
      ) : (
        <>
          {isWide && filtered.length > 0 && (
            <View className="flex-row items-center px-3.5 py-2 gap-3">
              <Text className="w-16 text-caption font-sans-medium text-ink-3 dark:text-night-ink-3">
                {t("admin.table.number")}
              </Text>
              <Text className="flex-1 text-caption font-sans-medium text-ink-3 dark:text-night-ink-3">
                {t("admin.table.name")}
              </Text>
              <Text className="w-24 text-caption font-sans-medium text-ink-3 dark:text-night-ink-3">
                {t("admin.table.type")}
              </Text>
              <Text className="w-20 text-caption font-sans-medium text-ink-3 dark:text-night-ink-3 text-right">
                {t("admin.table.status")}
              </Text>
            </View>
          )}
          <FlatList
            data={filtered}
            keyExtractor={(item) => item._id}
            contentContainerStyle={{ paddingBottom: 32, gap: 10 }}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={p.ink} />}
            ListEmptyComponent={
              <AdminEmptyState
                icon="routes"
                title={search || typeFilter !== "all" || activeFilter !== "all" ? t("admin.noResults") : t("admin.empty.lines")}
                actionLabel={!showForm ? t("admin.newLine") : undefined}
                onAction={!showForm ? () => setShowForm(true) : undefined}
              />
            }
            renderItem={({ item: line }) => (
              <View className="flex-row items-center gap-3 bg-stub dark:bg-night-stub border border-rule dark:border-night-rule rounded-stub p-3.5">
                <LineBadge number={line.number} type={line.type} />
                <View className="flex-1 gap-0.5">
                  <Text className="text-ink dark:text-night-ink font-sans-medium" numberOfLines={1}>
                    {line.name.fr}
                  </Text>
                  {!isWide && (
                    <Text className="text-ink-3 dark:text-night-ink-3 text-[0.6875rem] font-sans">
                      {line.active ? t("admin.active") : t("admin.inactive")}
                    </Text>
                  )}
                </View>
                {isWide && (
                  <Text className="w-24 text-[0.75rem] font-sans text-ink-3 dark:text-night-ink-3" numberOfLines={1}>
                    {t(`lines.${line.type}`)}
                  </Text>
                )}
                <View className="w-20 items-end">
                  <View
                    className="rounded-full px-2.5 py-1"
                    style={{ backgroundColor: line.active ? "#12804A22" : "#D23A1E22" }}
                  >
                    <Text
                      className="text-[0.625rem] font-sans-bold"
                      style={{ color: line.active ? "#12804A" : "#D23A1E" }}
                    >
                      {line.active ? t("admin.active") : t("admin.inactive")}
                    </Text>
                  </View>
                </View>
                <Pressable
                  onPress={() => toggleActive(line)}
                  accessibilityRole="button"
                  accessibilityLabel={line.active ? t("admin.deactivate") : t("admin.activate")}
                  hitSlop={8}
                >
                  <MaterialCommunityIcons
                    name={line.active ? "eye-outline" : "eye-off-outline"}
                    size={20}
                    color="#666B74"
                  />
                </Pressable>
                <Pressable
                  onPress={() => handleDelete(line)}
                  accessibilityRole="button"
                  accessibilityLabel={t("admin.delete")}
                  hitSlop={8}
                >
                  <MaterialCommunityIcons name="trash-can-outline" size={20} color="#D23A1E" />
                </Pressable>
              </View>
            )}
          />
        </>
      )}
    </View>
  );
}
