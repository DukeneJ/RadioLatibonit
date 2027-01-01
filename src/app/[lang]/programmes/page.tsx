import { PageTitle } from "@/components/PageTitle";
import { Schedule } from "@/components/Schedule";
import { getPage, pageMetadata, type PageProps } from "@/lib/page";

export async function generateMetadata(props: PageProps) {
  const { lang, t } = await getPage(props);
  return pageMetadata(lang, "programmes", t.programmes.title, t.programmes.description);
}

export default async function Programmes(props: PageProps) {
  const { lang, t } = await getPage(props);
  return (
    <>
      <PageTitle>{t.programmes.title}</PageTitle>
      <section className="wrap py-10 sm:py-20"><Schedule lang={lang} t={t.programmes} /></section>
    </>
  );
}
