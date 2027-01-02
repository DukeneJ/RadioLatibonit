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
/** Le remplissage direct a déjà donné du son ici : le navigateur sait faire. */
let proved = false;
let guard: ReturnType<typeof setInterval> | undefined;
/** Depuis quand le son tient sans accroc. */
let since = 0;

const WANT_KEY = "latibonit:playing";
const CHECK_MS = 1_000;
const ERROR_AFTER = 5;
const MAX_WAIT_MS = 8_000;
/** Temps laissé au remplissage direct pour donner du son avant d'y renoncer. */
const GIVE_UP_MS = 5_000;
/** Et s'il donne des octets sans jamais donner de son, on n'attend pas plus. */
const GIVE_UP_MAX_MS = 12_000;
/** Figé devant un trou : on saute par-dessus au lieu de tout refaire. */
const HOP_MS = 1_200;
/** Figé alors que les octets arrivent : la réserve se remplit, on laisse faire. */
const FILL_MS = 15_000;
/** Figé, plus rien n'arrive, et le remplissage ne s'est pas rattrapé. */
const DEAD_MS = 10_000;
/** Figé sur la voie simple après avoir joué : là, personne ne nous rattrape. */
const PLAIN_DEAD_MS = 6_000;
/**
 * Et avant d'avoir joué, il lui faut du temps.
 *
 * Laissée seule devant ce flux, la voie simple demande près de cinq secondes
 * d'avance avant le premier son. Lui appliquer le délai ci-dessus la coupait
 * juste avant qu'elle y arrive, encore et encore.
 */
const PLAIN_START_MS = 12_000;
/** Lecture tenue avant de tenir la connexion pour sûre. */
const SOLID_MS = 12_000;
/** Retard sur le direct toléré avant de sauter au bord. */
const DRIFT_S = 20;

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

/**
 * Un play() refusé. Par nous, par le système, ou pour de bon.
 *
 * Changer la source interrompt le play() en cours : le navigateur rejette
 * alors la promesse avec AbortError. Le prendre pour une panne déclenchait
 * une reprise, qui changeait la source, qui rejetait le play() suivant — une
 * cascade qui finissait par redémarrer une lecture déjà repartie.
 */
function refused(e: DOMException) {
  if (e?.name === "AbortError") return;
  if (e?.name === "NotAllowedError") stop();
  else reconnect();
}

function bind(node: HTMLAudioElement) {
  if (bound === node) return;
  bound = node;

  node.addEventListener("playing", () => {
    clearInterval(guard);
    // Du son sort : une reprise encore programmée ne ferait que le couper.
    clearTimeout(retry);
    retry = undefined;
    lastMove = Date.now();
    since = Date.now();
    if (direct) proved = true;
    set({ status: "playing" });
  });
  // « waiting » annonce une réserve vide : c'est le début d'une coupure, pas
  // une preuve de santé. Remettre le compteur à zéro ici retardait d'autant
  // la détection.
  node.addEventListener("waiting", () => {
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
    void node.play().catch(refused);
  });
}

/**
 * Surveille l'avancement, seule preuve que du son sort vraiment.
 *
 * Un flux figé ne déclenche aucun évènement. Mais tous les blocages ne se
 * soignent pas pareil, et refaire la connexion s'entend : c'est un silence.
 * On regarde donc ce qui manque avant de choisir.
 */
function tick() {
  if (!el || !wanted || el.paused) return;
  const now = Date.now();
  const b = el.buffered;
  const end = b.length ? b.end(b.length - 1) : 0;

  if (el.currentTime > lastTime + 0.01) {
    lastTime = el.currentTime;
    lastMove = now;
    // Une connexion ne compte pour sûre qu'après avoir tenu un moment. Remettre
    // le compteur dès la première seconde, comme on le faisait, empêchait une
    // coupure toutes les deux secondes de jamais monter d'un cran.
    if (attempts && state.status === "playing" && now - since > SOLID_MS) attempts = 0;
    // Trop en retard sur le direct, après un onglet mis en veille par exemple :
    // on revient au bord en gardant de quoi encaisser.
    if (end - el.currentTime > DRIFT_S) el.currentTime = end - 4;
    return;
  }

  const stuck = now - lastMove;

  // Du son nous attend plus loin : le lecteur bute sur un trou. Sauter
  // par-dessus ne coûte qu'un accroc ; refaire la connexion coûte un silence.
  if (stuck > HOP_MS) {
    for (let i = 0; i < b.length; i++) {
      if (b.start(i) > el.currentTime + 0.05) {
        el.currentTime = b.start(i) + 0.05;
        lastMove = now;
        return;
      }
    }
  }

  // Plus rien devant. Le réseau donne-t-il encore des octets ? Le remplissage
  // se rebranche tout seul sans que la lecture s'arrête : tant qu'il y arrive,
  // on le laisse faire plutôt que de tout reprendre à zéro.
  const fed = pipe ? now - pipe.fed() : el.networkState === 2 ? 0 : Infinity;
  const played = lastTime > 0;
  const limit = pipe
    ? (fed < 4_000 ? FILL_MS : DEAD_MS)
    : (played ? PLAIN_DEAD_MS : PLAIN_START_MS);
  if (stuck > limit) reconnect();
}

function watch() {
  clearInterval(checker);
  checker = setInterval(tick, CHECK_MS);
}

function cut() {
  clearInterval(guard);
  pipe?.stop();
  pipe = null;
}

function start() {
  if (!el || !wanted) return;
  clearTimeout(retry);
  retry = undefined;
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
    //
    // On regarde les octets avant de renoncer : une connexion lente qui
    // remplit finira par donner du son, et la voie simple, elle, demande
    // cinq secondes d'avance avant de commencer — on y perdrait.
    let waited = 0;
    guard = setInterval(() => {
      if (!wanted || !direct || state.status === "playing") { clearInterval(guard); return; }
      waited += CHECK_MS;
      const coming = !!pipe && Date.now() - pipe.fed() < 3_000;
      if ((!coming && waited >= GIVE_UP_MS) || waited >= GIVE_UP_MAX_MS) {
        clearInterval(guard);
        direct = false;
        attempts = 0;
        start();
      }
    }, CHECK_MS);
  } else el.src = source();
  lastTime = 0;
  lastMove = Date.now();
  if (state.status !== "error") set({ status: "loading" });
  watch();
  el.play().catch(refused);
  announce();
}

function reconnect() {
  // Une reprise déjà programmée ne doit pas être reprogrammée : le contrôle
  // d'avancement passe toutes les secondes, et repousser l'échéance à chaque
  // passage la repoussait indéfiniment. Le lecteur restait muet jusqu'à ce que
  // l'auditeur reclique — c'est l'arrêt « de temps en temps » qu'on cherchait.
  if (!wanted || retry) return;
  attempts++;
  // Le remplissage direct n'a jamais donné de son ici et enchaîne les échecs :
  // le contrôle ci-dessous repart à zéro à chaque reprise et n'aurait pas le
  // temps de trancher. Une fois qu'il a donné du son, en revanche, on le garde :
  // les pannes de réseau frappent les deux voies pareil, et la voie simple ne
  // se rebranche pas toute seule.
  if (direct && !proved && attempts >= 3) direct = false;
  // On ne déclasse plus le remplissage direct sur des échecs réseau : ils
  // frappent les deux voies pareil, et la voie simple ne se rebranche pas
  // toute seule. C'est le contrôle ci-dessus, qui guette l'absence de son,
  // qui décide d'en changer.
  set({ status: attempts > ERROR_AFTER ? "error" : "loading" });
  retry = setTimeout(() => { retry = undefined; start(); },
    Math.min(1000 * 2 ** (attempts - 1), MAX_WAIT_MS));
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
    if (el.paused) void el.play().catch(refused);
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
  retry = undefined;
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
