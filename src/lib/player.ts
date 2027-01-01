"use client";

import { useSyncExternalStore } from "react";
import { station } from "@/content/station";

export type Status = "idle" | "loading" | "playing" | "error";
type State = { status: Status; volume: number };

// Un seul lecteur pour tout le site : le son continue quand on change de page ou de langue.
const initial: State = { status: "idle", volume: 1 };
let state = initial;
let audio: HTMLAudioElement | null = null;
let retryTimer: ReturnType<typeof setTimeout> | undefined;
let checkTimer: ReturnType<typeof setInterval> | undefined;
// L'auditeur veut du son : tant que c'est vrai, on se reconnecte tout seul.
let wanted = false;
let attempts = 0;
let lastTime = 0;
let lastMove = 0;
let hooked = false;
const listeners = new Set<() => void>();

/** Aucun son reçu pendant ce temps : la connexion est morte, on recommence. */
const STALL_MS = 12_000;
/** Fréquence du contrôle d'avancement. */
const CHECK_MS = 3_000;
/** Échecs consécutifs avant d'afficher une erreur à l'écran. */
const ERROR_AFTER = 5;
/** Attente maximale entre deux tentatives. */
const MAX_WAIT_MS = 15_000;

function set(next: Partial<State>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

/** Ferme l'élément audio en cours sans toucher à l'intention de l'auditeur. */
function teardown() {
  clearTimeout(retryTimer);
  clearInterval(checkTimer);
  retryTimer = undefined;
  checkTimer = undefined;
  if (!audio) return;
  const old = audio;
  audio = null;
  old.pause();
  old.removeAttribute("src");
  old.load();
}

/** Une connexion a lâché : on réessaie, de plus en plus espacé. */
function reconnect() {
  if (!wanted) return;
  teardown();
  attempts++;
  set({ status: attempts > ERROR_AFTER ? "error" : "loading" });
  const wait = Math.min(1000 * 2 ** (attempts - 1), MAX_WAIT_MS);
  retryTimer = setTimeout(open, wait);
}

/** Le flux avance-t-il toujours ? Un flux figé ne déclenche pas toujours « error ». */
function check() {
  const el = audio;
  if (!el || !wanted) return;
  if (el.paused) return;
  if (el.currentTime > lastTime) {
    lastTime = el.currentTime;
    lastMove = Date.now();
    return;
  }
  if (Date.now() - lastMove > STALL_MS) reconnect();
}

function open() {
  teardown();
  // Paramètre anti-cache : une reconnexion ne doit pas retomber sur la connexion morte.
  const url = attempts ? `${station.stream}?_=${Date.now()}` : station.stream;
  const el = new Audio();
  el.preload = "none";
  el.src = url;
  audio = el;
  el.volume = state.volume;
  lastTime = 0;
  lastMove = Date.now();

  const mine = (fn: () => void) => () => { if (audio === el) fn(); };

  el.addEventListener("playing", mine(() => {
    attempts = 0;
    lastMove = Date.now();
    set({ status: "playing" });
  }));
  el.addEventListener("waiting", mine(() => {
    lastMove = Date.now();
    if (state.status === "playing") set({ status: "loading" });
  }));
  // Icecast coupe : on reprend au lieu d'abandonner.
  el.addEventListener("error", mine(reconnect));
  el.addEventListener("ended", mine(reconnect));
  // « stalled » se déclenche dès 3 s sans données, même quand la réserve de son
  // suffit encore : on ne coupe pas pour autant, c'est le contrôle d'avancement
  // ci-dessous qui tranche.
  el.addEventListener("stalled", mine(() => {
    if (state.status === "playing") set({ status: "loading" });
  }));
  // Pause demandée par le téléphone (appel, écouteurs débranchés) : on respecte.
  el.addEventListener("pause", mine(() => { if (wanted) stop(); }));

  checkTimer = setInterval(check, CHECK_MS);
  if (state.status !== "error") set({ status: "loading" });
  el.play().catch(mine(reconnect));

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

/** Le réseau revient ou l'onglet repasse devant : on retente tout de suite. */
function hook() {
  if (hooked || typeof window === "undefined") return;
  hooked = true;
  window.addEventListener("online", () => {
    if (!wanted || state.status === "playing") return;
    attempts = 0;
    clearTimeout(retryTimer);
    open();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden || !wanted) return;
    if (!audio || audio.paused) {
      attempts = 0;
      clearTimeout(retryTimer);
      open();
    } else {
      lastMove = Date.now();
    }
  });
}

export function play() {
  wanted = true;
  attempts = 0;
  hook();
  open();
}

export function stop() {
  wanted = false;
  attempts = 0;
  teardown();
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
