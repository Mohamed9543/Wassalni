import React, { createContext, useContext, useEffect, useState } from "react";
import { colorScheme, useColorScheme } from "nativewind";
import AsyncStorage from "@react-native-async-storage/async-storage";

const STORAGE_KEY = "wassalni:themePreference";

export type ThemePreference = "light" | "dark" | "system";

type ThemeContextValue = {
  preference: ThemePreference;
  activeScheme: "light" | "dark";
  setPreference: (pref: ThemePreference) => void;
};

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const { colorScheme: active } = useColorScheme();
  const [preference, setPreferenceState] = useState<ThemePreference>("system");

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((stored) => {
      if (stored === "light" || stored === "dark" || stored === "system") {
        setPreferenceState(stored);
        colorScheme.set(stored);
      }
    });
  }, []);

  function setPreference(pref: ThemePreference) {
    setPreferenceState(pref);
    colorScheme.set(pref);
    AsyncStorage.setItem(STORAGE_KEY, pref);
  }

  return (
    <ThemeContext.Provider value={{ preference, activeScheme: active === "dark" ? "dark" : "light", setPreference }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within a ThemeProvider");
  return ctx;
}
