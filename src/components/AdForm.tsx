"use client";

import type { FormEvent } from "react";
import { station } from "@/content/station";
import type { Dictionary } from "@/lib/i18n";

export function AdForm({ t }: { t: Dictionary["ads"] }) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const get = (key: string) => String(data.get(key) ?? "").trim();
    const company = get("company");
    const text = [
      t.greeting, "", `${t.name} : ${get("name")}`,
      ...(company ? [`${t.company} : ${company}`] : []),
      "", get("message"),
    ].join("\n");
    window.open(`https://wa.me/${station.whatsapp.number}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  }
  const field = "mt-2 block w-full rounded-lg border-2 border-navy/40 bg-white px-4 py-3 text-lg focus:border-navy";
  return (
    <form onSubmit={submit} className="space-y-5">
      <label className="block font-bold">{t.name}<input name="name" required autoComplete="name" className={field} /></label>
      <label className="block font-bold">{t.company}<input name="company" autoComplete="organization" className={field} /></label>
      <label className="block font-bold">{t.message}<textarea name="message" required rows={4} className={field} /></label>
      <button type="submit" className="min-h-14 w-full rounded-lg bg-leaf sm:w-auto px-6 text-lg font-bold text-white transition-colors hover:bg-leaf-deep">{t.send}</button>
      <p className="max-w-prose">{t.note}</p>
    </form>
  );
}
