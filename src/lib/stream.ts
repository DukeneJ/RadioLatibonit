"use client";

const MIME = "audio/mpeg";
/** Avance gardée en mémoire : un direct ne finit jamais, il faut élaguer. */
const KEEP_S = 45;
/** Morceaux en attente au plus : passé ce point, le vieux son ne vaut rien. */
const QUEUE_MAX = 400;
/**
 * Sans un seul octet pendant ce temps, la connexion est morte.
 *
 * Le serveur envoie 16 ko par seconde sans interruption. Un silence aussi
 * long ne vient jamais du flux : il vient du réseau, qui sur un téléphone
 * meurt souvent sans le dire — changement d'antenne, coupure de la box,
 * connexion oubliée par un routeur. La lecture reste alors suspendue à une
 * attente qui ne reviendra jamais.
 */
const SILENCE_MS = 3_500;
/** Reprises du seul réseau avant de rendre la main au lecteur. */
const PUMP_TRIES = 8;

type Maker = { new (): MediaSource; isTypeSupported(type: string): boolean };

/**
 * Qui sait recevoir ce flux morceau par morceau.
 *
 * L'iPhone n'a pas MediaSource ; depuis iOS 17.1 il a ManagedMediaSource,
 * qui fait la même chose en laissant le système couper le robinet quand la
 * réserve suffit. On garde MediaSource en premier là où les deux existent.
 */
function maker(): { make: Maker; managed: boolean } | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { MediaSource?: Maker; ManagedMediaSource?: Maker };
  for (const [make, managed] of [[w.MediaSource, false], [w.ManagedMediaSource, true]] as const) {
    if (make && typeof make.isTypeSupported === "function" && make.isTypeSupported(MIME)) {
      return { make, managed };
    }
  }
  return null;
}

/** Le navigateur sait-il recevoir le flux morceau par morceau ? */
export function canFeed() {
  return maker() !== null;
}

export type Feed = {
  stop: () => void;
  /** Quand le dernier octet est arrivé : dit si le réseau vit encore. */
  fed: () => number;
};

const bust = (u: string) => `${u}${u.includes("?") ? "&" : "?"}_=${Date.now()}`;

/**
 * Remplit l'élément <audio> nous-mêmes au lieu de lui passer l'adresse.
 *
 * Laissé seul devant ce flux, le navigateur attend près de cinq secondes
 * avant le premier son : il veut beaucoup d'avance avant de commencer.
 * Mesuré sur un <audio> nu, sans rien de notre code autour. En lui donnant
 * les morceaux à mesure qu'ils arrivent, le son part dès les premiers.
 *
 * Le serveur envoie d'un coup quelques secondes de son au moment où l'on se
 * branche : cette avance devient notre réserve contre les coupures. Tant
 * qu'elle tient, on peut refaire la connexion réseau sans que la lecture
 * s'arrête — c'est tout l'intérêt de tenir la réserve nous-mêmes.
 */
export function feed(el: HTMLAudioElement, url: string, lost: () => void): Feed {
  const how = maker()!;
  const ms = new how.make();
  const waiting: Uint8Array<ArrayBuffer>[] = [];
  let sb: SourceBuffer | null = null;
  let closed = false;
  let address: string | null = null;
  let abort: AbortController | null = null;
  let last = Date.now();
  let tries = 0;
  /** L'iPhone a fermé le robinet lui-même : le silence est voulu. */
  let held = false;
  let sentinel: ReturnType<typeof setInterval> | undefined;

  // Posé tout de suite : l'appel à play() doit suivre le clic sans attendre,
  // sinon le navigateur n'y voit plus un geste de l'auditeur.
  if (how.managed) {
    // ManagedMediaSource se branche par srcObject, et refuse de servir
    // tant que la lecture à distance n'est pas écartée.
    el.disableRemotePlayback = true;
    (el as HTMLAudioElement & { srcObject: unknown }).srcObject = ms;
  } else {
    address = URL.createObjectURL(ms);
    el.src = address;
  }

  const stop = () => {
    if (closed) return;
    closed = true;
    clearInterval(sentinel);
    abort?.abort();
    abort = null;
    if (address) URL.revokeObjectURL(address);
  };

  /** Ce remplissage ne peut plus rien : au lecteur de repartir de zéro. */
  const gone = () => {
    if (closed) return;
    stop();
    lost();
  };

  const ready = () => !closed && ms.readyState === "open" && !!sb;

  const cut = (hard = false) => {
    if (!sb || sb.updating || !sb.buffered.length) return;
    const from = sb.buffered.start(0);
    const until = el.currentTime - (hard ? 6 : KEEP_S);
    if (until > from) {
      try { sb.remove(from, until); } catch { /* rien à jeter */ }
    }
  };

  const push = () => {
    if (!ready() || sb!.updating || !waiting.length) return;
    try {
      // Le morceau n'est retiré qu'une fois accepté. Le retirer d'abord, comme
      // on le faisait, le perdait à chaque refus : un trou dans le son.
      sb!.appendBuffer(waiting[0]);
      waiting.shift();
    } catch (e) {
      // Mémoire pleine : on jette le passé, le morceau repasse au tour suivant.
      if ((e as Error)?.name === "QuotaExceededError") cut(true);
      // Source fermée sous nos pieds : inutile d'insister.
      else gone();
    }
  };

  /**
   * Se rebrancher au flux sans toucher ni au lecteur ni à la réserve.
   *
   * Les morceaux se suivent : une nouvelle connexion reprend la file là où
   * l'autre s'est arrêtée. La réserve joue pendant ce temps, si bien qu'une
   * coupure réseau courte ne s'entend pas du tout.
   */
  const again = () => {
    if (closed) return;
    if (++tries > PUMP_TRIES) { gone(); return; }
    setTimeout(() => { if (!closed) void pump(); }, Math.min(250 * 2 ** (tries - 1), 4_000));
  };

  const pump = async () => {
    if (closed) return;
    const mine = new AbortController();
    abort = mine;
    try {
      const res = await fetch(tries ? bust(url) : url, { signal: mine.signal, cache: "no-store" });
      if (!res.ok || !res.body) throw new Error(`réponse ${res.status}`);
      const reader = res.body.getReader();
      last = Date.now();
      for (;;) {
        const { done, value } = await reader.read();
        // Remplacé par une reprise plus récente : celle-ci n'a plus la parole.
        if (closed || abort !== mine) return;
        if (done) break;
        last = Date.now();
        tries = 0;
        // Le direct n'attend pas : si la file enfle, le plus vieux part.
        if (waiting.length > QUEUE_MAX) waiting.splice(0, waiting.length - QUEUE_MAX);
        waiting.push(value as Uint8Array<ArrayBuffer>);
        push();
      }
      again();
    } catch (e) {
      if (closed || abort !== mine) return;
      if ((e as Error)?.name === "AbortError") return;
      again();
    }
  };

  ms.addEventListener("sourceclose", () => gone());

  if (how.managed) {
    // L'iPhone dit quand il veut des données et quand il en a assez. On note
    // la pause pour ne pas la prendre pour une panne, sans cesser de lire :
    // l'élagage borne la mémoire de toute façon.
    ms.addEventListener("startstreaming", () => { held = false; last = Date.now(); });
    ms.addEventListener("endstreaming", () => { held = true; });
  }

  ms.addEventListener("sourceopen", () => {
    if (closed) return;
    try {
      sb = ms.addSourceBuffer(MIME);
      // Le MP3 ne porte pas d'horodatage : les morceaux se suivent.
      sb.mode = "sequence";
      sb.addEventListener("updateend", () => { cut(); push(); });
      sb.addEventListener("error", () => gone());
    } catch {
      gone();
      return;
    }
    void pump();
    // Une attente qui ne revient jamais ne lève aucune erreur : seul le temps
    // écoulé depuis le dernier octet la révèle.
    sentinel = setInterval(() => {
      if (closed) return;
      if (ms.readyState !== "open") { gone(); return; }
      if (held) { last = Date.now(); return; }
      if (Date.now() - last < SILENCE_MS) return;
      abort?.abort();
      abort = null;
      again();
    }, 1_000);
  }, { once: true });

  return { stop, fed: () => last };
}
