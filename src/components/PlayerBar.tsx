"use client";

import type { Dictionary } from "@/lib/i18n";
import { station } from "@/content/station";
import { useEffect } from "react";
import { mount, setVolume, statusText, toggle, usePlayer } from "@/lib/player";
import { Journal } from "./Journal";
import { PlayIcon } from "./PlayButton";

export function PlayerBar({ t }: { t: Dictionary["player"] }) {
  const { status, volume } = usePlayer();
  // Posé une fois dans la page, et jamais refait : changer de langue remonte
  // cette mise en page, le lecteur doit y survivre.
  useEffect(mount, []);
  // Hors pause, l'auditeur veut du son : le bouton sert à l'arrêter.
  const active = status !== "paused";
  return (
    <section aria-label={t.live} className="sticky bottom-0 z-40 bg-navy pb-[env(safe-area-inset-bottom)] text-white">
      <Journal />
      <div className="wrap flex min-h-16 items-center gap-4 py-2 short:min-h-13 short:py-1">
        <button
          type="button"
          onClick={toggle}
          aria-label={status === "offline" ? t.retry : active ? t.stop : t.listen}
          className="grid size-12 shrink-0 short:size-11 place-items-center rounded-full bg-maize text-navy transition-colors hover:bg-white"
        >
          <PlayIcon active={active} />
        </button>
        <div className="min-w-0 flex-1 short:flex short:items-baseline short:gap-3">
          <p className="truncate font-bold">{station.name} 91.1 FM</p>
          <p role="status" className={`text-sm ${status === "offline" ? "text-maize" : "text-white/80"}`}>
            {status === "live" ? (
              <span className="inline-flex items-center gap-2"><span aria-hidden className="size-2 rounded-full bg-signal ring-2 ring-white" />{t.live}</span>
            ) : statusText(t, status) ?? station.slogan}
          </p>
        </div>
        <label className="hidden items-center gap-3 text-sm md:flex">
          {t.volume}
          <input
            type="range" min={0} max={1} step={0.05} value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            className="h-11 w-32 accent-maize"
          />
        </label>
      </div>
    </section>
  );
}
