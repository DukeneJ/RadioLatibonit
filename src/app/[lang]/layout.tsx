import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import "../globals.css";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { PlayerBar } from "@/components/PlayerBar";
import { station } from "@/content/station";
import { dictionaries, htmlLang, isLocale, locales } from "@/lib/i18n";

export const metadata: Metadata = {
  metadataBase: new URL(station.url),
  title: { default: "Radio Latibonit 91.1 FM", template: "%s | Radio Latibonit 91.1 FM" },
  applicationName: station.name,
};
export const viewport: Viewport = { themeColor: "#1f7a35", viewportFit: "cover" };
export const generateStaticParams = () => locales.map((lang) => ({ lang }));

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "RadioStation",
  name: "Radio Latibonit 91.1 FM",
  alternateName: station.slogan,
  url: station.url,
  logo: `${station.url}/icon-512.png`,
  email: station.email,
  telephone: station.phones[0].label,
  foundingDate: "2015-08",
  address: { "@type": "PostalAddress", streetAddress: station.address.street, addressLocality: "Saint-Marc", postalCode: station.address.postalCode, addressCountry: "HT" },
  sameAs: [station.facebook, station.youtube],
};

export default async function Layout({ children, params }: { children: ReactNode; params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = dictionaries[lang];
  const streamOrigin = new URL(station.stream).origin;
  return (
    <html lang={htmlLang[lang]}>
      <head>
        {/* Le serveur du flux est au Royaume-Uni : ouvrir la connexion au
            chargement épargne à l'auditeur une demi-seconde après son clic. */}
        <link rel="preconnect" href={streamOrigin} />
        <link rel="dns-prefetch" href={streamOrigin} />
      </head>
      <body className="flex min-h-dvh flex-col">
        <a href="#contenu" className="sr-only z-60 bg-white p-4 font-bold focus:not-sr-only focus:fixed">{t.nav.skip}</a>
        <Header lang={lang} t={t.nav} />
        <main id="contenu" className="flex-1">{children}</main>
        <Footer lang={lang} t={t.contact} />
        <PlayerBar t={t.player} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </body>
    </html>
  );
}
