import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { dictionaries, isLocale, locales, ogLocale, type Locale, type Route } from "@/lib/i18n";

export type PageProps = { params: Promise<{ lang: string }> };

export async function getPage({ params }: PageProps) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return { lang: lang as Locale, t: dictionaries[lang] };
}

export function pageMetadata(lang: Locale, route: Route | "", title: string, description: string): Metadata {
  const path = (l: Locale) => `/${l}${route ? `/${route}` : ""}`;
  return {
    title: route ? title : { absolute: title },
    description,
    alternates: {
      canonical: path(lang),
      languages: { ...Object.fromEntries(locales.map((l) => [l, path(l)])), "x-default": path("fr") },
    },
    openGraph: {
      title, description, url: path(lang), siteName: "Radio Latibonit", type: "website",
      locale: ogLocale[lang], images: [{ url: "/og.png", width: 1200, height: 630 }],
    },
    twitter: { card: "summary_large_image" },
  };
}
