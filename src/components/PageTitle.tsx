import type { ReactNode } from "react";

/** En-tête de page. « navy » pour les pages où l'on veut le ton du bandeau d'accueil. */
export function PageTitle({ children, intro, tone = "leaf" }: { children: ReactNode; intro?: string; tone?: "leaf" | "navy" }) {
  return (
    <div className={tone === "navy" ? "bg-navy text-white" : "bg-leaf text-white"}>
      <div className="wrap py-9 sm:py-16 short:py-7">
        <h1 className="sign text-[clamp(2.1rem,6vw,4.25rem)]">{children}</h1>
        {intro && <p className="mt-4 max-w-2xl text-lg leading-relaxed sm:mt-6 sm:text-xl">{intro}</p>}
      </div>
    </div>
  );
}
