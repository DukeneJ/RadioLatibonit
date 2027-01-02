import type { ReactNode } from "react";
import { PageTitle } from "@/components/PageTitle";
import { station } from "@/content/station";
import { getPage, pageMetadata, type PageProps } from "@/lib/page";

export async function generateMetadata(props: PageProps) {
  const { lang, t } = await getPage(props);
  return pageMetadata(lang, "contact", t.contact.title, t.contact.description);
}

function Row({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="grid gap-x-10 gap-y-3 border-b border-navy/20 py-5 sm:py-8 md:grid-cols-[18rem_1fr]">
      <div>
        <h2 className="text-xl font-bold">{title}</h2>
        {note && <p className="mt-1">{note}</p>}
      </div>
      <div className="text-[clamp(1.15rem,2.6vw,1.6rem)] leading-snug font-bold">{children}</div>
    </section>
  );
}

export default async function Contact(props: PageProps) {
  const { lang, t } = await getPage(props);
  const c = t.contact;
  const link = "tap text-leaf underline decoration-2 underline-offset-6";
  const map = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${station.address.street}, ${station.address.city}, Haiti`)}`;
  return (
    <>
      <PageTitle>{c.title}</PageTitle>
      <div className="wrap py-4 sm:py-12">
        <Row title={c.phone}>{station.phones.map((p) => <div key={p.href}><a href={p.href} className={link}>{p.label}</a></div>)}</Row>
        <Row title={c.direction}><a href={station.direction.href} className={link}>{station.direction.label}</a></Row>
        <Row title={c.whatsapp} note={c.whatsappNote}><a href={`https://wa.me/${station.whatsapp.number}`} target="_blank" rel="noreferrer" className={link}>{station.whatsapp.label}</a></Row>
        <Row title={c.email} note={c.emailNote}>
          {[station.email, station.emailAlt].map((address) => (
            <div key={address}><a href={`mailto:${address}`} className={link}>{address}</a></div>
          ))}
        </Row>
        <Row title={c.address}>
          <address className="not-italic">{station.address.street}<br />{station.address.city}, {station.address.country[lang]}<br />{c.postal} {station.address.postalCode}</address>
          <a href={map} target="_blank" rel="noreferrer" className={`${link} mt-2`}>{c.map}</a>
        </Row>
        <Row title={c.follow}>
          <a href={station.facebook} target="_blank" rel="noreferrer" className={`${link} mr-8`}>Facebook</a>
          <a href={station.youtube} target="_blank" rel="noreferrer" className={link}>YouTube</a>
        </Row>
      </div>
    </>
  );
}
