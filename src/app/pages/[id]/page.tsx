import Link from "next/link";
import { notFound } from "next/navigation";
import LangSwitch from "@/components/LangSwitch";
import Review from "@/components/Review";
import Retry from "@/components/Retry";
import { hasKey } from "@/lib/ai";
import { T } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { listPages } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function PageView({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const lang = await getLang();
  const t = T[lang];
  const pages = await listPages();
  const i = pages.findIndex((p) => p.id === id);
  if (i < 0) notFound();
  const page = pages[i];
  if (page.status === "waiting" || page.status === "error") {
    return (
      <main className="list">
        <header className="bar">
          <Link href="/pages">{t.pagesBack}</Link>
          <h1>{t.notReadYet}</h1>
          <LangSwitch lang={lang} />
        </header>
        {page.image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="wait" src={page.image} alt={t.photoAlt} />
        )}
        <Retry id={page.id} error={page.error} lang={lang} />
      </main>
    );
  }
  return <Review key={page.id} page={page} prevId={pages[i - 1]?.id ?? null} nextId={pages[i + 1]?.id ?? null} aiKey={hasKey()} lang={lang} />;
}
