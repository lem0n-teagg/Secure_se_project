// src/lib/i18n.ts

import {
  register,
  init,
  getLocaleFromNavigator,
  waitLocale,
  locale as localeStore
} from "svelte-i18n";

// A single source of truth for supported languages
export const SUPPORTED_LANGUAGES = [
  { code: "en", label: "English" },
  { code: "zh", label: "中文" }
] as const;

export type LanguageCode = (typeof SUPPORTED_LANGUAGES)[number]["code"];

export const DEFAULT_LANGUAGE: LanguageCode = "en";

const STORAGE_KEY = "app.language";

function detectInitialLocale(): LanguageCode {
  // 1. Check persisted user preference
  if (typeof window !== "undefined" && "localStorage" in window) {
    const stored = window.localStorage.getItem(STORAGE_KEY) as LanguageCode | null;
    if (stored && SUPPORTED_LANGUAGES.some((l) => l.code === stored)) {
      return stored;
    }
  }

  // 2. Fallback to browser language
  const navigatorLocale = getLocaleFromNavigator();
  if (typeof navigatorLocale === "string") {
    // e.g. "en-US" -> "en"
    const normalized = navigatorLocale.split("-")[0];
    const match = SUPPORTED_LANGUAGES.find((l) => l.code === normalized);
    if (match) {
      return match.code;
    }
  }

  // 3. Final fallback
  return DEFAULT_LANGUAGE;
}

async function i18nSetup() {
  // Register locale JSON loaders
  register("en", () => import("../locales/en.json"));
  register("zh", () => import("../locales/zh.json"));

  const initialLocale = detectInitialLocale();

  // Initialize svelte-i18n
  init({
    fallbackLocale: DEFAULT_LANGUAGE,
    initialLocale
  });

  // Wait until translations are ready (for async loading)
  await waitLocale();
}

// Promise that can be awaited by the root of the app if needed
export const i18nReady = i18nSetup();

// Expose the locale store so Svelte components can reactively track current language
export const locale = localeStore;

// Helper for switching languages from UI components (e.g. dropdown menu)
export function setLanguage(lang: LanguageCode) {
  if (!SUPPORTED_LANGUAGES.some((l) => l.code === lang)) {
    return;
  }

  localeStore.set(lang);

  if (typeof window !== "undefined" && "localStorage" in window) {
    window.localStorage.setItem(STORAGE_KEY, lang);
  }
}