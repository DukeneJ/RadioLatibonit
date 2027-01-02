import { en } from "@/content/en";
import { fr } from "@/content/fr";
import { ht } from "@/content/ht";

export const locales = ["fr", "ht", "en"] as const;
export type Locale = (typeof locales)[number];
export type Dictionary = typeof fr;

export const dictionaries: Record<Locale, Dictionary> = { fr, ht, en };
export const htmlLang: Record<Locale, string> = { fr: "fr-HT", ht: "ht", en: "en" };
/** Nom de chaque langue écrit dans cette langue : celui qui la cherche le reconnaît. */
export const languageNames: Record<Locale, string> = { fr: "Français", ht: "Kreyòl", en: "English" };
/** Étiquette courte du sélecteur, lisible dans les trois langues. */
export const languageCodes: Record<Locale, string> = { fr: "FR", ht: "HT", en: "EN" };
/** Code Open Graph : la langue, puis le pays où on l'écoute le plus. */
export const ogLocale: Record<Locale, string> = { fr: "fr_HT", ht: "ht_HT", en: "en_US" };

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

/** Retrouve la langue d'un chemin, le français par défaut. */
export function localeOf(path: string): Locale {
  const first = path.split("/")[1] ?? "";
  return isLocale(first) ? first : "fr";
}

export const routes = ["direct", "programmes", "equipe", "a-propos", "publicite", "contact"] as const;
export type Route = (typeof routes)[number];
