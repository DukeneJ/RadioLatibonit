import { PageTitle } from "@/components/PageTitle";
import { TeamMember } from "@/components/TeamMember";
import { hosts, management } from "@/content/station";
import { getPage, pageMetadata, type PageProps } from "@/lib/page";

export async function generateMetadata(props: PageProps) {
  const { lang, t } = await getPage(props);
  return pageMetadata(lang, "equipe", t.team.title, t.team.description);
}

function SectionTitle({ children }: { children: string }) {
  return (
    <div className="flex items-center gap-5">
      <h2 className="sign shrink-0 text-2xl sm:text-3xl">{children}</h2>
      <span aria-hidden className="h-px flex-1 bg-navy/15" />
    </div>
  );
}

export default async function Equipe(props: PageProps) {
  const { lang, t } = await getPage(props);
  return (
    <>
      <PageTitle tone="navy" intro={t.team.description}>{t.team.title}</PageTitle>
      <div className="wrap space-y-16 py-12 sm:space-y-20 sm:py-20">
        <section>
          <SectionTitle>{t.team.management}</SectionTitle>
          {/* La direction compte peu de personnes : cadre plus étroit, cartes plus grandes. */}
          <div className="mt-8 grid max-w-3xl gap-5 sm:grid-cols-2 sm:gap-7">
            {management.map((m) => <TeamMember key={m.name} member={m} lang={lang} />)}
          </div>
        </section>
        <section>
          <SectionTitle>{t.team.hosts}</SectionTitle>
          <div className="mt-8 grid grid-cols-2 gap-5 sm:gap-7 lg:grid-cols-4">
            {hosts.map((m) => <TeamMember key={m.name} member={m} lang={lang} />)}
          </div>
        </section>
      </div>
    </>
  );
}
