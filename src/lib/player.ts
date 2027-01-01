"use client";

import { useSyncExternalStore } from "react";
import { station } from "@/content/station";
import { canFeed, feed, type Feed } from "./stream";

export type Status = "idle" | "loading" | "playing" | "error";
type State = { status: Status; volume: number };

const initial: State = { status: "idle", volume: 1 };
let state = initial;
const listeners = new Set<() => void>();

/**
 * L'élément <audio> vit dans la page, posé une seule fois par PlayerBar.
 *
 * Un élément créé avec new Audio() n'appartient à aucun document : sur
 * téléphone, le navigateur le traite comme secondaire et peut le mettre en
 * pause ou le reprendre pour récupérer de la mémoire, pendant un défilement
 * par exemple. Dans la page, il est traité comme le lecteur de la page.
 *
 * Il est posé dans <body>, hors de l'arbre React. La mise en page qui porte
 * le lecteur est celle de [lang] : changer de langue la remonte, et un
 * élément rendu par React serait alors refait à neuf. L'ancien, retiré de la
 * page, continuerait de jouer — on entendrait la radio deux fois, trois fois
 * à la langue suivante.
 */
let el: HTMLAudioElement | null = null;
let bound: HTMLAudioElement | null = null;

/** L'auditeur veut du son. Tant que c'est vrai, on se rattrape tout seul. */
let wanted = false;
/** Pause demandée par nous : à ne pas confondre avec une pause du système. */
let stopping = false;
let attempts = 0;
let lastTime = 0;
let lastMove = 0;
let retry: ReturnType<typeof setTimeout> | undefined;
let checker: ReturnType<typeof setInterval> | undefined;
let hooked = false;
/** Remplissage morceau par morceau : le son part bien plus vite. */
let direct = false;
let pipe: Feed | null = null;
let guard: ReturnType<typeof setTimeout> | undefined;

const WANT_KEY = "latibonit:playing";
const STALL_MS = 15_000;
const CHECK_MS = 3_000;
const ERROR_AFTER = 5;
const MAX_WAIT_MS = 15_000;
/** Temps laissé au remplissage direct pour donner du son avant d'y renoncer. */
const GIVE_UP_MS = 5_000;

function set(next: Partial<State>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

/** Mémorise l'intention pour la retrouver après un rechargement de la page. */
function remember(on: boolean) {
  try {
    if (on) sessionStorage.setItem(WANT_KEY, "1");
    else sessionStorage.removeItem(WANT_KEY);
  } catch { /* navigation privée */ }
}

type Connection = { saveData?: boolean; effectiveType?: string };

/** Flux allégé quand la connexion est lente ou comptée, s'il en existe un. */
function source() {
  const c = (navigator as Navigator & { connection?: Connection }).connection;
  const slow = !!c && (c.saveData === true || ["slow-2g", "2g", "3g"].includes(c.effectiveType ?? ""));
  const base = slow && station.streamLow ? station.streamLow : station.stream;
  // Une reconnexion ne doit pas retomber sur la connexion morte.
  return attempts ? `${base}${base.includes("?") ? "&" : "?"}_=${Date.now()}` : base;
}

function bind(node: HTMLAudioElement) {
  if (bound === node) return;
  bound = node;

  node.addEventListener("playing", () => {
    attempts = 0;
    clearTimeout(guard);
    lastMove = Date.now();
    set({ status: "playing" });
  });
  node.addEventListener("loadedmetadata", () => clearTimeout(guard));
  node.addEventListener("waiting", () => {
    lastMove = Date.now();
    if (state.status === "playing") set({ status: "loading" });
  });
  // « stalled » arrive dès 3 s sans données, même quand la réserve suffit :
  // on le signale sans couper, le contrôle d'avancement tranchera.
  node.addEventListener("stalled", () => {
    if (state.status === "playing") set({ status: "loading" });
  });
  node.addEventListener("error", () => { if (wanted) reconnect(); });
  node.addEventListener("ended", () => { if (wanted) reconnect(); });

  // Pause que nous n'avons pas demandée (système, mémoire, interruption) :
  // on reprend au lieu de tout arrêter.
  node.addEventListener("pause", () => {
    if (!wanted || stopping) return;
    void node.play().catch((e: DOMException) => {
      if (e?.name === "NotAllowedError") stop();
      else reconnect();
    });
  });
}

function watch() {
  clearInterval(checker);
  checker = setInterval(() => {
    if (!el || !wanted || el.paused) return;
    if (el.currentTime > lastTime) {
      lastTime = el.currentTime;
      lastMove = Date.now();
      return;
    }
    // Un flux figé ne déclenche aucun évènement : seul l'avancement le dit.
    if (Date.now() - lastMove > STALL_MS) reconnect();
  }, CHECK_MS);
}

function cut() {
  clearTimeout(guard);
  pipe?.stop();
  pipe = null;
}

function start() {
  if (!el || !wanted) return;
  clearTimeout(retry);
  cut();
  stopping = true;
  el.pause();
  stopping = false;
  // Le remplissage pose src lui-même ; sinon, poser src lance le chargement,
  // et un load() de plus ne ferait que tout remettre à zéro.
  if (direct) {
    pipe = feed(el, source(), () => { if (wanted) reconnect(); });
    // Le remplissage direct n'est pas vérifiable sur tous les téléphones :
    // s'il ne donne pas de son, on repasse à la voie simple sans attendre
    // les reconnexions, que l'auditeur entendrait comme un silence.
    guard = setTimeout(() => {
      if (!wanted || state.status === "playing" || !direct) return;
      direct = false;
      attempts = 0;
      start();
    }, GIVE_UP_MS);
  } else el.src = source();
  lastTime = 0;
  lastMove = Date.now();
  if (state.status !== "error") set({ status: "loading" });
  watch();
  el.play().catch((e: DOMException) => {
    if (e?.name === "NotAllowedError") stop();
    else reconnect();
  });
  announce();
}

function reconnect() {
  if (!wanted) return;
  attempts++;
  // Deux échecs de suite : on repasse à la façon simple, plus lente mais sûre.
  if (direct && attempts >= 3) direct = false;
  set({ status: attempts > ERROR_AFTER ? "error" : "loading" });
  clearTimeout(retry);
  retry = setTimeout(start, Math.min(1000 * 2 ** (attempts - 1), MAX_WAIT_MS));
}

function announce() {
  if (!("mediaSession" in navigator)) return;
  navigator.mediaSession.metadata = new MediaMetadata({
    title: `${station.name} ${station.frequency} FM`,
    artist: station.slogan,
    artwork: [{ src: "/icon-512.png", sizes: "512x512", type: "image/png" }],
  });
  navigator.mediaSession.setActionHandler("play", play);
  navigator.mediaSession.setActionHandler("pause", stop);
  navigator.mediaSession.setActionHandler("stop", stop);
}

function hook() {
  if (hooked || typeof window === "undefined") return;
  hooked = true;
  window.addEventListener("online", () => {
    if (!wanted || state.status === "playing") return;
    attempts = 0;
    start();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden || !wanted || !el) return;
    // On reprend sans reconstruire : une connexion qui marche est précieuse.
    if (el.paused) void el.play().catch(() => reconnect());
    else lastMove = Date.now();
  });
}

/** Appelé par PlayerBar. Ne fait rien si le lecteur est déjà en place. */
export function mount() {
  if (el || typeof document === "undefined") return;
  el = document.createElement("audio");
  el.preload = "none";
  el.volume = state.volume;
  direct = canFeed();
  document.body.appendChild(el);
  bind(el);
  hook();
  // Le son jouait avant le rechargement : on reprend si le navigateur l'accepte.
  let again = false;
  try { again = sessionStorage.getItem(WANT_KEY) === "1"; } catch { /* vide */ }
  if (again) play();
}

export function play() {
  if (!el) return;
  wanted = true;
  remember(true);
  attempts = 0;
  start();
}

export function stop() {
  wanted = false;
  remember(false);
  attempts = 0;
  clearTimeout(retry);
  clearInterval(checker);
  cut();
  if (el) {
    stopping = true;
    el.pause();
    el.removeAttribute("src");
    el.load();
    stopping = false;
  }
  set({ status: "idle" });
}

export function toggle() {
  if (state.status === "playing" || state.status === "loading") stop();
  else play();
}

export function setVolume(volume: number) {
  if (el) el.volume = volume;
  set({ volume });
}

export function usePlayer() {
  return useSyncExternalStore(
    (l) => { listeners.add(l); return () => listeners.delete(l); },
    () => state,
    () => initial,
  );
}
