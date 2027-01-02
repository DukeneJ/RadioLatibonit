"use client";

import { useEffect, useRef, useState } from "react";
import { diagnostics } from "@/lib/player";

/**
 * Le journal du lecteur, lisible sur un téléphone.
 *
 * Le lecteur garde en mémoire ce qui lui arrive, mais on ne le lisait qu'avec
 * la console du navigateur — impossible sur un téléphone sans le brancher à un
 * ordinateur. Avec ?journal dans l'adresse, il s'affiche dans la page : une
 * capture d'écran suffit alors à dire ce qui s'est passé.
 *
 * Sans ce paramètre, rien n'est rendu et rien ne tourne.
 */
export function Journal() {
  const [on, setOn] = useState(false);
  const [lines, setLines] = useState<string[]>([]);
  const [vitals, setVitals] = useState("");
  const box = useRef<HTMLPreElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!new URLSearchParams(window.location.search).has("journal")) return;
    setOn(true);

    const read = () => {
      setLines(diagnostics().map((n) => {
        const { at, what, ...rest } = n;
        const extra = Object.entries(rest).map(([k, v]) => `${k}=${v}`).join("  ");
        return `${at}  ${what}${extra ? "   " + extra : ""}`;
      }));
      const a = document.querySelector("audio");
      if (!a) { setVitals("aucun élément audio"); return; }
      const b = a.buffered;
      const cushion = b.length ? (b.end(b.length - 1) - a.currentTime).toFixed(1) : "0";
      setVitals(
        [
          a.paused ? "en pause" : "joue",
          `réserve ${cushion}s`,
          `lu ${a.currentTime.toFixed(0)}s`,
          `prêt ${a.readyState}`,
          `réseau ${a.networkState}`,
          `morceaux ${b.length}`,
          a.src.startsWith("blob:") ? "voie directe" : "voie simple",
          `éléments ${document.querySelectorAll("audio").length}`,
        ].join(" · ")
      );
    };

    read();
    const iv = setInterval(read, 1_000);
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    if (box.current) box.current.scrollTop = box.current.scrollHeight;
  }, [lines]);

  if (!on) return null;

  return (
    <aside aria-label="Journal du lecteur" className="border-t-2 border-maize bg-navy px-4 py-3 text-white">
      <p className="font-mono text-xs text-maize">{vitals}</p>
      <pre ref={box} className="mt-2 max-h-56 overflow-y-auto whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-white/80">
        {lines.length ? lines.join("\n") : "rien pour l'instant — appuyez sur écouter"}
      </pre>
    </aside>
  );
}
