"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { dictionaries } from "@/lib/i18n";

export default function NotFound() {
  const lang = usePathname().startsWith("/ht") ? "ht" : "fr";
  const t = dictionaries[lang].notFound;
  return (
    <div className="wrap py-24">
      <h1 className="sign text-4xl">{t.title}</h1>
      <Link href={`/${lang}`} className="mt-8 inline-block py-1 text-lg font-bold text-leaf underline underline-offset-8">{t.back}</Link>
    </div>
  );
}
