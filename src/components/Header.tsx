"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { routes, type Dictionary, type Locale } from "@/lib/i18n";
import { Photo } from "./Photo";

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
      <div className="wrap flex h-16 items-center justify-between gap-4 lg:h-20 short:h-14">
        <Link href={`/${lang}`} onClick={() => setOpen(false)} aria-label={`Radio Latibonit 91.1 FM, ${t.home}`} className="shrink-0">
          <Photo src="/images/logo.webp" alt="" className="h-13 w-auto lg:h-16 short:h-11" fallback={<span className="sign text-xl">Radio Latibonit</span>} eager />
        </Link>
        <nav aria-label={t.menu} className="hidden gap-7 lg:flex">{links}</nav>
        <div className="flex items-center gap-2">
          <Link
            href={switchHref} hrefLang={other} lang={other} scroll={false} onClick={() => setOpen(false)}
            className="tap rounded-lg border-2 border-navy px-3 font-bold transition-colors hover:bg-navy hover:text-white"
          >
            {t.switchTo}
          </Link>
          <button
            type="button" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}
            className="min-h-11 rounded-lg bg-navy px-3 font-bold text-white lg:hidden"
          >
            {open ? t.close : t.menu}
          </button>
        </div>
      </div>
      <nav id="menu" aria-label={t.menu} hidden={!open} className="absolute inset-x-0 top-full border-y border-navy/15 bg-white lg:hidden">
        <div className="wrap grid max-h-[calc(100dvh-8.5rem)] gap-x-8 overflow-y-auto py-3 sm:grid-cols-2">{links}</div>
      </nav>
    </header>
  );
}
