"use client";

import { useSyncExternalStore } from "react";
import type { Dictionary } from "@/lib/i18n";
import { station } from "@/content/station";
import { canFeed, feed, type Feed } from "./stream";

/**
 * L'état que voit l'auditeur.
 *
 * « reconnecting » ne s'affiche que lorsque la connexion a vraiment lâché.
 * Une réserve qui se vide un instant, c'est « buffering » : la lecture
 * reprendra d'elle-même, rien n'est cassé, et le dire autrement inquiète
 * pour rien.
 */
export type Status = "paused" | "connecting" | "live" | "buffering" | "reconnecting" | "offline";
type State = { status: Status; volume: number };

const initial: State = { status: "paused", volume: 1 };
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
 * Il est posé dans <body>, hors de l'arbre React. La mise en page qui porte le
 * lecteur est celle de [lang] : changer de langue la remonte, et un élément
 * rendu par React serait alors refait à neuf. L'ancien, retiré de la page,
 * continuerait de jouer — on entendrait la radio deux fois, trois fois à la
 * langue suivante.
 */
let el: HTMLAudioElement | null = null;
let bound: HTMLAudioElement | null = null;

/** L'auditeur veut du son. Tant que c'est vrai, on se rattrape tout seul. */
let wanted = false;
/** Pause demandée par nous : à ne pas confondre avec une pause du système. */
let stopping = false;
/** Du son est déjà sorti depuis le clic : on ne « connecte » plus, on reprend. */
let heard = false;
/** Le remplissage morceau par morceau a déjà donné du son sur ce navigateur. */
let proved = false;
/** Remplissage morceau par morceau : le son part bien plus vite. */
let direct = false;
let pipe: Feed | null = null;
let tries = 0;
let mark = 0;
let moved = 0;
let began = 0;
let solid = 0;
let retry: ReturnType<typeof setTimeout> | undefined;
let checker: ReturnType<typeof setInterval> | undefined;
let hooked = false;
/** On est en train de creuser la réserve. */
let digging = true;
let beat: ReturnType<typeof setInterval> | undefined;

const WANT_KEY = "latibonit:playing";
/** Battement partagé par tous les onglets : dit qu'un d'eux diffuse. */
const LIVE_KEY = "latibonit:live";
/** Sans battement depuis ce délai, l'onglet qui jouait n'est plus là. */
const BEAT_STALE_MS = 6_000;
const TICK_MS = 1_000;
/** Accroc plus court que cela : on ne dit rien, ça se répare tout seul. */
const FREEZE_MS = 2_000;
/**
 * Silence du réseau qui vaut panne.
 *
 * Le serveur n'envoie aucune avance : seize kilo-octets par seconde, à la
 * seconde. Sur un mobile, une pause de quelques secondes est ordinaire —
 * changement d'antenne, congestion, retransmission. L'ancien seuil de 3,5 s
 * prenait ces pauses pour des pannes et refaisait la connexion, ce qui
 * renvoyait du son déjà entendu et faisait prendre du retard sur le direct
 * à chaque fois. Une connexion vraiment morte, elle, ne revient jamais.
 */
const QUIET_MS = 12_000;
/** Avant le premier son, laisser le temps : la voie simple en demande cinq. */
const START_MS = 20_000;
/** Temps laissé au remplissage direct pour donner du son avant d'y renoncer. */
const GIVE_UP_MS = 5_000;
/** Et s'il prend des octets sans jamais donner de son, on n'attend pas plus. */
const GIVE_UP_MAX_MS = 12_000;
/** Lecture tenue sans accroc avant d'oublier les échecs passés. */
const STABLE_MS = 20_000;
/** Attente maximale entre deux reprises. */
const MAX_WAIT_MS = 15_000;
/** Reprises avant de dire à l'auditeur que le direct est hors d'atteinte. */
const GIVE_UP_TRIES = 6;
/**
 * Figé si longtemps que même un réseau qui donne des octets ne suffit plus.
 *
 * Sans cette borne, une connexion qui reçoit sans jamais produire de son
 * laissait le lecteur attendre indéfiniment : le contrôle voyait les octets
 * arriver et repartait à chaque passage sans jamais trancher.
 */
const PATIENCE_MS = 25_000;
/** Retard sur le direct toléré avant de revenir au bord. */
const DRIFT_S = 30;
/**
 * Réserve de son d'avance visée, en secondes.
 *
 * Le serveur envoie une avance d'environ quatre secondes à la connexion, puis
 * le flux arrive au rythme où on l'écoute : la réserve reste donc à quatre
 * secondes pour toujours, et toute coupure de réseau plus longue s'entend.
 * Pour la creuser, il n'y a qu'un moyen : consommer un peu moins vite que ça
 * n'arrive. Trois pour cent plus lent, hauteur du son inchangée, personne ne
 * l'entend — et au bout de quelques minutes le lecteur a de quoi traverser
 * une coupure sans un blanc.
 */
const TARGET_S = 12;
/** En dessous de ce niveau, on recreuse. */
const FLOOR_S = 6;
/** L'allure pendant qu'on creuse. */
const SLOW = 0.97;

/**
 * Journal de bord, gardé en mémoire et jamais envoyé nulle part.
 *
 * Le lecteur tourne sur des téléphones et des réseaux qu'on ne peut pas
 * reproduire ici. Quand il se tient mal sur l'un d'eux, ces quelques lignes
 * disent ce qui s'est passé : `window.__radio()` dans la console du
 * navigateur, ou `diagnostics()` depuis le code.
 */
type Note = { at: string; what: string } & Record<string, unknown>;
const notes: Note[] = [];

function log(what: string, extra?: Record<string, unknown>) {
  notes.push({ at: new Date().toISOString().slice(11, 23), what, ...extra });
  if (notes.length > 150) notes.shift();
}

export function diagnostics() {
  return notes.slice();
}

function set(next: Partial<State>) {
  const merged = { ...state, ...next };
  // Un état identique ne vaut pas un rendu de plus.
  if (merged.status === state.status && merged.volume === state.volume) return;
  if (merged.status !== state.status) log("état", { de: state.status, à: merged.status });
  state = merged;
  listeners.forEach((l) => l());
}

/**
 * Mémorise l'intention pour la retrouver après un rechargement de la page.
 *
 * Trois états, pas deux : en écoute, arrêté, ou rien encore. Sans le
 * « arrêté », un auditeur qui coupe le son puis recharge la page se le verrait
 * relancer au visage par le démarrage automatique.
 */
function remember(on: boolean) {
  try { sessionStorage.setItem(WANT_KEY, on ? "1" : "0"); } catch { /* navigation privée */ }
}

type Connection = { saveData?: boolean; effectiveType?: string };

/** Flux allégé quand la connexion est lente ou comptée, s'il en existe un. */
function source() {
  const c = (navigator as Navigator & { connection?: Connection }).connection;
  const slow = !!c && (c.saveData === true || ["slow-2g", "2g", "3g"].includes(c.effectiveType ?? ""));
  const base = slow && station.streamLow ? station.streamLow : station.stream;
  // Une reprise ne doit pas retomber sur la connexion morte.
  return tries ? `${base}${base.includes("?") ? "&" : "?"}_=${Date.now()}` : base;
}

/**
 * Le battement qui dit aux autres onglets que celui-ci diffuse.
 *
 * Sans lui, un auditeur qui ouvre le site dans deux onglets entendrait la
 * radio deux fois : le démarrage automatique part dans chacun. Le premier qui
 * joue pose son battement, les suivants se taisent. Un clic, lui, passe
 * toujours : c'est l'auditeur qui décide.
 */
function beatOn() {
  const tick = () => { try { localStorage.setItem(LIVE_KEY, String(Date.now())); } catch { /* vide */ } };
  tick();
  clearInterval(beat);
  beat = setInterval(tick, 2_000);
}

function beatOff() {
  clearInterval(beat);
  beat = undefined;
  try { localStorage.removeItem(LIVE_KEY); } catch { /* vide */ }
}

function playingElsewhere() {
  try {
    const at = Number(localStorage.getItem(LIVE_KEY));
    return !!at && Date.now() - at < BEAT_STALE_MS;
  } catch { return false; }
}

/**
 * Le navigateur laissera-t-il partir le son tout seul ?
 *
 * La question vaut d'être posée avant d'ouvrir le flux : une tentative
 * refusée aurait déjà pris la connexion au serveur, compté un auditeur de
 * plus dans ses statistiques et consommé un peu des données du visiteur, pour
 * rien. Chrome et Firefox savent répondre ; ailleurs on essaie, et le refus
 * arrive en une fraction de seconde.
 */
function mayAutoplay() {
  const n = navigator as Navigator & { getAutoplayPolicy?: (kind: string) => string };
  if (typeof n.getAutoplayPolicy !== "function") return true;
  try { return n.getAutoplayPolicy("mediaelement") === "allowed"; } catch { return true; }
}

/** Date du dernier signe de vie du réseau. */
function fedAt() {
  if (pipe) return pipe.fed();
  // Voie simple : le navigateur ne dit pas quand il a reçu, seulement s'il
  // reçoit. NETWORK_LOADING suffit à écarter la panne.
  return el && el.networkState === 2 ? Date.now() : 0;
}

/**
 * Un play() refusé. Par nous, par le système, ou pour de bon.
 *
 * Changer la source interrompt le play() en cours : le navigateur rejette
 * alors la promesse avec AbortError. Le prendre pour une panne déclenchait une
 * reprise, qui changeait la source, qui rejetait le play() suivant — une
 * cascade qui finissait par redémarrer une lecture déjà repartie.
 */
function refused(e: DOMException) {
  if (e?.name === "AbortError") return;
  log("play refusé", { nom: e?.name });
  // Le système ne nous rendra pas la main sans un geste de l'auditeur.
  if (e?.name === "NotAllowedError") stop();
  else reconnect();
}

function bind(node: HTMLAudioElement) {
  if (bound === node) return;
  bound = node;

  node.addEventListener("playing", () => {
    log("son");
    heard = true;
    if (direct) proved = true;
    moved = Date.now();
    solid = Date.now();
    // Du son sort : une reprise encore programmée ne ferait que le couper.
    clearTimeout(retry);
    retry = undefined;
    set({ status: "live" });
  });

  // « waiting » et « stalled » ne décident de rien : le premier annonce une
  // réserve vide, le second trois secondes sans données, et ni l'un ni l'autre
  // ne dit si la connexion est morte. C'est le contrôle d'avancement qui
  // tranche, une seconde plus tard, avec le réseau sous les yeux. Les afficher
  // tels quels faisait clignoter « Connexion… » en pleine lecture normale.
  node.addEventListener("waiting", () => log("waiting"));
  node.addEventListener("stalled", () => log("stalled"));

  node.addEventListener("error", () => {
    log("erreur élément", { code: node.error?.code });
    if (wanted) reconnect();
  });
  node.addEventListener("ended", () => {
    log("fin de flux");
    if (wanted) reconnect();
  });

  // Pause que nous n'avons pas demandée : système, mémoire, appel entrant.
  // On reprend la lecture en place au lieu de tout refaire.
  node.addEventListener("pause", () => {
    if (!wanted || stopping) return;
    log("pause subie");
    void node.play().catch(refused);
  });
}

/**
 * Le seul juge de la santé du lecteur, une fois par seconde.
 *
 * Un flux figé ne déclenche aucun évènement : seul l'avancement de la tête de
 * lecture prouve que du son sort. Mais tous les blocages ne se soignent pas
 * pareil, et refaire la connexion s'entend — c'est un silence. On regarde donc
 * ce qui manque avant de choisir.
 */
function tick() {
  if (!el || !wanted || el.paused) return;
  const now = Date.now();
  const b = el.buffered;
  const end = b.length ? b.end(b.length - 1) : 0;

  // La tête a reculé : chronologie repartie de zéro, mémoire reprise par le
  // navigateur. Ce n'est pas un blocage, et la prendre pour tel faisait
  // afficher « Chargement… » tout le temps qu'elle mettait à revenir au point
  // où elle était. On se cale dessus et on repart de là.
  if (el.currentTime < mark) {
    log("tête revenue en arrière", { de: +mark.toFixed(2), à: +el.currentTime.toFixed(2) });
    mark = el.currentTime;
    moved = now;
    return;
  }

  // La tête avance : tout va bien.
  if (el.currentTime > mark + 0.01) {
    mark = el.currentTime;
    moved = now;
    set({ status: "live" });
    // Une connexion ne compte pour sûre qu'après avoir tenu un moment. Remettre
    // le compteur dès la première seconde empêchait une coupure toutes les deux
    // secondes de jamais monter d'un cran.
    if (tries && now - solid > STABLE_MS) {
      log("stable", { reprisesOubliées: tries });
      tries = 0;
    }
    // Trop en retard sur le direct, après un onglet mis en veille par exemple :
    // on revient au bord en gardant de quoi encaisser.
    if (end - el.currentTime > DRIFT_S) {
      log("retard rattrapé", { retard: Math.round(end - el.currentTime) });
      // On retombe directement sur la réserve visée : les secondes sont là.
      el.currentTime = end - TARGET_S;
    } else {
      pace(end - el.currentTime);
    }
    return;
  }

  const frozen = now - moved;
  if (frozen < FREEZE_MS) return;

  // Du son nous attend plus loin : le lecteur bute sur un trou. Sauter
  // par-dessus ne coûte qu'un accroc ; refaire la connexion coûte un silence.
  for (let i = 0; i < b.length; i++) {
    if (b.start(i) > el.currentTime + 0.05) {
      log("trou franchi", { de: +el.currentTime.toFixed(2), à: +b.start(i).toFixed(2) });
      el.currentTime = b.start(i) + 0.05;
      moved = now;
      return;
    }
  }

  const quiet = now - fedAt();

  // Pas encore de son depuis le clic.
  if (!heard) {
    // Le remplissage direct n'est pas vérifiable sur tous les téléphones : s'il
    // ne donne pas de son, on repasse à la voie simple sans attendre les
    // reprises, que l'auditeur entendrait comme un silence. On regarde les
    // octets avant de renoncer : une connexion lente qui remplit finira par
    // donner du son, et la voie simple, elle, demande cinq secondes d'avance
    // avant de commencer — on y perdrait.
    const waited = now - began;
    if (direct && ((quiet > 3_000 && waited > GIVE_UP_MS) || waited > GIVE_UP_MAX_MS)) {
      log("retour à la voie simple", { attendu: waited, silence: quiet });
      direct = false;
      tries = 0;
      start();
      return;
    }
    if (frozen > START_MS) reconnect();
    return;
  }

  // La connexion donne encore des octets : la réserve se vide, elle se
  // remplira. On attend plutôt que de tout refaire.
  if (quiet < QUIET_MS && frozen < PATIENCE_MS) {
    // Une reprise déjà en cours ne redevient pas un simple remplissage :
    // l'afficher ferait osciller le message entre les deux.
    if (state.status === "live" || state.status === "buffering") set({ status: "buffering" });
    return;
  }

  // Une reprise déjà programmée rend ce constat sans objet : le répéter à
  // chaque passage ne ferait qu'encombrer le journal.
  if (!retry) log("réseau muet", { silence: quiet, figé: frozen });
  reconnect();
}

/**
 * Creuse la réserve tant qu'elle est courte, puis laisse filer.
 *
 * Seulement quand c'est nous qui tirons le flux. Sur la voie simple, c'est le
 * navigateur qui lit la connexion, à l'allure où il joue : ralentir ne lui
 * fait rien garder de plus — mesuré, la réserve reste à deux secondes — et
 * le retard s'accumulerait dans la file du serveur, qui finit par couper les
 * auditeurs trop lents. On n'y touche donc pas.
 *
 * Avec de l'hystérésis : sans elle, la réserve passerait son temps à franchir
 * le seuil dans un sens puis dans l'autre, et l'allure changerait sans cesse.
 */
function pace(cushion: number) {
  if (!el) return;
  if (!pipe) {
    if (el.playbackRate !== 1) el.playbackRate = 1;
    return;
  }
  if (digging && cushion >= TARGET_S) digging = false;
  else if (!digging && cushion < FLOOR_S) digging = true;
  const rate = digging ? SLOW : 1;
  if (el.playbackRate === rate) return;
  log("allure", { vitesse: rate, réserve: +cushion.toFixed(1) });
  el.playbackRate = rate;
}

function cut() {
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
  began = Date.now();
  mark = 0;
  moved = began;
  // Une connexion neuve ne reçoit que l'avance du serveur : tout est à recreuser.
  digging = true;
  el.playbackRate = 1;
  log("connexion", { voie: direct ? "directe" : "simple", essai: tries });
  // Le remplissage pose src lui-même ; sinon, poser src lance le chargement,
  // et un load() de plus ne ferait que tout remettre à zéro.
  if (direct) pipe = feed(el, source(), () => { if (wanted) reconnect(); });
  else el.src = source();
  if (state.status !== "offline") set({ status: heard ? "reconnecting" : "connecting" });
  clearInterval(checker);
  checker = setInterval(tick, TICK_MS);
  el.play().catch(refused);
  announce();
}

function reconnect() {
  // Une reprise déjà programmée ne doit pas être reprogrammée : le contrôle
  // d'avancement passe toutes les secondes, et repousser l'échéance à chaque
  // passage la repoussait indéfiniment. Le lecteur restait muet jusqu'à ce que
  // l'auditeur reclique.
  if (!wanted || retry) return;
  tries++;
  // Le remplissage direct n'a jamais donné de son ici et enchaîne les échecs :
  // le contrôle ci-dessus repart à zéro à chaque reprise et n'aurait pas le
  // temps de trancher. Une fois qu'il a donné du son, on le garde : les pannes
  // de réseau frappent les deux voies pareil.
  if (direct && !proved && tries >= 3) direct = false;
  const down = typeof navigator !== "undefined" && navigator.onLine === false;
  set({ status: down || tries > GIVE_UP_TRIES ? "offline" : "reconnecting" });
  const wait = Math.min(1000 * 2 ** (tries - 1), MAX_WAIT_MS);
  log("reprise programmée", { essai: tries, dans: wait });
  retry = setTimeout(() => { retry = undefined; start(); }, wait);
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

  // Retour du réseau, ou passage du wifi aux données : on retente aussitôt,
  // sans attendre la fin de l'attente en cours.
  window.addEventListener("online", () => {
    log("réseau revenu");
    if (!wanted || state.status === "live") return;
    clearTimeout(retry);
    retry = undefined;
    tries = 0;
    set({ status: heard ? "reconnecting" : "connecting" });
    start();
  });
  window.addEventListener("offline", () => {
    log("réseau parti");
    // Tant que du son sort, rien n'est cassé pour l'auditeur : ce drapeau ne
    // dit que l'état de l'interface réseau, pas celui du flux, et la réserve
    // peut tenir la coupure entière. Le contrôle d'avancement verra une vraie
    // panne de toute façon. Le dire tout de suite faisait clignoter le message
    // alors que la radio jouait.
    if (wanted && state.status !== "live") set({ status: "offline" });
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden || !wanted || !el) return;
    // On reprend sans reconstruire : une connexion qui marche est précieuse.
    if (el.paused) void el.play().catch(refused);
    else moved = Date.now();
  });

  window.addEventListener("pagehide", () => { if (wanted) beatOff(); });

  (window as unknown as { __radio: () => Note[] }).__radio = diagnostics;
}

/** Appelé par PlayerBar. Ne fait rien si le lecteur est déjà en place. */
export function mount() {
  if (el || typeof document === "undefined") return;
  el = document.createElement("audio");
  el.preload = "none";
  el.volume = state.volume;
  const pitch = el as HTMLAudioElement & { webkitPreservesPitch?: boolean };
  pitch.preservesPitch = true;
  pitch.webkitPreservesPitch = true;
  direct = canFeed();
  document.body.appendChild(el);
  bind(el);
  hook();
  let before: string | null = null;
  try { before = sessionStorage.getItem(WANT_KEY); } catch { /* vide */ }
  // « 1 » : le son jouait avant le rechargement, on reprend. « 0 » : l'auditeur
  // l'avait coupé, on se tait. Rien : première arrivée sur le site, on lance le
  // direct si la station le demande — le navigateur tranchera.
  if (playingElsewhere()) log("un autre onglet diffuse déjà");
  else if (before === "1") play();
  else if (before === null && station.autoplay && mayAutoplay()) {
    log("démarrage automatique");
    play();
  }
}

export function play() {
  if (!el) return;
  beatOn();
  wanted = true;
  heard = false;
  tries = 0;
  remember(true);
  log("écoute demandée");
  start();
}

export function stop() {
  beatOff();
  wanted = false;
  heard = false;
  tries = 0;
  remember(false);
  clearTimeout(retry);
  retry = undefined;
  clearInterval(checker);
  checker = undefined;
  cut();
  if (el) {
    stopping = true;
    el.pause();
    el.removeAttribute("src");
    (el as HTMLAudioElement & { srcObject: unknown }).srcObject = null;
    el.load();
    stopping = false;
  }
  log("arrêt demandé");
  set({ status: "paused" });
}

export function toggle() {
  if (state.status === "paused") play();
  else stop();
}

export function setVolume(volume: number) {
  if (el) el.volume = volume;
  set({ volume });
}

/** Ce que dit le lecteur, au même endroit pour les deux boutons. */
export function statusText(t: Dictionary["player"], status: Status) {
  switch (status) {
    case "live": return t.live;
    case "connecting": return t.connecting;
    case "buffering": return t.buffering;
    case "reconnecting": return t.reconnecting;
    case "offline": return t.offline;
    case "paused": return null;
  }
}

export function usePlayer() {
  return useSyncExternalStore(
    (l) => { listeners.add(l); return () => listeners.delete(l); },
    () => state,
    () => initial,
  );
}
