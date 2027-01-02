import Link from "next/link";
import { Dial } from "@/components/Dial";
import { Photo } from "@/components/Photo";
import { PlayButton } from "@/components/PlayButton";
import { OnAir } from "@/components/Schedule";
import { TeamMember } from "@/components/TeamMember";
import { hosts, station } from "@/content/station";
import { getPage, pageMetadata, type PageProps } from "@/lib/page";

export async function generateMetadata(props: PageProps) {
  const { lang, t } = await getPage(props);
  return pageMetadata(lang, "", "Radio Latibonit 91.1 FM, La Majuscule", t.home.description);
}

export default async function Home(props: PageProps) {
  const { lang, t } = await getPage(props);
  const link = "tap mt-5 text-lg font-bold text-leaf underline decoration-2 underline-offset-8";
  const heading = "sign text-[clamp(1.8rem,4.2vw,3rem)]";
  return (
    <>
      {/* Bandeau : le bas de la photo de Saint-Marc, assombri pour que le texte reste lisible. */}
      <section className="relative isolate flex min-h-[clamp(28rem,78vh,44rem)] items-end overflow-hidden bg-navy text-white short:min-h-[22rem]">
        <Photo
          src="/images/hero.webp"
          alt=""
          eager
          className="absolute inset-0 -z-20 size-full object-cover object-center"
          fallback={<div className="absolute inset-0 -z-20 bg-leaf" />}
        />
        {/* Voile léger partout, puis dégradé qui s'épaissit sous le texte. */}
        <div aria-hidden className="absolute inset-0 -z-10 bg-navy/30" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-navy via-navy/80 to-transparent" />

        <div className="wrap py-12 sm:py-16 short:py-7">
          <p className="flex items-center gap-3 text-xs font-bold tracking-[0.18em] text-maize uppercase sm:text-sm">
            <span aria-hidden className="size-2.5 shrink-0 rounded-full bg-signal ring-2 ring-white/90" />
            {station.frequency} FM · {station.address.city}, {station.address.country[lang]}
          </p>

          <h1 className="sign mt-4 text-[clamp(2.9rem,14vw,7rem)] leading-[0.88] sm:mt-5 short:text-[clamp(2.4rem,9vw,3.5rem)]">
            Radio<br />Latibonit
          </h1>
          <p className="sign mt-3 text-[clamp(1.2rem,4.5vw,2.1rem)] text-maize">{station.slogan}</p>

          <p className="mt-6 max-w-2xl leading-relaxed text-white/90 sm:text-lg short:mt-3 short:text-sm">
            {t.home.description}
          </p>

          <OnAir label={t.home.onAir} />

          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4 short:mt-4">
            <PlayButton t={t.player} className="w-full justify-center sm:w-auto" />
            <Link
              href={`/${lang}/programmes`}
              className="inline-flex min-h-14 w-full items-center justify-center rounded-lg border-2 border-white/60 px-6 text-lg font-bold text-white transition-colors hover:border-white hover:bg-white hover:text-navy sm:w-auto"
            >
              {t.nav.programmes}
            </Link>
          </div>
        </div>
      </section>

      <Dial t={t.player} />

      <section className="wrap py-12 sm:py-24">
        <h2 className={heading}>{t.home.team}</h2>
        <div className="mt-8 grid grid-cols-2 gap-5 sm:gap-7 lg:grid-cols-4">
          {hosts.map((m) => <TeamMember key={m.name} member={m} lang={lang} />)}
        </div>
        <Link href={`/${lang}/equipe`} className={link}>{t.home.allTeam}</Link>
      </section>

      <section className="bg-sky">
        <div className="wrap grid items-center gap-10 py-12 sm:py-24 lg:grid-cols-2 lg:gap-16">
          <div>
            <h2 className={heading}>{t.home.about}</h2>
            <p className="mt-6 max-w-prose text-lg leading-relaxed">{t.about.p1}</p>
            <Link href={`/${lang}/a-propos`} className={link}>{t.home.moreAbout}</Link>
          </div>
          {/* Fréquence et zone de diffusion, au lieu de répéter la photo du haut. */}
          <div className="rounded-2xl bg-navy p-8 text-white sm:p-10">
            <p className="sign text-[clamp(3.5rem,11vw,5.5rem)] leading-none tabular-nums">
              {station.frequency}
              <span className="ml-3 text-[0.4em] align-top">FM</span>
            </p>
            <hr className="my-7 border-white/25" />
            <h3 className="text-sm font-bold tracking-[0.18em] text-maize uppercase">{t.about.coverage}</h3>
            <p className="mt-3 leading-relaxed text-white/90">{t.about.coverageText}</p>
          </div>
        </div>
      </section>

      <section className="bg-maize">
        <div className="wrap flex flex-wrap items-center justify-between gap-6 py-12">
          <h2 className="sign max-w-2xl text-[clamp(1.6rem,3.6vw,2.6rem)]">{t.home.ads}</h2>
          <Link href={`/${lang}/publicite`} className="inline-flex min-h-14 w-full items-center justify-center rounded-lg bg-navy px-6 text-lg font-bold text-white transition-colors hover:bg-leaf-deep sm:w-auto">{t.home.adsLink}</Link>
        </div>
      </section>
    </>
  );
}
