import Link from "next/link";
import { Dial } from "@/components/Dial";
import { Photo } from "@/components/Photo";
import { PlayButton } from "@/components/PlayButton";
import { OnAir } from "@/components/Schedule";
import { TeamMember } from "@/components/TeamMember";
import { hosts } from "@/content/station";
import { getPage, pageMetadata, type PageProps } from "@/lib/page";

export async function generateMetadata(props: PageProps) {
  const { lang, t } = await getPage(props);
  return pageMetadata(lang, "", "Radio Latibonit 91.1 FM, La Majuscule", t.home.description);
}

export default async function Home(props: PageProps) {
  const { lang, t } = await getPage(props);
  const link = "tap mt-5 text-lg font-bold text-leaf underline decoration-2 underline-offset-8";
  return (
    <>
      <section className="bg-leaf text-white">
        <div className="wrap grid gap-x-10 gap-y-5 py-8 sm:grid-cols-[1.3fr_1fr] sm:items-end sm:py-14 lg:grid-cols-[1.5fr_1fr] lg:gap-x-16 short:py-6">
          <h1 className="sign text-[clamp(2.9rem,15vw,5rem)] sm:text-[clamp(3rem,9vw,7.5rem)] leading-[0.92]">Radio<br />Latibonit</h1>
          <div>
            <p className="max-w-xl leading-relaxed lg:text-lg short:text-sm">{t.home.description}</p>
            <OnAir label={t.home.onAir} />
            <PlayButton t={t.player} className="mt-5 w-full justify-center sm:w-auto lg:mt-7 short:mt-4" />
          </div>
        </div>
      </section>
      <Dial t={t.player} />

      <section className="wrap py-12 sm:py-24">
        <h2 className="sign text-[clamp(1.8rem,4.2vw,3rem)]">{t.home.team}</h2>
        <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
          {hosts.map((m) => <TeamMember key={m.name} member={m} lang={lang} />)}
        </div>
        <Link href={`/${lang}/equipe`} className={link}>{t.home.allTeam}</Link>
      </section>

      <section className="bg-sky">
        <div className="wrap grid items-center gap-8 py-12 sm:py-24 lg:grid-cols-2 lg:gap-16">
          <Photo src="/images/saint-marc.webp" alt={t.about.photo} className="aspect-3/2 w-full object-cover" fallback={<div className="aspect-3/2 bg-navy/10" />} />
          <div>
            <h2 className="sign text-[clamp(1.8rem,4.2vw,3rem)]">{t.home.about}</h2>
            <p className="mt-6 max-w-prose text-lg leading-relaxed">{t.about.p1}</p>
            <Link href={`/${lang}/a-propos`} className={link}>{t.home.moreAbout}</Link>
          </div>
        </div>
      </section>

      <section className="bg-maize">
        <div className="wrap flex flex-wrap items-center justify-between gap-6 py-12">
          <h2 className="sign max-w-2xl text-[clamp(1.6rem,3.6vw,2.6rem)]">{t.home.ads}</h2>
          <Link href={`/${lang}/publicite`} className="inline-flex min-h-14 w-full items-center justify-center rounded-lg sm:w-auto bg-navy px-6 text-lg font-bold text-white transition-colors hover:bg-leaf-deep">{t.home.adsLink}</Link>
        </div>
      </section>
    </>
  );
}
