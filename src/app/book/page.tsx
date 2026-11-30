import Link from "next/link";
import LangSwitch from "@/components/LangSwitch";
import PrintButton from "@/components/PrintButton";
import { T } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { listPages } from "@/lib/store";

export const dynamic = "force-dynamic";

/** Every finished page in order, each explanation note boxed under its paragraph. Prints to A5 PDF. */
export default async function Book({ searchParams }: { searchParams: Promise<{ all?: string }> }) {
  const lang = await getLang();
  const t = T[lang];
  const all = (await searchParams).all === "1";
  const pages = (await listPages()).filter((p) => (all ? p.status !== "waiting" && p.status !== "error" : p.status === "done"));
  const books = [...new Set(pages.map((p) => p.notebook))];
  return (
    <main className="book">
      <header className="bar noprint">
        <Link href="/">{t.home}</Link>
        <h1>{t.book}</h1>
        <div className="barright">
          <PrintButton label={t.print} />
          <LangSwitch lang={lang} />
        </div>
      </header>
      {!pages.length && (
        <p className="muted noprint">
          {t.bookEmpty} <Link href="/book?all=1">{t.bookAll}</Link>
        </p>
      )}
      {books.map((b) => (
        <section key={b} className="chapter">
          <h2>{b}</h2>
          {pages
            .filter((p) => p.notebook === b)
            .map((p) => (
              <article key={p.id}>
                {p.title && <h3>{p.title}</h3>}
                {p.paras.map((para, i) => (
                  <div key={i}>
                    <p>{para}</p>
                    {p.notes[i] && <aside className="note">{p.notes[i]}</aside>}
                  </div>
                ))}
              </article>
            ))}
        </section>
      ))}
    </main>
  );
}
