"use client";

import type { Dictionary } from "@/lib/i18n";
import { usePlayer } from "@/lib/player";

const MIN = 88;
const MAX = 95;
const at = (mhz: number) => `${((mhz - MIN) / (MAX - MIN)) * 100}%`;
const ticks = Array.from({ length: (MAX - MIN) * 10 + 1 }, (_, i) => i);

export function Dial({ t }: { t: Dictionary["player"] }) {
  const { status } = usePlayer();
  return (
    <div className="overflow-hidden bg-maize text-navy">
      <div role="img" aria-label={t.dial} className="wrap relative pt-5 sm:pt-7 short:pt-4">
        <div className="relative h-[clamp(4.5rem,14vw,10.5rem)]">
          <p className="sign absolute top-0 -translate-x-1/2 text-[clamp(4.5rem,15vw,11rem)] whitespace-nowrap tabular-nums" style={{ left: at(91.1) }}>
            91.1
          </p>
          <p className="sign absolute top-1 right-0 text-[clamp(1.4rem,4vw,3rem)]">FM</p>
        </div>
        <div className="relative mt-4 h-20 sm:h-24">
          {ticks.map((i) => (
            <span
              key={i}
              className={`absolute top-0 w-0.5 -translate-x-1/2 bg-navy ${i % 10 === 0 ? "h-9" : i % 5 === 0 ? "h-6" : "h-3.5"} ${i % 5 ? "max-sm:hidden" : ""}`}
              style={{ left: `${(i / (ticks.length - 1)) * 100}%` }}
            />
          ))}
          {Array.from({ length: MAX - MIN + 1 }, (_, i) => MIN + i).map((mhz) => (
            <span
              key={mhz}
              className={`absolute top-11 text-base font-bold tabular-nums sm:text-lg ${mhz === MIN ? "" : mhz === MAX ? "-translate-x-full" : "-translate-x-1/2"}`}
              style={{ left: at(mhz) }}
            >
              {mhz}
            </span>
          ))}
          <span
            data-status={status}
            className="needle absolute -top-3 h-[3.25rem] w-1.5 -translate-x-1/2 rounded-full bg-signal"
            style={{ left: at(status === "playing" ? 91.1 : 88.5) }}
          />
        </div>
      </div>
    </div>
  );
}
