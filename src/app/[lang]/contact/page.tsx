import type { ReactNode } from "react";
import { PageTitle } from "@/components/PageTitle";
import { station } from "@/content/station";
import { getPage, pageMetadata, type PageProps } from "@/lib/page";

export async function generateMetadata(props: PageProps) {
  const { lang, t } = await getPage(props);
  return pageMetadata(lang, "contact", t.contact.title, t.contact.description);
}

const icon = "size-5 shrink-0";

const Phone = () => (
  <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={icon}>
    <path d="M6.6 3h3l1.5 4-2 1.4a13 13 0 0 0 6.5 6.5l1.4-2 4 1.5v3a2 2 0 0 1-2.2 2A17.5 17.5 0 0 1 4.6 5.2 2 2 0 0 1 6.6 3Z" />
  </svg>
);

const Desk = () => (
  <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={icon}>
    <circle cx="12" cy="8" r="3.4" />
    <path d="M4.5 20a7.5 7.5 0 0 1 15 0" />
  </svg>
);

const Chat = () => (
  <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={icon}>
    <path d="M20 12a8 8 0 0 1-11.8 7L4 20l1-4.2A8 8 0 1 1 20 12Z" />
  </svg>
);

const Mail = () => (
  <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={icon}>
    <rect x="3" y="5" width="18" height="14" rx="2.5" />
    <path d="m3.8 7 7.1 5a2 2 0 0 0 2.2 0l7.1-5" />
  </svg>
);

const Pin = () => (
  <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-5 shrink-0 text-maize">
    <path d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11Z" />
    <circle cx="12" cy="10" r="2.6" />
  </svg>
);

/** Une façon de joindre la station : l'icône, l'intitulé, puis les adresses. */
function Card({ title, note, glyph, children }: { title: string; note?: string; glyph: ReactNode; children: ReactNode }) {
  return (
    <article className="rounded-2xl border border-navy/12 bg-white p-5 transition-colors hover:border-navy/35 sm:p-6">
      <div className="flex items-center gap-3">
        <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-sky text-navy">{glyph}</span>
        <div>
          <h2 className="text-lg font-bold">{title}</h2>
          {note && <p className="text-sm text-navy/65">{note}</p>}
        </div>
      </div>
      <div className="mt-4">{children}</div>
    </article>
  );
}

/**
 * Valeur à toucher : assez grande pour le doigt, soulignée en vert.
 *
 * Une adresse email est longue et n'a pas d'espace où se couper : elle est
 * d'un cran plus petite, et ne se coupe au milieu qu'en dernier recours.
 */
function Value({ href, external, long, children }: { href: string; external?: boolean; long?: boolean; children: ReactNode }) {
  const out = external ? { target: "_blank", rel: "noreferrer" } : {};
  return (
    <a
      href={href} {...out}
      className={`tap font-bold [overflow-wrap:anywhere] underline decoration-leaf decoration-2 underline-offset-[6px] transition-colors hover:text-leaf ${long ? "text-base sm:text-lg" : "text-lg sm:text-xl"}`}
    >
      {children}
    </a>
  );
}

export default async function Contact(props: PageProps) {
  const { lang, t } = await getPage(props);
  const c = t.contact;
  const map = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${station.address.street}, ${station.address.city}, Haiti`)}`;
  const social = "inline-flex min-h-11 items-center rounded-lg border-2 border-white/45 px-5 font-bold transition-colors hover:border-white hover:bg-white hover:text-navy";
  return (
    <>
      <PageTitle tone="navy" intro={c.intro}>{c.title}</PageTitle>

      <div className="wrap grid gap-5 py-10 sm:py-14 lg:grid-cols-[1.35fr_1fr] lg:gap-7">
        <div className="grid gap-5 sm:grid-cols-2 sm:content-start">
          <Card title={c.phone} glyph={<Phone />}>
            <ul className="space-y-0.5">
              {station.phones.map((p) => <li key={p.href}><Value href={p.href}>{p.label}</Value></li>)}
            </ul>
          </Card>

          <Card title={c.direction} glyph={<Desk />}>
            <Value href={station.direction.href}>{station.direction.label}</Value>
          </Card>

          <Card title={c.whatsapp} note={c.whatsappNote} glyph={<Chat />}>
            <Value href={`https://wa.me/${station.whatsapp.number}`} external>{station.whatsapp.label}</Value>
          </Card>

          <Card title={c.email} note={c.emailNote} glyph={<Mail />}>
            <ul className="space-y-0.5">
              {[station.email, station.emailAlt].map((a) => (
                <li key={a}><Value href={`mailto:${a}`} long>{a}</Value></li>
              ))}
            </ul>
          </Card>
        </div>

        {/* Le studio : l'adresse, et de quoi s'y rendre ou nous suivre. */}
        <section className="flex flex-col gap-7 rounded-2xl bg-navy p-6 text-white sm:p-8">
          <div>
            <h2 className="flex items-center gap-2 text-xs font-bold tracking-[0.18em] text-maize uppercase">
              <Pin />
              {c.address}
            </h2>
            <address className="sign mt-4 text-[clamp(1.5rem,3.4vw,2rem)] not-italic">
              {station.address.street}<br />
              {station.address.city}, {station.address.country[lang]}
            </address>
            <p className="mt-3 text-white/75">{c.postal} {station.address.postalCode}</p>
            <a
              href={map} target="_blank" rel="noreferrer"
              className="mt-6 inline-flex min-h-12 items-center rounded-lg bg-maize px-5 font-bold text-navy transition-colors hover:bg-white"
            >
              {c.map}
            </a>
          </div>

          <div className="mt-auto border-t border-white/20 pt-6">
            <h2 className="text-xs font-bold tracking-[0.18em] text-maize uppercase">{c.follow}</h2>
            <div className="mt-4 flex flex-wrap gap-3">
              <a href={station.facebook} target="_blank" rel="noreferrer" className={social}>Facebook</a>
              <a href={station.youtube} target="_blank" rel="noreferrer" className={social}>YouTube</a>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
