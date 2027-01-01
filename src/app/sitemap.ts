import type { MetadataRoute } from "next";
import { station } from "@/content/station";
import { locales, routes } from "@/lib/i18n";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", ...routes].flatMap((route) =>
    locales.map((lang) => ({
      url: `${station.url}/${lang}${route && `/${route}`}`,
      alternates: { languages: Object.fromEntries(locales.map((l) => [l, `${station.url}/${l}${route && `/${route}`}`])) },
    })),
  );
}
