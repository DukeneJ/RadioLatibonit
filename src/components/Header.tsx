"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { locales, routes, type Dictionary, type Locale } from "@/lib/i18n";
import { Photo } from "./Photo";

/** Étiquette courte de chaque langue, lisible dans les deux. */
const short: Record<Locale, string> = { fr: "FR", ht: "HT" };

export function Header({ lang, t }: { lang: Locale; t: Dictionary["nav"] }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const other: Locale = lang === "fr" ? "ht" : "fr";
  const switchHref = pathname.replace(/^\/(fr|ht)(?=\/|$)/, `/${other}`);

  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);

  // Le menu se referme dès qu'on arrive sur une autre page.
  useEffect(() => setOpen(false), [pathname]);

  const links = routes.map((route) => {
    const href = `/${lang}/${route}`;
    const current = pathname === href;
    return (
      <Link
        key={route} href={href} aria-current={current ? "page" : undefined} onClick={() => setOpen(false)}
        className={`block border-b-4 py-2.5 text-lg font-semibold whitespace-nowrap transition-colors lg:py-1 lg:text-base ${current ? "border-maize" : "border-transparent hover:border-navy/25"}`}
      >
        {t[route]}
      </Link>
    );
  });

  return (
    <header className="sticky top-0 z-50 border-b border-navy/15 bg-white">
      <div className="wrap flex h-16 items-center justify-between gap-3 lg:h-20 short:h-14">
        <Link href={`/${lang}`} onClick={() => setOpen(false)} aria-label={`Radio Latibonit 91.1 FM, ${t.home}`} className="shrink-0">
          <Photo
            src="/images/wordmark.webp" alt="" eager
            className="h-9 w-auto sm:h-10 lg:h-12 short:h-8"
            fallback={<span className="sign text-xl whitespace-nowrap text-navy lg:text-2xl">Radio Latibonit</span>}
          />
        </Link>

        <nav aria-label={t.menu} className="hidden gap-7 lg:flex">{links}</nav>

        <div className="flex items-center gap-1.5">
          {/* Les deux langues côte à côte : on voit celle qu'on lit et celle qu'on peut choisir. */}
          <div role="group" aria-label={t.language} className="flex min-h-11 items-center gap-0.5 rounded-full bg-navy/5 p-1 ring-1 ring-navy/15">
            {locales.map((code) =>
              code === lang ? (
                <span key={code} aria-current="true" className="rounded-full bg-navy px-3 py-1.5 text-sm font-bold text-white">
                  {short[code]}
                </span>
              ) : (
                <Link
                  key={code} href={switchHref} hrefLang={code} lang={code} scroll={false} onClick={() => setOpen(false)}
                  aria-label={t.switchTo}
                  className="rounded-full px-3 py-1.5 text-sm font-bold text-navy/65 transition-colors hover:bg-white hover:text-navy"
                >
                  {short[code]}
                </Link>
              ),
            )}
          </div>

          <button
            type="button" aria-expanded={open} aria-controls="menu" aria-label={open ? t.close : t.menu}
            onClick={() => setOpen(!open)}
            className="grid size-11 shrink-0 place-items-center rounded-lg text-navy transition-colors hover:bg-navy/8 lg:hidden"
          >
            <span aria-hidden className="relative block h-4 w-6">
              <span className={`absolute left-0 block h-0.5 w-6 rounded-full bg-current motion-safe:transition-all motion-safe:duration-200 ${open ? "top-1.75 rotate-45" : "top-0"}`} />
              <span className={`absolute top-1.75 left-0 block h-0.5 w-6 rounded-full bg-current motion-safe:transition-opacity ${open ? "opacity-0" : "opacity-100"}`} />
              <span className={`absolute left-0 block h-0.5 w-6 rounded-full bg-current motion-safe:transition-all motion-safe:duration-200 ${open ? "top-1.75 -rotate-45" : "top-3.5"}`} />
            </span>
          </button>
        </div>
      </div>

      <div hidden={!open} className="lg:hidden">
        <div aria-hidden onClick={() => setOpen(false)} className="fixed inset-0 top-16 bg-navy/45 short:top-14" />
        <nav id="menu" aria-label={t.menu} className="absolute inset-x-0 top-full border-b border-navy/15 bg-white shadow-lg">
          <div className="wrap grid max-h-[calc(100dvh-8.5rem)] gap-x-8 overflow-y-auto py-3 sm:grid-cols-2">{links}</div>
        </nav>
      </div>
    </header>
  );
}
