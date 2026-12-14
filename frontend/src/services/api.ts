import axios from "axios";
import Constants from "expo-constants";
import { getToken, clearToken } from "./authStorage";

const apiUrl = (Constants.expoConfig?.extra?.apiUrl as string) ?? "http://localhost:5000/api";

export const api = axios.create({ baseURL: apiUrl, timeout: 10000 });

api.interceptors.request.use(async (config) => {
  const token = await getToken();
  if (token) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// A 401 means the stored token is invalid/expired: drop it so the app falls
// back to signed-out state on the next auth check, instead of silently
// retrying with a dead token on every subsequent request.
let onUnauthorized: (() => void) | null = null;
export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler;
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error?.response?.status === 401) {
      await clearToken();
      onUnauthorized?.();
    }
    return Promise.reject(error);
  }
);

export type LineType = "bus" | "metro" | "train";
export type TrafficStatus = "fluide" | "modere" | "perturbe";
export type OccupancyLevel = "empty" | "low" | "medium" | "high" | "full";

export type LocalizedText = { fr: string; ar: string; tn?: string; en?: string };

export type Line = {
  _id: string;
  number: string;
  type: LineType;
  name: LocalizedText;
  color: string;
  active: boolean;
  path?: { type: "LineString"; coordinates: [number, number][] };
  trafficStatus?: TrafficStatus;
};

export type Stop = {
  _id: string;
  name: LocalizedText;
  location: { type: "Point"; coordinates: [number, number] };
  city?: string;
};

export type StopWithPassages = Stop & {
  distanceKm: number;
  nextPassages: { line: Line; etaMinutes: number; vehicleCode: string }[];
};

export type Vehicle = {
  _id: string;
  code: string;
  line: Line | string;
  location: { type: "Point"; coordinates: [number, number] };
  heading: number;
  speedKmh: number;
  status: "in_service" | "delayed" | "out_of_service";
  occupancy?: OccupancyLevel;
  distanceKm?: number;
  etaMinutes?: number;
  lastUpdated?: string;
};

export type ReportStatus = "pending" | "reviewed" | "resolved";

export type Report = {
  _id: string;
  line?: Line | string;
  vehicle?: string;
  type: string;
  description?: string;
  status: ReportStatus;
  createdAt: string;
};

export type DirectionsLeg = {
  line: Line;
  boardStop: Stop;
  alightStop: Stop;
  stopCount: number;
};

export type DirectionsResult =
  | { type: "direct" | "transfer"; legs: DirectionsLeg[] }
  | { type: "unavailable"; reason: "no_nearby_stop" | "same_stop" | "no_route_found" };

export type PricingEntry = {
  _id: string;
  network: LineType;
  label: LocalizedText;
  priceMillimes: number;
  verified: boolean;
};

export async function fetchNearbyVehicles(params: {
  lng: number;
  lat: number;
  radius?: number;
  type?: LineType;
}) {
  const { data } = await api.get<Vehicle[]>("/vehicles/nearby", { params });
  return data;
}

export async function fetchVehicle(vehicleId: string) {
  const { data } = await api.get<Vehicle & { line: Line }>(`/vehicles/${vehicleId}`);
  return data;
}

export async function fetchLines(params?: { type?: LineType; q?: string }) {
  const { data } = await api.get<Line[]>("/lines", { params });
  return data;
}

export async function fetchLineDetail(lineId: string) {
  const { data } = await api.get<Line & { stops: Stop[] }>(`/lines/${lineId}`);
  return data;
}

export async function fetchLineVehiclesWithEta(lineId: string, coords?: { lng: number; lat: number }) {
  const { data } = await api.get<{ line: Line; vehicles: Vehicle[] }>(`/lines/${lineId}/vehicles`, {
    params: coords,
  });
  return data;
}

export async function fetchNearbyStops(params: { lng: number; lat: number; radius?: number }) {
  const { data } = await api.get<StopWithPassages[]>("/stops/nearby", { params });
  return data;
}

export async function fetchDirections(params: {
  fromLng: number;
  fromLat: number;
  toLng: number;
  toLat: number;
}) {
  const { data } = await api.get<DirectionsResult>("/directions", { params });
  return data;
}

export async function fetchPricing() {
  const { data } = await api.get<PricingEntry[]>("/pricing");
  return data;
}

export async function fetchReportsByIds(ids: string[]) {
  if (ids.length === 0) return [];
  const { data } = await api.get<Report[]>("/reports", { params: { ids: ids.join(",") } });
  return data;
}

export async function fetchAdminReports(params?: { status?: ReportStatus; line?: string }) {
  const { data } = await api.get<Report[]>("/reports", { params });
  return data;
}

export async function submitReport(payload: {
  line?: string;
  vehicle?: string;
  type: string;
  description?: string;
  lng?: number;
  lat?: number;
}) {
  const { data } = await api.post<Report>("/reports", payload);
  return data;
}

export type SupportedLanguageCode = "ar" | "tn" | "fr" | "en";

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  preferredLanguage: SupportedLanguageCode;
  role: "user" | "admin";
  hasPassword: boolean;
  favoriteLines: string[];
  favoriteStops: string[];
  favoriteTrips: FavoriteTripRecord[];
};

export type FavoriteTripRecord = {
  _id?: string;
  fromStopId?: string;
  fromLabel?: string;
  toStopId?: string;
  toLabel?: string;
};

export type ServerFavorites = {
  favoriteLines: Line[];
  favoriteStops: Stop[];
  favoriteTrips: FavoriteTripRecord[];
};

export async function registerAccount(payload: { name: string; email: string; password: string }) {
  const { data } = await api.post<{ token: string; user: AuthUser }>("/auth/register", payload);
  return data;
}

export async function loginAccount(payload: { email: string; password: string }) {
  const { data } = await api.post<{ token: string; user: AuthUser }>("/auth/login", payload);
  return data;
}

export async function googleAuth(idToken: string) {
  const { data } = await api.post<{ token: string; user: AuthUser }>("/auth/google", { idToken });
  return data;
}

export async function fetchMe() {
  const { data } = await api.get<AuthUser>("/auth/me");
  return data;
}

export async function updateMe(payload: { name?: string; preferredLanguage?: SupportedLanguageCode }) {
  const { data } = await api.patch<AuthUser>("/auth/me", payload);
  return data;
}

export async function fetchServerFavorites() {
  const { data } = await api.get<ServerFavorites>("/auth/me/favorites");
  return data;
}

export async function mergeServerFavorites(payload: {
  favoriteLines?: string[];
  favoriteStops?: string[];
  favoriteTrips?: FavoriteTripRecord[];
}) {
  const { data } = await api.post<ServerFavorites>("/auth/me/favorites/merge", payload);
  return data;
}

export type AssistantAnswer = { answer: string; network: string[] };

export async function askAssistant(question: string) {
  const { data } = await api.post<AssistantAnswer>("/assistant/ask", { question });
  return data;
}

// ---------- Admin ----------

export type AdminStats = {
  totals: { users: number; lines: number; stops: number; vehicles: number; activeVehicles: number };
  reports: {
    total: number;
    last24h: number;
    last7d: number;
    byStatus: Record<string, number>;
    byType: Record<string, number>;
    byLine: { line: Line | null; count: number }[];
  };
};

export type AdminUser = {
  _id: string;
  name: string;
  email: string;
  role: "user" | "admin";
  preferredLanguage: SupportedLanguageCode;
  createdAt: string;
};

export async function fetchAdminStats() {
  const { data } = await api.get<AdminStats>("/admin/stats");
  return data;
}

export type AuditLogEntry = {
  _id: string;
  admin: { _id: string; name: string; email: string } | null;
  action: string;
  entityType: "line" | "stop" | "vehicle" | "user" | "report";
  entityId?: string;
  summary: string;
  createdAt: string;
};

export async function fetchAdminAuditLogs(limit = 50) {
  const { data } = await api.get<AuditLogEntry[]>("/admin/audit-logs", { params: { limit } });
  return data;
}

export async function fetchAdminUsers() {
  const { data } = await api.get<AdminUser[]>("/admin/users");
  return data;
}

export async function updateAdminUserRole(id: string, role: "user" | "admin") {
  const { data } = await api.patch<AdminUser>(`/admin/users/${id}/role`, { role });
  return data;
}

export async function deleteAdminUser(id: string) {
  await api.delete(`/admin/users/${id}`);
}

export async function createAdminLine(payload: {
  number: string;
  type: LineType;
  name: LocalizedText;
  color?: string;
}) {
  const { data } = await api.post<Line>("/admin/lines", payload);
  return data;
}

export async function updateAdminLine(id: string, payload: Partial<{ number: string; active: boolean; color: string }>) {
  const { data } = await api.put<Line>(`/admin/lines/${id}`, payload);
  return data;
}

export async function deleteAdminLine(id: string) {
  await api.delete(`/admin/lines/${id}`);
}

export async function fetchAdminVehicles() {
  const { data } = await api.get<Vehicle[]>("/admin/vehicles");
  return data;
}

export async function createAdminVehicle(payload: { code: string; line: string; lng: number; lat: number }) {
  const { data } = await api.post<Vehicle>("/admin/vehicles", payload);
  return data;
}

export async function updateAdminVehicle(
  id: string,
  payload: Partial<{ code: string; line: string; status: Vehicle["status"]; occupancy: OccupancyLevel }>
) {
  const { data } = await api.put<Vehicle>(`/admin/vehicles/${id}`, payload);
  return data;
}

export async function deleteAdminVehicle(id: string) {
  await api.delete(`/admin/vehicles/${id}`);
}

export async function updateAdminReportStatus(id: string, status: ReportStatus) {
  const { data } = await api.patch<Report>(`/admin/reports/${id}/status`, { status });
  return data;
}

// ---------- Stop search (Explore, Departures, journey planner) ----------

export type StopLineRef = Pick<Line, "_id" | "number" | "type" | "name" | "color">;
export type StopSearchResult = Stop & { city?: string; lines: StopLineRef[] };

export async function searchStops(q: string) {
  const { data } = await api.get<StopSearchResult[]>("/stops/search", { params: { q } });
  return data;
}

// ---------- Admin: lines (incl. inactive) and stops ----------

export async function fetchAdminLines() {
  const { data } = await api.get<Line[]>("/admin/lines");
  return data;
}

export type AdminStop = Stop & { city?: string; lines: { _id: string; number: string; type: LineType }[] };

export async function fetchAdminStops() {
  const { data } = await api.get<AdminStop[]>("/admin/stops");
  return data;
}

export async function createAdminStop(payload: { name: LocalizedText; lng: number; lat: number; city?: string }) {
  const { data } = await api.post<Stop>("/admin/stops", payload);
  return data;
}

export async function deleteAdminStop(id: string) {
  await api.delete(`/admin/stops/${id}`);
}

export async function updateAdminStop(
  id: string,
  payload: Partial<{ name: LocalizedText; lng: number; lat: number; city: string }>,
) {
  const { data } = await api.put<Stop>(`/admin/stops/${id}`, payload);
  return data;
}
