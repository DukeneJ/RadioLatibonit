import { Dial } from "@/components/Dial";
import { LiveVideo } from "@/components/LiveVideo";
import { PlayButton } from "@/components/PlayButton";
import { OnAir } from "@/components/Schedule";
import { station } from "@/content/station";
import { getPage, pageMetadata, type PageProps } from "@/lib/page";

export async function generateMetadata(props: PageProps) {
  const { lang, t } = await getPage(props);
  return pageMetadata(lang, "direct", t.nav.direct, t.direct.description);
}

function PhoneIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="size-5">
      <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.12.9.35 1.8.67 2.6a2 2 0 0 1-.45 2.1L8.1 9.6a16 16 0 0 0 6 6l1.2-1.2a2 2 0 0 1 2.1-.45c.84.32 1.7.55 2.6.67a2 2 0 0 1 1.7 2Z" />
    </svg>
  );
}

function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className="size-5">
      <path d="M12 2a10 10 0 0 0-8.6 15l-1.3 4.7 4.8-1.3A10 10 0 1 0 12 2Zm5.8 14.2c-.25.7-1.45 1.33-2 1.4-.53.07-1.18.1-1.9-.12a17 17 0 0 1-1.72-.64c-3.03-1.3-5-4.35-5.16-4.55-.15-.2-1.23-1.63-1.23-3.1 0-1.48.78-2.2 1.05-2.5.27-.3.58-.38.78-.38h.56c.18 0 .42-.07.66.5l.9 2.18c.08.15.13.33.03.53-.1.2-.15.32-.3.5l-.45.52c-.15.15-.3.31-.13.61.18.3.78 1.29 1.67 2.08 1.15 1.03 2.12 1.35 2.42 1.5.3.15.48.13.65-.08l.93-1.08c.21-.25.39-.2.65-.1l1.86.88c.27.13.45.2.52.31.07.12.07.67-.18 1.37Z" />
    </svg>
  );
}

export default async function Direct(props: PageProps) {
  const { lang, t } = await getPage(props);
  const card = "group flex items-center gap-4 rounded-2xl border border-navy/12 bg-white p-5 transition-colors hover:border-navy hover:bg-navy hover:text-white";
  const badge = "grid size-11 shrink-0 place-items-center rounded-full bg-sky text-navy transition-colors group-hover:bg-maize";
  return (
    <>
      <section className="bg-navy text-white">
        <div className="wrap py-10 sm:py-16 short:py-6">
          <p className="flex items-center gap-3 text-xs font-bold tracking-[0.18em] text-maize uppercase sm:text-sm">
            <span aria-hidden className="size-2.5 shrink-0 rounded-full bg-signal ring-2 ring-white/90" />
            {station.frequency} FM · {station.address.city}, {station.address.country[lang]}
          </p>
          <h1 className="sign mt-4 text-[clamp(2.1rem,6vw,4.25rem)]">{t.direct.title}</h1>
          <OnAir label={t.home.onAir} />

          {/* N'apparaît que si une vidéo est effectivement diffusée. */}
          <LiveVideo t={t.direct} />

          <PlayButton t={t.player} className="mt-8 w-full justify-center sm:w-auto" />
        </div>
      </section>

      <Dial t={t.player} />

      <section className="wrap py-12 sm:py-20">
        <h2 className="sign text-[clamp(1.8rem,4.2vw,3rem)]">{t.direct.talk}</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {station.phones.map((p) => (
            <a key={p.href} href={p.href} className={card}>
              <span className={badge}><PhoneIcon /></span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold opacity-70">{t.direct.call}</span>
                <span className="block truncate text-lg font-bold">{p.label}</span>
              </span>
            </a>
          ))}
          <a href={`https://wa.me/${station.whatsapp.number}`} target="_blank" rel="noreferrer" className={card}>
            <span className={badge}><WhatsAppIcon /></span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold opacity-70">WhatsApp</span>
              <span className="block text-lg font-bold">{t.direct.voice}</span>
            </span>
          </a>
        </div>
      </section>
    </>
  );
}
