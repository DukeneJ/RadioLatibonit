import { AdForm } from "@/components/AdForm";
import { PageTitle } from "@/components/PageTitle";
import { station } from "@/content/station";
import { getPage, pageMetadata, type PageProps } from "@/lib/page";

export async function generateMetadata(props: PageProps) {
  const { lang, t } = await getPage(props);
  return pageMetadata(lang, "publicite", t.nav.publicite, t.ads.description);
}

export default async function Ads(props: PageProps) {
  const { t } = await getPage(props);
  const link = "tap font-bold text-leaf underline underline-offset-4 break-all";
  return (
    <>
      <PageTitle intro={t.ads.intro}>{t.ads.title}</PageTitle>
      <div className="wrap grid gap-10 py-10 sm:py-20 lg:grid-cols-[1.4fr_1fr]">
        <section>
          <h2 className="sign mb-6 text-2xl sm:mb-8 sm:text-3xl">{t.ads.form}</h2>
          <AdForm t={t.ads} />
        </section>
        <section className="self-start bg-sky p-5 sm:p-7 text-lg">
          <h2 className="text-xl font-bold">{t.ads.other}</h2>
          <ul className="mt-4 space-y-1">
            {station.phones.map((p) => <li key={p.href}><a href={p.href} className={link}>{p.label}</a></li>)}
            {[station.email, station.emailAlt].map((a) => <li key={a}><a href={`mailto:${a}`} className={link}>{a}</a></li>)}
          </ul>
        </section>
      </div>
    </>
  );
}
