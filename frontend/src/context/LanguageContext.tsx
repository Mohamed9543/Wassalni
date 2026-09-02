import React, { createContext, useContext, useEffect, useState } from "react";
import { I18nManager } from "react-native";
import * as Updates from "expo-updates";
import i18n, { RTL_LANGUAGES, SupportedLanguage } from "@/i18n";

type LanguageContextValue = {
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => Promise<void>;
};

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<SupportedLanguage>(i18n.language as SupportedLanguage);

  useEffect(() => {
    i18n.on("languageChanged", (lng) => setLanguageState(lng as SupportedLanguage));
  }, []);

  async function setLanguage(lang: SupportedLanguage) {
    const shouldBeRTL = RTL_LANGUAGES.includes(lang);
    await i18n.changeLanguage(lang);

    if (shouldBeRTL !== I18nManager.isRTL) {
      I18nManager.allowRTL(shouldBeRTL);
      I18nManager.forceRTL(shouldBeRTL);
      // A native reload is required for RTL layout changes to take effect.
      try {
        await Updates.reloadAsync();
      } catch {
        // reloadAsync is unavailable in Expo Go / dev mode; manual reload needed.
      }
    }
  }

  return (
    <LanguageContext.Provider value={{ language, setLanguage }}>{children}</LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used within a LanguageProvider");
  return ctx;
}
