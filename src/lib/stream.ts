"use client";

const MIME = "audio/mpeg";
/** Avance gardée en mémoire : un direct ne finit jamais, il faut élaguer. */
const KEEP_S = 45;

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

export type Feed = { stop: () => void };

/**
 * Remplit l'élément <audio> nous-mêmes au lieu de lui passer l'adresse.
 *
 * Laissé seul devant ce flux, le navigateur attend près de cinq secondes
 * avant le premier son : il veut beaucoup d'avance avant de commencer.
 * Mesuré sur un <audio> nu, sans rien de notre code autour. En lui donnant
 * les morceaux à mesure qu'ils arrivent, le son part dès les premiers.
 *
 * Le serveur envoie d'un coup quelques secondes de son au moment où l'on se
 * branche : cette avance devient notre réserve contre les coupures.
 */
export function feed(el: HTMLAudioElement, url: string, lost: () => void): Feed {
  const abort = new AbortController();
  const how = maker()!;
  const ms = new how.make();
  const waiting: Uint8Array<ArrayBuffer>[] = [];
  let sb: SourceBuffer | null = null;
  let closed = false;
  let address: string | null = null;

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
    abort.abort();
    if (address) URL.revokeObjectURL(address);
  };

  const cut = (hard = false) => {
    if (!sb || sb.updating || !sb.buffered.length) return;
    const from = sb.buffered.start(0);
    const until = el.currentTime - (hard ? 10 : KEEP_S);
    if (until > from) {
      try { sb.remove(from, until); } catch { /* rien à jeter */ }
    }
  };

  const push = () => {
    if (!sb || sb.updating || !waiting.length) return;
    try {
      sb.appendBuffer(waiting.shift()!);
    } catch {
      // Mémoire pleine : on jette le passé, le morceau repassera.
      cut(true);
    }
  };

  ms.addEventListener("sourceopen", async () => {
    if (closed) return;
    try {
      sb = ms.addSourceBuffer(MIME);
      // Le MP3 ne porte pas d'horodatage : les morceaux se suivent.
      sb.mode = "sequence";
      sb.addEventListener("updateend", () => { cut(); push(); });

      const res = await fetch(url, { signal: abort.signal, cache: "no-store" });
      if (!res.ok || !res.body) throw new Error(`réponse ${res.status}`);
      const reader = res.body.getReader();
      for (;;) {
        const { done, value } = await reader.read();
        if (closed) return;
        if (done) break;
        waiting.push(value as Uint8Array<ArrayBuffer>);
        push();
      }
      if (!closed) lost();
    } catch (e) {
      if (!closed && (e as Error)?.name !== "AbortError") lost();
    }
  }, { once: true });

  return { stop };
}
