"use client";

import type { Dictionary } from "@/lib/i18n";
import { statusText, toggle, usePlayer } from "@/lib/player";

export function PlayIcon({ active, className = "size-5" }: { active: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden className={className}>
      {active ? <rect x="4" y="4" width="12" height="12" rx="1.5" /> : <path d="M5 2.8v14.4a.8.8 0 0 0 1.2.7l12-7.2a.8.8 0 0 0 0-1.4l-12-7.2A.8.8 0 0 0 5 2.8Z" />}
    </svg>
  );
}

export function PlayButton({ t, className = "" }: { t: Dictionary["player"]; className?: string }) {
  const { status } = usePlayer();
  // Hors pause, l'auditeur veut du son : le bouton sert à l'arrêter.
  const active = status !== "paused";
  const label = status === "live" ? t.stop
    : status === "offline" ? t.retry
    : active ? statusText(t, status) ?? t.stop
    : t.listen;
  return (
    <button
      type="button"
      onClick={toggle}
      className={`inline-flex min-h-14 items-center gap-3 rounded-lg bg-maize px-6 text-lg font-bold text-navy transition-colors hover:bg-white ${className}`}
    >
      <PlayIcon active={active} />
      {label}
    </button>
  );
}
