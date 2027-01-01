"use client";

import { useSyncExternalStore } from "react";
import { station } from "@/content/station";

export type Status = "idle" | "loading" | "playing" | "error";
type State = { status: Status; volume: number };

// Un seul lecteur pour tout le site : le son continue quand on change de page ou de langue.
const initial: State = { status: "idle", volume: 1 };
let state = initial;
let audio: HTMLAudioElement | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

function set(next: Partial<State>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

function fail() {
  if (state.status === "idle") return;
  release();
  set({ status: "error" });
}

function release() {
  clearTimeout(timer);
  if (!audio) return;
  const old = audio;
  audio = null;
  old.pause();
  old.removeAttribute("src");
  old.load();
}

export function play() {
  release();
  const el = new Audio(station.stream);
  audio = el;
  el.volume = state.volume;
  const mine = (fn: () => void) => () => { if (audio === el) fn(); };
  const arm = () => { clearTimeout(timer); timer = setTimeout(mine(fail), 20_000); };
  el.addEventListener("playing", mine(() => { clearTimeout(timer); set({ status: "playing" }); }));
  el.addEventListener("waiting", mine(() => { set({ status: "loading" }); arm(); }));
  el.addEventListener("error", mine(fail));
  el.addEventListener("ended", mine(fail));
  // Pause demandée par le téléphone (appel, écouteurs débranchés)
  el.addEventListener("pause", mine(stop));
  set({ status: "loading" });
  arm();
  el.play().catch(mine(fail));

  if ("mediaSession" in navigator) {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: `${station.name} ${station.frequency} FM`,
      artist: station.slogan,
      artwork: [{ src: "/icon-512.png", sizes: "512x512", type: "image/png" }],
    });
    navigator.mediaSession.setActionHandler("play", play);
    navigator.mediaSession.setActionHandler("pause", stop);
    navigator.mediaSession.setActionHandler("stop", stop);
  }
}

export function stop() {
  release();
  set({ status: "idle" });
}

export function toggle() {
  if (state.status === "playing" || state.status === "loading") stop();
  else play();
}

export function setVolume(volume: number) {
  if (audio) audio.volume = volume;
  set({ volume });
}

export function usePlayer() {
  return useSyncExternalStore(
    (l) => { listeners.add(l); return () => listeners.delete(l); },
    () => state,
    () => initial,
  );
}
