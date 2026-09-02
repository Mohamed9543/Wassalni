import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { rem } from "nativewind";

const STORAGE_KEY = "wassalni:fontScale";

export type FontScaleLevel = "normal" | "large" | "xlarge";

const SCALE_VALUES: Record<FontScaleLevel, number> = {
  normal: 1,
  large: 1.15,
  xlarge: 1.3,
};

type FontScaleContextValue = {
  level: FontScaleLevel;
  scale: number;
  setLevel: (level: FontScaleLevel) => void;
};

const FontScaleContext = createContext<FontScaleContextValue | undefined>(undefined);

export function FontScaleProvider({ children }: { children: React.ReactNode }) {
  const [level, setLevelState] = useState<FontScaleLevel>("normal");
  // NativeWind's `rem` unit is what every `rem`-based Tailwind class (text-sm,
  // text-base, arbitrary `text-[Nrem]`, etc.) resolves against at runtime.
  // Scaling it globally is the only way to affect text size app-wide without
  // rewriting every screen - captured once so "normal" always means "however
  // this platform normally renders", not a hardcoded px value.
  const baseRem = useRef(rem.get()).current;

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((stored) => {
      if (stored === "normal" || stored === "large" || stored === "xlarge") {
        setLevelState(stored);
        rem.set(baseRem * SCALE_VALUES[stored]);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function setLevel(next: FontScaleLevel) {
    setLevelState(next);
    rem.set(baseRem * SCALE_VALUES[next]);
    AsyncStorage.setItem(STORAGE_KEY, next);
  }

  return (
    <FontScaleContext.Provider value={{ level, scale: SCALE_VALUES[level], setLevel }}>
      {children}
    </FontScaleContext.Provider>
  );
}

export function useFontScale() {
  const ctx = useContext(FontScaleContext);
  if (!ctx) throw new Error("useFontScale must be used within a FontScaleProvider");
  return ctx;
}
