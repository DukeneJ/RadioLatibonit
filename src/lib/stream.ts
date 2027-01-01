"use client";

const MIME = "audio/mpeg";
/** Avance gardée en mémoire : un direct ne finit jamais, il faut élaguer. */
const KEEP_S = 45;

/** Le navigateur sait-il recevoir le flux morceau par morceau ? */
export function canFeed() {
  return (
    typeof MediaSource !== "undefined" &&
    typeof MediaSource.isTypeSupported === "function" &&
    MediaSource.isTypeSupported(MIME)
  );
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
  const ms = new MediaSource();
  const address = URL.createObjectURL(ms);
  const waiting: Uint8Array<ArrayBuffer>[] = [];
  let sb: SourceBuffer | null = null;
  let closed = false;

  // Posé tout de suite : l'appel à play() doit suivre le clic sans attendre,
  // sinon le navigateur n'y voit plus un geste de l'auditeur.
  el.src = address;

  const stop = () => {
    if (closed) return;
    closed = true;
    abort.abort();
    URL.revokeObjectURL(address);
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
