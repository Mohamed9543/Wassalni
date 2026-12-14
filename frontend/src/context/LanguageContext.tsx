import React, { createContext, useContext, useEffect, useState } from "react";
import { I18nManager, Platform } from "react-native";
import * as Updates from "expo-updates";
import AsyncStorage from "@react-native-async-storage/async-storage";
import i18n, { RTL_LANGUAGES, SUPPORTED_LANGUAGES, SupportedLanguage } from "@/i18n";

const LANGUAGE_KEY = "wassalni:language";

type LanguageContextValue = {
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => Promise<void>;
};

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<SupportedLanguage>(i18n.language as SupportedLanguage);

  // Restore the rider's saved language; the device locale is only the first-run default.
  useEffect(() => {
    AsyncStorage.getItem(LANGUAGE_KEY)
      .then((saved) => {
        if (saved && (SUPPORTED_LANGUAGES as readonly string[]).includes(saved) && saved !== i18n.language) {
          i18n.changeLanguage(saved);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const onChange = (lng: string) => setLanguageState(lng as SupportedLanguage);
    i18n.on("languageChanged", onChange);
    return () => {
      i18n.off("languageChanged", onChange);
    };
  }, []);

  // On web, direction comes from the document: logical styles (start/end,
  // ms-/me-) and row layouts then mirror for Arabic and Darija.
  useEffect(() => {
    if (Platform.OS !== "web" || typeof document === "undefined") return;
    const rtl = RTL_LANGUAGES.includes(language);
    document.documentElement.dir = rtl ? "rtl" : "ltr";
    document.documentElement.lang = language === "tn" ? "ar-TN" : language;
  }, [language]);

  async function setLanguage(lang: SupportedLanguage) {
    const shouldBeRTL = RTL_LANGUAGES.includes(lang);
    await i18n.changeLanguage(lang);
    AsyncStorage.setItem(LANGUAGE_KEY, lang).catch(() => {});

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
