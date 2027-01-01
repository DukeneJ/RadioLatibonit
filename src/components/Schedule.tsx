"use client";

import { useEffect, useState } from "react";
import { programmes } from "@/content/programmes";
import { station } from "@/content/station";
import type { Dictionary, Locale } from "@/lib/i18n";
import { forDay, haitiNow, isOnAir } from "@/lib/schedule";

function useHaitiNow() {
  const [now, setNow] = useState<{ day: number; minute: number } | null>(null);
  useEffect(() => {
    const tick = () => setNow(haitiNow());
    tick();
    const id = setInterval(tick, 30_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

/** L'émission en cours, ou null. */
export function useOnAir() {
  const now = useHaitiNow();
  return (now && programmes.find((p) => isOnAir(p, now))) || null;
}

export function OnAir({ label }: { label: string }) {
  const show = useOnAir();
  if (!show) return null;
  return <p className="mt-5 text-lg"><span className="font-bold">{label} :</span> {show.title}{show.host && `, ${show.host}`}</p>;
}

export function Schedule({ lang, t }: { lang: Locale; t: Dictionary["programmes"] }) {
  const now = useHaitiNow();
  const [picked, setPicked] = useState<number | null>(null);
  const day = picked ?? now?.day ?? 1;

  if (programmes.length === 0) {
    return (
      <div className="max-w-2xl">
        <p className="text-xl leading-relaxed">{t.empty}</p>
        <ul className="mt-6 space-y-2">
          {station.phones.map((p) => <li key={p.href}><a href={p.href} className="sign tap text-[clamp(1.5rem,7vw,1.875rem)] text-leaf underline decoration-2 underline-offset-8">{p.label}</a></li>)}
        </ul>
      </div>
    );
  }

  const list = forDay(programmes, day);
  return (
    <div>
      <div role="group" aria-label={t.title} className="-mx-1 flex flex-wrap gap-2 p-1">
        {[1, 2, 3, 4, 5, 6, 0].map((d) => (
          <button
            key={d} type="button" aria-pressed={d === day} onClick={() => setPicked(d)}
            className={`min-h-11 rounded-lg px-3 font-bold sm:px-4 ${d === day ? "bg-navy text-white" : "bg-sky hover:bg-maize"}`}
          >
            {t.days[d]}
          </button>
        ))}
      </div>
      <p className="mt-4">{t.time}</p>
      {list.length === 0 ? <p className="mt-6 text-xl">{t.none}</p> : (
        <ol className="mt-4 border-t-2 border-navy">
          {list.map((p) => {
            const live = now !== null && day === now.day && isOnAir(p, now);
            return (
              <li key={p.start + p.title} className={`grid gap-x-8 gap-y-1 border-b border-navy/20 py-6 sm:grid-cols-[12rem_1fr] ${live ? "bg-maize px-4" : ""}`}>
                <p className="text-xl font-bold tabular-nums">{p.start} – {p.end}</p>
                <div>
                  <h2 className="text-2xl font-bold">{p.title}</h2>
                  {p.host && <p className="mt-1">{t.with} {p.host}</p>}
                  {p.description?.[lang] && <p className="mt-2 max-w-prose">{p.description[lang]}</p>}
                  {live && <p className="mt-2 font-bold">{t.now}</p>}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
