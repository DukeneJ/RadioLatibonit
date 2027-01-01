import { Dial } from "@/components/Dial";
import { PlayButton } from "@/components/PlayButton";
import { OnAir } from "@/components/Schedule";
import { station } from "@/content/station";
import { getPage, pageMetadata, type PageProps } from "@/lib/page";

export async function generateMetadata(props: PageProps) {
  const { lang, t } = await getPage(props);
  return pageMetadata(lang, "direct", t.nav.direct, t.direct.description);
}

export default async function Direct(props: PageProps) {
  const { t } = await getPage(props);
  const button = "inline-flex min-h-14 items-center justify-center rounded-lg border-2 border-navy px-4 text-center text-lg sm:px-6 font-bold transition-colors hover:bg-navy hover:text-white";
  return (
    <>
      <section className="bg-leaf text-white">
        <div className="wrap py-9 sm:py-16 short:py-6">
          <h1 className="sign text-[clamp(2.1rem,6vw,4.25rem)]">{t.direct.title}</h1>
          <OnAir label={t.home.onAir} />
          <PlayButton t={t.player} className="mt-6 w-full justify-center sm:w-auto" />
        </div>
      </section>
      <Dial t={t.player} />
      <section className="wrap py-12 sm:py-16">
        <h2 className="sign text-3xl">{t.direct.talk}</h2>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-4">
          {station.phones.map((p) => <a key={p.href} href={p.href} className={button}>{t.direct.call} {p.label}</a>)}
          <a href={`https://wa.me/${station.whatsapp.number}`} target="_blank" rel="noreferrer" className={button}>{t.direct.voice}</a>
        </div>
      </section>
    </>
  );
}
