import type { Locale } from "@/lib/i18n";

export type Programme = {
  title: string;
  host?: string;
  description?: Partial<Record<Locale, string>>;
  /** 0 = dimanche, 1 = lundi … 6 = samedi */
  days: number[];
  /** Heure d'Haïti, format 24 h : "06:00". Une émission peut finir après minuit. */
  start: string;
  end: string;
};

// La grille officielle se met ici. Exemple :
// { title: "Nom de l'émission", host: "Nom de l'animateur", days: [1, 2, 3, 4, 5], start: "06:00", end: "09:00" },
export const programmes: Programme[] = [];
