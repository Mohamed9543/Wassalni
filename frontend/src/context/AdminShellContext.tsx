import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useWindowDimensions } from "react-native";
import { fetchAdminStats, AdminStats } from "@/services/api";

// Breakpoint above which the admin shell shows a fixed sidebar instead of a
// hamburger + drawer. Matches typical tablet/desktop widths.
const WIDE_BREAKPOINT = 860;

type AdminShellContextValue = {
  isWide: boolean;
  drawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  stats: AdminStats | null;
  statsLoading: boolean;
  statsError: string | null;
  refreshStats: () => Promise<void>;
};

const AdminShellContext = createContext<AdminShellContextValue | undefined>(undefined);

// Shared state for the whole /admin section: responsive layout mode, the
// mobile drawer's open state, and a single fetch of dashboard stats reused
// by both the sidebar (pending-reports badge) and the dashboard cards -
// avoids every page re-fetching the same numbers.
export function AdminShellProvider({ children }: { children: React.ReactNode }) {
  const { width } = useWindowDimensions();
  const isWide = width >= WIDE_BREAKPOINT;
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState<string | null>(null);

  const refreshStats = useCallback(async () => {
    setStatsError(null);
    try {
      const data = await fetchAdminStats();
      setStats(data);
    } catch {
      setStatsError("error");
    }
  }, []);

  useEffect(() => {
    setStatsLoading(true);
    refreshStats().finally(() => setStatsLoading(false));
  }, [refreshStats]);

  useEffect(() => {
    if (isWide) setDrawerOpen(false);
  }, [isWide]);

  return (
    <AdminShellContext.Provider
      value={{
        isWide,
        drawerOpen,
        openDrawer: () => setDrawerOpen(true),
        closeDrawer: () => setDrawerOpen(false),
        stats,
        statsLoading,
        statsError,
        refreshStats,
      }}
    >
      {children}
    </AdminShellContext.Provider>
  );
}

export function useAdminShell() {
  const ctx = useContext(AdminShellContext);
  if (!ctx) throw new Error("useAdminShell must be used within an AdminShellProvider");
  return ctx;
}
