import { fr } from "@/content/fr";
import { ht } from "@/content/ht";

export const locales = ["fr", "ht"] as const;
export type Locale = (typeof locales)[number];
export type Dictionary = typeof fr;

export const dictionaries: Record<Locale, Dictionary> = { fr, ht };
export const htmlLang: Record<Locale, string> = { fr: "fr-HT", ht: "ht" };

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

export const routes = ["direct", "programmes", "equipe", "a-propos", "publicite", "contact"] as const;
export type Route = (typeof routes)[number];
