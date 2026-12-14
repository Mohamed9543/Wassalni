import React, { useCallback, useEffect, useMemo, useState } from "react";
import { FlatList, RefreshControl, View } from "react-native";
import { useTranslation } from "react-i18next";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminFormModal } from "@/components/admin/AdminFormModal";
import { AdminSkeleton } from "@/components/admin/AdminSkeleton";
import { AdminEmptyState } from "@/components/admin/AdminEmptyState";
import { AdminErrorState } from "@/components/admin/AdminErrorState";
import { AdminSearchBar } from "@/components/admin/AdminSearchBar";
import { useAdminShell } from "@/context/AdminShellContext";
import { useToast } from "@/context/ToastContext";
import { getApiErrorMessage } from "@/utils/apiError";
import { exportCsv } from "@/utils/csv";
import { createAdminStop, deleteAdminStop, fetchAdminStops, updateAdminStop, type AdminStop } from "@/services/api";
import { Button, Field, IconButton, LineBadge, Panel, T, cls, useConfirm, usePalette } from "@/ui";

type Draft = { nameFr: string; nameAr: string; city: string; lat: string; lng: string };
const EMPTY: Draft = { nameFr: "", nameAr: "", city: "", lat: "", lng: "" };

export default function AdminStopsScreen() {
  const { t } = useTranslation();
  const p = usePalette();
  const { isWide, refreshStats } = useAdminShell();
  const { showToast } = useToast();
  const [confirmUI, confirm] = useConfirm();

  const [stops, setStops] = useState<AdminStop[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<AdminStop | "new" | null>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    return fetchAdminStops()
      .then(setStops)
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
    if (!q) return stops;
    return stops.filter(
      (s) =>
        s.name.fr.toLowerCase().includes(q) ||
        s.name.ar?.includes(q) ||
        (s.city ?? "").toLowerCase().includes(q) ||
        s.lines.some((l) => l.number.toLowerCase() === q),
    );
  }, [stops, search]);

  function openNew() {
    setDraft(EMPTY);
    setFormError(null);
    setEditing("new");
  }

  function openEdit(stop: AdminStop) {
    setDraft({
      nameFr: stop.name.fr,
      nameAr: stop.name.ar,
      city: stop.city ?? "",
      lat: String(stop.location.coordinates[1]),
      lng: String(stop.location.coordinates[0]),
    });
    setFormError(null);
    setEditing(stop);
  }

  async function handleSave() {
    const nameFr = draft.nameFr.trim();
    const nameAr = draft.nameAr.trim();
    const lat = Number(draft.lat.replace(",", "."));
    const lng = Number(draft.lng.replace(",", "."));
    setFormError(null);
    if (!nameFr || !nameAr || !draft.lat.trim() || !draft.lng.trim()) {
      setFormError(t("admin.formErrors.required"));
      return;
    }
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
      setFormError(t("admin2.invalidCoords"));
      return;
    }
    const payload = { name: { fr: nameFr, ar: nameAr }, lat, lng, city: draft.city.trim() || undefined };
    setSubmitting(true);
    try {
      if (editing === "new") {
        await createAdminStop(payload);
        showToast(t("admin2.stopCreated"), "success");
        refreshStats();
      } else if (editing) {
        await updateAdminStop(editing._id, payload);
        showToast(t("admin.success.statusUpdated"), "success");
      }
      setEditing(null);
      load();
    } catch (err) {
      setFormError(getApiErrorMessage(err, t));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(stop: AdminStop) {
    const ok = await confirm({
      title: t("admin.confirmDeleteTitle"),
      body: t("admin2.confirmDeleteStopBody", { name: stop.name.fr }),
      destructive: true,
    });
    if (!ok) return;
    try {
      await deleteAdminStop(stop._id);
      setStops((prev) => prev.filter((s) => s._id !== stop._id));
      showToast(t("admin2.stopDeleted"), "success");
      refreshStats();
    } catch (err) {
      showToast(getApiErrorMessage(err, t), "error");
    }
  }

  async function handleExport() {
    try {
      await exportCsv(
        "stops",
        ["name_fr", "name_ar", "city", "lat", "lng", "lines"],
        filtered.map((s) => [s.name.fr, s.name.ar, s.city ?? "", s.location.coordinates[1], s.location.coordinates[0], s.lines.map((l) => l.number).join(" ")]),
      );
      showToast(t("admin.exportSuccess"), "success");
    } catch {
      showToast(t("admin.exportError"), "error");
    }
  }

  const set = (k: keyof Draft) => (v: string) => setDraft((d) => ({ ...d, [k]: v }));

  return (
    <View className="flex-1">
      {confirmUI}
      <AdminHeader
        title={t("admin2.stops")}
        description={t("admin2.stopsDescription")}
        onRefresh={onRefresh}
        refreshing={refreshing}
        action={
          <View className="flex-row gap-2">
            <IconButton icon="tray-arrow-down" label={t("admin.exportCsv")} variant="raised" onPress={handleExport} />
            <Button label={t("admin2.newStop")} icon="plus" onPress={openNew} />
          </View>
        }
      />

      <AdminFormModal
        visible={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === "new" ? t("admin2.newStop") : editing ? editing.name.fr : ""}
      >
        <Field label={t("admin2.stopNameFr")} value={draft.nameFr} onChangeText={set("nameFr")} />
        <Field label={t("admin2.stopNameAr")} value={draft.nameAr} onChangeText={set("nameAr")} style={{ textAlign: "right", writingDirection: "rtl" }} />
        <Field label={t("admin2.city")} value={draft.city} onChangeText={set("city")} />
        <View className="flex-row gap-3">
          <Field className="flex-1" label={t("admin2.lat")} value={draft.lat} onChangeText={set("lat")} keyboardType="decimal-pad" placeholder="36.8008" />
          <Field className="flex-1" label={t("admin2.lng")} value={draft.lng} onChangeText={set("lng")} keyboardType="decimal-pad" placeholder="10.1800" />
        </View>
        {formError ? (
          <T variant="label" tone="alert" accessibilityRole="alert">
            {formError}
          </T>
        ) : null}
        <Button
          label={submitting ? t("admin.creating") : editing === "new" ? t("admin.create") : t("admin2.save")}
          block
          loading={submitting}
          onPress={handleSave}
        />
      </AdminFormModal>

      <AdminSearchBar value={search} onChangeText={setSearch} placeholder={t("admin2.searchStops")} />

      {loading ? (
        <AdminSkeleton rows={6} rowHeight={56} />
      ) : error ? (
        <AdminErrorState message={error} onRetry={() => { setLoading(true); load().finally(() => setLoading(false)); }} />
      ) : (
        <Panel className="flex-1 overflow-hidden">
          {isWide && filtered.length > 0 && (
            <View className={`flex-row items-center px-4 py-2.5 gap-4 border-b ${cls.rule} ${cls.sunk}`}>
              <T variant="caption" tone="ink2" className="flex-[2]">
                {t("admin.table.name")}
              </T>
              <T variant="caption" tone="ink2" className="flex-[1.4]">
                {t("admin2.servedBy")}
              </T>
              <T variant="caption" tone="ink2" className="w-44">
                {t("admin2.lat")} / {t("admin2.lng")}
              </T>
              <View className="w-[96px]" />
            </View>
          )}
          <FlatList
            data={filtered}
            keyExtractor={(s) => s._id}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={p.ink} />}
            ListEmptyComponent={
              <AdminEmptyState
                icon="map-marker-multiple-outline"
                title={search ? t("admin.noResults") : t("admin2.noStops")}
                actionLabel={search ? undefined : t("admin2.newStop")}
                onAction={search ? undefined : openNew}
              />
            }
            renderItem={({ item: s, index }) => (
              <View
                className={`px-4 py-3 gap-4 ${index ? `border-t ${cls.rule}` : ""} ${isWide ? "flex-row items-center" : ""}`}
              >
                <View className={isWide ? "flex-[2] gap-0.5" : "gap-0.5"}>
                  <T variant="bodyStrong" numberOfLines={1}>
                    {s.name.fr}
                  </T>
                  <T variant="caption" tone="ink3" numberOfLines={1}>
                    {s.name.ar}
                    {s.city ? ` · ${s.city}` : ""}
                  </T>
                </View>
                <View className={`${isWide ? "flex-[1.4]" : ""} flex-row flex-wrap gap-1`}>
                  {s.lines.length ? (
                    s.lines.map((l) => <LineBadge key={l._id} number={l.number} type={l.type} size="sm" />)
                  ) : (
                    <T variant="caption" tone="ink3">
                      {t("admin2.notServed")}
                    </T>
                  )}
                </View>
                {isWide ? (
                  <T variant="caption" tone="ink2" className="w-44 font-mono" style={{ fontVariant: ["tabular-nums"] }}>
                    {s.location.coordinates[1].toFixed(5)}, {s.location.coordinates[0].toFixed(5)}
                  </T>
                ) : null}
                <View className={`flex-row gap-1 ${isWide ? "w-[96px] justify-end" : "absolute top-2 end-2"}`}>
                  <IconButton icon="pencil-outline" label={t("admin2.edit")} size={44} onPress={() => openEdit(s)} />
                  <IconButton icon="trash-can-outline" label={t("admin.delete")} size={44} color="#D23A1E" onPress={() => handleDelete(s)} />
                </View>
              </View>
            )}
          />
        </Panel>
      )}
    </View>
  );
}
