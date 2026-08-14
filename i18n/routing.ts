import { defineRouting } from "next-intl/routing";

export const locales = ["en", "ar", "fa", "hi", "ru", "de"] as const;
export type Locale = (typeof locales)[number];

export const rtlLocales: readonly Locale[] = ["ar", "fa"];

export const localeNames: Record<Locale, string> = {
  en: "English",
  ar: "العربية",
  fa: "فارسی",
  hi: "हिन्दी",
  ru: "Русский",
  de: "Deutsch",
};

export function isRtl(locale: string): boolean {
  return (rtlLocales as readonly string[]).includes(locale);
}

export const routing = defineRouting({
  locales,
  defaultLocale: "en",
  localePrefix: "always",
});
