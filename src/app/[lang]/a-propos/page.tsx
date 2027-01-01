import { PageTitle } from "@/components/PageTitle";
import { Photo } from "@/components/Photo";
import { getPage, pageMetadata, type PageProps } from "@/lib/page";

export async function generateMetadata(props: PageProps) {
  const { lang, t } = await getPage(props);
  return pageMetadata(lang, "a-propos", t.nav["a-propos"], t.about.description);
}

export default async function About(props: PageProps) {
  const { t } = await getPage(props);
  return (
    <>
      <PageTitle>{t.about.title}</PageTitle>
      <div className="wrap grid gap-10 py-10 sm:py-20 lg:grid-cols-2 lg:gap-16">
        <div className="max-w-prose space-y-6 text-lg leading-relaxed">
          <p>{t.about.p1}</p>
          <p>{t.about.p2}</p>
          <p>{t.about.p3}</p>
        </div>
        <div>
          <Photo src="/images/saint-marc.webp" alt={t.about.photo} className="aspect-3/2 w-full object-cover" fallback={<div className="aspect-3/2 bg-sky" />} />
          <h2 className="sign mt-10 text-2xl">{t.about.coverage}</h2>
          <p className="mt-3 max-w-prose text-lg leading-relaxed">{t.about.coverageText}</p>
        </div>
      </div>
    </>
  );
}
