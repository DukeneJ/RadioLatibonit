"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { languageCodes, languageNames, locales, routes, type Dictionary, type Locale } from "@/lib/i18n";
import { Photo } from "./Photo";

export function Header({ lang, t }: { lang: Locale; t: Dictionary["nav"] }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const langBox = useRef<HTMLDivElement>(null);
  // La même page dans une autre langue : seul le premier segment change.
  const rest = pathname.replace(/^\/[^/]+/, "");

  // Échap ferme ce qui est ouvert, comme partout ailleurs.
  useEffect(() => {
    if (!open && !langOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      setLangOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, langOpen]);

  // Un clic ailleurs referme la liste des langues.
  useEffect(() => {
    if (!langOpen) return;
    const away = (e: PointerEvent) => {
      if (!langBox.current?.contains(e.target as Node)) setLangOpen(false);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [langOpen]);

  // Les menus se referment dès qu'on arrive sur une autre page.
  useEffect(() => {
    setOpen(false);
    setLangOpen(false);
  }, [pathname]);

  const shut = () => {
    setOpen(false);
    setLangOpen(false);
  };

  const links = routes.map((route) => {
    const href = `/${lang}/${route}`;
    const current = pathname === href;
    return (
      <Link
        key={route} href={href} aria-current={current ? "page" : undefined} onClick={shut}
        className={`block border-b-4 py-2.5 text-lg font-semibold whitespace-nowrap transition-colors lg:py-1 lg:text-base ${current ? "border-maize" : "border-transparent hover:border-navy/25"}`}
      >
        {t[route]}
      </Link>
    );
  });

  return (
    <header className="sticky top-0 z-50 border-b border-navy/15 bg-white">
      <div className="wrap flex h-16 items-center justify-between gap-3 lg:h-20 short:h-14">
        <Link href={`/${lang}`} onClick={shut} aria-label={`Radio Latibonit 91.1 FM, ${t.home}`} className="shrink-0">
          <Photo
            src="/images/wordmark.webp" alt="" eager
            className="h-9 w-auto sm:h-10 lg:h-12 short:h-8"
            fallback={<span className="sign text-xl whitespace-nowrap text-navy lg:text-2xl">Radio Latibonit</span>}
          />
        </Link>

        <nav aria-label={t.menu} className="hidden gap-7 lg:flex">{links}</nav>

        <div className="flex items-center gap-1.5">
          {/* La langue lue est sur le bouton ; les autres attendent dans la liste. */}
          <div ref={langBox} className="relative">
            <button
              type="button" aria-expanded={langOpen} aria-controls="langues" aria-label={`${t.language} (${languageNames[lang]})`}
              onClick={() => { setLangOpen(!langOpen); setOpen(false); }}
              className="flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-bold text-navy ring-1 ring-navy/20 transition-colors hover:bg-navy/5"
            >
              <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-4 shrink-0">
                <circle cx="12" cy="12" r="9" />
                <path d="M3 12h18M12 3a15 15 0 0 1 0 18a15 15 0 0 1 0-18" />
              </svg>
              {languageCodes[lang]}
              <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className={`size-3.5 shrink-0 motion-safe:transition-transform ${langOpen ? "rotate-180" : ""}`}>
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>

            <ul
              id="langues" hidden={!langOpen} aria-label={t.language}
              className="absolute right-0 z-10 mt-1 min-w-44 rounded-xl border border-navy/15 bg-white py-1 shadow-xl"
            >
              {locales.map((code) => (
                <li key={code}>
                  {code === lang ? (
                    <span aria-current="true" className="flex items-center justify-between gap-4 px-4 py-2.5 text-base font-bold text-navy">
                      {languageNames[code]}
                      <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className="size-4 text-leaf">
                        <path d="m5 13 4 4L19 7" />
                      </svg>
                    </span>
                  ) : (
                    <Link
                      href={`/${code}${rest}`} hrefLang={code} lang={code} scroll={false} onClick={shut}
                      className="block px-4 py-2.5 text-base font-semibold text-navy/75 transition-colors hover:bg-sky hover:text-navy"
                    >
                      {languageNames[code]}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>

          <button
            type="button" aria-expanded={open} aria-controls="menu" aria-label={open ? t.close : t.menu}
            onClick={() => { setOpen(!open); setLangOpen(false); }}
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
