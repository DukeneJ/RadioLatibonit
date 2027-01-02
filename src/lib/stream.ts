"use client";

/**
 * Remplit l'élément <audio> morceau par morceau, au lieu de lui passer
 * l'adresse du flux.
 *
 * Mesuré sur un <audio> nu devant ce flux : le serveur livre 68 ko — plus de
 * quatre secondes de son — en moins d'une seconde, puis passe au débit du
 * direct. Chrome attend quand même 4,8 s avant le premier son, à 128 comme à
 * 320 kbps. Le délai ne vient donc ni du réseau ni du débit, mais du lecteur
 * du navigateur. En lui donnant les morceaux à mesure qu'ils arrivent, le son
 * part en moins d'une seconde, et l'avance envoyée par le serveur devient
 * notre réserve contre les coupures.
 *
 * Ce module ne fait que remplir, sur une seule connexion. Il ne décide rien :
 * il dit quand le dernier octet est arrivé, et il prévient une fois quand il
 * ne peut plus rien. Tout le reste est au lecteur.
 *
 * Il se rebranchait tout seul, autrefois, au bout de 3,5 s sans octets. Mais
 * le serveur n'envoie aucune avance : il écrit seize kilo-octets par seconde,
 * à la seconde. Sur un mobile, une pause de quelques secondes est ordinaire —
 * changement d'antenne, congestion, retransmission — et chaque reprise
 * renvoyait l'avance du serveur, c'est-à-dire du son déjà entendu : la lecture
 * prenait du retard sur le direct à chaque fois, et au bout de huit reprises
 * tout s'arrêtait. C'est cela qui coupait la radio de temps en temps. Une
 * connexion vraiment morte, elle, ne revient jamais ; le lecteur la voit au
 * silence et repart à neuf, sur une source propre et une réserve pleine.
 */

const MIME = "audio/mpeg";
/** Avance gardée derrière la tête de lecture : un direct ne finit jamais. */
const KEEP_S = 30;
/** Morceaux en attente au plus ; passé ce point, le vieux son ne vaut rien. */
const QUEUE_MAX = 400;

type Maker = { new (): MediaSource; isTypeSupported(type: string): boolean };

/**
 * Qui sait recevoir ce flux morceau par morceau.
 *
 * L'iPhone n'a pas MediaSource ; depuis iOS 17.1 il a ManagedMediaSource, qui
 * fait la même chose en laissant le système fermer le robinet quand la réserve
 * suffit. On garde MediaSource en premier là où les deux existent.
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
  /** Date du dernier octet reçu : dit si la connexion vit encore. */
  fed: () => number;
};

export function feed(el: HTMLAudioElement, url: string, lost: () => void): Feed {
  const how = maker()!;
  const ms = new how.make();
  const queue: Uint8Array<ArrayBuffer>[] = [];
  const stopper = new AbortController();
  let sb: SourceBuffer | null = null;
  let closed = false;
  let blob: string | null = null;
  let last = Date.now();
  /** L'iPhone a fermé le robinet lui-même : le silence est voulu, pas subi. */
  let held = false;

  // Posé tout de suite : play() doit suivre le clic sans attendre, sinon le
  // navigateur n'y voit plus un geste de l'auditeur.
  if (how.managed) {
    // ManagedMediaSource se branche par srcObject, et refuse de servir tant
    // que la lecture à distance n'est pas écartée.
    el.disableRemotePlayback = true;
    (el as HTMLAudioElement & { srcObject: unknown }).srcObject = ms;
  } else {
    blob = URL.createObjectURL(ms);
    el.src = blob;
  }

  const stop = () => {
    if (closed) return;
    closed = true;
    stopper.abort();
    if (blob) URL.revokeObjectURL(blob);
  };

  /** Ce remplissage ne peut plus rien. Dit une seule fois. */
  const gone = () => {
    if (closed) return;
    stop();
    lost();
  };

  const trim = (hard = false) => {
    if (!sb || sb.updating || !sb.buffered.length) return;
    const from = sb.buffered.start(0);
    const until = el.currentTime - (hard ? 6 : KEEP_S);
    if (until > from) {
      try { sb.remove(from, until); } catch { /* rien à jeter */ }
    }
  };

  const push = () => {
    if (closed || ms.readyState !== "open" || !sb || sb.updating || !queue.length) return;
    try {
      // Le morceau n'est retiré qu'une fois accepté : le retirer d'abord le
      // perdait à chaque refus, et c'était un trou dans le son.
      sb.appendBuffer(queue[0]);
      queue.shift();
    } catch (e) {
      // Mémoire pleine : on jette le passé, le morceau repasse au tour suivant.
      if ((e as Error)?.name === "QuotaExceededError") trim(true);
      else gone();
    }
  };

  const pump = async () => {
    try {
      const res = await fetch(url, { signal: stopper.signal, cache: "no-store" });
      if (!res.ok || !res.body) throw new Error(`réponse ${res.status}`);
      const reader = res.body.getReader();
      last = Date.now();
      for (;;) {
        const { done, value } = await reader.read();
        if (closed) return;
        if (done) break;
        last = Date.now();
        // Le direct n'attend pas : si la file enfle, le plus vieux part.
        if (queue.length > QUEUE_MAX) queue.splice(0, queue.length - QUEUE_MAX);
        queue.push(value as Uint8Array<ArrayBuffer>);
        push();
      }
      gone(); // le serveur a fermé
    } catch (e) {
      if (closed || (e as Error)?.name === "AbortError") return;
      gone();
    }
  };

  ms.addEventListener("sourceclose", () => gone());

  if (how.managed) {
    ms.addEventListener("startstreaming", () => { held = false; last = Date.now(); });
    ms.addEventListener("endstreaming", () => { held = true; });
  }

  ms.addEventListener("sourceopen", () => {
    if (closed) return;
    try {
      sb = ms.addSourceBuffer(MIME);
      // Le MP3 ne porte pas d'horodatage : les morceaux se suivent.
      sb.mode = "sequence";
      sb.addEventListener("updateend", () => { trim(); push(); });
      sb.addEventListener("error", () => gone());
    } catch {
      gone();
      return;
    }
    void pump();
  }, { once: true });

  // Robinet fermé par le système : on ne compte pas ce silence-là.
  return { stop, fed: () => (held ? Date.now() : last) };
}
