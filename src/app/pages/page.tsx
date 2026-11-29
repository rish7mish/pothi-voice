import Link from "next/link";
import { listPages } from "@/lib/store";

export const dynamic = "force-dynamic";

const LABEL = { waiting: "पढ़ना बाकी", ready: "जाँचना है", done: "पूरा", error: "पढ़ा नहीं गया" } as const;

export default async function PagesList() {
  const pages = await listPages();
  const books = [...new Set(pages.map((p) => p.notebook))];
  return (
    <main className="list">
      <header className="bar">
        <Link href="/">← घर</Link>
        <h1>सभी पन्ने</h1>
        <Link href="/add">＋ जोड़ें</Link>
      </header>
      {books.map((b) => (
        <section key={b}>
          <h2>{b}</h2>
          <ul>
            {pages
              .filter((p) => p.notebook === b)
              .map((p, i) => (
                <li key={p.id}>
                  <Link href={`/pages/${p.id}`}>
                    <span>पन्ना {p.pageNo ?? i + 1}{p.title ? ` · ${p.title}` : ""}</span>
                    <span className={`chip ${p.status}`}>{LABEL[p.status]}</span>
                  </Link>
                </li>
              ))}
          </ul>
        </section>
      ))}
      {!pages.length && <p className="muted">अभी कोई पन्ना नहीं है।</p>}
    </main>
  );
}
