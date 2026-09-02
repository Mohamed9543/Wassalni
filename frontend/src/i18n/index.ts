import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import * as Localization from "expo-localization";

import ar from "./locales/ar.json";
import tn from "./locales/tn.json";
import fr from "./locales/fr.json";
import en from "./locales/en.json";

export const RTL_LANGUAGES = ["ar", "tn"];
export const SUPPORTED_LANGUAGES = ["ar", "tn", "fr", "en"] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

const deviceLocale = Localization.getLocales()[0]?.languageCode ?? "fr";
const initialLanguage: SupportedLanguage = (SUPPORTED_LANGUAGES as readonly string[]).includes(
  deviceLocale
)
  ? (deviceLocale as SupportedLanguage)
  : "fr";

i18n.use(initReactI18next).init({
  resources: {
    ar: { translation: ar },
    tn: { translation: tn },
    fr: { translation: fr },
    en: { translation: en },
  },
  lng: initialLanguage,
  fallbackLng: "fr",
  interpolation: { escapeValue: false },
});

export default i18n;
