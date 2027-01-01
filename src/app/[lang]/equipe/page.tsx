import { PageTitle } from "@/components/PageTitle";
import { TeamMember } from "@/components/TeamMember";
import { hosts, management } from "@/content/station";
import { getPage, pageMetadata, type PageProps } from "@/lib/page";

export async function generateMetadata(props: PageProps) {
  const { lang, t } = await getPage(props);
  return pageMetadata(lang, "equipe", t.team.title, t.team.description);
}

export default async function Equipe(props: PageProps) {
  const { lang, t } = await getPage(props);
  const grid = "mt-8 grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4";
  return (
    <>
      <PageTitle>{t.team.title}</PageTitle>
      <div className="wrap space-y-14 py-10 sm:py-20">
        <section>
          <h2 className="sign text-2xl sm:text-3xl">{t.team.management}</h2>
          <div className={grid}>{management.map((m) => <TeamMember key={m.name} member={m} lang={lang} />)}</div>
        </section>
        <section>
          <h2 className="sign text-2xl sm:text-3xl">{t.team.hosts}</h2>
          <div className={grid}>{hosts.map((m) => <TeamMember key={m.name} member={m} lang={lang} />)}</div>
        </section>
      </div>
    </>
  );
}
