import type { ReactNode } from "react";

export function PageTitle({ children, intro }: { children: ReactNode; intro?: string }) {
  return (
    <div className="bg-leaf text-white">
      <div className="wrap py-9 sm:py-16 short:py-7">
        <h1 className="sign text-[clamp(2.1rem,6vw,4.25rem)]">{children}</h1>
        {intro && <p className="mt-4 max-w-2xl text-lg sm:mt-6 sm:text-xl leading-relaxed">{intro}</p>}
      </div>
    </div>
  );
}
