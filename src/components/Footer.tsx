"use client";

import { usePathname } from "next/navigation";
import { station } from "@/content/station";
import type { Dictionary, Locale } from "@/lib/i18n";

export function Footer({ lang, t }: { lang: Locale; t: Dictionary["contact"] }) {
  const pathname = usePathname();
  // La page Contact porte déjà l'adresse, les numéros, les emails et les
  // réseaux, en plus grand et mieux rangés. Les répéter juste en dessous
  // n'apprend rien à personne et alourdit la page.
  const bare = /^\/[^/]+\/contact\/?$/.test(pathname);

  const identity = (
    <div>
      <p className="text-lg font-bold">{station.name} 91.1 FM</p>
      <p>{station.slogan}</p>
    </div>
  );

  if (bare) {
    return (
      <footer className="border-t border-navy/15 bg-white">
        <div className="wrap py-8 sm:py-10">{identity}</div>
      </footer>
    );
  }

  const link = "tap font-semibold underline underline-offset-4 hover:decoration-2";
  return (
    <footer className="border-t border-navy/15 bg-white">
      <div className="wrap grid gap-x-8 gap-y-6 py-10 sm:grid-cols-2 sm:py-12 lg:grid-cols-4">
        {identity}
        <address className="not-italic">
          {station.address.street}<br />{station.address.city}, {station.address.country[lang]}<br />{station.address.postalCode}
        </address>
        <ul>
          {station.phones.map((p) => <li key={p.href}><a className={link} href={p.href}>{p.label}</a></li>)}
          {[station.email, station.emailAlt].map((a) => <li key={a}><a className={link} href={`mailto:${a}`}>{a}</a></li>)}
        </ul>
        <div>
          <p className="font-bold">{t.follow}</p>
          <ul className="flex gap-x-6 lg:block">
            <li><a className={link} href={station.facebook} target="_blank" rel="noreferrer">Facebook</a></li>
            <li><a className={link} href={station.youtube} target="_blank" rel="noreferrer">YouTube</a></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
