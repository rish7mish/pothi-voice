import Link from "next/link";
import PrintButton from "@/components/PrintButton";
import { listPages } from "@/lib/store";

export const dynamic = "force-dynamic";

/** Every finished page in order, each explanation note boxed under its paragraph. Prints to A5 PDF. */
export default async function Book({ searchParams }: { searchParams: Promise<{ all?: string }> }) {
  const all = (await searchParams).all === "1";
  const pages = (await listPages()).filter((p) => (all ? p.status !== "waiting" && p.status !== "error" : p.status === "done"));
  const books = [...new Set(pages.map((p) => p.notebook))];
  return (
    <main className="book">
      <header className="bar noprint">
        <Link href="/">← घर</Link>
        <h1>किताब</h1>
        <PrintButton />
      </header>
      {!pages.length && (
        <p className="muted noprint">
          अभी कोई पन्ना पूरा नहीं हुआ। जाँच के बाद &quot;पूरा हुआ&quot; बोलिए। <Link href="/book?all=1">अधूरे पन्ने भी देखें</Link>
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
                {p.paras.map((t, i) => (
                  <div key={i}>
                    <p>{t}</p>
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
